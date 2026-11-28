# Fecha y hora: 2026-11-28 06:45:00-04:00
"""
Módulo de ejecución para gmail-maintenance:
1. Crea etiquetas con paleta oficial de Gmail.
2. Modifica en batch etiquetas de mensajes y archiva (quita de INBOX).
3. Mueve mensajes a Papelera mediante concurrencia controlada con reintentos para 502/Backend errors.
4. Borra etiquetas vacías sin uso.
"""
import json
import os
import subprocess
import time
from concurrent.futures import ThreadPoolExecutor, as_completed


def run_gmail(args, account=None):
    env = os.environ.copy()
    if account:
        env["AGY_ACCOUNT"] = account
    proc = subprocess.run(
        ["gmail"] + args,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        shell=(os.name == "nt"),
        env=env,
    )
    return proc.returncode, proc.stdout, proc.stderr


def get_labels(account=None):
    rc, out, err = run_gmail(["readonly", "labels", "--json"], account=account)
    if rc != 0:
        raise RuntimeError(f"Error listando etiquetas: {err}")
    return {l["name"]: l["id"] for l in json.loads(out)}


def ensure_labels(desired_labels, account=None):
    existing = get_labels(account=account)
    for name, bg, fg in desired_labels:
        if name not in existing:
            args = ["mutate", "create-label", name]
            if bg and fg:
                args += ["--bg-color", bg, "--text-color", fg]
            rc, out, err = run_gmail(args, account=account)
            if rc != 0:
                print(f"Advertencia al crear etiqueta '{name}': {err.strip()}")
            else:
                print(f"Etiqueta creada: '{name}'")
    return get_labels(account=account)


def batch_modify(ids, add_labels=None, remove_labels=None, account=None, chunk_size=100):
    if not ids:
        return 0
    done = 0
    for i in range(0, len(ids), chunk_size):
        chunk = ids[i:i + chunk_size]
        args = ["mutate", "batch-modify", ",".join(chunk)]
        if add_labels:
            args += ["--add-labels", ",".join(add_labels)]
        if remove_labels:
            args += ["--remove-labels", ",".join(remove_labels)]
        rc, out, err = run_gmail(args, account=account)
        if rc != 0:
            print(f"Error en batch-modify chunk {i}: {err.strip()}")
        else:
            done += len(chunk)
    return done


def trash_message(mid, account=None, max_retries=3):
    for attempt in range(max_retries):
        rc, out, err = run_gmail(["mutate", "trash", mid], account=account)
        if rc == 0:
            return mid, True, None
        if "502" in err or "EOF" in err or "rateLimit" in err:
            time.sleep(0.5 * (attempt + 1))
            continue
        return mid, False, err
    return mid, False, "Excedido límite de reintentos"


def trash_bulk(ids, account=None, max_workers=20):
    if not ids:
        return 0, 0
    unique_ids = sorted(set(ids))
    success = 0
    errors = 0
    with ThreadPoolExecutor(max_workers=max_workers) as ex:
        futs = [ex.submit(trash_message, mid, account) for mid in unique_ids]
        for idx, fut in enumerate(as_completed(futs), 1):
            mid, ok, err = fut.result()
            if ok:
                success += 1
            else:
                errors += 1
            if idx % 100 == 0 or idx == len(unique_ids):
                print(f"  Progreso papelera: {idx}/{len(unique_ids)} (ok={success}, err={errors})")
    return success, errors


def delete_empty_labels(label_names, account=None):
    current = get_labels(account=account)
    deleted = []
    for name in label_names:
        lid = current.get(name)
        if not lid:
            continue
        rc, out, err = run_gmail(["readonly", "get-label", lid, "--json"], account=account)
        if rc == 0:
            tot = json.loads(out).get("messagesTotal", 0)
            if tot == 0:
                rc2, _, err2 = run_gmail(["mutate", "delete-label", lid], account=account)
                if rc2 == 0:
                    deleted.append(name)
                    print(f"Etiqueta vacía eliminada: '{name}'")
    return deleted
