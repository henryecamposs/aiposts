---
title: 🏛️ Stack Tecnológico y Arquitectura
project: AIPosts
tags: [stack, arquitectura, estructura, src]
type: arquitectura
---

# 🏛️ Stack Tecnológico y Arquitectura

## 📌 Resumen de Arquitectura (.brain/knowledge/architecture.md)
# Arquitectura Maestra — AIPosts (`205 - 🚀 AIPosts`)

> **Fecha y hora:** `2026-11-28 07:55:00-04:00`  
> **Autor:** Henry Campos (dPana Soft) & Antigravity SDD Lead  
> **Estado:** Fase 1 (Especificación & Prototipado — Pendiente de aprobación)

## 1. Topología Monorepo (React Native Ready + Linveo VPS Ready)
```text
AIPosts/
├── packages/
│   └── core/                 # 100% agnóstico al DOM (listo para apps/web y apps/mobile Expo)
│       ├── types/            # Contratos TypeScript compartidos
│       ├── schemas/          # Validaciones Zod (RHF + API + DB)
│       ├── security/         # Layout de seguridad, RBAC, permisos, token vault contracts
│       ├── services/         # Repositorios + Switch Adapter (mock | supabase | linveo)
│       ├── stores/           # Zustand (estado cliente global)
│       ├── hooks/            # Hooks de dominio + TanStack Query (sin window/document)
│       ├── data/             # Catálogos, presets y mocks/ realistas completos
│       └── lib/              # Utilidades puras, disciplina horaria UTC-4 (America/Caracas)
├── apps/
│   ├── web/                  # Frontend SPA React 19 + Vite + TypeScript 5 + Tailwind v4
│   │   ├── src/
│   │   │   ├── layouts/      # DesktopLayout (/), MobileLayout (/m), AuthSecurityLayout, StudioLayout
│   │   │   ├── hooks/        # hooks/responsive/ (useViewport, useBreakpoint, useResponsiveMode, useDeviceCapabilities)
│   │   │   ├── components/
│   │   │   │   ├── ui/       # Primitivas Design System (Tokens Light/Dark Smoke + 6 Pilares UI)
│   │   │   │   └── modules/  # dashboard, flows, inbox, studio-ai, brag-reels, queues, contacts, channels, broadcasts, settings
│   │   │   ├── styles/       # index.css con tokens semánticos Lila / Lila Suave / Lime / Smoke
│   │   │   └── router/       # Rutas duales Desktop (/) y Móvil (/m)
│   ├── mobile/               # [RESERVADO] Futuro cliente Expo + React Native consumiendo packages/core sin mover carpetas
│   └── server/               # [RESERVADO] Futuro backend unificado Node.js/Express + Workers Redis/HyperFrames para Linveo VPS
├── supabase/
│   ├── migrations/           # SQL con timestamp YYYYMMDDHHMMSS_*.sql (tablas, RLS, RPCs)
│   └── functions/            # Edge Functions (Meta Webhooks, OAuth callbacks, AI Proxy, Queue Dispatch)
├── specs/                    # Especificaciones SDD (*.spec.md)
├── docs/prototypes/          # Prototipos visuales en imágenes aprobados
├── .brain/                   # Memoria portátil del proyecto
└── .obsidian-sync.json       # Enlace directo a Obsidian 205 - 🚀 AIPosts
```

## 2. Estrategia de Datos y Evolución de Infraestructura
1. **Modo Demo Inmediato (`VITE_DATA_SOURCE=mock`):** Opera 100% funcional con `packages/core/data/mocks/` y simuladores locales de DM, Studio AI, Reels `/brag` y Colas `1m / 5m / 5h`.
2. **Fase 1 Producción Rápida (`VITE_DATA_SOURCE=supabase`):** Supabase Auth + PostgreSQL + RLS (`workspace_id`) + Supabase Storage + Edge Functions + `pg_cron`.
3. **Fase 2 Migración Full-Stack Unificado (`VITE_DATA_SOURCE=linveo`):** Linveo VPS (`50.114.206.105`) usando **PostgreSQL 17 + PgBouncer + PostgREST + GoTrue Auth + Garage S3 + Redis 7 + Workers Node.js/HyperFrames** en Dokploy/Traefik sin cambiar un solo componente UI.


## 📁 Inventario de Módulos Detectados en `src/`
* **Vistas / Pantallas**: 0 archivos detectados.
* **Stores Globales (Zustand)**: 0 módulos detectados.
* **Hooks Personalizados**: 0 módulos detectados.
* **Módulos de Librería (`src/lib/`)**: 0 módulos detectados.

---
## 🤖 Análisis de la IA: Evaluación de Arquitectura
* **Separación de Responsabilidades**: La arquitectura modular organizada por roles y dominios facilita la incorporación de nuevas pantallas sin colisionar con componentes existentes.
* **Flexibilidad Universal**: La combinación de Expo con React Router DOM garantiza compatibilidad multiplataforma eficiente en Web, iOS y Android.

---
## 🔗 Referencias Relacionadas
[[000 - 🚀 AIPosts - Visión General|🚀 Visión General]]
