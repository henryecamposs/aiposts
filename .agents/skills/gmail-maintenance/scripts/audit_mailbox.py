# Fecha y hora: 2026-11-28 06:45:00-04:00
"""
Módulo de auditoría y análisis de buzones Gmail para gmail-maintenance.
Escanea mensajes vía Gmail CLI con streaming paralelo, detecta patrones de lectura,
facturas, suscripciones, bonos, trabajo, seguridad y categorías de ruido.
"""
import json
import os
import re
import subprocess
import sys
from collections import defaultdict
from datetime import datetime, timezone
from email.header import decode_header
from email.utils import parseaddr


def dm(val):
    if not val:
        return ""
    parts = decode_header(val)
    out = []
    for data, charset in parts:
        if isinstance(data, bytes):
            out.append(data.decode(charset or "utf-8", errors="replace"))
        else:
            out.append(str(data))
    return "".join(out).strip()


def rd(domain):
    if not domain:
        return ""
    p = domain.lower().split(".")
    if len(p) >= 3 and p[-2] in ("co", "com", "org", "net", "gob", "edu"):
        return ".".join(p[-3:])
    return ".".join(p[-2:]) if len(p) >= 2 else domain.lower()


def run_gmail(args, stdin_text=None, account=None):
    env = os.environ.copy()
    if account:
        env["AGY_ACCOUNT"] = account
    proc = subprocess.run(
        ["gmail"] + args,
        input=stdin_text,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        shell=(os.name == "nt"),
        env=env,
    )
    return proc.returncode, proc.stdout, proc.stderr


BILL_REGEX = re.compile(
    r"invoice|receipt|factura|recibo|payment|pago |pagos|billing|(?<!un)subscription|suscripci|renew|renov|"
    r"purchase confirmed|your order|pedido|successfully subscribed|subscribe confirmation|compraste|estado de cuenta",
    re.I,
)

BONUS_REGEX = re.compile(
    r"\bbono|beneficio|cashback|reward|\bcredits?\b|crédito|cr[eé]ditos|free tier|gift|regalo|cup[oó]n|coupon|"
    r"\bperks?\b|código promocional|promo code|giveaway|sorteo",
    re.I,
)

WORK_REGEX = re.compile(
    r"cotizaci|presupuesto|factura|fiscal|pedido|compra|software|sistema|visor|instalaci|impresora|printer|"
    r"equipos|licencia|soporte|cliente|precio|catalogo|cat[aá]logo|memoria|cuenta #|datos|hacienda|servicio|modem|router",
    re.I,
)

PERSONAL_DOMAINS = {
    "gmail.com", "hotmail.com", "hotmail.es", "outlook.com", "yahoo.com", "yahoo.es", "icloud.com", "googlemail.com"
}


def audit_mailbox(output_dir, account=None, max_messages=3000):
    os.makedirs(output_dir, exist_ok=True)
    print("1. Obteniendo etiquetas...")
    rc, out, err = run_gmail(["readonly", "labels", "--json"], account=account)
    if rc != 0:
        raise RuntimeError(f"Error accediendo a Gmail: {err}")
    labels = json.loads(out)
    label_map = {l["id"]: l["name"] for l in labels}
    with open(os.path.join(output_dir, "labels.json"), "w", encoding="utf-8") as f:
        json.dump(labels, f, indent=2, ensure_ascii=False)

    print("2. Recolectando IDs por rebanadas de búsqueda...")
    queries = [
        "in:inbox category:personal is:read",
        "in:inbox category:personal is:unread",
        "in:inbox category:social",
        "in:inbox category:promotions",
        "in:inbox category:updates is:read",
        "in:inbox category:updates is:unread",
        "in:inbox category:forums",
        "in:inbox -category:personal -category:social -category:promotions -category:updates -category:forums",
        "-in:inbox -in:sent -in:draft -in:trash -in:spam is:read",
        "-in:inbox -in:sent -in:draft -in:trash -in:spam is:unread",
        "in:sent",
    ]
    q_in = os.path.join(output_dir, "queries.jsonl")
    q_out = os.path.join(output_dir, "query_hits.jsonl")
    with open(q_in, "w", encoding="utf-8") as f:
        for q in queries:
            f.write(json.dumps({"query": q}) + "\n")

    run_gmail(["readonly", "stream", "search", "-i", q_in, "-o", q_out, "-c", "10", "--max", "500", "--json"], account=account)

    all_ids = set()
    with open(q_out, "r", encoding="utf-8") as f:
        for line in f:
            if not line.strip():
                continue
            obj = json.loads(line)
            for m in obj.get("messages") or []:
                all_ids.add(m["id"])

    print(f"Total mensajes únicos encontrados: {len(all_ids)}")
    ids_file = os.path.join(output_dir, "all_ids.jsonl")
    meta_file = os.path.join(output_dir, "all_metadata.jsonl")
    with open(ids_file, "w", encoding="utf-8") as f:
        for mid in sorted(all_ids):
            f.write(json.dumps({"id": mid}) + "\n")

    print(f"3. Descargando metadatos paralelos de {len(all_ids)} mensajes...")
    run_gmail(["readonly", "stream", "get", "-i", ids_file, "-o", meta_file, "-c", "25", "--format", "metadata", "--json"], account=account)

    msgs = []
    with open(meta_file, "r", encoding="utf-8") as f:
        for line in f:
            if not line.strip():
                continue
            m = json.loads(line)
            if not m.get("_ok"):
                continue
            lids = set(m.get("labelIds", []))
            headers = {}
            for h in m.get("payload", {}).get("headers", []):
                headers[h.get("name", "").lower()] = h.get("value", "")
            from_name, from_email = parseaddr(dm(headers.get("from", "")))
            from_email = from_email.lower().strip()
            domain = from_email.split("@")[-1] if "@" in from_email else ""
            ts = int(m.get("internalDate", "0"))
            dt = datetime.fromtimestamp(ts / 1000, tz=timezone.utc).strftime("%Y-%m-%d") if ts else ""

            msgs.append({
                "id": m["id"],
                "threadId": m.get("threadId"),
                "email": from_email,
                "name": from_name,
                "domain": domain,
                "root_domain": rd(domain),
                "subject": dm(headers.get("subject", "")),
                "snippet": m.get("snippet", "")[:120],
                "date": dt,
                "unread": "UNREAD" in lids,
                "inbox": "INBOX" in lids,
                "labels": sorted(lids),
            })

    report_path = os.path.join(output_dir, "mailbox_parsed.json")
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(msgs, f, indent=1, ensure_ascii=False)
    print(f"Auditoría guardada en {report_path} ({len(msgs)} mensajes procesados)")
    return msgs


if __name__ == "__main__":
    out_dir = sys.argv[1] if len(sys.argv) > 1 else "./maintenance_scratch"
    acc = sys.argv[2] if len(sys.argv) > 2 else None
    audit_mailbox(out_dir, acc)
