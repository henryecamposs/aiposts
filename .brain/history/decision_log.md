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

## ADR-008 — Meta Tech Provider Multi-Tenant + Conexión 1-Clic con Sesión Abierta y Enlace Mágico (`2026-11-28 09:46:00-04:00`)
- **Decisión:** Operar todas las empresas clientes desde **1 sola App Maestra de Meta (Tech Provider)** utilizando los 3 mecanismos oficiales sin fricción de 2026: (1) **Instagram API with Instagram Login** (sin exigir Página de Facebook), (2) **WhatsApp Embedded Signup + Coexistencia** (conserva WhatsApp Business en el celular del dueño con pausa automática del bot al detectar `smb_message_echoes`), y (3) **Facebook Login for Business (`config_id`)** con System User Tokens. Adicionalmente, envolver los 3 flujos en un **Enlace Mágico + QR** (`/connect/:token`) que el vendedor envía por WhatsApp para aprovechar directamente la sesión ya abierta en el teléfono/PC del comerciante. Prohibido usar librerías de scraping/sesión no oficial en producción por riesgo de baneo.
- **Motivo:** Elimina el 90% de la fricción histórica de ManyChat/BotBuilders sin sacrificar seguridad ni arriesgar las cuentas comerciales de los clientes. Spec en `specs/meta-one-click-onboarding.spec.md`.
