---
name: linveo-vps-ops
description: Skill global para operar, monitorear, diagnosticar, respaldar y desplegar servicios en el servidor VPS Linveo de dPana (50.114.206.105 — Dokploy, Traefik, Nginx Gateway, PostgreSQL 17, PgBouncer, PostgREST, Redis 7 Cache Proxy, Garage S3, GoTrue Auth y Dozzle). Usar siempre que el usuario pida conectar al VPS Linveo, revisar logs, consultar metricas o cache Redis, ejecutar SQL/migraciones, crear backups, reiniciar contenedores, sincronizar configuraciones Nginx/Traefik/Compose o atender emergencias del servidor en cualquier proyecto.
---

# Linveo VPS Operations (`linveo-vps-ops`)

Ejecuta operaciones seguras y determinísticas sobre el servidor Linveo (`50.114.206.105`) usando el CLI `scripts/linveo_ops.py` por SSH sin TTY (`BatchMode=yes`, llave `~/.ssh/id_ed25519`) y HTTP directo.

## Reglas de Seguridad Obligatorias

1. **Lectura libre vs. mutaciones confirmadas:** Ejecuta libremente diagnósticos (`health`, `containers`, `logs`, `cache-stats`, `cache-flush` sin argumentos, `sql` solo `SELECT`). Pide confirmación o usa `--confirm` / `--confirm-write` para reinicios de servicios críticos (`aipos-postgres`, `aipos-pgbouncer`, `dokploy-postgres`, `dokploy-traefik`, `aipos-garage`), purgas globales de Redis (`--all --confirm`) o sentencias SQL de escritura/DDL.
2. **Cero secretos en repositorios Git:** Nunca escribas contraseñas, tokens Linveo/Dokploy, `JWT_SECRET` ni llaves S3 en archivos de proyecto. `linveo_ops.py` carga secretos en tiempo de ejecución desde `/opt/aipos-stack/.env` en el propio VPS. Para credenciales manuales, consulta `C:\Users\DELL\OneDrive\boveda Conocimientos\Conocimientos\01 - 🏢 dPana Soft\🖥️ 02 - Infraestructura y Servidores\☁️ Linveo VPS\03 - Rutas, Usuarios, Puertos y Credenciales.md`.
3. **Resguardo de volúmenes:** Nunca ejecutes `docker volume prune`, `rm -rf /opt/aipos-stack` ni recrees volúmenes de base de datos/Garage.
4. **Driver fiscal intocable (en AIPOS):** Jamás modificar `src/services/browser-fiscal.service.ts`.

---

## Comandos del CLI (`scripts/linveo_ops.py`)

Invocar siempre con:
```powershell
python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" <subcomando> [opciones]
```

### 1. Salud, Contenedores y Logs en Vivo
```powershell
# Diagnóstico integral: host, RAM, disco, contenedores y probes HTTPS (/health, /stats, Dokploy)
python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" health

# Listado de contenedores o métricas de CPU/RAM en vivo
python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" containers
python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" containers --stats

# Logs de cualquier contenedor con filtro temporal o regex
python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" logs aipos-gateway --tail 80
python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" logs aipos-cache-proxy --since 15m --grep "HIT|MISS|INVALID"
```

### 2. Caché Redis y Métricas HTTP
```powershell
# Reporte combinado: GET /stats + DBSIZE + uso de memoria Redis
python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" cache-stats

# Dry-run (lista claves agrupadas sin borrar nada)
python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" cache-flush

# Purga selectiva de una compañía o purga global de emergencia
python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" cache-flush --company <UUID>
python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" cache-flush --all --confirm
```

### 3. Base de Datos PostgreSQL y PostgREST
```powershell
# Consulta de solo lectura (sin --confirm-write)
python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" sql --query "SELECT count(*) FROM public.orders;"

# Ejecutar migración/escritura y recargar schema cache de PostgREST en un paso
python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" sql --file "supabase/migrations/MI_SCRIPT.sql" --confirm-write --reload-schema

# Recargar únicamente schema cache de PostgREST (NOTIFY pgrst)
python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" pg-reload-schema
```

### 4. Sincronización de Archivos, Reinicios y Backups
```powershell
# Subir nginx/default.conf con copia .bak automática, validar nginx -t y recargar
python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" sync-file "infra/linveo/nginx/default.conf" "/opt/aipos-stack/nginx/default.conf" --reload-nginx

# Subir server.mjs y reconstruir + reiniciar aipos-cache-proxy
python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" sync-file "infra/linveo/cache-proxy/server.mjs" "/opt/aipos-stack/cache-proxy/server.mjs" --rebuild aipos-cache-proxy

# Reiniciar contenedor (críticos requieren --confirm; usar --recreate para cambios de compose/.env)
python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" restart aipos-cache-proxy
python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" restart aipos-pgbouncer --confirm

# Crear respaldo gzip en /opt/aipos-stack/backups/ y descargarlo vía SCP
python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" backup --download "backups/data/db"

# Diagnóstico Linux ad-hoc o consulta a la API de Dokploy (usa env DOKPLOY_API_TOKEN o --token)
python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" exec "df -h / && uptime"
python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" dokploy-api "/project.all"
```

---

## Referencias de Apoyo (Cargar Solo Cuando Se Necesite)

- **Topología, puertos, redes Docker, URLs y rutas de disco:** ver [references/server-topology.md](references/server-topology.md).
- **Runbooks ante caídas, 502/504, bloqueos SQL y contingencia Cloud:** ver [references/emergency-playbooks.md](references/emergency-playbooks.md).
- **Documentación completa y bóveda privada de credenciales (Obsidian):** `C:\Users\DELL\OneDrive\boveda Conocimientos\Conocimientos\01 - 🏢 dPana Soft\🖥️ 02 - Infraestructura y Servidores\☁️ Linveo VPS\Linveo.md`.
