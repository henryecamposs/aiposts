#!/usr/bin/env python3
# Fecha y hora: 2026-11-21 09:40:38-04:00
"""CLI operacional general para administración, monitoreo, respaldos y emergencias del VPS Linveo."""

import argparse
from datetime import datetime
import json
import os
from pathlib import Path
import re
import shlex
import subprocess
import sys
import urllib.error
import urllib.request

DEFAULT_HOST = os.environ.get("LINVEO_HOST", "50.114.206.105")
DEFAULT_USER = os.environ.get("LINVEO_USER", "root")
DEFAULT_SSH_KEY = os.environ.get("LINVEO_SSH_KEY", str(Path.home() / ".ssh" / "id_ed25519"))
DEFAULT_STACK_DIR = os.environ.get("LINVEO_STACK_DIR", "/opt/aipos-stack")
DEFAULT_API_URL = os.environ.get("LINVEO_API_URL", "https://api-aipos.dpana.com.ve").rstrip("/")
DEFAULT_DOKPLOY_URL = os.environ.get("DOKPLOY_URL", "https://server.dpana.com.ve").rstrip("/")

CRITICAL_SERVICES = {
    "aipos-postgres",
    "dokploy-postgres",
    "dokploy-traefik",
    "aipos-garage",
    "aipos-pgbouncer",
}

SAFE_NAME_RE = re.compile(r"^[a-zA-Z0-9_.-]+$")
UUID_RE = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$", re.IGNORECASE)
WRITE_SQL_RE = re.compile(
    r"\b(INSERT|UPDATE|DELETE|ALTER|DROP|CREATE|TRUNCATE|GRANT|REVOKE|MERGE|UPSERT|CALL|VACUUM|REINDEX|COPY|LOCK|PG_TERMINATE_BACKEND|PG_CANCEL_BACKEND|PG_RELOAD_CONF)\b",
    re.IGNORECASE,
)


def configure_console_encoding() -> None:
    """Fuerza salida UTF-8 en consolas Windows para evitar errores de codificación."""
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")


def validate_safe_name(value: str, label: str = "servicio") -> str:
    """Valida identificadores de contenedor/servicio para evitar inyección en bash."""
    if not SAFE_NAME_RE.match(value):
        raise ValueError(f"Nombre de {label} inválido: {value!r}")
    return value


def build_ssh_base_cmd(host: str, user: str, key_path: str) -> list[str]:
    """Construye los argumentos base de SSH sin TTY ni prompts interactivos."""
    resolved_key = str(Path(key_path).expanduser())
    return [
        "ssh",
        "-T",
        "-o",
        "BatchMode=yes",
        "-o",
        "ConnectTimeout=10",
        "-o",
        "StrictHostKeyChecking=accept-new",
        "-i",
        resolved_key,
        f"{user}@{host}",
    ]


def run_ssh_script(script: str, host: str, user: str, key_path: str, timeout: int = 30) -> subprocess.CompletedProcess[str]:
    """Ejecuta un bloque bash completo vía stdin UTF-8 con saltos de línea LF puros."""
    cmd = build_ssh_base_cmd(host, user, key_path) + ["bash -s"]
    lf_bytes = script.replace("\r\n", "\n").encode("utf-8")
    raw = subprocess.run(
        cmd,
        input=lf_bytes,
        capture_output=True,
        timeout=timeout,
    )
    return subprocess.CompletedProcess(
        args=raw.args,
        returncode=raw.returncode,
        stdout=raw.stdout.decode("utf-8", errors="replace") if raw.stdout else "",
        stderr=raw.stderr.decode("utf-8", errors="replace") if raw.stderr else "",
    )


def run_ssh_bytes(remote_cmd: str, payload: bytes, host: str, user: str, key_path: str, timeout: int = 60) -> subprocess.CompletedProcess[bytes]:
    """Envía bytes crudos vía stdin SSH hacia un comando remoto."""
    cmd = build_ssh_base_cmd(host, user, key_path) + [remote_cmd]
    return subprocess.run(
        cmd,
        input=payload,
        capture_output=True,
        timeout=timeout,
    )


def http_probe(url: str, timeout: int = 8) -> dict:
    """Realiza una petición GET/HEAD rápida sin lanzar excepción ante errores HTTP."""
    req = urllib.request.Request(url, headers={"User-Agent": "linveo-vps-ops/1.0"})
    started = datetime.now()
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            body = resp.read().decode("utf-8", errors="replace")
            elapsed_ms = round((datetime.now() - started).total_seconds() * 1000)
            return {"ok": True, "status": resp.status, "latency_ms": elapsed_ms, "body": body}
    except urllib.error.HTTPError as err:
        elapsed_ms = round((datetime.now() - started).total_seconds() * 1000)
        return {
            "ok": False,
            "status": err.code,
            "latency_ms": elapsed_ms,
            "body": err.read().decode("utf-8", errors="replace"),
            "error": str(err),
        }
    except Exception as err:
        elapsed_ms = round((datetime.now() - started).total_seconds() * 1000)
        return {"ok": False, "status": None, "latency_ms": elapsed_ms, "body": "", "error": str(err)}


def print_process_result(proc: subprocess.CompletedProcess[str]) -> int:
    """Imprime stdout/stderr de forma uniforme y retorna el código de salida."""
    if proc.stdout:
        print(proc.stdout.rstrip())
    if proc.stderr:
        print(proc.stderr.rstrip(), file=sys.stderr)
    return proc.returncode


def strip_sql_comments_and_literals(sql_text: str) -> str:
    """Remueve comentarios y cadenas SQL antes de detectar sentencias de escritura."""
    cleaned = re.sub(r"--.*?$", " ", sql_text, flags=re.MULTILINE)
    cleaned = re.sub(r"/\*.*?\*/", " ", cleaned, flags=re.DOTALL)
    cleaned = re.sub(r"'(?:''|[^'])*'", " '' ", cleaned)
    return cleaned


def cmd_health(args: argparse.Namespace) -> int:
    """Ejecuta diagnóstico integral: host, disco, RAM, contenedores y probes HTTPS."""
    script = f"""set -euo pipefail
echo "=== HOST & UPTIME ==="
hostname -f || hostname
uptime
echo "=== MEMORIA & SWAP ==="
free -h
echo "=== DISCO ==="
df -h /
echo "=== CONTENEDORES DOCKER ==="
docker ps -a --format "table {{{{.Names}}}}\\t{{{{.Status}}}}\\t{{{{.Ports}}}}"
"""
    proc = run_ssh_script(script, args.host, args.user, args.ssh_key, timeout=25)
    rc = print_process_result(proc)

    print("\n=== PROBES HTTP/HTTPS ===")
    endpoints = [
        ("API /health", f"{args.api_url}/health"),
        ("API /stats", f"{args.api_url}/stats"),
        ("Dokploy Panel", args.dokploy_url),
    ]
    http_ok = True
    for label, url in endpoints:
        res = http_probe(url)
        status_label = f"HTTP {res['status']}" if res["status"] else f"ERROR: {res.get('error')}"
        print(f"- {label} ({url}): {status_label} [{res['latency_ms']} ms]")
        if not res["ok"]:
            http_ok = False
    return 0 if (rc == 0 and http_ok) else 1


def cmd_containers(args: argparse.Namespace) -> int:
    """Lista contenedores activos/detenidos y opcionalmente uso de CPU/RAM."""
    if args.stats:
        script = 'docker stats --no-stream --format "table {{.Name}}\\t{{.CPUPerc}}\\t{{.MemUsage}}\\t{{.MemPerc}}\\t{{.NetIO}}"'
    else:
        script = 'docker ps -a --format "table {{.Names}}\\t{{.Image}}\\t{{.Status}}\\t{{.Ports}}"'
    proc = run_ssh_script(script, args.host, args.user, args.ssh_key, timeout=25)
    return print_process_result(proc)


def cmd_logs(args: argparse.Namespace) -> int:
    """Muestra logs de un contenedor con límite de líneas, ventana temporal y grep."""
    service = validate_safe_name(args.service, "contenedor")
    docker_args = ["docker", "logs", "--tail", str(args.tail)]
    if args.since:
        docker_args.extend(["--since", args.since])
    docker_args.append(service)
    cmd_str = " ".join(shlex.quote(part) for part in docker_args)
    if args.grep:
        cmd_str += f" 2>&1 | grep -E {shlex.quote(args.grep)} || true"
    else:
        cmd_str += " 2>&1"
    proc = run_ssh_script(cmd_str, args.host, args.user, args.ssh_key, timeout=30)
    return print_process_result(proc)


def cmd_restart(args: argparse.Namespace) -> int:
    """Reinicia o recrea un servicio protegiendo contenedores críticos con --confirm."""
    service = validate_safe_name(args.service, "servicio")
    if service in CRITICAL_SERVICES and not args.confirm:
        print(
            f"[BLOQUEO DE SEGURIDAD] '{service}' es un servicio crítico. "
            "Reintenta pasando explícitamente --confirm si deseas reiniciarlo.",
            file=sys.stderr,
        )
        return 2

    if args.recreate:
        script = (
            f"set -euo pipefail\n"
            f"cd {shlex.quote(args.stack_dir)}\n"
            f"docker compose up -d --force-recreate --no-deps {shlex.quote(service)}\n"
            f"docker ps --filter name=^{shlex.quote(service)}$ --format 'table {{{{.Names}}}}\\t{{{{.Status}}}}'\n"
        )
    else:
        script = (
            f"set -euo pipefail\n"
            f"docker restart {shlex.quote(service)}\n"
            f"docker ps --filter name=^{shlex.quote(service)}$ --format 'table {{{{.Names}}}}\\t{{{{.Status}}}}'\n"
        )
    proc = run_ssh_script(script, args.host, args.user, args.ssh_key, timeout=60)
    return print_process_result(proc)


def cmd_nginx_reload(args: argparse.Namespace) -> int:
    """Valida sintaxis de Nginx antes de recargar el Gateway."""
    script = """set -euo pipefail
docker exec aipos-gateway nginx -t
docker exec aipos-gateway nginx -s reload
echo "[OK] aipos-gateway validado y recargado."
"""
    proc = run_ssh_script(script, args.host, args.user, args.ssh_key, timeout=20)
    return print_process_result(proc)


def cmd_cache_stats(args: argparse.Namespace) -> int:
    """Muestra métricas HTTP /stats del Cache Proxy e información de memoria en Redis."""
    res = http_probe(f"{args.api_url}/stats")
    print("=== CACHE PROXY (/stats) ===")
    if res["ok"]:
        print(res["body"].strip())
    else:
        print(f"Error consultando {args.api_url}/stats: {res.get('error') or res['status']}", file=sys.stderr)

    script = f"""set -euo pipefail
set -a
source {shlex.quote(args.stack_dir)}/.env
set +a
echo "=== REDIS LIVE INFO ==="
echo -n "DBSIZE (claves totales): "
docker exec -e REDISCLI_AUTH="$REDIS_PASSWORD" aipos-redis redis-cli dbsize
docker exec -e REDISCLI_AUTH="$REDIS_PASSWORD" aipos-redis redis-cli info memory | grep -E 'used_memory_human|used_memory_peak_human|maxmemory_human|maxmemory_policy'
"""
    proc = run_ssh_script(script, args.host, args.user, args.ssh_key, timeout=20)
    rc = print_process_result(proc)
    return 0 if (res["ok"] and rc == 0) else 1


def cmd_cache_flush(args: argparse.Namespace) -> int:
    """Inspecciona o purga claves Redis de forma segura por compañía o global."""
    if args.company and not UUID_RE.match(args.company):
        print(f"UUID de compañía inválido: {args.company}", file=sys.stderr)
        return 2

    if not args.company and not args.all:
        script = f"""set -euo pipefail
set -a
source {shlex.quote(args.stack_dir)}/.env
set +a
echo "=== DRY-RUN: CLAVES ACTIVAS POR PATRÓN ==="
docker exec -e REDISCLI_AUTH="$REDIS_PASSWORD" aipos-redis redis-cli --scan --pattern 'aipos:v1:*' | cut -d: -f1-5 | sort | uniq -c || true
echo ""
echo "Usa '--company <UUID>' o '--all --confirm' para purgar claves reales."
"""
        proc = run_ssh_script(script, args.host, args.user, args.ssh_key, timeout=25)
        return print_process_result(proc)

    if args.all and not args.confirm:
        print("[BLOQUEO] '--all' requiere pasar '--confirm' explícitamente.", file=sys.stderr)
        return 2

    pattern = f"aipos:v1:company:{args.company.lower()}:*" if args.company else "aipos:v1:*"
    script = f"""set -euo pipefail
set -a
source {shlex.quote(args.stack_dir)}/.env
set +a
COUNT=$(docker exec -e REDISCLI_AUTH="$REDIS_PASSWORD" aipos-redis redis-cli --scan --pattern {shlex.quote(pattern)} | wc -l)
if [ "$COUNT" -gt 0 ]; then
  docker exec -e REDISCLI_AUTH="$REDIS_PASSWORD" aipos-redis redis-cli --scan --pattern {shlex.quote(pattern)} | xargs -r -n 100 docker exec -e REDISCLI_AUTH="$REDIS_PASSWORD" aipos-redis redis-cli unlink >/dev/null
fi
echo "[OK] Claves eliminadas (UNLINK) para patrón '{pattern}': $COUNT"
"""
    proc = run_ssh_script(script, args.host, args.user, args.ssh_key, timeout=30)
    return print_process_result(proc)


def cmd_pg_reload_schema(args: argparse.Namespace) -> int:
    """Emite NOTIFY pgrst, 'reload schema' y comprueba disponibilidad REST."""
    script = """set -euo pipefail
docker exec aipos-postgres psql -v ON_ERROR_STOP=1 -U postgres -d postgres -c "NOTIFY pgrst, 'reload schema';"
"""
    proc = run_ssh_script(script, args.host, args.user, args.ssh_key, timeout=20)
    rc = print_process_result(proc)
    res = http_probe(f"{args.api_url}/health")
    print(f"Gateway /health: HTTP {res['status']} [{res['latency_ms']} ms]")
    return 0 if (rc == 0 and res["ok"]) else 1


def cmd_sql(args: argparse.Namespace) -> int:
    """Ejecuta consultas SQL o archivos .sql en PostgreSQL con guardia ante escrituras."""
    if not args.query and not args.file:
        print("Debes especificar --query '...' o --file <ruta.sql>.", file=sys.stderr)
        return 2

    if args.file:
        sql_path = Path(args.file)
        if not sql_path.is_file():
            print(f"Archivo SQL no encontrado: {sql_path}", file=sys.stderr)
            return 2
        sql_text = sql_path.read_text(encoding="utf-8")
    else:
        sql_text = args.query

    stripped = strip_sql_comments_and_literals(sql_text)
    if WRITE_SQL_RE.search(stripped) and not args.confirm_write:
        print(
            "[BLOQUEO DE SEGURIDAD] El SQL contiene operaciones de escritura, DDL o control. "
            "Añade '--confirm-write' tras validar su impacto.",
            file=sys.stderr,
        )
        return 2

    remote_cmd = "docker exec -i aipos-postgres psql -v ON_ERROR_STOP=1 -U postgres -d postgres"
    proc = run_ssh_bytes(remote_cmd, sql_text.encode("utf-8"), args.host, args.user, args.ssh_key, timeout=120)
    if proc.stdout:
        print(proc.stdout.decode("utf-8", errors="replace").rstrip())
    if proc.stderr:
        print(proc.stderr.decode("utf-8", errors="replace").rstrip(), file=sys.stderr)
    if proc.returncode != 0:
        return proc.returncode

    if args.reload_schema:
        return cmd_pg_reload_schema(args)
    return 0


def cmd_backup(args: argparse.Namespace) -> int:
    """Genera un dump gzip atómico en el VPS y opcionalmente lo descarga vía SCP."""
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    remote_dir = f"{args.stack_dir.rstrip('/')}/backups"
    remote_file = f"{remote_dir}/backup_aipos_{stamp}.sql.gz"
    script = f"""set -euo pipefail
mkdir -p {shlex.quote(remote_dir)}
docker exec aipos-postgres pg_dump -U postgres -d postgres | gzip -9 > {shlex.quote(remote_file)}
if [ ! -s {shlex.quote(remote_file)} ]; then
  echo "[ERROR] El backup generado está vacío." >&2
  rm -f {shlex.quote(remote_file)}
  exit 1
fi
ls -lh {shlex.quote(remote_file)}
"""
    proc = run_ssh_script(script, args.host, args.user, args.ssh_key, timeout=180)
    rc = print_process_result(proc)
    if rc != 0:
        return rc

    if args.download:
        local_dir = Path(args.download)
        local_dir.mkdir(parents=True, exist_ok=True)
        local_target = local_dir / f"backup_aipos_{stamp}.sql.gz"
        resolved_key = str(Path(args.ssh_key).expanduser())
        scp_cmd = [
            "scp",
            "-o",
            "BatchMode=yes",
            "-o",
            "ConnectTimeout=10",
            "-i",
            resolved_key,
            f"{args.user}@{args.host}:{remote_file}",
            str(local_target),
        ]
        scp_proc = subprocess.run(scp_cmd, text=True, capture_output=True, timeout=180)
        if scp_proc.returncode != 0:
            print(scp_proc.stderr.rstrip(), file=sys.stderr)
            return scp_proc.returncode
        print(f"[OK] Backup descargado localmente en: {local_target}")
    return 0


def cmd_sync_file(args: argparse.Namespace) -> int:
    """Sube un archivo local al VPS con respaldo previo y recarga opcional de servicios."""
    local_path = Path(args.local_path)
    if not local_path.is_file():
        print(f"Archivo local no encontrado: {local_path}", file=sys.stderr)
        return 2

    remote_path = args.remote_path
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    if not args.no_backup:
        backup_script = (
            f"set -euo pipefail\n"
            f"mkdir -p \"$(dirname {shlex.quote(remote_path)})\"\n"
            f"if [ -f {shlex.quote(remote_path)} ]; then cp -p {shlex.quote(remote_path)} {shlex.quote(remote_path + '.bak_' + stamp)}; fi\n"
        )
        b_proc = run_ssh_script(backup_script, args.host, args.user, args.ssh_key, timeout=20)
        if b_proc.returncode != 0:
            return print_process_result(b_proc)

    payload = local_path.read_bytes()
    upload_proc = run_ssh_bytes(f"cat > {shlex.quote(remote_path)}", payload, args.host, args.user, args.ssh_key, timeout=60)
    if upload_proc.returncode != 0:
        if upload_proc.stderr:
            print(upload_proc.stderr.decode("utf-8", errors="replace").rstrip(), file=sys.stderr)
        return upload_proc.returncode
    print(f"[OK] Subido {local_path} -> {args.host}:{remote_path} ({len(payload)} bytes)")

    if args.reload_nginx:
        rc = cmd_nginx_reload(args)
        if rc != 0:
            return rc

    if args.rebuild:
        target = validate_safe_name(args.rebuild, "servicio compose")
        rebuild_script = (
            f"set -euo pipefail\n"
            f"cd {shlex.quote(args.stack_dir)}\n"
            f"docker compose build {shlex.quote(target)}\n"
            f"docker compose up -d {shlex.quote(target)}\n"
        )
        r_proc = run_ssh_script(rebuild_script, args.host, args.user, args.ssh_key, timeout=180)
        return print_process_result(r_proc)
    return 0


def cmd_exec(args: argparse.Namespace) -> int:
    """Ejecuta un comando bash diagnóstico directamente sobre el servidor Linveo."""
    proc = run_ssh_script(args.command, args.host, args.user, args.ssh_key, timeout=60)
    return print_process_result(proc)


def cmd_dokploy_api(args: argparse.Namespace) -> int:
    """Consulta la API REST de Dokploy usando DOKPLOY_API_TOKEN o --token."""
    token = args.token or os.environ.get("DOKPLOY_API_TOKEN", "")
    if not token:
        print(
            "Falta token de Dokploy: define DOKPLOY_API_TOKEN o pasa '--token <API_KEY>'.",
            file=sys.stderr,
        )
        return 2

    path = args.path if args.path.startswith("/") else f"/{args.path}"
    if not path.startswith("/api/"):
        path = f"/api{path}"
    url = f"{args.dokploy_url}{path}"

    headers = {
        "x-api-key": token,
        "Accept": "application/json",
        "User-Agent": "linveo-vps-ops/1.0",
    }
    data_bytes = None
    if args.data:
        headers["Content-Type"] = "application/json"
        data_bytes = args.data.encode("utf-8")

    req = urllib.request.Request(url, data=data_bytes, headers=headers, method=args.method.upper())
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
            try:
                print(json.dumps(json.loads(raw), indent=2, ensure_ascii=False))
            except json.JSONDecodeError:
                print(raw)
            return 0
    except urllib.error.HTTPError as err:
        print(f"HTTP {err.code}: {err.read().decode('utf-8', errors='replace')}", file=sys.stderr)
        return 1


def build_parser() -> argparse.ArgumentParser:
    """Construye el árbol de comandos CLI."""
    parser = argparse.ArgumentParser(
        prog="linveo_ops.py",
        description="CLI general de comunicación y operaciones para Linveo VPS (50.114.206.105).",
    )
    parser.add_argument("--host", default=DEFAULT_HOST, help=f"IP/host VPS (default: {DEFAULT_HOST})")
    parser.add_argument("--user", default=DEFAULT_USER, help=f"Usuario SSH (default: {DEFAULT_USER})")
    parser.add_argument("--ssh-key", default=DEFAULT_SSH_KEY, help="Ruta a llave privada SSH")
    parser.add_argument("--stack-dir", default=DEFAULT_STACK_DIR, help=f"Directorio stack VPS (default: {DEFAULT_STACK_DIR})")
    parser.add_argument("--api-url", default=DEFAULT_API_URL, help=f"URL Gateway API (default: {DEFAULT_API_URL})")
    parser.add_argument("--dokploy-url", default=DEFAULT_DOKPLOY_URL, help=f"URL Dokploy (default: {DEFAULT_DOKPLOY_URL})")

    sub = parser.add_subparsers(dest="subcommand", required=True)

    sub.add_parser("health", help="Chequeo integral de servidor, Docker y HTTP /health y /stats")

    p_cont = sub.add_parser("containers", help="Lista contenedores o consumo CPU/RAM en vivo")
    p_cont.add_argument("--stats", action="store_true", help="Mostrar métricas CPU/RAM/Red vía docker stats")

    p_logs = sub.add_parser("logs", help="Lee y filtra logs de un contenedor")
    p_logs.add_argument("service", help="Nombre del contenedor (ej. aipos-gateway, aipos-cache-proxy)")
    p_logs.add_argument("--tail", type=int, default=100, help="Últimas N líneas (default: 100)")
    p_logs.add_argument("--since", help="Ventana de tiempo Docker (ej. 10m, 1h)")
    p_logs.add_argument("--grep", help="Patrón grep -E para filtrar logs")

    p_restart = sub.add_parser("restart", help="Reinicia o recrea un servicio")
    p_restart.add_argument("service", help="Nombre del contenedor o servicio")
    p_restart.add_argument("--recreate", action="store_true", help="Recrear usando docker compose up -d --force-recreate")
    p_restart.add_argument("--confirm", action="store_true", help="Requerido para servicios críticos de BD/proxy")

    sub.add_parser("nginx-reload", help="Valida nginx -t y recarga aipos-gateway")
    sub.add_parser("cache-stats", help="Consulta /stats HTTP y memoria/claves vivas en Redis")

    p_flush = sub.add_parser("cache-flush", help="Inspecciona o limpia claves Redis aipos:v1:*")
    p_flush.add_argument("--company", help="UUID de empresa específico para limpiar solo su caché")
    p_flush.add_argument("--all", action="store_true", help="Limpiar todas las claves aipos:v1:* (requiere --confirm)")
    p_flush.add_argument("--confirm", action="store_true", help="Confirmación obligatoria para --all")

    sub.add_parser("pg-reload-schema", help="Emite NOTIFY pgrst, 'reload schema' en PostgreSQL")

    p_sql = sub.add_parser("sql", help="Ejecuta consultas SQL en aipos-postgres")
    p_sql.add_argument("--query", help="Sentencia SQL directa")
    p_sql.add_argument("--file", help="Ruta local a script .sql")
    p_sql.add_argument("--confirm-write", action="store_true", help="Requerido para INSERT/UPDATE/DELETE/DDL")
    p_sql.add_argument("--reload-schema", action="store_true", help="Recargar PostgREST al finalizar")

    p_bak = sub.add_parser("backup", help="Crea pg_dump gzip en el VPS y opcionalmente descarga")
    p_bak.add_argument("--download", help="Carpeta local destino para descargar vía SCP")

    p_sync = sub.add_parser("sync-file", help="Sube archivo al VPS con backup automático y recarga")
    p_sync.add_argument("local_path", help="Ruta del archivo local")
    p_sync.add_argument("remote_path", help="Ruta absoluta destino en el VPS")
    p_sync.add_argument("--reload-nginx", action="store_true", help="Validar y recargar Nginx tras subir")
    p_sync.add_argument("--rebuild", help="Reconstruir y levantar este servicio Docker Compose")
    p_sync.add_argument("--no-backup", action="store_true", help="Omitir copia .bak previa")

    p_exec = sub.add_parser("exec", help="Ejecuta comando bash diagnóstico vía SSH")
    p_exec.add_argument("command", help="Comando Linux a ejecutar por bash -s")

    p_dok = sub.add_parser("dokploy-api", help="Consulta la API REST de Dokploy")
    p_dok.add_argument("path", help="Ruta de API (ej. /project.all)")
    p_dok.add_argument("--method", default="GET", help="Método HTTP (default: GET)")
    p_dok.add_argument("--data", help="Cuerpo JSON para POST/PATCH")
    p_dok.add_argument("--token", help="API Key de Dokploy (o env DOKPLOY_API_TOKEN)")

    return parser


def main() -> int:
    """Punto de entrada principal del CLI."""
    configure_console_encoding()
    parser = build_parser()
    args = parser.parse_args()

    dispatch = {
        "health": cmd_health,
        "containers": cmd_containers,
        "logs": cmd_logs,
        "restart": cmd_restart,
        "nginx-reload": cmd_nginx_reload,
        "cache-stats": cmd_cache_stats,
        "cache-flush": cmd_cache_flush,
        "pg-reload-schema": cmd_pg_reload_schema,
        "sql": cmd_sql,
        "backup": cmd_backup,
        "sync-file": cmd_sync_file,
        "exec": cmd_exec,
        "dokploy-api": cmd_dokploy_api,
    }
    try:
        return dispatch[args.subcommand](args)
    except Exception as err:
        print(f"[ERROR] {err}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
