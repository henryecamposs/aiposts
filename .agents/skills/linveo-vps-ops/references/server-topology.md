# Topología y Mapa de Servicios — Linveo VPS (dPana / AIPOS)

> Las credenciales en texto plano no se almacenan aquí ni en código. Consúltalas en la bóveda privada de Obsidian (`01 - 🏢 dPana Soft/🖥️ 02 - Infraestructura y Servidores/☁️ Linveo VPS/03 - Rutas, Usuarios, Puertos y Credenciales.md`) o directamente en `/opt/aipos-stack/.env` en el servidor.

---

## 1. Ficha del Host
- **Host / IP:** `50.114.206.105` · Node Linveo `KVMOH05` (Ohio, US East) · Hostname `dpana.com.ve`
- **Hardware:** `6 vCores` Intel Xeon Gold 6140 (`2.30GHz`) · `16 GB RAM` (`15 GiB` OS) + `1 GiB Swap` · `100 GB NVMe` · Enlace `10 Gbps`
- **SO / Runtime:** Ubuntu `24.04.5 LTS` · Kernel `6.8.0-139-generic` · Docker `29.10.0` · Dokploy `v0.31.4`
- **Stack Directory:** `/opt/aipos-stack/` (`docker-compose.yml`, `.env`, `nginx/`, `cache-proxy/`, `garage/`, `backups/`, `init/`)
- **Traefik Dynamic Config:** `/etc/dokploy/traefik/dynamic/aipos-linveo-unified.yml` y `dokploy.yml`

---

## 2. Subdominios Públicos (Cloudflare DNS Only -> Traefik HTTPS `:443`)

| Subdominio | Respaldo `.sslip.io` | Contenedor Destino | Puerto Interno |
| :--- | :--- | :--- | :--- |
| `https://api-aipos.dpana.com.ve` | `aipos-api.50-114-206-105.sslip.io` | `aipos-gateway` | `8080` |
| `https://server.dpana.com.ve` | *(IP directo `:3000`)* | `dokploy` | `3000` |
| `https://logs-aipos.dpana.com.ve` | `aipos-logs.50-114-206-105.sslip.io` | `aipos-logs-ui` | `8080` |
| `https://redis-aipos.dpana.com.ve` | `aipos-redis.50-114-206-105.sslip.io` | `aipos-redis-ui` | `8081` |
| `https://db-aipos.dpana.com.ve` | `aipos-db.50-114-206-105.sslip.io` | `aipos-db-ui` | `8080` |
| `https://swagger-aipos.dpana.com.ve` | `aipos-swagger.50-114-206-105.sslip.io` | `aipos-swagger-ui` | `8080` |
| `https://storage-aipos.dpana.com.ve` | `aipos-storage.50-114-206-105.sslip.io` | `aipos-garage-ui` | `3909` |
| `https://s3-aipos.dpana.com.ve` | `aipos-s3.50-114-206-105.sslip.io` | `aipos-garage` | `3900` |

---

## 3. Contenedores Activos (17) y Puertos

- **Base de Datos & Pooling:**
  - `aipos-postgres` (`postgres:17-alpine`, `:5432`) — BD primaria (`shared_buffers=4GB`, `effective_cache_size=10GB`, `max_connections=200`).
  - `aipos-pgbouncer` (`edoburu/pgbouncer:latest`, `:6432->5432`) — Transaction pooling (1,000 clientes).
- **API, Caché & Auth:**
  - `aipos-postgrest` (`postgrest/postgrest:v12.2.3`, `:3000` interno) — API REST/RPC sobre esquemas `public,storage`.
  - `aipos-cache-proxy` (`Node 22`, `:3005` interno) — Cache-First multi-tenant Redis + `LISTEN aipos_cache_invalidation` + `/stats` + `/_health`.
  - `aipos-redis` (`redis:7.4-alpine`, `:6379`) — Caché en RAM (`2gb`, `allkeys-lru`, AOF).
  - `aipos-auth` (`supabase/gotrue:v2.158.1`, `:9999` interno) — GoTrue Auth (`/auth/v1/`).
  - `aipos-gateway` (`nginx:1.27-alpine`, `:8080`) — CORS multi-origen, logs JSON en stdout, `/health`, `/stats`, `/rest/v1/`, `/auth/v1/`, `/storage/v1/` (con fallback a Supabase Cloud).
- **Almacenamiento S3:**
  - `aipos-garage` (`dxflrs/garage:v1.0.1`, `:3900/:3901/:3902/:3903`) — Buckets `aipos-storage`, `images`, `kiosk-assets`.
  - `aipos-storage-api` (`supabase/storage-api:v1.11.13`, `:5000` interno).
- **Observabilidad y Paneles:**
  - `aipos-logs-ui` (`amir20/dozzle:latest`), `aipos-redis-ui`, `aipos-db-ui`, `aipos-swagger-ui`, `aipos-garage-ui`.
- **Plataforma:** `dokploy` (`:3000`), `dokploy-traefik` (`:80/:443`), `dokploy-postgres`.

---

## 4. Rutas del Gateway (`api-aipos.dpana.com.ve`)

- `GET /health` -> Estado del Gateway (sonda del Switcheador AIPOS).
- `GET /stats` -> Métricas JSON del proxy de caché (`hit_ratio_percent`, latencias, invalidaciones, actividad por `company_id`).
- `/rest/v1/*` -> `aipos-cache-proxy:3005` -> Redis (`HIT`) / PostgREST (`MISS`). Soporta cabeceras `x-company-id` y `x-aipos-bypass-cache: 1`.
- `/auth/v1/*` -> `aipos-auth:9999`.
- `/storage/v1/*` -> `aipos-storage-api:5000` (con fallback `@supabase_storage_fallback` en `400/404/500`).
- `/realtime/v1/*` -> Respuesta estática amigable para clientes WebSocket en modo `VPS_UNIFIED`.
