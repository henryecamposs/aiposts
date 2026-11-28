---
title: 📜 Historial de Cambios y Registro de Decisiones
project: AIPosts
tags: [changelog, adr, historial, decisiones]
type: changelog
---

# 📜 Historial de Cambios y Registro de Decisiones (ADR)

## 📌 Registro de Decisiones Arquitectónicas (.brain/history/decision_log.md)
# Registro de Decisiones Arquitectónicas (ADR) — AIPosts

## ADR-001 — Arquitectura Monorepo Preparada para Expo y Linveo VPS (`2026-11-28 07:55:00-04:00`)
- **Decisión:** Adoptar monorepo modular (`packages/core` agnóstico al DOM + `apps/web` en React 19 + Vite + espacios reservados `apps/mobile` y `apps/server`) arrancando como SPA sobre Supabase con adaptadores intercambiables hacia PostgREST + GoTrue + Garage S3 en Linveo VPS.
- **Motivo:** Permite desplegar rápido en Fase 1, migrar a VPS Linveo sin refactorizar la UI y enchufar una app Expo React Native reutilizando >80% del código sin mover carpetas.

## ADR-002 — Modelo Multi-Workspace Multi-Tenant con RBAC (`2026-11-28 07:55:00-04:00`)
- **Decisión:** Cada usuario puede crear y administrar 1 o más Workspaces aislados mediante RLS por `workspace_id`, con miembros invitados y roles (`owner`, `admin`, `agent`, `editor`) y múltiples canales sociales por Workspace.
- **Motivo:** Paridad real con ManyChat y operación limpia de múltiples marcas/clientes bajo un mismo login seguro.

## ADR-003 — Dual Theme Smoke (Light Smoke + Dark Smoke) con Paleta Lila / Lila Suave / Lime (`2026-11-28 07:55:00-04:00`)
- **Decisión:** Implementar Dual Theme desde el día 1 usando **Light Smoke** (`#F2F3F7`) como predeterminado (inspirado en la limpieza de `aipossuite.com`) y toggle instantáneo a **Dark Smoke** (`#14151C`), gobernado 100% por tokens semánticos CSS/Tailwind v4 (`--primary` Lila, `--secondary` Lila Suave, `--accent` Lime).
- **Motivo:** Máxima claridad operativa de día, confort visual nocturno y cero "AI Slop".

## ADR-004 — Flow Builder Híbrido Inteligente + Simulador DM (`2026-11-28 07:55:00-04:00`)
- **Decisión:** Canvas interactivo `@xyflow/react` en Desktop y Card-Flow Stepper vertical táctil en Móvil `/m` compartiendo exactamente el mismo grafo JSON, más un Simulador DM en vivo y contratos para Instagram, Facebook Messenger, WhatsApp Cloud API y TikTok.
- **Motivo:** Evita la fricción de editar grafos complejos en teléfonos sin sacrificar potencia en escritorio.

## ADR-005 — Proveedores IA, Render `/brag` y Colas Desacoplados (`2026-11-28 07:55:00-04:00`)
- **Decisión:** Encapsular IA (`AiProvider`), Reels `/brag` (`RenderProvider`) y Colas `1m / 5m / 5h` (`QueueProvider`) detrás de interfaces compartidas con implementaciones Mock, Supabase (Edge Functions/`pg_cron`) y Linveo VPS (Node/Redis/HyperFrames).

## ADR-006 — Shell Dual Desktop `/` + Móvil `/m` y Switch `.env` (`2026-11-28 07:55:00-04:00`)
- **Decisión:** Sidebar colapsable + Topbar en Desktop y Bottom Navigation Bar de 5 módulos (`Home`, `Flujos`, `Inbox`, `Studio AI`, `Colas`) + Bottom Drawer (`≡`) en Móvil `/m`, sincronizados con `hooks/responsive/`. Fuente de datos gobernada por `VITE_DATA_SOURCE` en `.env` con badge/toggle opcional cuando `VITE_ALLOW_DATA_SWITCH=true`.

## ADR-007 — Registro en Segundo Cerebro Obsidian como `205 - 🚀 AIPosts` (`2026-11-28 07:55:00-04:00`)
- **Decisión:** Numerar el proyecto dentro de la familia dPana Soft (`200–299`) con código `205 - 🚀 AIPosts`, junto a `200 - 📢 dpana-marketing`.


---

## 📄 CHANGELOG.md Completo
# Changelog — AIPosts

Todos los cambios notables del proyecto **AIPosts** se registran aquí siguiendo *Keep a Changelog* (estrictamente incremental).

## [Unreleased]

### Added
- **2026-11-28 (`08:46-04:00`):** Implementación MVP v1.0 en monorepo (`packages/core` agnóstico al DOM + `apps/web` React 19 + Vite + Tailwind v4) con Design System Dual Smoke (`light-smoke` / `dark-smoke`), `<AIPostsLogo />` oficial, hooks responsivos (`useViewport`, `useBreakpoint`, `useResponsiveMode`), Shell Dual (`/` + `/m` con Bottom Drawer), adaptador `Mock ↔ Supabase` por `.env`, migración SQL+RLS y los 9 módulos funcionales en lenguaje simple sin jerga técnica ni etiquetas `/brag`.
- **2026-11-28 (`08:25-04:00`):** Creación y aprobación del sistema oficial de marca (`brand/*.svg` y `brand/*.png` — isotipo geométrico limpio en "A" y logotipo horizontal CamelCase `AIPosts`).
- **2026-11-28 (`07:55-04:00`):** Inicialización del proyecto `AIPosts` (`205 - 🚀 AIPosts` en Obsidian) mediante `project-init` y `skill-intelligence-router` (importación de skills de diseño `impeccable`, React 19/Vite, Supabase, Linveo VPS, `brag`, `hyperframes` y `mobile-developer`).
- **2026-11-28 (`07:55-04:00`):** Creación de la especificación técnica maestra `specs/aiposts-core-platform.spec.md`, documentos de diseño `PRODUCT.md` y `DESIGN.md`, memoria `.brain/` y prototipos visuales de alta fidelidad (Web Desktop + Web Móvil `/m` en Light Smoke y Dark Smoke).


---
## 🤖 Análisis de la IA: Evolución del Sistema
* **Trazabilidad Arquitectónica**: Las decisiones registradas (ADRs) demuestran una resolución efectiva de problemas de layout y modularización de componentes.
* **Control de Versiones**: El seguimiento con Keep a Changelog asegura transparencia en los despliegues.

---
## 🔗 Referencias Relacionadas
[[000 - 🚀 AIPosts - Visión General|🚀 Visión General]]
