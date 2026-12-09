<!-- Fecha y hora: 2026-12-09 13:03:20-04:00 -->
# Especificación SDD: Disparadores por Publicación (IG/FB) y Control de Bots por Canal (Worker vs AIPosts)

**Estado:** Pendiente de aprobación del usuario  
**Fecha:** `2026-12-09 13:03:20-04:00`  
**Alcance:** `packages/core`, `apps/web` (`FlowsModule`, `BotNodeInspector`), `workers/bot-dpanasoft`, `supabase/migrations`

---

## a) Reglas de Negocio

1. **Disparador de Publicaciones (`post_comment_or_like`, `post_comment`, `post_like_reaction`) con Publicaciones Reales (IG / FB):**
   - En plantillas y en el inspector del nodo disparador (`BotNodeInspector`), el usuario puede elegir entre tres modos de coincidencia de publicación (`postMatchMode`):
     1. **`specific_post` (Publicación específica):** El usuario selecciona una publicación real de **Instagram** o **Facebook** proveniente de `social_posts` (mostrando red `IG`/`FB`, thumbnail, caption resumido y fecha).
     2. **`caption_match` (Texto o hashtag en la publicación):** El usuario define una o más frases/hashtags en `postCaptionKeywords` (ej. `Gran oferta`, `#granoferta`). El disparador se activa en **cualquier** publicación de IG/FB cuyo `caption` contenga alguno (o todos, según `postCaptionMatchLogic`) de esos textos/hashtags (comparación insensible a mayúsculas/tildes).
     3. **`all_posts` (Todas las publicaciones):** Se ejecuta sobre cualquier publicación de los canales habilitados en el flujo.
   - Se mantiene compatibilidad con `keywords` del comentario (palabras clave que escribe el usuario al comentar, o vacío para cualquier comentario) y con `autoPublicCommentReply`.

2. **Activación Real de Bots de AIPosts en los Canales Seleccionados:**
   - Cuando un `AutomationFlow` pasa a estado `active`, el Worker `botdpanasoft` evalúa y ejecuta realmente sus nodos en los canales configurados en `flow.channels` (`whatsapp`, `instagram`, `facebook`, `web_widget`), tanto en webhooks entrantes de WhatsApp como en comentarios/DMs de Instagram y Facebook.

3. **Cesión de Canal y Coexistencia (Bot Worker vs Bot AIPosts):**
   - Cada canal conectado del workspace (`connected_channels`) soporta una política explícita de automatización (`bot_execution_mode`):
     - **`worker_only`:** Solo responde el Bot Worker actual (ej. Kalixto en WhatsApp). Los flujos de AIPosts no responden en ese canal.
     - **`aiposts_only`:** Se **desactiva** el Bot Worker en ese canal y se **cede el control total** a los flujos/plantillas activos de AIPosts.
     - **`both` (Ambos bots):** Modo híbrido/colaborativo. AIPosts evalúa primero sus flujos y disparadores activos (por publicación, hashtag o palabra clave); si hay coincidencia, responde el flujo de AIPosts. Si no hay coincidencia (o el flujo delega a IA), el Bot Worker / Asistente IA responde con la información del negocio para no dejar al cliente sin respuesta.
   - **Solicitud de permiso al activar un bot o canal:**
     - Al pulsar **Activar Bot** o habilitar un canal que ya tiene otro motor activo (ej. WhatsApp con Bot Worker activo), el frontend abre un diálogo de autorización donde el usuario elige explícitamente para cada canal afectado:
       - *Ceder canal a AIPosts (desactivar Bot Worker)*,
       - *Usar ambos bots juntos (AIPosts + Bot Worker)*, o
       - *Mantener solo Bot Worker*.
     - También se podrá cambiar esta política en cualquier momento por canal desde la barra de canales del flujo o en **Canales**.

---

## b) Contratos de Datos / Interfaces Compartidas (`@aiposts/core`)

### 1. Extensión de `TriggerNodeConfig` (`packages/core/src/types/bots-commerce.ts`)
```ts
export type PostMatchMode = 'specific_post' | 'caption_match' | 'all_posts';

export interface TriggerNodeConfig {
  triggerType: BotTriggerType;
  keywords: string[];
  matchMode: 'contains' | 'exact' | 'any';
  // Selección real de publicación y filtro por texto/hashtag del post
  postMatchMode?: PostMatchMode;
  targetPostId?: string;               // UUID interno en social_posts
  targetPostExternalId?: string;       // external_post_id de IG o FB
  targetPostPlatform?: 'instagram' | 'facebook';
  targetPostLabel?: string;
  postCaptionKeywords?: string[];      // Ej: ["Gran oferta", "#granoferta"]
  postCaptionMatchLogic?: 'any' | 'all';
  autoPublicCommentReply?: string;
  inactivityHoursForWelcome?: number;
  webhookKey?: string;
}
```

### 2. Política de Bot por Canal (`packages/core/src/types/index.ts` / `bots-commerce.ts`)
```ts
export type ChannelBotExecutionMode = 'worker_only' | 'aiposts_only' | 'both';

export interface ChannelBotPolicy {
  channel: SocialChannelType;
  executionMode: ChannelBotExecutionMode;
  workerEnabled: boolean;
  aipostsEnabled: boolean;
  consentGrantedAt?: string;
}
```

### 3. Esquema Supabase (nueva migración SQL)
- Añadir columna en `public.connected_channels`:
  - `bot_execution_mode TEXT NOT NULL DEFAULT 'both' CHECK (bot_execution_mode IN ('worker_only', 'aiposts_only', 'both'))`
  - `bot_consent_updated_at TIMESTAMPTZ`
- Asegurar que `public.automation_flows` sea consultable por el Worker (via `SUPABASE_SECRET_KEY`) con columnas `id, workspace_id, name, status, channels, trigger_type, nodes, edges`.

---

## c) Endpoints / Contratos de Comunicación (`workers/bot-dpanasoft`)

1. **`GET /api/crm/channel-bot-policies?workspace_id=...`**
   - Devuelve las políticas actuales (`worker_only` | `aiposts_only` | `both`) por canal (`whatsapp`, `instagram`, `facebook`) para el workspace.
2. **`POST /api/crm/channel-bot-policies`**
   - Body: `{ workspace_id, channel, execution_mode: 'worker_only' | 'aiposts_only' | 'both', granted_by_user: boolean }`
   - Persiste la cesión/activación en `connected_channels` y sincroniza el estado en tiempo real.
3. **Evaluación en tiempo real en Webhooks:**
   - **WhatsApp (`bot-engine.ts`):** Antes de responder con Kalixto, consulta `connected_channels.bot_execution_mode` para `whatsapp` y `automation_flows` activos con `channels` incluyendo `'whatsapp'`:
     - Si `worker_only`: ejecuta flujo actual de Kalixto sin evaluar `automation_flows`.
     - Si `aiposts_only`: ejecuta exclusivamente los `automation_flows` activos (y si ningún flujo coincide y el usuario tiene IA de canal configurada, usa el asistente IA de AIPosts). No ejecuta el menú hardcoded de Kalixto.
     - Si `both`: evalúa primero `automation_flows` activos; si hay match, ejecuta el flujo de AIPosts y registra en `messages`; si no hay match, continúa con el Bot Worker (Kalixto / IA) con la información del negocio.
   - **Instagram / Facebook (`index.ts` → `handleMetaSocialWebhook`):**
     - Consulta `bot_execution_mode` del canal (`instagram` o `facebook`) y `automation_flows` activos.
     - Para eventos de comentario/reacción en publicación, obtiene el `caption` de `social_posts` (por `external_post_id`, o fallback desde Graph API) y evalúa `postMatchMode` (`specific_post`, `caption_match` buscando texto/`#hashtag`, o `all_posts`) + `keywords` del comentario.
     - Ejecuta las acciones del flujo (DM / respuesta al comentario / nodo IA) respetando las políticas de Meta (`allowPublicFallback: false` en DMs explícitos).

---

## d) Componentes UI y Estado (`apps/web`)

1. **`BotNodeInspector.tsx` (Panel de configuración del Disparador):**
   - Cuando `triggerType` es `post_comment_or_like`, `post_comment` o `post_like_reaction`:
     - Selector segmentado para `postMatchMode`:
       - **Publicación específica**
       - **Texto / Hashtag en post**
       - **Todas las publicaciones**
     - En **Publicación específica**: filtro rápido (`Todas` / `Instagram` / `Facebook`) + selector visual de publicaciones reales desde `useSocialPostsQuery` (thumbnail, icono IG/FB, caption y fecha).
     - En **Texto / Hashtag en post**: input para frases o hashtags separados por coma (ej. `Gran oferta, #granoferta`), pills removibles y selector `Coincidir con cualquiera` / `Coincidir con todos`, más vista previa en vivo de cuántas publicaciones actuales coinciden.
2. **`FlowsModule.tsx` (Plantillas y Activación del Bot por Canal):**
   - Al usar una plantilla de publicaciones o activar/editar canales de un flujo:
     - Muestra el estado actual de ejecución de cada canal (`Solo Worker`, `Solo AIPosts`, `Ambos bots`).
     - Al activar un bot (`toggleFlow`) o marcar un canal (especialmente `WhatsApp`), si el canal tiene `worker_only` o aún no se ha confirmado cesión/coexistencia para AIPosts, abre el **Modal de Permiso de Canal** (`ChannelConsentModal`) para que el usuario decida:
       - *Ceder canal a AIPosts (desactivar Bot Worker)*,
       - *Usar ambos bots (AIPosts + Worker)*, o
       - *Cancelar / Mantener solo Worker*.
   - Muestra badges claros por canal junto al botón `Activar / Pausar Bot` indicando qué motor está operando en cada red.
