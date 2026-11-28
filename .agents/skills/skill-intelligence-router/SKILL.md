---
name: skill-intelligence-router
description: Motor RAG inteligente y enrutador de skills de Antigravity. Analiza la huella del proyecto y las peticiones del usuario para recomendar e importar skills locales, globales o buscar nuevos en internet con find-skills (npx skills find). Mantiene un índice incremental O(1) de todos los skills disponibles en la máquina.
---

# 🧭 Skill Intelligence Router

Skill maestro para la gestión, auditoría e indexación inteligente de la librería de skills de Antigravity.
Permite descubrir al instante qué skill resuelve una necesidad técnica concreta, optimizando el rendimiento del agente y evitando la redundancia o el re-escaneo pesado de archivos.

---

## ⚡ Capacidades Principales

1. **Índice RAG Incremental por Rutas (Delta O(1)):**
   - Rastrea simultáneamente las 4 rutas de skills del entorno:
     - Global Config: `C:\Users\DELL\.gemini\config\skills`
     - Global Agents: `C:\Users\DELL\.agents\skills`
     - Built-in Antigravity: `C:\Users\DELL\.gemini\antigravity\builtin\skills`
     - Local Workspace: `<workspace>/.agents/skills`
   - Solo lee y analiza el archivo `SKILL.md` de rutas nuevas o modificadas. Si la ruta ya está en el índice y no ha cambiado su `mtimeMs`, el costo de procesamiento es prácticamente cero (`0ms`).

2. **Diagnóstico y Enrutamiento por Petición en 3 Niveles:**
   - **Nivel 1 (Locales Activos):** Indica cuáles de los skills ya presentes en el proyecto resuelven de inmediato el requerimiento.
   - **Nivel 2 (Globales Disponibles para Importar):** Detecta qué skills globales en la máquina resuelven el problema y aún no están en el proyecto local.
   - **Nivel 3 (Búsqueda Externa con `find-skills`):** Identifica qué paquetes probados de la comunidad en `skills.sh` o GitHub pueden complementar o potenciar la app mediante `npx skills find <query>`.

3. **Importación y Promoción Rápida:**
   - Permite importar skills globales al workspace local (`node scripts/skill-rag-engine.mjs --import <nombre>`).
   - Permite promover skills locales exclusivos para que estén disponibles globalmente en cualquier proyecto (`--promote <nombre>`).

---

## 🛠️ Comandos CLI Disponibles

Desde la carpeta del skill:

```bash
# 1. Sincronizar y actualizar el índice RAG incremental
node scripts/skill-rag-engine.mjs --sync

# 2. Analizar una petición concreta contra el proyecto y la base de skills
node scripts/skill-rag-engine.mjs --analyze "mejorar apariencia del sitio, mejorar el rag del proyecto, crear componentes eficientes"

# 3. Importar skills globales al proyecto actual
node scripts/skill-rag-engine.mjs --import html-to-pdf-exporter,nodejs-all-in-one-packager

# 4. Promover skills locales a la bóveda global
node scripts/skill-rag-engine.mjs --promote aipos-feature-scaffolder,aipos-rag-knowledge-syncer
```

---

## 🌐 Integración con `find-skills` (Búsqueda en Internet)

Cuando se detecta una oportunidad de mejora fuera de la máquina local, el agente recurre al skill global `find-skills`:

```bash
# Buscar skills en el catálogo abierto (skills.sh)
npx skills find "design system"
npx skills find "react performance"
npx skills find "rag"

# Instalar skills globales probados (-g para global, -y para confirmación)
npx skills add vercel-labs/agent-skills@vercel-react-best-practices -g -y
npx skills add pbakaus/impeccable@impeccable -g -y
npx skills add nextlevelbuilder/ui-ux-pro-max-skill@ui-ux-pro-max -g -y
```
