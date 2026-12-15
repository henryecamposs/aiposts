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

## ADR-009 — Motor de Bots Estilo ManyChat Pro + Adaptador Multi-Red + Tienda Local/API + CRM Analítico + Widget Web + Auth/Suscripción Segura (`2026-11-29 07:55:00-04:00`)
- **Decisión:**
  1. **Renombre y Editor Visual:** Renombrar `Respuestas` a **`Bots`** con lienzo `@xyflow/react` completo (mover nodos, agregar/eliminar conexiones con salidas ramificadas `Sí/No`, `Éxito/Error`, `Comprar`, auto-organizar lienzo 1-clic, inspector contextual, selector categorizado de 10 disparadores con raíz obligatoria y 12 tipos de nodos, y 8 plantillas listas 1-clic).
  2. **API → Variable Array Tipada + Plugin Adaptador Multi-Red:** Soportar como origen API REST externa o productos de Tienda, mapear cada campo del array en orden con tipo explícito (`image`, `text`, `number`, `url`, `rating`), y adaptarlo nativamente para Instagram (Generic Carousel 1:1), WhatsApp (Interactive List / máx. 3 botones), Facebook Messenger y Web Widget (`ChannelCatalogAdapter`).
  3. **Tienda Local / API y Carrito Omnicanal:** Nuevo módulo `Tienda` con importación por API o creación manual, variables `{{producto.sucursal.stock}}`, `{{producto.imagen}}`, `{{producto.categoria}}`, `{{producto.valoracion}}`, `{{producto.posicion}}`, sucursales pre-guardadas, métodos de pago (Pago Móvil, Zelle, Transferencia, Efectivo, Link) y gestión de pedidos del carrito.
  4. **IA con Memoria + CRM Analítico:** Nodo `ai_reply` con `systemInstruction` y memoria de conversación multi-turno (`conversationHistory`); CRM en `Clientes` con catalogación (`purchased`, `vip`, `order_in_transit`, `difficult`, `wholesale`, `lead`, `blocked`), bloqueo, observaciones, `purchasedProducts[]` y panel de estadísticas analizables.
  5. **Tema Dark por Defecto + Balance Light 45%/50%:** Arranque obligatorio en `dark-smoke`; en `light-smoke` aplicación de ~45% `--primary` (títulos, bordes activos, encabezados) y ~50% `--secondary` (superficies de paneles, tarjetas y contenedores).

## ADR-012 — Renderizado Determínico de Nodos en React Flow y Modal de Configuración Automático (`2026-11-29 09:00:00-04:00`)
- **Decisión:**
  1. **Solución de Renderizado:** La desincronización de nodos en el lienzo se originaba en la propagación de eventos `'dimensions'` hacia el estado global `draftFlow` en cada render, lo que destruía las coordenadas del canvas. Se migró a la arquitectura oficial `useNodesState` + `useEdgesState` con `onNodeDragStop` y proveedor raíz permanente `<ReactFlowProvider>`.
  2. **Auto-Encuadre:** Integrar `fitView({ padding: 0.25, duration: 250 })` al conmutar bots o instanciar nodos.
  3. **Icono Config `⚙️` y Modal Automático:** Añadir botón de configuración en la cabecera de `BotNodeCard` y activar el `NodeConfigModal` automáticamente en el momento en que un nodo se coloca en el lienzo (vía clic en la paleta o al soltar el drag & drop).
- **Motivo:** Garantizar visualización al 100% en el lienzo y eliminar la fricción de configuración de nodos de ManyChat.

## ADR-013 — Pulido de Scroll en Modal, Altura Completa de Barra y Acciones de Variables (`2026-11-29 09:55:00-04:00`)
- **Decisión:**
  1. **Eliminación de Doble Scroll:** Suprimir el envoltorio interno redundante `max-h-[75vh] overflow-y-auto` en el cuerpo del diálogo de configuración de nodo, permitiendo que `ModalDialog` gobierne un único scrollbar suave y limpio (`maxWidth="2xl"`).
  2. **Altura Completa de Paleta de Nodos:** Expandir `BotNodePalette` a `h-[640px] xl:h-[680px]` con alineación `items-stretch` en el contenedor padre, eliminando el espacio negro inferior y alineando la barra al ras con el lienzo.
  3. **Gestión Completa de Variables y Arrays:**
     - En Variables Pre-guardadas del Negocio: agregar botones Ver (modal con token, copia y JSON formateado), Editar (modificación en caliente de valores pre-guardados) y Eliminar.
     - En Variables Globales del Sistema: agregar botón Ver para inspeccionar tokens, categoría, ejemplo de valor inyectado e instrucciones de uso contextual.
- **Motivo:** Máxima ergonomía visual y usabilidad en la administración de variables y nodos de bots estilo ManyChat.

## ADR-014 — Paleta Contraída por Defecto, Sidebar sin Alto Fijo y Sincronización Síncrona de Conexiones (`2026-11-29 11:15:00-04:00`)
- **Decisión:**
  1. **Paleta de Nodos Contraída por Defecto:** Configurar `collapsed = true` (`w-12`) al cargar cualquier bot e incorporar `key={activeFlow.id}` para resetear su estado al cambiar de flujo, maximizando la superficie de trabajo del lienzo.
  2. **Sidebar Principal Elástico sin Alto Rígido:** Sustituir `h-screen` por `self-stretch min-h-screen` con pie `sticky bottom-0 bg-card` en `AdaptiveShell.tsx`, permitiendo que el sidebar abarque la altura completa del documento sin cortes inferiores.
  3. **Sincronización Inmediata de Aristas en React Flow:** Despachar `addEdge(rfEdge, eds)` síncronamente dentro de `handleConnect` e incorporar `activeFlow?.edges.length` al array de dependencias del efecto de lienzo, resolviendo la discrepancia entre el toast de éxito y el renderizado visual de la línea.
- **Motivo:** Corregir la usabilidad del lienzo visual y la coherencia del layout responsive.

## ADR-015 — Barra de Bot Colapsable por Defecto, Purga de Jerga Técnica y Posts Studio Simplificado (`2026-11-29 12:30:00-04:00`)
- **Decisión:**
  1. **Barra de Datos del Bot Colapsable:** Se añadió alternador tipo Chevron a la barra superior del lienzo de bots (`FlowsModule.tsx`), configurada para iniciar contraída por defecto (`botBarCollapsed = true`). En estado contraído, se reduce a una fila compacta (`py-2`) con el selector del bot, badge operativo, botón Chat, botón Guardar Bot y el Chevron, ahorrando ~90px verticales para el lienzo. Al expandir, despliega los botones secundarios y la fila informativa con canales y disparadores.
  2. **Posts Studio Limpio:** Se eliminó la pestaña redundante "Crear Video (Reels)" de la barra superior de `PostsStudioModule.tsx`. La creación de videos y reels permanece integrada de forma natural dentro de "Crear Publicación (IA)" mediante el selector multi-formato (`Imagen`, `Video Corto`, `Carrusel`).
  3. **Purga Radical de Jerga Técnica:** Se reemplazaron términos de ingeniería e infraestructura (*Supabase*, *Linveo*, *VPS*, *React Flow*, *API Array JSON*) por conceptos orientados al suscriptor (*Plan PRO ● Activo*, *Mis Bots*, *Variables y Datos*, *Catálogo de Productos*, *Modo En Vivo*, *Conexión Cifrada y Privada*), además de ocultar la marca de agua de React Flow.
- **Motivo:** Cumplir las directivas visuales del usuario y maximizar el área de trabajo del lienzo.

## ADR-016 — Sidebar y Header con Fondo Lila Adaptado en Modo Claro y Oscuro (`2026-11-29 17:30:00-04:00`)
- **Decisión:**
  1. **Fondo Lila para Sidebar y Header:** Se aplicó el token semántico `--secondary` (`#E9E1FF` en modo claro y `#2A2145` en modo oscuro) como fondo continuo del sidebar (`<aside>`), barra de logout y cabecera principal (`<header>`), eliminando el fondo blanco plano y reforzando la identidad visual de la plataforma.
  2. **Adaptación de Elementos de Menú y Contraste:**
     - Ítem activo transformado en botón primario `bg-primary text-primary-foreground font-bold shadow-sm shadow-primary/25` con icono blanco, garantizando un enfoque visual nítido sobre el fondo lila.
     - Ítems inactivos ajustados a `text-secondary-foreground/80 hover:bg-primary/15 hover:text-secondary-foreground` con icono `text-primary`.
     - Selector de negocio y estado de suscripción adaptados con superficies `bg-background/90` y acento `text-accent` en el badge de estado activo.
     - Títulos y subtítulos del header adaptados con `text-primary` y `text-secondary-foreground/75`.
- **Motivo:** Petición visual del usuario para enriquecer la estética del layout en modo claro y oscuro manteniendo contraste accesible WCAG AA/AAA.

## ADR-017 — Puente Bidireccional Kalixto Worker + Supabase Realtime + Omnicanal Meta en Vivo (`2026-12-08 20:13:00-04:00`)
- **Decisión:**
  1. **Desacople SaaS Cero Mocks:** Refactorización de `SupabaseDataProvider` para operar 100% sobre Supabase PostgreSQL (`vflwtjqgrlphequdhpwu.supabase.co`) con Auth PKCE multi-tenant, Storage (`aiposts-media`, `aiposts-reels`) y Realtime activo en `messages`, `conversations` y `contacts`.
  2. **Puente Seguro en Cloudflare Workers (`workers/bot-dpanasoft`):** El frontend nunca expone tokens de Meta ni claves secretas (`sb_secret_*`); toda publicación en Instagram (`POST /api/crm/publish-social`), sincronización de bandejas/comentarios/solicitudes (`POST /api/crm/sync-social-inbox`) y envío de mensajes omnicanal (`POST /api/crm/send-message` para WhatsApp Cloud API, Messenger, Instagram DM y `ig_comment:*` con Private Reply + respaldo público) se autentica con el JWT de Supabase del usuario y valida membresía en `workspace_members`.
  3. **Webhooks Unificados en `/webhook`:** Soporte simultáneo para eventos de WhatsApp (`botDpanaSoft`), Facebook Page (`DPana Soft`) e Instagram (`@dpanasoftve`, incluyendo `messaging[]` y `changes[field="comments"]`), con soporte de doble secreto HMAC (`META_APP_SECRET` + `META_AIPOSTS_APP_SECRET`).
- **Motivo:** Convertir AIPosts en una aplicación SaaS real en producción para `dPana Soft, C.A.` minimizando fricción operativa y garantizando aislamiento por `workspace_id`.

## ADR-018 — Módulo Publicaciones FB/IG, Hilos Consolidados por Usuario, Compositor Rico e IA Dual por Canal (`2026-12-08 22:32:00-04:00`)
- **Decisión:**
  1. **Separación de Vistas (`Publicaciones` vs `Mensajes`):** El módulo `Publicaciones` presenta el feed unificado de Facebook e Instagram con analíticas por tabs, ordenamiento por métricas reales y Modal con historial completo de comentarios (sin mezclar con hilos DM). En `Mensajes`, cada usuario se consolida en un único hilo por canal combinando DMs y comentarios (marcados con borde izquierdo `accent` y Card con thumbnail en header que enlaza directo al Modal de la publicación).
  2. **Compositor Multi-Formato:** Subida segura de imágenes, audios y documentos a Storage (`aiposts-media/chat-attachments`) + emoticones + links con despacho real por Cloud API / Graph API.
  3. **IA Dual Multi-Tenant (`workspace_ai_settings` + `workspace_ai_settings_public`):** Alternancia sin fricción entre `aipos-api`, API Key propia Gemini y API Key propia ChatGPT (OpenAI), con clave aislada en servidor y System Prompts por canal + 8 plantillas por rubro.
- **Motivo:** Cumplir la especificación `specs/social-posts-inbox-ai.spec.md` aprobada por el usuario y eliminar duplicación visual en Inbox.





## ADR-019 — Motor Multi-Dominio de Bots, Calificación por Sistema en Mensajes y Puente Saliente enCatia (`2026-12-15 00:12:00-04:00`)
- **Decisión:**
  1. **Enrutamiento Multi-Dominio (`domain_bot_routes` + `domain-router.ts`):** Catálogo extensible en Supabase (5 bots iniciales: `esmasbarato`, `aipos`, `dpanasoft`, `yaestaa`, `aiposts`) con resolución determinística en 5 niveles (`manual` → `domain` wildcard → `[REF]`/URL → `keyword` → `outbound` heredado) y filtrado de contexto RAG por sistema.
  2. **Calificación por Sistema en Bandeja (`InboxModule.tsx`):** Columnas dedicadas `source_system`, `source_domain`, `source_confidence`, `system_locked`, `last_inbound_at` en `conversations`, barra de filtro por Sistema combinable con Canal (`web_widget` incluido) y Lectura, badge semántico por conversación y selector manual de reclasificación.
  3. **Puente Saliente Zero-Trust `enCatia` → `botdpanasoft`:** Proxy server-side en `enCatia/functions/api/bot-send.ts` con secreto compartido (`OUTBOUND_API_KEY` / `BOTDPANASOFT_API_KEY`), verificación de ventana 24h de Meta, plantillas Meta configurables por sistema, tope diario anti-ban en D1 (`outbound_dispatch_log`) y fallback en 1 clic hacia `wa.me`.
  4. **CI/CD Workers Builds:** `botdpanasoft` conectado directamente a `henryecamposs/aiposts` (`workers/bot-dpanasoft`) para despliegues automáticos desde `main`.
- **Motivo:** Permitir operar un único Worker y CRM omnicanal que atiende cada web/sistema del ecosistema dPana con su propio bot especializado y habilita envíos salientes controlados desde `enCatia`.
