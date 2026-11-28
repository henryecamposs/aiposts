# Especificación Técnica Maestra (SDD v1.0): **AIPosts — Plataforma SaaS Omnicanal de Automatización Conversacional, Studio AI Posts, Reels `/brag` y Colas Inteligentes**

> **Fecha y hora:** `2026-11-28 07:55:00-04:00`  
> **Autor:** Henry Campos (dPana Soft) & Antigravity SDD Lead  
> **Estado:** `APPROVED — IN IMPLEMENTATION (LOOP AUTÓNOMO)`  
> **Identidad de Marca Aprobada:** Isotipo geométrico limpio en "A" (Lila, Lila Suave y Accent Lime, sin imágenes internas) + Fonotipo sólido CamelCase `AIPosts` (`AI` Lila + `Posts` Accent Lime) en `brand/*.svg` y `brand/*.png`.
> **Directiva Obligatoria de UX y Lenguaje (Cero Jerga Técnica):**
> - Fidelidad visual ≥90% respecto a los prototipos aprobados (`docs/prototypes/01..06.jpg`).
> - **Prohibido** mostrar `/brag` en cualquier botón, título, pestaña o etiqueta de la UI (usar *"Videos"*, *"Crear Video"*, *"Reels"*).
> - **Prohibido** exponer jerga técnica o nombres de servicios internos al usuario final (cero menciones a *Daemon*, *HyperFrames*, *Render*, *Webhook*, *OAuth*, *RLS*, *PostgREST*, *Supabase*, *Prompt*, *JSON*, *UTC-4* en labels visibles).
> - Lenguaje mínimo, cálido e intuitivo apto para personas que usan una app web de mensajería o redes sociales por primera vez (`Inicio`, `Respuestas`, `Mensajes`, `Crear`, `Videos`, `Programados`, `Clientes`, `Redes`, `Ajustes`).
> **Proyecto:** `C:\Users\DELL\Documents\dPana Projects\AIPosts`  
> **Código Obsidian:** `205 - 🚀 AIPosts` (`02 - 🚀 Proyectos/205 - 🚀 AIPosts/`)  
> **Stack:** Monorepo (`packages/core` agnóstico al DOM + `apps/web` React 19 + Vite + TypeScript 5 Strict + Tailwind CSS v4 + Supabase Fase 1 → Linveo VPS Unificado Fase 2 + Ready para Expo React Native)

---

## 1. Contexto, Visión y Matriz de Paridad Funcional

**AIPosts** es una plataforma SaaS multi-workspace que fusiona el motor de automatización conversacional completo de **ManyChat** con las capacidades creativas y de publicación autónoma evolucionadas de **ServerMon / BotPost AI** (`dpana-marketing`) y el generador audiovisual **`/brag` (`HyperFrames`)**.

### Matriz de Paridad ManyChat + Superpoderes AIPosts

| Dominio | Capacidades Paridad ManyChat | Superpoderes Exclusivos AIPosts |
| :--- | :--- | :--- |
| **Multi-Cuenta & Seguridad** | Multi-Workspace por usuario, roles de equipo (`Owner`, `Admin`, `Agente`, `Editor`), conexión OAuth por canal | Layout de seguridad desacoplado (`packages/core/security`), RLS nativo por `workspace_id`, switch `.env` `Mock ↔ Supabase ↔ Linveo` |
| **Automatización (Flujos)** | Flow Builder visual por nodos (Triggers, Mensajes, Botones, Condiciones, Delays, Captura de campos, Etiquetas, Webhooks) | **Flow Builder Híbrido:** Canvas `@xyflow/react` en Desktop + **Card-Flow Stepper táctil en Móvil `/m`** sobre el mismo grafo JSON + **Simulador DM en vivo** |
| **Live Chat & CRM** | Bandeja omnicanal unificada (IG, FB, WA, TikTok), pausa/toma de control humano, CRM con tags y campos personalizados | Respuestas sugeridas por IA con contexto de marca + CRM tabular estándar (`TanStack Table` con filtros, paginación y menú `MoreVertical`) |
| **Studio AI Posts** | *(No existe en ManyChat)* | **Studio Multimodal estilo ServerMon:** copy + imágenes (`style_reference_generate`, `publish_as_is`, `hybrid_keep_and_generate`, `generate_multiple_new`), mejoradores de prompt con *undo*, sesiones por workspace y consola técnica colapsable |
| **Reels `/brag`** | *(No existe en ManyChat)* | Pipeline integrado **`/brag` + `HyperFrames`** (`9:16`, 15–25s+, storyboard por escenas, voz en off `es-VE`, música con ducking, selector de portada `coverSecond`/frame 0) |
| **Colas de Publicación** | *(No existe en ManyChat)* | **Motor ServerMon Multi-Prioridad** en `America/Caracas` (`UTC-4`): **Urgente (`1m`)**, **Inmediata (`5m`)**, **Programada (`5h`/Calendario)**, **Repositorio** e **Historial Inmutable** con acciones rápidas 1-click |
| **Experiencia Móvil** | App limitada o web densa | **Interfaz Dual nativa:** `/` Desktop + `/m` Web Móvil con Bottom Navigation Bar (5 iconos + `≡` Bottom Drawer) y arquitectura `packages/core` lista para enchufar `apps/mobile` en **Expo React Native** |

---

## 2. Reglas de Negocio Obligatorias (`RN-XX`)

- **RN-01 (Aislamiento Multi-Workspace Estricto):** Toda entidad de negocio (`channels`, `flows`, `contacts`, `conversations`, `messages`, `studio_sessions`, `reels_jobs`, `publish_queue`, `publish_history`, `brand_kits`) pertenece obligatoriamente a un `workspace_id`. En Supabase/PostgreSQL toda consulta pasa por políticas RLS basadas en membresía verificada en `workspace_members`.
- **RN-02 (RBAC por Workspace):** Se aplican 4 roles jerárquicos verificados mediante un `<PermissionGate>` / `can(role, action)` en `packages/core/security`:
  - `owner`: control total, facturación/plan, eliminación de workspace, gestión de tokens y miembros.
  - `admin`: configuración de canales OAuth, flujos, colas, Studio AI, miembros (excepto eliminar workspace).
  - `agent`: operación de Live Chat / Inbox, toma de control humano, etiquetas/notas de contactos y disparo de flujos permitidos.
  - `editor`: creación en Studio AI Posts, Reels `/brag`, carga de borrador a colas (en estado `pending_review` si el workspace exige aprobación) y repositorio.
- **RN-03 (Switch de Fuente de Datos por `.env`):** La variable `VITE_DATA_SOURCE` (`mock` | `supabase` | `linveo`) determina en arranque qué implementación de `AppDataProviders` inyecta la aplicación. Ningún componente UI importa el SDK de Supabase ni `mockData` directamente. Cuando `VITE_ALLOW_DATA_SWITCH=true` (solo entornos demo/dev), se muestra un badge indicador y un toggle seguro en el drawer/ajustes para conmutar `Mock ↔ Supabase` sin alterar código.
- **RN-04 (Paridad 100% Demostrable en Modo Mock):** Con `VITE_DATA_SOURCE=mock`, todos los módulos operan con estado interactivo persistido en adaptador de almacenamiento (`localStorage` en Web / `AsyncStorage` futuro en Expo): crear/editar flujos, probar el Simulador DM, chatear y pausar bot en Inbox, generar borradores en Studio AI, previsualizar Reels `/brag`, aprobar/mover/publicar posts entre colas y alternar entre Workspaces de ejemplo (`AIPOS Suite` y `dPana Soft`).
- **RN-05 (Flow Builder Híbrido con Contrato Único):** Tanto el Canvas visual Desktop (`@xyflow/react`) como el Card-Flow Stepper Móvil (`/m`) leen y mutan el mismo contrato `FlowDefinition` (`nodes[]`, `edges[]`, `trigger`, `version`). Los cambios guardados desde móvil mantienen coordenadas automáticas (`autoLayout`) válidas para escritorio.
- **RN-06 (Cumplimiento de Ventana 24h y Políticas Meta):** En Live Chat y Broadcasts para Instagram, Messenger y WhatsApp, cada contacto almacena `lastInboundAt`. Si han transcurrido >24h sin respuesta del cliente, los envíos masivos o libres muestran advertencia y exigen plantilla aprobada (WhatsApp) o mensaje permitido por Meta.
- **RN-07 (Takeover Humano en Live Chat):** Al activar "Tomar Control" en una conversación, `botPausedUntil` detiene respuestas automáticas del Flow Engine para ese contacto hasta que el agente reactive el bot o venza el timeout configurado (default 30 min).
- **RN-08 (Prioridad Estricta de Colas ServerMon):** El motor de publicación evalúa siempre en orden `urgent_1m` > `immediate_5m` > `scheduled_5h`. Publicar una tarea urgente o inmediata **nunca** altera ni adelanta el contador del siguiente slot de la cola programada `scheduled_5h`.
- **RN-09 (Disciplina Horaria `America/Caracas` UTC-4):** Todas las fechas programadas, logs de colas, timestamps de mensajes y scripts respetan `America/Caracas` (`-04:00`) mediante `packages/core/lib/timezone.ts` (`date-timezone-manager`), permitiendo que cada Workspace elija su zona horaria con `America/Caracas` por defecto.
- **RN-10 (Historial Inmutable de Publicaciones):** Una vez publicada una tarea (`published` o `failed`), se crea un registro inmutable en `publish_history` con `externalPostId`, `network`, `publishedAtIso`, `mediaUrl` y `copySnapshot`, habilitando la acción 1-click "Clonar / Republicar" hacia la cola `immediate_5m` o `urgent_1m`.
- **RN-11 (Pipeline `/brag` Reels con Frame-0 Cover):** Todo Reel generado mediante `RenderProvider` produce metadatos de storyboard, duración objetivo (`15–25s` por defecto), formato `9:16` (`1080×1920`, `30fps`), `coverSecond` seleccionable y miniatura `coverUrl` utilizable en Instagram Reels, Facebook Reels y TikTok.
- **RN-12 (Dual Theme Smoke sin Colores Hardcodeados):** La UI soporta `light-smoke` (default) y `dark-smoke` con conmutación instantánea sin parpadeo (`data-theme` en `<html>`), estilizada exclusivamente mediante tokens semánticos Tailwind v4 definidos en `DESIGN.md`.
- **RN-13 (Detección Responsiva Automática y Rutas Duales `/` ↔ `/m`):** El sistema de hooks `hooks/responsive/` detecta viewport, breakpoints, orientación y puntero táctil; sincroniza la experiencia Desktop (`/`) o Web Móvil (`/m`) con botón manual de cambio y garantiza adaptación automática de columnas en grids de Cards y escala de tipografía sin desbordamientos.
- **RN-14 (Aislamiento DOM para Futura Migración a React Native / Expo):** `packages/core/` tiene prohibido importar `react-dom`, `window`, `document` o CSS. Cualquier dependencia de plataforma (storage persistente, crypto/UUID, notificaciones toast, file picker) se inyecta mediante `PlatformBridge`.
- **RN-15 (Aislamiento para Futura Migración a Linveo VPS):** Todo acceso a base de datos, autenticación, almacenamiento de archivos y colas se realiza a través de interfaces (`IDataProvider`, `IAuthProvider`, `IStorageProvider`, `IQueueProvider`). En Fase 2 se sustituirá únicamente el adaptador `SupabaseProvider` por `LinveoUnifiedProvider` (PostgREST + GoTrue + Garage S3 + Redis/Node API en `50.114.206.105`) sin modificar ningún módulo de `apps/web` ni `apps/mobile`.
- **RN-16 (Seguridad de Tokens OAuth):** Los tokens de página/Instagram/WhatsApp/TikTok jamás se exponen completos al cliente en producción; el frontend recibe únicamente metadatos de estado (`connected`, `expiresAt`, `scopes`, `maskedAccountId`), mientras el intercambio OAuth y cifrado ocurren en Edge Functions (Fase 1) o `apps/server` (Fase 2).

---

## 3. Arquitectura Monorepo y Estructura Exacta de Carpetas

```text
C:\Users\DELL\Documents\dPana Projects\AIPosts\
├── package.json                      # NPM Workspaces: ["packages/*", "apps/*"]
├── .env.example                      # VITE_DATA_SOURCE, VITE_ALLOW_DATA_SWITCH, SUPABASE_*, LINVEO_*
├── .obsidian-sync.json               # Vínculo a 205 - 🚀 AIPosts
├── PRODUCT.md / DESIGN.md            # Contexto oficial para skill impeccable
├── CHANGELOG.md                      # Incremental Keep a Changelog
├── specs/
│   └── aiposts-core-platform.spec.md # Esta especificación maestra
├── docs/prototypes/                  # 6 láminas prototipo (01..06.png)
├── supabase/
│   ├── migrations/                   # YYYYMMDDHHMMSS_*.sql (Tablas, RLS, RPCs, Storage Policies)
│   └── functions/                    # meta-oauth, meta-webhook, queue-dispatcher, ai-studio-proxy
├── packages/
│   └── core/                         # 100% AGNÓSTICO AL DOM (React Native / Expo Ready)
│       ├── types/                    # auth.types.ts, workspace.types.ts, flow.types.ts, inbox.types.ts, studio.types.ts, queue.types.ts, channel.types.ts
│       ├── schemas/                  # Zod schemas compartidos (RHF + validación API)
│       ├── security/                 # rbac.ts, guards.ts, session.contract.ts, token-mask.ts
│       ├── services/
│       │   ├── provider.factory.ts   # Lee config/.env y devuelve Mock | Supabase | Linveo
│       │   ├── interfaces/           # IDataProvider, IAuthProvider, IStorageProvider, IAiProvider, IRenderProvider, IQueueProvider
│       │   ├── adapters/
│       │   │   ├── mock/             # Implementación completa interactiva con MockData
│       │   │   ├── supabase/         # Implementación Supabase JS + RLS + Storage + Edge Functions
│       │   │   └── linveo/           # Adaptador preparado para PostgREST + GoTrue + Garage S3 + Redis API
│       │   └── domain/               # flow.service.ts, inbox.service.ts, studio.service.ts, brag.service.ts, queue.service.ts, contact.service.ts, channel.service.ts
│       ├── stores/                   # Zustand: auth.store.ts, workspace.store.ts, ui.store.ts, flow-editor.store.ts, studio.store.ts
│       ├── hooks/                    # TanStack Query hooks (useWorkspaces, useFlows, useInbox, useQueues, useContacts, useStudio)
│       ├── lib/                      # timezone.ts (UTC-4), platform-bridge.ts, flow-simulator.engine.ts, formatters.ts
│       └── data/
│           ├── catalogs.ts           # Canales, nodos disponibles, presets /brag, aspect ratios
│           └── mocks/                # workspaces.mock.ts, flows.mock.ts, inbox.mock.ts, contacts.mock.ts, studio.mock.ts, queues.mock.ts, channels.mock.ts
└── apps/
    ├── web/                          # React 19 + Vite + TypeScript 5 + Tailwind CSS v4
    │   └── src/
    │       ├── styles/index.css      # Tokens Dual Theme Light Smoke & Dark Smoke
    │       ├── hooks/
    │       │   └── responsive/       # useViewport.ts, useBreakpoint.ts, useResponsiveMode.ts, useDeviceCapabilities.ts
    │       ├── layouts/
    │       │   ├── AuthSecurityLayout.tsx
    │       │   ├── DesktopLayout.tsx # Sidebar colapsable + Topbar + Outlet
    │       │   ├── MobileLayout.tsx  # Header compacto + Bottom Nav (5 iconos + ≡) + BottomDrawer
    │       │   └── AdaptiveShell.tsx # Enrutador inteligente Desktop (/) ↔ Móvil (/m)
    │       ├── components/
    │       │   ├── ui/               # Card, Button, Badge, BottomDrawer, ThemeToggle, DataSourceSwitch, DataTable, EditDialog, FormEditDialog, StandardMessageDialog
    │       │   └── modules/
    │       │       ├── dashboard/    # KPI Cards, Quick Actions, Upcoming Queue, Connected Channels
    │       │       ├── flows/        # DesktopCanvas (@xyflow/react), MobileCardStepper, LiveDmSimulator
    │       │       ├── inbox/        # ConversationList, LiveChatThread, ContactCrmPanel, TakeoverBanner
    │       │       ├── contacts/     # ContactsDataTable (TanStack Table + filtros + paginación + 3 puntos)
    │       │       ├── studio-ai/    # MultimodalStudio, PromptEnhancer, ImageStrategyPanel, TechConsole
    │       │       ├── brag-reels/   # BragReelCreator, StoryboardTimeline, CoverFrameSelector
    │       │       ├── queues/       # PriorityTabs (1m/5m/5h/Repo/History), PostQueueCard, BatchBar
    │       │       ├── channels/     # MetaOAuthCards, WhatsAppEmbeddedSignupCard, TikTokCard
    │       │       ├── broadcasts/   # BroadcastComposer, 24hPolicyGuard, SequenceCards
    │       │       └── settings/     # WorkspaceTeamRBAC, BrandKitForm, DataSourceConfig
    │       └── router/               # Rutas Desktop (/) y Móvil (/m) sincronizadas
    ├── mobile/                       # [SLOT RESERVADO] Futuro Expo Router + NativeWind consumiendo @aiposts/core
    └── server/                       # [SLOT RESERVADO] Futuro backend Node.js/Express + BullMQ/Redis + HyperFrames Worker para Linveo VPS
```

---

## 4. Contratos de Datos TypeScript (`packages/core/types/`)

```ts
export type DataSourceMode = 'mock' | 'supabase' | 'linveo';
export type ThemeMode = 'light-smoke' | 'dark-smoke';
export type WorkspaceRole = 'owner' | 'admin' | 'agent' | 'editor';
export type SocialChannelType = 'instagram' | 'facebook' | 'whatsapp' | 'tiktok';
export type PriorityTier = 'urgent_1m' | 'immediate_5m' | 'scheduled_5h';
export type QueueBucket = 'urgent' | 'immediate' | 'scheduled' | 'repository' | 'history';
export type ApprovalStatus = 'validated' | 'approved' | 'pending_review' | 'invalidated';

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  timezone: string; // default 'America/Caracas'
  brandKit: {
    primaryHex: string;
    voiceTone: string;
    defaultHashtags: string[];
    whatsappContact?: string;
    websiteUrl?: string;
  };
  role: WorkspaceRole;
  createdAtIso: string;
}

export interface ConnectedChannel {
  id: string;
  workspaceId: string;
  type: SocialChannelType;
  accountName: string;
  handle: string;
  externalAccountId: string;
  status: 'connected' | 'token_expiring' | 'disconnected' | 'error';
  scopes: string[];
  autoPublishEnabled: boolean;
  botAutomationEnabled: boolean;
  tokenExpiresAtIso?: string;
  lastSyncedAtIso: string;
}

export type FlowNodeType =
  | 'trigger'
  | 'message'
  | 'ai_reply'
  | 'condition'
  | 'delay'
  | 'capture_field'
  | 'action_tag'
  | 'webhook';

export interface FlowNode {
  id: string;
  type: FlowNodeType;
  orderIndex: number; // usado en vista Mobile Card-Flow Stepper (/m)
  position: { x: number; y: number }; // usado en Canvas Desktop (@xyflow/react)
  title: string;
  config: Record<string, unknown>;
}

export interface FlowEdge {
  id: string;
  source: string;
  target: string;
  label?: string; // ej. "Sí", "No", "Botón: Ver Planes"
  conditionBranch?: string;
}

export interface AutomationFlow {
  id: string;
  workspaceId: string;
  name: string;
  description: string;
  channels: SocialChannelType[];
  triggerType: 'comment_keyword' | 'dm_keyword' | 'story_mention' | 'whatsapp_inbound' | 'click_to_dm';
  triggerKeywords: string[];
  status: 'active' | 'paused' | 'draft';
  stats: { runs: number; completions: number; conversionRate: number };
  nodes: FlowNode[];
  edges: FlowEdge[];
  updatedAtCaracas: string;
}

export interface Contact {
  id: string;
  workspaceId: string;
  fullName: string;
  handle: string;
  avatarUrl?: string;
  primaryChannel: SocialChannelType;
  phone?: string;
  email?: string;
  tags: string[];
  customFields: Record<string, string>;
  subscribed: boolean;
  lastInboundAtIso: string; // controla regla ventana 24h Meta
  within24hWindow: boolean;
}

export interface InboxConversation {
  id: string;
  workspaceId: string;
  contactId: string;
  contact: Contact;
  channel: SocialChannelType;
  status: 'open' | 'resolved' | 'snoozed';
  botPaused: boolean;
  botPausedUntilIso?: string;
  assignedAgentId?: string;
  unreadCount: number;
  lastMessagePreview: string;
  lastMessageAtCaracas: string;
}

export interface InboxMessage {
  id: string;
  conversationId: string;
  senderType: 'contact' | 'bot' | 'agent' | 'system';
  text: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video' | 'audio';
  quickReplies?: string[];
  sentAtCaracas: string;
}

export type StudioMode = 'marketing_post' | 'brag_reel_video' | 'brag_audio' | 'url_research' | 'vision_analysis';
export type ImageActionMode =
  | 'style_reference_generate'
  | 'publish_as_is'
  | 'hybrid_keep_and_generate'
  | 'generate_multiple_new';

export interface BragStoryboardScene {
  id: string;
  label: string; // ej. "Hook", "Demo", "Beneficio", "CTA"
  durationSec: number;
  headline: string;
  voiceoverText?: string;
  visualCue: string;
}

export interface StudioDraft {
  id: string;
  workspaceId: string;
  mode: StudioMode;
  aspectRatio: '1:1' | '4:5' | '9:16' | '16:9';
  imageAction: ImageActionMode;
  title: string;
  copy: string;
  hashtags: string[];
  mediaType: 'image' | 'video' | 'carousel';
  mediaUrl: string;
  mediaGallery?: Array<{ url: string; kind: 'image' | 'video'; caption?: string }>;
  coverUrl?: string;
  coverSecond?: number;
  storyboard?: BragStoryboardScene[];
  targetChannels: SocialChannelType[];
  targetPriority: PriorityTier;
  createdAtCaracas: string;
}

export interface PublishQueueItem {
  id: string;
  workspaceId: string;
  bucket: QueueBucket;
  priorityTier: PriorityTier;
  slot: number | null;
  title: string;
  copy: string;
  hashtags: string[];
  mediaType: 'image' | 'video' | 'carousel';
  mediaUrl: string;
  coverUrl?: string;
  coverSecond?: number;
  channels: SocialChannelType[];
  status: 'pending' | 'queued' | 'publishing' | 'published' | 'failed' | 'cancelled';
  approvalStatus: ApprovalStatus;
  scheduledAtCaracas: string;
  publishedAtCaracas?: string;
  externalPostIds?: Partial<Record<SocialChannelType, string>>;
  errorMessage?: string;
}
```

### Contratos de Adaptadores Desacoplados (Switch `.env` + Migración Linveo)

```ts
export interface IStorageProvider {
  uploadMedia(workspaceId: string, folder: string, file: Blob | ArrayBuffer, fileName: string, contentType: string): Promise<{ path: string; publicUrl: string }>;
  getSignedUrl(path: string, expiresInSec?: number): Promise<string>;
  deleteMedia(path: string): Promise<void>;
}

export interface IDataProvider {
  readonly mode: DataSourceMode;
  listWorkspaces(): Promise<Workspace[]>;
  listChannels(workspaceId: string): Promise<ConnectedChannel[]>;
  listFlows(workspaceId: string): Promise<AutomationFlow[]>;
  saveFlow(flow: AutomationFlow): Promise<AutomationFlow>;
  listConversations(workspaceId: string, channel?: SocialChannelType | 'all'): Promise<InboxConversation[]>;
  listMessages(conversationId: string): Promise<InboxMessage[]>;
  sendMessage(conversationId: string, payload: { text: string; senderType: 'agent' | 'bot'; quickReplies?: string[] }): Promise<InboxMessage>;
  toggleBotPause(conversationId: string, paused: boolean): Promise<InboxConversation>;
  listContacts(workspaceId: string, filters?: { search?: string; tag?: string; channel?: SocialChannelType }): Promise<Contact[]>;
  listQueue(workspaceId: string, bucket?: QueueBucket): Promise<PublishQueueItem[]>;
  enqueuePost(item: Omit<PublishQueueItem, 'id'>): Promise<PublishQueueItem>;
  updateQueueItem(id: string, patch: Partial<PublishQueueItem>): Promise<PublishQueueItem>;
}
```

---

## 5. Esquema de Base de Datos (Supabase Fase 1 → Linveo VPS Fase 2)

### Tablas Core PostgreSQL (`public.*`)
1. `workspaces` (`id`, `name`, `slug`, `timezone`, `brand_kit jsonb`, `owner_id`, `created_at`)
2. `workspace_members` (`id`, `workspace_id`, `user_id`, `role`, `invited_at`, `accepted_at`) — llave de todas las políticas RLS.
3. `connected_channels` (`id`, `workspace_id`, `type`, `account_name`, `handle`, `external_account_id`, `encrypted_token`, `scopes text[]`, `status`, `token_expires_at`, `auto_publish_enabled`, `bot_automation_enabled`)
4. `automation_flows` (`id`, `workspace_id`, `name`, `description`, `channels text[]`, `trigger_type`, `trigger_keywords text[]`, `status`, `graph_json jsonb`, `stats jsonb`, `updated_at`)
5. `contacts` (`id`, `workspace_id`, `full_name`, `handle`, `primary_channel`, `external_contact_id`, `phone`, `email`, `tags text[]`, `custom_fields jsonb`, `subscribed`, `last_inbound_at`)
6. `conversations` (`id`, `workspace_id`, `contact_id`, `channel`, `status`, `bot_paused`, `bot_paused_until`, `assigned_agent_id`, `unread_count`, `last_message_at`)
7. `messages` (`id`, `workspace_id`, `conversation_id`, `sender_type`, `text`, `media_url`, `media_type`, `quick_replies jsonb`, `sent_at`)
8. `studio_sessions` (`id`, `workspace_id`, `user_id`, `title`, `mode`, `messages_json jsonb`, `last_draft_json jsonb`, `updated_at`)
9. `brag_render_jobs` (`id`, `workspace_id`, `draft_id`, `status`, `aspect_ratio`, `storyboard_json jsonb`, `output_video_path`, `cover_image_path`, `cover_second`, `created_at`)
10. `publish_queue` (`id`, `workspace_id`, `bucket`, `priority_tier`, `slot`, `title`, `copy`, `hashtags text[]`, `media_type`, `media_url`, `cover_url`, `cover_second`, `channels text[]`, `status`, `approval_status`, `scheduled_at`)
11. `publish_history` (`id`, `workspace_id`, `queue_item_id`, `title`, `copy_snapshot`, `media_url`, `channels text[]`, `external_post_ids jsonb`, `status`, `error_message`, `published_at`)

### Función Auxiliar RLS y Buckets Storage
- Función `public.is_workspace_member(ws_id uuid, allowed_roles text[])` evaluada en políticas `SELECT / INSERT / UPDATE / DELETE` de todas las tablas.
- Buckets en Supabase Storage (equivalentes 1:1 a buckets en **Garage S3** al migrar a Linveo):
  - `aiposts-media` (imágenes y carruseles generados en Studio AI, organizados por `<workspace_id>/posts/`)
  - `aiposts-reels` (videos `.mp4` y portadas `.jpg` de `/brag`, por `<workspace_id>/reels/`)
  - `aiposts-inbox` (adjuntos de DMs/WhatsApp, privado con URLs firmadas)

### Ruta Directa de Migración Supabase → Linveo VPS (Fase 2)
| Servicio Fase 1 (Supabase) | Sustituto Directo en Linveo VPS (`50.114.206.105`) | Impacto en Frontend (`apps/web` / `apps/mobile`) |
| :--- | :--- | :--- |
| Supabase PostgreSQL | PostgreSQL 17 + PgBouncer (`aipos-postgres` / instancia dedicada `aiposts-postgres`) | **0% cambios** (mismo esquema SQL y RLS) |
| Supabase REST API | PostgREST detrás de Nginx/Traefik Gateway | **0% cambios** (mismo contrato REST + `NOTIFY pgrst`) |
| Supabase Auth | GoTrue Auth self-hosted | **0% cambios** (mismo JWT + adaptador `IAuthProvider`) |
| Supabase Storage | **Garage S3** (API S3 compatible) | Solo cambia `StorageProvider` (`SupabaseStorageAdapter` → `GarageS3Adapter`) |
| Edge Functions + `pg_cron` | `apps/server` (Node.js 22 + Express + Redis 7 + HyperFrames Docker Worker en Dokploy) | Solo cambia `VITE_DATA_SOURCE=linveo` en `.env` |

---

## 6. Hooks Detectores de Dispositivo y Escala Responsiva (`apps/web/src/hooks/responsive/`)

| Hook | Salida / Responsabilidad | Uso en UI |
| :--- | :--- | :--- |
| `useViewport()` | `{ width, height, orientation, safeAreaBottom }` (throttled `requestAnimationFrame` / 50ms) | Ajuste exacto sin jitter ni layout shift |
| `useBreakpoint()` | `{ current: 'xs'\|'sm'\|'md'\|'lg'\|'xl'\|'2xl', isAtLeast(bp), isBelow(bp), gridCols }` | Control determinístico de columnas en grillas de Cards |
| `useResponsiveMode()` | `{ isMobile, isTablet, isDesktop, routePrefix: '/' \| '/m', forceMode, setForceMode }` | Cambio automático entre `DesktopLayout (/)` y `MobileLayout (/m)` con override manual |
| `useDeviceCapabilities()` | `{ isTouch, prefersReducedMotion, isStandalonePwa }` | Activa targets táctiles ≥44px, gestos de Bottom Drawer y modo Card-Flow |

### Matriz de Columnas y Tipografía por Breakpoint
| Breakpoint | Ancho | Layout Activo | KPI Grid | Queue Cards | Studio AI / Inbox | Escala `h1` / Body |
| :--- | :---: | :--- | :---: | :---: | :---: | :---: |
| `xs` / `sm` | `< 768px` | `MobileLayout (/m)` + Bottom Bar (5 + `≡`) | `2 cols` | `1 col` | `1 col` + Bottom Drawers | `20px` / `14px` |
| `md` | `768–1023px` | `DesktopLayout` (Sidebar colapsado a iconos) | `2 cols` | `2 cols` | `2 cols` | `24px` / `14px` |
| `lg` | `1024–1279px` | `DesktopLayout` (Sidebar expandible) | `4 cols` | `2 cols` | `2 cols` + Drawer derecho | `26px` / `15px` |
| `xl` / `2xl` | `≥ 1280px` | `DesktopLayout` completo | `4 cols` | `3 cols` | `3 cols` simultáneas | `28px` / `15px` |

---

## 7. Endpoints / Edge Functions / RPCs Esperados

| Método / Tipo | Ruta / Nombre | Descripción |
| :--- | :--- | :--- |
| `RPC` | `rpc_enqueue_post_atomic` | Inserta tarea en `publish_queue` respetando slot/prioridad UTC-4 y RLS |
| `RPC` | `rpc_clone_history_to_queue` | Clona una publicación de `publish_history` a `immediate_5m` o `urgent_1m` |
| `POST` | `/functions/v1/meta-oauth-callback` | Intercambia código OAuth de Meta/IG/WhatsApp Embedded Signup y guarda token cifrado |
| `GET / POST` | `/functions/v1/meta-webhook` | Verificación `hub.challenge` y recepción de DMs, comentarios y eventos WhatsApp |
| `POST` | `/functions/v1/ai-studio-generate` | Proxy multi-proveedor (`Gemini` / `OpenAI-compatible` / `Pollinations`) para copy, mejora de prompt e imágenes |
| `POST` | `/functions/v1/brag-render-dispatch` | Crea job de render `/brag` (`HyperFrames`) y devuelve storyboard/estado/URL en Storage |
| `POST` | `/functions/v1/queue-dispatcher` | Despachador de colas `1m / 5m / 5h` (invocado por `pg_cron` en Supabase o daemon en Linveo) |

---

## 8. Mapa de Pantallas y Prototipos Visuales Aprobables (`docs/prototypes/`)

Todas las pantallas siguen los contenedores `Card` modulares, paleta **Light Smoke / Dark Smoke + Lila + Lila Suave + Lime Accent** y modo dual Web Desktop + Web Móvil `/m`:
1. **`01_dashboard_desktop_mobile.jpg`:** Dashboard Ejecutivo, KPIs, Acciones Rápidas, Próximos en Cola y Canales Conectados (Desktop + Móvil `/m`).
2. **`02_flow_builder_desktop_mobile.jpg`:** Flow Builder Híbrido (Canvas `@xyflow/react` + Simulador DM en Desktop | Card-Flow Stepper táctil en Móvil `/m`).
3. **`03_inbox_crm_desktop_mobile.jpg`:** Live Chat / Inbox Omnicanal 3 columnas + Perfil CRM + botón Lime "Tomar Control" (Desktop + Móvil `/m`).
4. **`04_studio_ai_brag_desktop_mobile.jpg`:** Studio AI Posts Multimodal + Generador Reels `/brag` con storyboard `9:16`, selector de portada y envío a colas (Desktop + Móvil `/m`).
5. **`05_queues_channels_drawer_desktop_mobile.jpg`:** Colas ServerMon (`1m / 5m / 5h / Repositorio / Historial`), Canales OAuth y **Bottom Drawer (`≡`) abierto en Móvil `/m`** con módulos secundarios + switches Tema y Mock/Supabase.
6. **`06_dark_smoke_auth_responsive_showcase.jpg`:** Demostración completa en **Dark Smoke Mode**, pantalla de **Auth & Multi-Workspace Security** y matriz comparativa de breakpoints (`xl → md → xs /m`).

---

## 9. Criterios de Aceptación Verificables (`CA-XX`)

- [ ] **CA-01:** `packages/core` compila con `tsc --noEmit` en modo estricto y pasa verificación de cero referencias a `window`, `document` o `react-dom`.
- [ ] **CA-02:** Con `VITE_DATA_SOURCE=mock`, todos los módulos (Dashboard, Flujos + Simulador DM, Inbox + Takeover, Contactos `TanStack Table`, Studio AI, Reels `/brag`, Colas `1m/5m/5h/Repo/Historial`, Canales y Switcher de Workspaces) son 100% navegables e interactivos sin credenciales externas.
- [ ] **CA-03:** Cambiar `VITE_DATA_SOURCE=supabase` en `.env` conmuta toda la capa de servicios y storage a Supabase sin modificar componentes UI.
- [ ] **CA-04:** Las políticas RLS en las migraciones SQL aíslan estrictamente todos los registros por `workspace_id` y validan roles RBAC (`owner`, `admin`, `agent`, `editor`).
- [ ] **CA-05:** El Dual Theme (`light-smoke` default y `dark-smoke`) alterna instantáneamente todos los colores vía tokens CSS semánticos; `oxlint` y auditoría CSS confirman cero colores arbitrarios hardcodeados en componentes de negocio.
- [ ] **CA-06:** `useResponsiveMode` / `useBreakpoint` / `useViewport` adaptan automáticamente Desktop (`/`) ↔ Móvil (`/m`), ajustando columnas de Cards y tamaños tipográficos sin desbordamiento horizontal en `375px`, `768px`, `1024px` y `1440px`.
- [ ] **CA-07:** El Flow Builder renderiza el Canvas interactivo (`@xyflow/react`) en Desktop y el Card-Flow Stepper vertical en Móvil `/m` compartiendo el mismo estado JSON, y el Simulador DM ejecuta las ramas condicionales en vivo.
- [ ] **CA-08:** Las colas respetan prioridad `urgent_1m > immediate_5m > scheduled_5h` con formato horario `America/Caracas` (`-04:00`) y republicación 1-click desde Historial.
- [ ] **CA-09:** Compuerta QA en verde: `oxlint` con 0 errores, `npx tsc --noEmit` en verde, build de producción Vite limpio y tests unitarios/integración (Zod, simulador de flujos, UTC-4 y adaptadores Mock/Supabase) pasando al 100%.
