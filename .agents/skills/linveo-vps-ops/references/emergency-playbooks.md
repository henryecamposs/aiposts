# Protocolos de Emergencia — Linveo VPS

Mapeo directo entre síntomas en producción y comandos de `linveo_ops.py`.

---

## 1. Diagnóstico Inicial Obligatorio
```powershell
python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" health
python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" containers --stats
```

---

## 2. HTTP 502 / 503 / 504 o Gateway Caído
1. Revisar últimos logs de la cadena:
   ```powershell
   python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" logs aipos-gateway --tail 60
   python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" logs aipos-cache-proxy --tail 60
   python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" logs aipos-postgrest --tail 60
   ```
2. Validar Nginx y reiniciar en orden si es necesario:
   ```powershell
   python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" nginx-reload
   python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" restart aipos-postgrest
   python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" restart aipos-cache-proxy
   python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" restart aipos-gateway
   ```
3. **Contingencia inmediata (< 15s) para mantener ventas activas:** indicar al usuario abrir el Switcheador en AIPOS -> seleccionar **Supabase Cloud (Web)** (`CLOUD_SUPABASE`) -> **Guardar y Aplicar Modo**.

---

## 3. Caché Redis Desincronizada o Datos Viejos
1. Inspeccionar métricas y llaves:
   ```powershell
   python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" cache-stats
   python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" cache-flush
   ```
2. Limpiar solo la empresa afectada (o global tras confirmar):
   ```powershell
   python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" cache-flush --company <UUID>
   python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" cache-flush --all --confirm
   ```

---

## 4. Error `PGRST202` / Schema Cache Desactualizado / Bloqueos SQL
1. Recargar schema de PostgREST:
   ```powershell
   python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" pg-reload-schema
   ```
2. Detectar consultas colgadas en PostgreSQL:
   ```powershell
   python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" sql --query "SELECT pid, now()-query_start AS duration, state, wait_event_type, left(query,120) FROM pg_stat_activity WHERE state<>'idle' ORDER BY duration DESC;"
   ```
3. Terminar un PID bloqueante (requiere confirmación explícita):
   ```powershell
   python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" sql --query "SELECT pg_terminate_backend(<PID>);" --confirm-write
   ```

---

## 5. Disco Lleno o Presión de RAM
- Verificar espacio: `linveo_ops.py exec "df -h / && docker system df"`
- Limpieza segura de imágenes/caché de build: `linveo_ops.py exec "docker image prune -f && docker builder prune -f"`
- **PROHIBIDO** ejecutar `docker volume prune` o `docker system prune --volumes`.

---

## 6. Backup de Emergencia
```powershell
python "C:\Users\DELL\.gemini\config\skills\linveo-vps-ops\scripts\linveo_ops.py" backup --download "backups\data\db"
```
