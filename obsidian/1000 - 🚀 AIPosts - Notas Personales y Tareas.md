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
- [x] **Fase 4 — QA Autónomo (`@Revisor`):** `oxlint` (0 errores), `tsc --noEmit` (0 errores), `vite build` limpio, Vitest (`13/13`) y auditorías cero `/brag` y cero DOM en `packages/core`.
- [x] **Fase 5 — Bots Engine v2.1 (ManyChat Pro) + Tienda Local/API + CRM Analítico + Widget Web + Microservicio Linveo VPS:**
  - [x] Especificación `specs/manychat-bots-ecommerce-engine.spec.md` aprobada.
  - [x] `BotGraphEngine` determinista + `ChannelCatalogAdapter` (Instagram vs WhatsApp vs Facebook vs Web) + `api_request` con array tipado en orden (`image`, `text`, `number`, `url`, `rating`) + `ai_reply` con `systemInstruction` y memoria conversacional.
  - [x] Módulo `Bots` con 10 disparadores (raíz obligatoria), 12 tipos de nodos, auto-organizador de lienzo, 8 plantillas 1-clic, variables pre-guardadas y simulador multi-red en vivo.
  - [x] Módulo `Tienda` (creación manual + importación API, `sucursal.stock`, `imagen`, `categoria`, `valoracion`, `posicion`, pedidos de carrito, sucursales y métodos de pago).
  - [x] CRM Analítico en `Clientes` (categorías, bloqueo, observaciones, `purchasedProducts[]` y KPIs de conversión/LTV).
  - [x] Widget Web Embebible (`WebWidgetConfigurator.tsx` + `public/widget.js` Shadow DOM).
  - [x] Tema `dark-smoke` por defecto + balance `light-smoke` (45% Primary / 50% Secondary) + migración SQL/RLS `20261129073430_bots_ecommerce_crm_auth_schema.sql` + `apps/server` Dockerizado para Linveo VPS.
  - [x] Unificación de navegación en `Posts Studio` (Crear + Videos + Programados en sub-pestañas).
  - [x] Renderizado determínico `@xyflow/react` con `useNodesState`, modal de configuración instantáneo al arrastrar/clic y botón `⚙️` en cada nodo.
  - [x] Pulido visual: eliminación de doble scroll en modal, paleta de nodos completa hasta el fondo del lienzo y acciones de Ver/Editar/Eliminar en variables personalizadas y Ver en globales.
  - [x] Despliegue v2.1 a producción con sincronización completa a Obsidian y GitHub `origin main`.


---
## 🤖 Análisis de la IA: Plan de Acción Sugerido
1. **Prioridad 1**: Consolidar la sincronización en tiempo real de la billetera con Supabase Realtime.
2. **Prioridad 2**: Expandir las pruebas automatizadas QA para los endpoints de transacciones financieras.

---
## 🔗 Referencias Relacionadas
[[000 - 🚀 AIPosts - Visión General|🚀 Visión General]]
