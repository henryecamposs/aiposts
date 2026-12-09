# Especificación SDD — Módulo Publicaciones Meta + Mensajería Unificada + Compositor Rico + IA Dual por Canal

> **Fecha y hora:** `2026-12-08 20:27:08-04:00`  
> **Proyecto:** `205 - 🚀 AIPosts` (`https://aiposts.dpana.com.ve`)  
> **Estado:** `Pendiente de aprobación del usuario (Fase 1 SDD)`

---

## a) Reglas de Negocio

### 1. Nuevo Módulo `Publicaciones` (Facebook & Instagram + Analíticas + Modal)
1. **Sincronización real de publicaciones y métricas Meta:**
   - El sistema obtiene las publicaciones recientes de **Instagram** (`/{igUserId}/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count,insights...`) y **Facebook Page** (`/{pageId}/posts?fields=id,message,created_time,permalink_url,full_picture,shares,reactions.summary(true),comments.summary(true)...`), persistiendo/cacheando en Supabase (`social_posts` + `social_post_comments`) por `workspace_id`.
   - Para métricas donde Meta restringe `saved` o `shares` en Instagram/Facebook según tipo de medio, se registra el valor real devuelto por Insights (`saved`, `shares`, `reach`) y `0` cuando no aplica sin inventar cifras falsas.
2. **Analíticas de redes por pestañas (Tabs):**
   - Tabs: **`Resumen Global`**, **`Instagram`**, **`Facebook`**.
   - Cada tab muestra totales del período / catálogo cargado: **Me gusta**, **Compartidos**, **Comentarios**, **Guardados** y **Publicaciones activas**, con comparativa visual limpia sin "AI Slop".
3. **Listado ordenable de publicaciones:**
   - Criterios de ordenamiento obligatorios: **`Más me gusta`**, **`Más compartidos`**, **`Comentarios recientes`**, **`Fecha de publicación`**, además de filtro de canal (`Todas` | `Instagram` | `Facebook`).
4. **Vista Modal de Publicación e Historial de Conversaciones:**
   - Al hacer clic en cualquier publicación (desde el módulo **Publicaciones** o desde la tarjeta miniatura en el header de **Mensajes**), se abre un **Modal** con:
     - Vista completa de imagen/video, caption, fecha (UTC-4), métricas (`👍/❤️`, `🔁`, `💬`, `🔖`) y enlace directo a la red.
     - Lista cronológica unificada de todos los **comentarios y respuestas** de esa publicación (sin separar ni filtrar por un único usuario).
     - En cada comentario: botón/icono para **Responder en publicación** (publica `POST /{commentId}/replies` prefijando `@username`) y botón/icono para **Responder por DM** (envía Private Reply DM o DM directo al usuario desde ese mismo comentario y lo sincroniza al Inbox).

### 2. Mensajes y Agentes (`InboxModule`) — Consolidación, Visibilidad y Contexto
1. **Consolidación por usuario (eliminación de contactos duplicados en la lista):**
   - Un mismo usuario de Instagram (`@henryecamposs` / `ig_user_id` o handle normalizado) o Facebook debe consolidarse en **una sola conversación por canal y workspace**, evitando crear hilos duplicados por cada `ig_comment:<commentId>` como ocurría anteriormente.
   - Tanto los **Mensajes Directos (DM)** como los **Comentarios en Publicaciones** provenientes de ese usuario entran a su único hilo cronológico en el CRM.
2. **Distinción visual inmediata en la lista de conversaciones:**
   - **Ícono con color de marca de la app de mensajería** junto a cada chat:
     - WhatsApp (`#25D366`), Instagram (`#E1306C`), Facebook (`#0084FF`), TikTok (`#00F2EA` / `#111827`).
   - **No leídos en negrita:** Las conversaciones con `unreadCount > 0` renderizan nombre y preview en **`font-bold`** con indicador numérico claro; las leídas renderizan con peso regular.
   - **Filtro Leídos / No leídos:** Selector integrado junto a los pills de canal (`Todos` | `No leídos` | `Leídos`) que filtra en cliente/consulta sobre el canal seleccionado.
3. **Diferenciación de mensajes originados en publicaciones y salto directo al Modal:**
   - Todo mensaje cuyo origen sea un comentario en publicación (`sourceType === 'post_comment'`) lleva:
     - **Borde izquierdo destacado `accent`** (`border-l-4 border-accent`).
     - Badge del post asociado y metadata (`sourcePostId`, `sourceCommentId`, `sourcePostThumbnail`, `sourcePostTitle`, `sourcePlatform`).
     - En cada mensaje de comentario o en la barra de respuesta del hilo: selector rápido para enviar la respuesta **Al DM directo** (`replyTarget: 'dm'`) o **En la publicación mencionando `@usuario`** (`replyTarget: 'comment'`).
   - **Header Card con Thumbnail de Publicación:** Cuando el chat abierto tiene mensajes asociados a una publicación (tomando la publicación más reciente o el comentario seleccionado), el header del chat muestra una **tarjeta compacta (`Card`) con el thumbnail y título de la publicación**. Al hacer clic en esa tarjeta, la app navega al módulo **`Publicaciones`** y abre automáticamente esa publicación en su **Modal**.

### 3. Compositor Enriquecido en Chats
1. El compositor de `InboxModule` soporta envío real desde Web + Desktop/Móvil de:
   - **Emoticones:** Selector de emojis integrado en el compositor que inserta en la posición del cursor.
   - **Links:** Botón/modal compacto de enlace (`URL + texto opcional`) y renderizado enriquecido de URLs clickeables en las burbujas.
   - **Imágenes (`image/*`):** Subida segura a Supabase Storage (`aiposts-media/chat-attachments/...`) + preview en burbuja + despacho por WhatsApp Cloud API (`type: "image"`) y Meta Graph API (`attachment.type: "image"`).
   - **Audio (`audio/*` o nota de voz):** Subida/grabación a Supabase Storage + reproductor `<audio>` en burbuja + envío API (`type: "audio"`).
   - **Documentos (`application/pdf`, Office, `.txt`, etc.):** Subida a Supabase Storage + tarjeta descargable con nombre de archivo en burbuja + envío API (`type: "document"` / `"file"`).

### 4. IA Dual por Tenant + System Prompts por Canal + Plantillas por Modelo de Negocio
1. **Proveedores de IA configurables por Workspace (en Ajustes / Cuentas):**
   - **Opción 1 (`custom_key`):** El tenant selecciona **`Gemini`** (`gemini-2.5-flash`) o **`ChatGPT / OpenAI`** (`gpt-4o-mini` / `gpt-4o`), e introduce su propia **API Key**. La clave se almacena en servidor/DB (`workspace_ai_settings`) accesible solo mediante RLS de propietarios/admins y al Worker en servidor (al frontend solo se devuelve `hasApiKey: true` y máscara `••••XXXX`).
   - **Opción 2 (`aipos_api`):** Usa el motor integrado de `aipos-api` sin requerir clave del usuario.
   - Interruptor maestro por cuenta/canal: **"Permitir que la IA responda automáticamente cuando 'Asistente activo' esté encendido en un chat"**.
2. **System Prompts por Canal + Plantillas de Negocio:**
   - Un **System Prompt Genérico** por defecto (editable) + overrides configurables por canal (**WhatsApp**, **Instagram**, **Facebook**, **General**).
   - **Selector de Plantillas** con carga en 1 clic:
     - `Genérico (Atención al Cliente)`
     - `Ventas / Retail`
     - `Soporte Técnico`
     - `Marca Personal / Creador`
     - `Salud / Clínica`
     - `Restaurante / Gastronomía`
     - `Inmobiliaria`
     - `Tecnología / SaaS`
3. **Ejecución en vivo en chats (`Asistente activo` = `!botPaused`):**
   - Cuando entra un mensaje de cliente por **WhatsApp**, **Instagram** (DM o comentario si está habilitado) o **Facebook Messenger**, si el canal tiene automatización IA habilitada y la conversación tiene `bot_paused = false`, el Worker `bot-dpanasoft` resuelve la configuración IA del workspace (`aipos_api` o `gemini`/`openai` con su clave y el system prompt del canal correspondiente o el genérico), genera la respuesta con memoria reciente del hilo y la envía realmente al cliente guardando `sender_type = 'bot'` en Supabase.

---

## b) Contratos de Datos e Interfaces Compartidas

### 1. Migración PostgreSQL (`supabase/migrations/YYYYMMDDHHMMSS_social_posts_inbox_rich_ai.sql`)
* **Tabla `public.social_posts`:**
  - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
  - `workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE`
  - `platform TEXT NOT NULL CHECK (platform IN ('instagram', 'facebook'))`
  - `external_post_id TEXT NOT NULL`
  - `permalink TEXT`
  - `caption TEXT NOT NULL DEFAULT ''`
  - `media_type TEXT NOT NULL DEFAULT 'IMAGE'` (`IMAGE | VIDEO | CAROUSEL_ALBUM | LINK | STATUS`)
  - `media_url TEXT`
  - `thumbnail_url TEXT`
  - `likes_count INT NOT NULL DEFAULT 0`
  - `comments_count INT NOT NULL DEFAULT 0`
  - `shares_count INT NOT NULL DEFAULT 0`
  - `saves_count INT NOT NULL DEFAULT 0`
  - `reach_count INT NOT NULL DEFAULT 0`
  - `published_at TIMESTAMPTZ NOT NULL`
  - `last_comment_at TIMESTAMPTZ`
  - `synced_at TIMESTAMPTZ NOT NULL DEFAULT now()`
  - `UNIQUE (workspace_id, platform, external_post_id)`
* **Tabla `public.social_post_comments`:**
  - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
  - `workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE`
  - `social_post_id UUID NOT NULL REFERENCES public.social_posts(id) ON DELETE CASCADE`
  - `parent_comment_id UUID REFERENCES public.social_post_comments(id) ON DELETE CASCADE`
  - `external_comment_id TEXT NOT NULL`
  - `author_external_id TEXT`
  - `author_username TEXT NOT NULL`
  - `is_own_reply BOOLEAN NOT NULL DEFAULT false`
  - `text TEXT NOT NULL`
  - `commented_at TIMESTAMPTZ NOT NULL`
  - `UNIQUE (workspace_id, external_comment_id)`
* **Extensiones en `public.messages`:**
  - `source_type TEXT NOT NULL DEFAULT 'dm' CHECK (source_type IN ('dm', 'post_comment'))`
  - `source_post_id UUID REFERENCES public.social_posts(id) ON DELETE SET NULL`
  - `source_external_post_id TEXT`
  - `source_external_comment_id TEXT`
  - `attachment_name TEXT`
  - `attachment_mime TEXT`
  - `reply_target TEXT CHECK (reply_target IN ('dm', 'comment'))`
* **Tabla `public.workspace_ai_settings` (protegida por RLS `owner`/`admin`):**
  - `workspace_id UUID PRIMARY KEY REFERENCES public.workspaces(id) ON DELETE CASCADE`
  - `provider_mode TEXT NOT NULL DEFAULT 'aipos_api' CHECK (provider_mode IN ('aipos_api', 'gemini', 'openai'))`
  - `auto_reply_enabled BOOLEAN NOT NULL DEFAULT true`
  - `model_name TEXT NOT NULL DEFAULT 'aipos-text'`
  - `encrypted_api_key TEXT` (nunca expuesta por `SELECT` estándar en frontend; gestionada vía vista/RPC o endpoint Worker)
  - `business_template TEXT NOT NULL DEFAULT 'generic'`
  - `generic_system_prompt TEXT NOT NULL`
  - `channel_prompts JSONB NOT NULL DEFAULT '{}'::jsonb` (`{ whatsapp?: string, instagram?: string, facebook?: string, web?: string }`)
  - `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`
* **Realtime:** Agregar `social_posts`, `social_post_comments` y `workspace_ai_settings` si aplica, además de políticas RLS usando `public.is_workspace_member(...)`.

### 2. Contratos TypeScript en `@aiposts/core` (`packages/core/src/types/index.ts`)
```ts
export type AiProviderMode = 'aipos_api' | 'gemini' | 'openai';
export type AiBusinessTemplateId =
  | 'generic'
  | 'sales'
  | 'support'
  | 'personal_brand'
  | 'health'
  | 'restaurant'
  | 'real_estate'
  | 'saas_tech';

export type InboxMessageType = 'text' | 'image' | 'audio' | 'document' | 'link';
export type InboxReadFilter = 'all' | 'unread' | 'read';
export type PostSortOrder = 'likes' | 'shares' | 'recent_comments' | 'published_at';

export interface WorkspaceAiConfig {
  workspaceId: string;
  providerMode: AiProviderMode;
  autoReplyEnabled: boolean;
  modelName: string;
  hasCustomApiKey: boolean;
  maskedApiKey?: string;
  businessTemplate: AiBusinessTemplateId;
  genericSystemPrompt: string;
  channelPrompts: Partial<Record<SocialChannelType, string>>;
  updatedAtIso: string;
}

export interface SocialPostCommentItem {
  id: string;
  socialPostId: string;
  parentCommentId?: string;
  externalCommentId: string;
  authorExternalId?: string;
  authorUsername: string;
  isOwnReply: boolean;
  text: string;
  commentedAtIso: string;
  commentedAtLabel: string;
  replies?: SocialPostCommentItem[];
}

export interface SocialPostItem {
  id: string;
  workspaceId: string;
  platform: 'instagram' | 'facebook';
  externalPostId: string;
  permalink?: string;
  caption: string;
  mediaType: string;
  mediaUrl?: string;
  thumbnailUrl?: string;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  savesCount: number;
  reachCount: number;
  publishedAtIso: string;
  publishedAtLabel: string;
  lastCommentAtIso?: string;
  comments: SocialPostCommentItem[];
}
```
* Extensión a `InboxMessage`: `msgType?: InboxMessageType`, `sourceType?: 'dm' | 'post_comment'`, `sourcePostId?: string`, `sourceExternalPostId?: string`, `sourceExternalCommentId?: string`, `sourcePostThumbnail?: string`, `sourcePostTitle?: string`, `attachmentName?: string`, `attachmentMime?: string`.

---

## c) Endpoints / APIs / Worker (`workers/bot-dpanasoft`)

Todos los endpoints CRM requieren JWT válido de Supabase (`Authorization: Bearer <token>`) validado con membresía del workspace:
1. **`POST /api/crm/sync-social-posts`** (`{ workspaceId }`):
   - Sincroniza feed de publicaciones + métricas (`likes`, `comments`, `shares`, `saves`) + árbol de comentarios y respuestas de **Instagram** (`/{igUserId}/media`) y **Facebook Page** (`/{pageId}/posts`) hacia `social_posts` y `social_post_comments`.
2. **`POST /api/crm/reply-post-comment`** (`{ workspaceId, socialPostId, commentId, text, target: 'comment' | 'dm', mentionUsername?: string }`):
   - Si `target === 'comment'`: publica respuesta pública debajo del comentario mencionando `@mentionUsername` (`POST /{commentId}/replies` en IG o `POST /{commentId}/comments` en FB) y sincroniza al hilo del post + al inbox unificado del usuario.
   - Si `target === 'dm'`: envía mensaje directo / Private Reply (`POST /{pageId}/messages`) y guarda en la conversación unificada del usuario en Supabase.
3. **`POST /api/crm/sync-social-inbox`** (actualizado):
   - Al sincronizar comentarios de IG/FB, agrupa el contacto por usuario (`ig_user:<authorExternalId>` o `ig_handle:<username>` si falta ID numérico) en lugar de crear un contacto distinto por cada `commentId`, adjuntando `source_type = 'post_comment'`, `source_post_id` y `source_external_comment_id` en cada fila de `messages`.
   - Fusiona retroactivamente registros antiguos duplicados de `ig_comment:*` del mismo `@username` para limpiar el inbox actual sin pérdida de historial.
4. **`POST /api/crm/send-message`** (actualizado):
   - Acepta `{ conversationId, text, senderType, msgType?: 'text'|'image'|'audio'|'document'|'link', mediaUrl?, attachmentName?, replyMode?: 'dm'|'comment', targetCommentId?, mentionUsername? }`.
   - Despacha texto, imagen, audio o documento por **WhatsApp Cloud API**, **Messenger**, **Instagram DM** o **Comentario en Post con `@mención`** según `replyMode`.
5. **`GET / POST /api/crm/ai-settings`** (`{ workspaceId, providerMode, autoReplyEnabled, modelName, apiKey?, businessTemplate, genericSystemPrompt, channelPrompts }`):
   - Lee configuración enmascarada y persiste `encrypted_api_key` + prompts en `workspace_ai_settings` (solo `owner`/`admin`).
   - En `/webhook` (WhatsApp, Messenger e Instagram), si `!botPaused` y `auto_reply_enabled = true`, genera la respuesta usando `aipos-api`, `Gemini` o `OpenAI` con el prompt del canal correspondiente y la envía automáticamente.

---

## d) Componentes / Interfaces de Usuario y su Estado

1. **Navegación (`AdaptiveShell.tsx`):**
   - Nueva sección **`Publicaciones`** (`AppSectionId = 'publications'`, ícono `Newspaper`/`LayoutGrid`) en Desktop y Drawer móvil (`Publicaciones FB & IG`), manteniendo Tokens Light/Dark Smoke sin "AI Slop".
2. **Módulo `PublicationsModule.tsx` (`apps/web/src/components/modules/publications/PublicationsModule.tsx`):**
   - **Header con Tabs de Analíticas:** `Resumen Global` | `Instagram` | `Facebook` + botón `Sincronizar publicaciones`.
   - **Tarjetas KPI por Tab:** `Me gusta`, `Compartidos`, `Comentarios`, `Guardados`, `Total posts`.
   - **Barra de Filtros y Orden:** Selector `Más me gusta` | `Más compartidos` | `Comentarios recientes` | `Fecha de publicación` + filtro red + búsqueda de caption.
   - **Grid de Publicaciones:** Cards limpias con thumbnail/media, badge de canal con color oficial, caption truncado, fecha (`UTC-4`) y métricas en vivo (`❤️`, `🔁`, `💬`, `🔖`).
   - **Modal de Publicación (`ModalDialog maxWidth="3xl"`):** Muestra media completa, caption, métricas y **todos los comentarios y conversaciones de esa publicación sin agrupar por usuario único**, con botones por comentario (`Responder en post @usuario` y `Enviar al DM`) y formulario reactivo con feedback optimista.
   - Soporta pre-apertura directa vía store (`selectedPublicationId` / `openPublicationModalId` en Zustand) cuando se hace clic desde el header de un chat en **Mensajes**.
3. **Módulo `InboxModule.tsx` (actualizado):**
   - **Lista izquierda:**
     - Ícono con color oficial de cada red (`WhatsApp`, `Instagram`, `Facebook`, `TikTok`).
     - Píldoras de filtro de canal + píldoras de estado **`Todos` | `No leídos` | `Leídos`**.
     - Conversaciones no leídas resaltadas en **`font-bold`** + badge numérico en `accent`.
   - **Panel central:**
     - **Card de Publicación en Header:** si la conversación activa incluye comentarios de publicaciones, card interactiva con thumbnail + título del post + botón `Ver publicación` (navega a `Publicaciones` y abre su Modal).
     - **Burbujas de mensajes:** mensajes con `sourceType === 'post_comment'` llevan **borde izquierdo `accent`** (`border-l-4 border-accent`), etiqueta de comentario en publicación y accesos rápidos **`Responder en DM`** / **`Responder en Post @usuario`**. Renderizado nativo de **imágenes**, **reproductor de audio**, **tarjetas de documentos** y **links clickeables**.
     - **Compositor Enriquecido:** botones dedicados para **Emoticones** (popover grid de emojis), **Link**, **Imagen**, **Audio** (archivo o grabación micrófono) y **Documento**, además de selector de destino cuando la conversación viene de un comentario (`Enviar al DM` vs `Comentar post con @mención`).
4. **Configuración de IA Dual y Prompts en `SettingsModule.tsx`:**
   - Nueva sección **"Asistente IA y Prompts por Canal"** (React Hook Form + Zod):
     - Selector de proveedor (**`IA Integrada aipos-api`** vs **`API Key Propia: Gemini / ChatGPT`**) + input seguro de API Key (enmascarado al estar guardado) + selector de modelo + switch **"Responder automáticamente cuando 'Asistente activo' esté encendido en un chat"**.
     - **Selector de Plantillas por Modelo de Negocio** (`Genérico`, `Ventas`, `Soporte`, `Marca Personal`, `Salud`, `Restaurante`, `Inmobiliaria`, `Tecnología SaaS`) que rellena/actualiza el System Prompt al instante.
     - Tabs por canal (**`Genérico (Base)`**, **`WhatsApp`**, **`Instagram`**, **`Facebook`**) para editar el System Prompt específico de cada canal.

---

## Criterios de Aceptación Verificables (QA Loop)
1. Migración SQL aplicada en Supabase con RLS verificado; 0 errores en `npx tsc --noEmit`, `npx oxlint` y `npm run build` / Vitest.
2. En `Mensajes -> Instagram`, `@henryecamposs` aparece **consolidado en una sola conversación** (no duplicado por comentario), mostrando sus comentarios con **borde izquierdo `accent`**, filtro `No leídos / Leídos`, ícono con color de red y Card con thumbnail del post en el header.
3. Al hacer clic en la Card del header en `Mensajes`, abre automáticamente el **Modal de esa publicación** en el módulo **`Publicaciones`**, donde se visualizan métricas (`Me gusta`, `Compartidos`, `Comentarios`, `Guardados`), tabs de analíticas y botones funcionales de respuesta en publicación (`@mención`) y al DM.
4. El compositor envía emoticones, links, imágenes, audio y documentos subidos a Storage y reflejados en Supabase + canal de salida.
5. En `Ajustes`, se puede alternar entre `aipos-api`, `Gemini` o `ChatGPT (OpenAI)` con clave propia, elegir plantillas por rubro y editar el System Prompt por canal, verificado de extremo a extremo contra Supabase y Worker desplegado.
