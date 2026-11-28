---
name: project-init
description: Inicializador interactivo y Arquitecto Senior de proyectos. Al decir 'comencemos un proyecto', ejecuta el cuestionario de inicio (nombre, stack, estilo visual, base de datos, skills y cerebro), audita la frescura de skills comunitarios (> 7 días) para sugerir reemplazos modernos en GitHub/skills.sh, protege los skills propios de Henry Campos, genera el .spec.md inicial y sincroniza la arquitectura con .brain/ y Obsidian.
---

# 🚀 Inicializador Global y Arquitecto Senior (`project-init`)

Este skill es el **punto de entrada interactivo y orquestador** para cualquier nuevo desarrollo en el ecosistema de **Henry Campos / dPana Soft**. Se activa automáticamente cuando el usuario dice:
> *"Comencemos un proyecto"*, *"Inicia un nuevo proyecto"*, *"Quiero crear una aplicación"*, o similares.

---

## 🧭 Flujo Maestro de Inicio de Proyecto (Paso a Paso)

```mermaid
flowchart TD
    A["Usuario: 'Comencemos un proyecto'"] --> B["Paso 0: Auditoría de Frescura de Skills\n(¿Hay comunitarios con > 7 días sin auditar?)"]
    B --> C["Pregunta al Usuario:\n¿Desea consultar skills populares en GitHub?"]
    C -->|Sí| D["Búsqueda selectiva en GitHub / skills.sh\n(Actualización de catálogo)"]
    C -->|No / Ya al día| E["Paso 1: Cuestionario Interactivo de Inicio\n(Nombre, Stack, UI, DB, Cerebro)"]
    D --> E
    E --> F["Paso 2: Generación del .spec.md Inicial\n(Contratos, APIs, Componentes)"]
    F --> G["Paso 3: Scaffolding y Bootstrapping\n(project-brain, skills locales, oxlint)"]
    G --> H["Paso 4: Sincronización Segundo Cerebro\n(Nota numerada 000-1000 en Obsidian)"]
```

---

## 🔍 Paso 0: Auditoría Previa de Skills (Ahorro de Cuota & Skills Propios)

Antes de escribir una sola línea de código o generar el spec:
1. **Diferenciación Estricta:**
   - **Skills Propios de Henry Campos (Protegidos):** `coding-dna-evolver`, `project-brain`, `project-init`, `obsidian-docs`, `obsidian-github-sync`, `deploy`, `qa-revisor`, `dev-node`, `dev-react`, `skill-intelligence-router`, `linveo-vps-ops`, etc. **Nunca se sobreescriben ni se reemplazan por la comunidad.**
   - **Skills Comunitarios:** Se verifica su antigüedad mediante:
     ```bash
     node C:\Users\DELL\.gemini\config\skills\skill-intelligence-router\scripts\skill-rag-engine.mjs --audit-freshness
     ```
2. **Regla de 7 Días (Ahorro de Créditos):**
   - Si la última auditoría fue hace **menos de 7 días**, se omite la consulta externa para ahorrar llamadas y tokens.
   - Si tiene **más de 7 días**, el agente le pregunta al usuario:
     > *"¿Deseas que consulte en internet/GitHub si existen versiones más populares o modernas de tus skills de desarrollo comunitario antes de comenzar?"*
   - Si el usuario acepta, se busca en GitHub / `skills.sh` con `find-skills` para sustituir herramientas obsoletas y se marca la auditoría como realizada (`--mark-audited`).

---

## 📋 Paso 1: Cuestionario Interactivo de Onboarding (Entrevista de Inicio)

El agente debe plantear de forma conversacional y estructurada las **6 Preguntas Fundamentales** para alimentar la especificación:

1. **🏷️ Nombre y Propósito:**
   - Nombre de la app/servicio.
   - ¿Cuál es el problema central que resuelve y quién es el usuario objetivo?
2. **🎨 Estilo Visual y Experiencia (UI/UX):**
   - ¿Qué estética buscas? (Dark Theme elegante, Glassmorphism, Brutalista, Minimalista, SaaS Moderno).
   - *Nota:* Siempre se aplica `frontend-design` (impeccable) + `tailwind-css-patterns` (tokens semánticos, cero "AI Slop").
3. **⚙️ Stack Tecnológico (Frontend / Backend):**
   - **Frontend:** React + Vite, SPA, móvil (Expo Router), o Next.js.
   - **⚠️ NOTA CRÍTICA SOBRE EDGE RUNTIME:** El requisito de `export const runtime = 'edge';` aplica **ÚNICAMENTE** si el proyecto se construye en **Next.js**. Si es React + Vite, Node.js puro, Express o Fastify, **NO se fuerza Edge Runtime**.
   - **Backend:** Express, Node.js modular, Cloudflare Workers, o Serverless.
4. **🗄️ Base de Datos y Persistencia:**
   - Supabase PostgreSQL, SQLite local (Drizzle/Expo), PostgreSQL puro o Redis.
   - Políticas RLS y aislamiento por compañía (`company_id`).
5. **🧠 Cerebro de la Aplicación y Memoria (`.brain/`):**
   - Módulos iniciales a modelar en `architecture.md` y tareas clave en `roadmap.md`.
6. **📄 Documentación y Sincronización:**
   - Asignación del número de proyecto en Obsidian (`02 - 🚀 Proyectos/<Num> - <Emoji> <Proyecto>`).
   - Generación de `.obsidian-sync.json`.

---

## 📝 Paso 2: Generación del `.spec.md` Inicial

Con las respuestas aprobadas, se crea:
📁 `<proyecto>/specs/<nombre-feature-o-modulo>.spec.md`

El spec contendrá:
- Reglas de negocio.
- Contratos de tipos TypeScript / Esquemas Zod.
- Endpoints de comunicación o RPCs.
- Componentes UI (con estados vacío, carga y error).

---

## 🛠️ Paso 3 & 4: Bootstrapping y Sincronización Silenciosa

1. Se crea la carpeta `<proyecto>/.brain/`.
2. Se inyectan los skills esenciales en `<proyecto>/.agents/skills/`.
3. Se crea el archivo `.obsidian-sync.json` en la raíz.
4. Se ejecuta `obsidian-docs` para crear la nota espejo en la bóveda de Obsidian y registrar el proyecto en el Segundo Cerebro.
