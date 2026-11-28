---
name: obsidian-github-sync
description: Automatiza la sincronización bidireccional, respaldo en GitHub y Disaster Recovery integral del Segundo Cerebro de Obsidian y la configuración completa de Antigravity (.gemini). Use cuando el usuario pida respaldar obsidian, sincronizar con github, restaurar en otra máquina o automatizar la copia de seguridad.
---

# 🚀 Obsidian GitHub Sync & Antigravity Disaster Recovery Skill

Este skill automatiza y estandariza el flujo completo de sincronización, respaldo en la nube y recuperación ante desastres (Disaster Recovery) para el ecosistema de **Henry Campos / dPana Soft**:
1. **Segundo Cerebro en Obsidian:** Sincronización continua con el repositorio privado de GitHub (`segundo-cerebro-obsidian`).
2. **Entorno Antigravity:** Respaldo integral de memoria, conversaciones, SQLite DBs, skills globales (`.gemini/config/skills`), reglas maestras (`GEMINI.md`, `user_rules`), hooks y configuraciones MCP.
3. **Restauración en Nueva Máquina:** Procedimiento de 3 pasos para levantar todo el sistema desde cero sin perder contexto ni configuraciones.

---

## 📂 Rutas Clave del Ecosistema

- **Bóveda de Obsidian:** `C:\Users\DELL\OneDrive\boveda Conocimientos\Conocimientos`
- **Repositorio Remoto Privado:** `https://github.com/henryecamposs/segundo-cerebro-obsidian.git`
- **Configuración Antigravity:** `C:\Users\DELL\.gemini\config\` y `C:\Users\DELL\.gemini\GEMINI.md`
- **Memoria y Sesiones Antigravity:** `C:\Users\DELL\.gemini\antigravity\`
- **Scripts de Automatización:** `scripts/` dentro de este skill y `C:\Users\DELL\Documents\dPana Projects\scripts\`

---

## 🛠️ Comandos y Scripts Disponibles

### 1. Sincronización de Obsidian a GitHub (Push / Pull)
Ejecuta la sincronización inteligente:
- Excluye cachés de Obsidian (`.obsidian/cache`, `workspace.json`).
- Protege credenciales sin cifrar (forzando que solo se sincronicen `.mdenc` cifrados).
- Evita atascos por archivos binarios pesados (`*.zip`, `*.tar.gz`, `*.rar` > 50MB).
- Asegura soporte de rutas largas (`core.longpaths true`).

```powershell
powershell -ExecutionPolicy Bypass -File "C:\Users\DELL\.gemini\config\skills\obsidian-github-sync\scripts\sync-obsidian-vault.ps1"
```

### 2. Respaldo Integral de Configuración Antigravity
Genera un snapshot empaquetado de tu configuración de IA (`config/`, `skills/`, `rules/`, `GEMINI.md`, `hooks.json`, `mcp_config.json`):

```powershell
powershell -ExecutionPolicy Bypass -File "C:\Users\DELL\.gemini\config\skills\obsidian-github-sync\scripts\backup-antigravity.ps1"
```
*Guarda el paquete `.zip` fechado listo para subir o archivar.*

### 3. Restauración en una Nueva Laptop (Disaster Recovery)
Cuando se configura un equipo nuevo:
1. Clonar el repositorio:
   ```powershell
   git clone https://github.com/henryecamposs/segundo-cerebro-obsidian.git "C:\Users\<USUARIO>\OneDrive\boveda Conocimientos\Conocimientos"
   ```
2. Ejecutar el restaurador:
   ```powershell
   powershell -ExecutionPolicy Bypass -File "restore-antigravity.ps1 -BackupZip <ruta_al_zip>"
   ```

---

## 🔒 Guardrails de Seguridad
1. **Nunca commitear archivos crudos con contraseñas:** Los CSVs (`Contraseñas de Chrome.csv`) o dumps de claves se mantienen fuera del índice Git mediante `.gitignore`.
2. **Cifrado Meld Encrypt:** Toda credencial sensible viaja cifrada bajo el formato `.mdenc`.
3. **Binarios fuera de Git:** Backups pesados de imágenes de disco o zips de más de 50MB se excluyen del repo de texto plano para prevenir errores HTTP 500 / RPC failed.
