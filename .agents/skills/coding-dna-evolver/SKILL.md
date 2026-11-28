---
name: coding-dna-evolver
description: Motor global auto-evolutivo que detecta cómo programa el usuario (Henry Campos / dPana Soft), registra nuevas metodologías, librerías, arquitecturas y correcciones como instintos con puntaje de confianza (0.3-0.95), anota todo en el Segundo Cerebro de Obsidian y reescribe automáticamente las reglas globales de programación (~/.gemini/config/rules/coding-dna-evolved.md) cuando una nueva modalidad se mantiene y repite en 2 o más proyectos (deprecando las reglas reemplazadas). Usar cuando el usuario introduzca una nueva forma de programar, corrija un patrón arquitectónico o pida auditar/evolucionar sus reglas globales.
---

# 🧬 Coding DNA Evolver (`coding-dna-evolver`)

Evolución multi-proyecto inspirada en `continuous-learning-v2` (Everything Claude Code) + `project-dna-pattern-learner` de dPana Soft, optimizada nativamente para **Antigravity + Obsidian**.

## Ciclo de Vida de Auto-Evolución de Reglas

| Estado | Condición | Efecto en Reglas y Obsidian |
| :--- | :--- | :--- |
| **`observed`** (Observación) | Detectado en **1 proyecto** (`confianza 0.30–0.74`) | Se guarda en `~/.gemini/config/dna-memory/instincts.json` y se anota en Obsidian (`🔬 02 - Metodologias en Observacion (Instintos).md`). No reescribe reglas globales aún. |
| **`promoted_global`** (Consolidado) | Repetido/mantenido en **≥ 2 proyectos distintos** y `confianza ≥ 0.75` (o confirmación explícita) | **Reescribe automáticamente `~/.gemini/config/rules/coding-dna-evolved.md`** (incluido en `~/.gemini/GEMINI.md`), actualiza `🧬 01 - Perfil ADN de Programacion (Actual).md` y dispara `second-brain-obsidian-sync`. |
| **`deprecated`** (Reemplazado) | Una modalidad promovida declara `supersedes_id` sobre una regla no protegida | Retira la regla obsoleta de `coding-dna-evolved.md` y archiva el reemplazo con trazabilidad en `📜 03 - Historial de Evolucion y Reglas Reemplazadas.md`. |

> **Guardrail de Seguridad:** Las reglas con `protected: true` (SDD, secretos, timestamp en scripts, Edge Runtime, driver fiscal) nunca se eliminan ni sobrescriben automáticamente sin aprobación explícita del usuario.

## Comandos CLI (`scripts/dna-evolver.mjs`)

```powershell
# 1. Escanear todos los proyectos de dPana Projects y extraer señales reales de ADN
node "C:\Users\DELL\.gemini\config\skills\coding-dna-evolver\scripts\dna-evolver.mjs" --scan-all

# 2. Registrar una nueva modalidad o corrección observada en una sesión
node "C:\Users\DELL\.gemini\config\skills\coding-dna-evolver\scripts\dna-evolver.mjs" --observe --id "hono-edge-apis" --title "APIs ligeras con Hono en Workers" --domain backend-api --project "zise-hub" --rule "Usar Hono con validadores Zod en APIs Cloudflare Workers." --rationale "Menor cold start y tipado end-to-end"

# 3. Registrar un patrón que reemplaza una modalidad anterior (--supersedes)
node "C:\Users\DELL\.gemini\config\skills\coding-dna-evolver\scripts\dna-evolver.mjs" --observe --id "biome-linter" --title "Linter Biome" --domain testing-qa --project "AIPOS" --rule "Usar Biome en vez de ESLint" --supersedes "eslint-legacy"

# 4. Evaluar promociones (>= 2 proyectos), reescribir regla global y sincronizar Obsidian
node "C:\Users\DELL\.gemini\config\skills\coding-dna-evolver\scripts\dna-evolver.mjs" --evolve

# 5. Consultar tablero actual de instintos y reglas activas
node "C:\Users\DELL\.gemini\config\skills\coding-dna-evolver\scripts\dna-evolver.mjs" --status
```

## Protocolo para el Agente en Cada Sesión

1. **Detección Continua:** Si el usuario introduce o insiste en una nueva convención, librería, arquitectura o corrige el estilo del agente, invoca `--observe` con el nombre del proyecto actual.
2. **Promoción Automática:** Ejecuta `--evolve` al cerrar la fase de consolidación (SDD Fase 5). Si el patrón ya acumula ≥ 2 proyectos distintos, la regla global se reescribe automáticamente y queda documentada en Obsidian.
3. **Respeto a las Reglas Activas:** Antes de generar código nuevo, consulta las directivas consolidadas en `C:\Users\DELL\.gemini\config\rules\coding-dna-evolved.md`.
