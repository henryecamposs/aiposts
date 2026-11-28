---
title: 📝 Notas Personales y Tareas
project: AIPosts
tags: [notas, roadmap, tareas, pendientes]
type: notas-personales
---

# 📝 Observaciones del Programador y Roadmap

## 📌 Notas del Programador (.brain/tasks/personal_notes.md)
Observaciones del programador y deudas técnicas.

## 📌 Roadmap y Deuda Técnica (.brain/tasks/roadmap.md)
# Roadmap de Ejecución — AIPosts

- [x] **Fase 0:** Inicialización de workspace `AIPosts`, importación de skills (`project-init` + `skill-intelligence-router` + `brag` + `mobile-developer`), memoria `.brain/` y configuración `.obsidian-sync.json` (`205 - 🚀 AIPosts`).
- [x] **Fase 1:** Entrevista `/grill-me`, generación de prototipos visuales (Desktop + Móvil `/m` en Light & Dark Smoke) y redacción de `specs/aiposts-core-platform.spec.md`.
- [x] **Compuerta de Aprobación:** Logotipo oficial y especificación maestra aprobados por Henry Campos.
- [x] **Fase 2 — Core & Infraestructura:** Scaffolding monorepo (`packages/core` + `apps/web`), Design System Dual Smoke, hooks responsivos, layout de seguridad RBAC, migración SQL Supabase + RLS (`20261128083800_aiposts_core_schema_rls.sql`) y MockData switch `.env`.
- [x] **Fase 3 — Módulos Funcionales MVP (Modo Mock 100% + Supabase Ready, lenguaje simple sin jerga):**
  - [x] Inicio (Dashboard Ejecutivo & Switcher de Negocios).
  - [x] Respuestas Automáticas Híbridas (`@xyflow/react` Desktop + Stepper táctil `/m`) + Simulador de Chat en vivo.
  - [x] Mensajes Omnicanal con botón "Responder yo" + Clientes (`TanStack Table`).
  - [x] Crear Publicación & Videos Cortos (sin `/brag`, vista previa en vivo, escenas y portada).
  - [x] Publicaciones Programadas (`Urgentes / En minutos / Programados / Borradores / Publicados`) & Tus Redes.
- [x] **Fase 4 — QA Autónomo (`@Revisor`):** `oxlint` (0 errores), `tsc --noEmit` (0 errores), `vite build` limpio, Vitest (`4/4`) y auditorías cero `/brag` y cero DOM en `packages/core`.
- [ ] **Fase 5 — Producción & Migración Linveo / Expo:** Despliegue Supabase Fase 1, consolidación de `apps/server` para Linveo VPS (PostgREST + Garage S3 + Redis + Workers HyperFrames) y habilitación de `apps/mobile` en Expo React Native.


---
## 🤖 Análisis de la IA: Plan de Acción Sugerido
1. **Prioridad 1**: Consolidar la sincronización en tiempo real de la billetera con Supabase Realtime.
2. **Prioridad 2**: Expandir las pruebas automatizadas QA para los endpoints de transacciones financieras.

---
## 🔗 Referencias Relacionadas
[[000 - 🚀 AIPosts - Visión General|🚀 Visión General]]
