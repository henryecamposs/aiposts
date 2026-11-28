---
name: second-brain-obsidian-sync
description: Sincronizador automático global del Segundo Cerebro de Antigravity en Obsidian. Copia y clasifica todos los skills (personalizados globales/proyecto, comunes/expertos Claude, utilitarios, marketing y pack 3D), reglas globales y por proyecto, workflows y catálogo de proyectos hacia "03 - 🤖 Antigravity & IA/" en Obsidian. Usar SIEMPRE que se cree, instale o modifique un skill, se actualicen reglas globales o de proyecto, o el usuario pida actualizar su Segundo Cerebro.
---

# 🧠 Second Brain Obsidian Sync (`second-brain-obsidian-sync`)

Mantiene sincronizada en tiempo real la copia viva de todo tu entorno de ingeniería **Antigravity** dentro de tu bóveda de Obsidian (`C:\Users\DELL\OneDrive\boveda Conocimientos\Conocimientos\03 - 🤖 Antigravity & IA\`).

## Qué sincroniza automáticamente

1. **Reglas Globales y por Proyecto (`📜 02 - Reglas Globales y por Proyecto/`):**
   - Globales: `~/.gemini/GEMINI.md`, `~/.gemini/config/rules/coding-dna-evolved.md`, `~/.gemini/config/rules/claude-expert-references/**`, `~/.agents/AGENTS.md`, `~/.agents/rules/*.md`, `~/.claude/CLAUDE.md`.
   - Por proyecto: escanea todos los repos en `C:\Users\DELL\Documents\dPana Projects\` y respalda sus `.agents/rules/*.md`, `AGENTS.md`, `GEMINI.md` y `CLAUDE.md`.
2. **Skills Clasificados con Copia Íntegra:**
   - `🛠️ 03 - Skills Personalizados/` → Globales dPana + Exclusivos de Proyecto (`aipos-*`, `git-master-sync`, `report-generator`, etc.).
   - `🌐 04 - Skills Comunes y Expertos/` → Expertos Claude adaptados a Antigravity (`superpowers`, `everything-claude-code`, `obsidian-skills`) + Desarrollo Fullstack/UI.
   - `🧰 05 - Skills Utilitarios y Herramientas/` → Herramientas/Docs + Marketing + Pack 3D Blender.
3. **Workflows y Hooks (`🔄 06 - Workflows y Automatizaciones/`):**
   - Copia de `~/.gemini/config/workflows/`, `~/.agents/workflows/` y resumen de `~/.gemini/config/hooks.json`.
4. **Índices MOC Conectados:**
   - Regenera todos los mapas de contenido (`🗺️ 00 - Hub Antigravity...`, `🗺️ 00 - Catalogo...`, `🗺️ 00 - Indice de Reglas...`) con `[[wikilinks]]` válidos y conteos reales.

## Ejecución CLI

```powershell
# Sincronización completa e idempotente del Segundo Cerebro
node "C:\Users\DELL\.gemini\config\skills\second-brain-obsidian-sync\scripts\sync-second-brain.mjs"

# Modo rápido (solo sincroniza si detecta cambios de mtime/hash en skills o reglas)
node "C:\Users\DELL\.gemini\config\skills\second-brain-obsidian-sync\scripts\sync-second-brain.mjs" --if-changed
```

## Protocolo de Uso para el Agente

1. Tras crear o instalar cualquier skill nuevo (`skill-creator`, `find-skills`, GitHub) o modificar cualquier archivo de reglas (`GEMINI.md`, `coding-dna-evolved.md`, `.agents/rules/*.md`), ejecutar el comando de sincronización.
2. Verificar que la salida confirme `0` errores y reporte los conteos actualizados.
3. No almacenar nunca credenciales en texto plano ni copiar `node_modules/` o binarios pesados al espejo de Obsidian.
