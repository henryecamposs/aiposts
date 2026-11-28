# Especificación Técnica SDD v1.1: **Conexión 1-Clic Multi-Tenant con Meta (Tech Provider, Proveedores Seleccionables por Canal, Baileys Opcional de Alto Riesgo y Legales `dpana.com.ve`)**

> **Fecha y hora:** `2026-11-28 11:15:00-04:00`  
> **Proyecto:** `AIPosts` (`205 - 🚀 AIPosts`) + Soporte Legal/Backend en `dpanasoft-web` (`https://www.dpana.com.ve`)  
> **Archivo:** `specs/meta-one-click-onboarding.spec.md`  
> **Autor:** Henry Campos (dPana Soft) & Antigravity SDD Lead  
> **Estado:** `APPROVED — IN IMPLEMENTATION (LOOP AUTÓNOMO)`  
> **Portfolio Meta Oficial:** `dPana Soft` (`dpana.com.ve`)  
> **Dependencia Base:** `specs/aiposts-core-platform.spec.md`

---

## 0. Addendum Aprobado v1.1 — Proveedores Seleccionables por Canal y Dominio `dpana.com.ve`

Al conectar **WhatsApp** o **Instagram**, la compañía cliente puede elegir el modo de conexión más conveniente para su etapa actual:

1. **WhatsApp — 3 Proveedores Seleccionables:**
   - **Opción A (Recomendada · Gratis en ventana 24h):** `whatsapp_cloud_official` — Meta WhatsApp Cloud API (Embedded Signup + Coexistencia). Respuestas de atención al cliente en ventana de 24h sin costo por conversación + número de pruebas oficial inmediato.
   - **Opción B (Compañía con API propia):** `whatsapp_byo_api` — La empresa ingresa sus propias credenciales (`phone_number_id`, `waba_id`, `access_token`) siguiendo la guía interactiva de activación paso a paso incluida en AIPosts.
   - **Opción C (Opcional Experimental · Alto Riesgo — Baileys QR):** `whatsapp_baileys_qr` — Bot genérico desacoplado (`apps/server/src/baileys/`) que **NO requiere WhatsApp Business** y conecta por Código QR. **Condición obligatoria:** consentimiento explícito de riesgo aceptado por la compañía + guardrails anti-ban integrados (retardo humano 2.5–5.5s, máximo 12 mensajes/min, pausa automática 30 min al detectar mensaje humano `fromMe`).
2. **Instagram — 3 Modos Seleccionables:**
   - **Opción A (Recomendada 1-Clic):** `instagram_login_direct` — Instagram API with Instagram Login (sin Página de Facebook, aprovecha sesión abierta).
   - **Opción B (Pack Negocios Meta):** `facebook_login_business` — Vincula Instagram + Página de Facebook con `config_id` (System User Token).
   - **Opción C (Llave Directa / Pruebas Inmediatas):** `instagram_byo_token` — Permite pruebas con cuentas reales desde el día 1.
3. **Dominio Legal y Backend de Meta (`dpanasoft-web`):**
   - `https://www.dpana.com.ve/legal/privacy` (Política de Privacidad oficial dPana Soft / AIPosts)
   - `https://www.dpana.com.ve/legal/terms` (Términos de Servicio)
   - `https://www.dpana.com.ve/legal/data-deletion` (Instrucciones de borrado de datos)
   - `https://www.dpana.com.ve/api/meta/data-deletion` (Endpoint Edge Runtime `signed_request` HMAC-SHA256 exigido por Meta).

---

## 1. Resumen Ejecutivo y Matriz de Soluciones

El objetivo de esta especificación es lograr que **cualquier comerciante sin conocimientos técnicos** conecte su Instagram, Facebook y WhatsApp a **AIPosts** en **menos de 60 segundos**, aprovechando la **sesión ya abierta en su teléfono o navegador PC**, mientras **AIPosts (como empresa SaaS)** opera cientos o miles de negocios desde **una única Meta App Maestra verificada (Meta Tech Provider)**.

### Comparativa de Métodos de Conexión (Por qué AIPosts supera a ManyChat / BotBuilders)

| Enfoque | Cómo funciona | Fricción para el Comerciante | Riesgo de Bloqueo Meta | Veredicto AIPosts |
| :--- | :--- | :--- | :--- | :--- |
| **1. Arquitectura Oficial Moderna 2026 (Tech Provider + IG Login + WA Coexistence)** | 1 sola App de AIPosts. Usa la sesión ya abierta en el navegador/teléfono del cliente vía OAuth 1-Clic (IG sin Página de FB) y QR/código oficial **WhatsApp Coexistence** (conserva su WhatsApp Business en el celular). | **Mínima (30–60 seg, 2 a 3 toques)**. Cero configuración técnica, cero copiar tokens, cero borrar WhatsApp del celular. | **0% (100% Oficial y aprobado por Meta)** | **✅ SOLUCIÓN PRINCIPAL (Producción)** |
| **2. Enlace Mágico / QR Asistido (Capa UX exclusiva de AIPosts)** | El socio comercial o vendedor genera un link/QR temporal desde AIPosts y lo envía al WhatsApp del dueño del comercio. El dueño lo abre en su celular (donde ya tiene sesión abierta de IG/FB/WA) y autoriza en 2 toques. | **Cero fricción operativa**. El comerciante ni siquiera necesita entrar desde una PC ni recordar claves. | **0% (Envuelve el flujo oficial de Meta)** | **✅ INCLUIDO DE SERIE (Diferenciador clave)** |
| **3. Modo Piloto Rápido / BSP Puente (Fase 0 mientras aprueba App Review)** | Durante los 7–21 días de revisión de Meta, se pueden conectar los primeros clientes piloto como *Testers* en modo Desarrollo (gratis) o vía BSP aliado para WhatsApp (ej. 360dialog) sin frenar ventas. | **Baja** (asistido por equipo AIPosts en piloto). | **0% (Oficial)** | **✅ ESTRATEGIA DE ARRANQUE DÍA 1** |
| **4. Sesiones No Oficiales (Baileys, Evolution API, Scraping de cookies / Puppeteer)** | Captura cookies de sesión del navegador o emula WhatsApp Web / Instagram Web sin API oficial. | Rápido al inicio, pero se desconecta con frecuencia. | **CRÍTICO (Bloqueo permanente de cuenta comercial IG/WA)**. | **❌ PROHIBIDO EN PRODUCCIÓN** *(Pone en riesgo el activo comercial del cliente y la reputación de AIPosts)* |

---

## 2. Arquitectura Multi-Tenant de AIPosts como Empresa (Meta Tech Provider)

**AIPosts NO crea una App de Meta por cliente.** Toda la plataforma funciona bajo el modelo **1 App Maestra → N Workspaces (Empresas Clientes)**:

```mermaid
flowchart TB
    subgraph META["Ecosistema Meta (1 Sola App Maestra: AIPosts Platform)"]
      APP["Meta Business App (Tech Provider Verificado)"]
      IG_API["Instagram API with Instagram Login<br/>(NO requiere Página de FB)"]
      FB_API["Facebook Login for Business<br/>(config_id → System User Token)"]
      WA_API["WhatsApp Embedded Signup<br/>+ Coexistence (Conserva App Celular)"]
      WH_META["Webhook Único Central de Meta<br/>(Firmado HMAC-SHA256)"]
    end

    subgraph CLIENT["Teléfono / PC del Comerciante (Sesión ya abierta)"]
      LINK["Abre AIPosts o Enlace Mágico (/connect/:token)"]
      TAP["Toca 'Conectar' → Meta detecta sesión activa → 'Permitir'"]
    end

    subgraph BACKEND["Backend AIPosts (Supabase Edge Functions → Linveo VPS)"]
      EXCH["meta-oauth-exchange<br/>Intercambia code → Cifra Token AES-256"]
      SUB["Auto-Suscripción Webhooks<br/>POST /{asset_id}/subscribed_apps"]
      WH_IN["meta-webhook-router<br/>Busca external_account_id → workspace_id"]
      ENGINE["Flow Engine + Inbox Live + Echo Takeover"]
      PUB["Queue Publisher (1m/5m/5h)<br/>Reels Container 3-Step + FB Publish"]
    end

    subgraph DB["PostgreSQL + RLS Aislado por Workspace"]
      CH["connected_channels (tokens cifrados)"]
      EV["meta_webhook_events (idempotencia)"]
      OL["channel_onboarding_links (QR mágicos)"]
    end

    LINK --> TAP
    TAP --> IG_API & FB_API & WA_API
    IG_API & FB_API & WA_API -->|"Authorization Code (1 solo uso)"| EXCH
    EXCH --> CH
    EXCH --> SUB
    WH_META -->|"Eventos de los 5,000 comercios"| WH_IN
    WH_IN --> EV
    WH_IN -->|"Resuelve workspace_id"| ENGINE
    PUB --> IG_API & FB_API
```

### ¿Cómo funciona la facturación de Meta con miles de clientes?
- **Instagram DMs, Comentarios y Publicación de Reels/Posts:** **\$0 costo API** para AIPosts y para el cliente (límite oficial: 100 publicaciones API / 24h por cuenta IG).
- **Facebook Messenger y Publicación en Páginas:** **\$0 costo API** para respuestas dentro de la ventana de 24h y publicaciones.
- **WhatsApp Cloud API (Tech Provider):**
  - Las respuestas de servicio al cliente iniciadas por el usuario dentro de la ventana de 24 horas son **GRATIS e ilimitadas**.
  - Si un comercio envía campañas masivas proactivas (plantillas de Marketing), cada cliente vincula su método de pago directo en su WABA durante el Embedded Signup (o AIPosts revende créditos en Fase 2 como Solution Partner). **AIPosts nunca pierde margen por el tráfico del cliente.**

---

## 3. Guía de Configuración Maestra de la Cuenta Meta de AIPosts (Checklist Oficial)

Esta configuración la realiza **Henry Campos / Equipo AIPosts UNA SOLA VEZ** para dar servicio a todas las compañías clientes:

### Fase A — Verificación Corporativa (Día 1 — Prioridad Máxima)
1. **Meta Business Portfolio de AIPosts:** Crear/usar el portafolio empresarial oficial (ej. *dPana Soft / AIPosts*).
2. **Verificación de Dominio:** Verificar el dominio productivo (`aiposts.app` o `aiposts.dpanasoft.com`) mediante registro DNS `TXT`.
3. **Verificación de Negocio (Business Verification):** Subir documento constitutivo / registro fiscal (RIF/EIN/LLC) + comprobante de domicilio/estado bancario + verificación de teléfono/correo corporativo en dominio propio.
4. **URLs Legales Públicas Obligatorias (antes de App Review):**
   - Política de Privacidad: `https://<dominio>/legal/privacy`
   - Términos de Servicio: `https://<dominio>/legal/terms`
   - Endpoint de Eliminación de Datos (Data Deletion Callback): `https://<dominio>/api/meta/data-deletion`

### Fase B — Creación de la App Maestra Única (`AIPosts`)
1. Ir a `developers.facebook.com` → **Crear App** → Tipo: **Negocios (Business)** → Vincular al Business Portfolio verificado.
2. **Branding Seguro:** Usar el isotipo "A" oficial de AIPosts (prohibido incluir logos o palabras reservadas como "Meta", "WhatsApp", "FB", "IG" en el nombre de la App).
3. Agregar los **3 Productos / Casos de Uso** exactos dentro de la misma App:

#### Producto 1: **Instagram Platform → Instagram API with Instagram Login** *(Sin Página de Facebook)*
- **Redirect URI válida:** `https://<dominio>/auth/meta/instagram/callback`
- **Webhook Callback:** `https://<dominio>/api/meta/webhook` (Campos suscritos: `messages`, `messaging_postbacks`, `comments`, `mentions`).
- **Permisos (Scopes) a solicitar en App Review:**
  - `instagram_business_basic` (perfil, handle, foto)
  - `instagram_business_manage_messages` (leer y responder DMs)
  - `instagram_business_manage_comments` (disparar bot cuando comentan "PRECIO", "INFO")
  - `instagram_business_content_publish` (publicar fotos, carruseles y Reels desde Colas)

#### Producto 2: **Facebook Login for Business** *(Páginas + Messenger)*
- Crear una **Configuración (`config_id`)** en *Facebook Login for Business → Configurations*:
  - **Nombre:** `AIPosts_Pages_Messenger_Onboarding`
  - **Tipo de Token:** `Business Integration System User Access Token` *(crítico: no se rompe si un empleado del cliente cambia su contraseña o deja la empresa)*.
  - **Permisos incluidos:**
    - `pages_show_list`
    - `pages_read_engagement`
    - `pages_manage_metadata` (necesario para suscribir webhooks automáticamente)
    - `pages_messaging` (bot Messenger y bandeja unificada)
    - `pages_manage_posts` (publicación de posts y Reels en Facebook Page)
    - `business_management`
- Guardar el ID generado en `.env` como `VITE_META_FB_CONFIG_ID`.

#### Producto 3: **WhatsApp Business Platform → Tech Provider Onboarding (Embedded Signup + Coexistence)**
- Completar el flujo de **Tech Provider** en el dashboard de la App.
- Crear una **Configuración de Embedded Signup (`config_id`)** con soporte habilitado para **WhatsApp Business App Coexistence** (`featureType: 'whatsapp_business_app_onboarding'`).
- **Permisos incluidos:**
  - `whatsapp_business_management`
  - `whatsapp_business_messaging`
- **Webhook Callback:** `https://<dominio>/api/meta/webhook` (Campos: `messages`, `smb_message_echoes`, `smb_app_state_sync`, `history`).
- Guardar el ID generado en `.env` como `VITE_META_WA_CONFIG_ID`.

### Fase C — App Review (Paso a Modo Producción / Live)
- Grabar **3 screencasts cortos (60–90 seg cada uno)** en inglés o español con subtítulos en inglés mostrando:
  1. Un comerciante pulsando **"Conectar Instagram"** en AIPosts, autorizando vía Instagram Login, recibiendo un comentario/DM que dispara una respuesta automática y publicando un Reel desde la cola.
  2. Un comerciante pulsando **"Conectar Facebook"**, seleccionando su página y enviando/recibiendo mensajes en la Bandeja Unificada.
  3. Un comerciante pulsando **"Conectar WhatsApp"** vía Embedded Signup (Coexistencia), verificando su número y recibiendo/respondiendo un mensaje en AIPosts.
- Responder el *Data Handling Checkup* anual de Meta.

---

## 4. Reglas de Negocio Obligatorias (`RN-META-XX`)

- **RN-META-01 (Cero Jerga Técnica al Comerciante):** En toda la interfaz de conexión (`Redes` y `/connect/:token`), queda **prohibido** mostrar palabras como *OAuth*, *Webhook*, *WABA*, *System User*, *Token*, *Graph API*, *Embedded Signup*, *Scopes* o `/brag`. Usar exclusivamente lenguaje humano: *"Conectar mi Instagram"*, *"Conectar mi WhatsApp sin perder mis chats"*, *"Conectar mi Página de Facebook"*, *"Enviar enlace de conexión al dueño"*.
- **RN-META-02 (Aprovechamiento Automático de Sesión Abierta):** Los flujos de conexión deben invocarse mediante redirección/popup móvil-friendly (`FB.login` con `config_id` y URL OAuth directa de `instagram.com/oauth/authorize`) para que el navegador o app móvil del comerciante reconozca automáticamente su sesión ya iniciada y solicite únicamente tocar *"Continuar"* / *"Permitir"*.
- **RN-META-03 (Enlace Mágico de Conexión 1-Clic con QR):** Todo `owner` o `admin` de un Workspace puede generar un **Enlace Mágico** (`/connect/:magicToken`, vigencia configurable default 24 horas, revocable, de uso controlado) y un **Código QR** para enviárselo por WhatsApp al dueño del negocio cliente. Quien abre el enlace accede a una pantalla ultra-limpia con el logo de AIPosts, el nombre de su negocio y solo 3 botones grandes: Instagram, WhatsApp y Facebook.
- **RN-META-04 (Asistente Anti-Bloqueo de Cuenta Personal de Instagram):** Si Instagram retorna error indicando que la cuenta no es Profesional, AIPosts NO muestra un código de error crudo; muestra una guía visual interactiva de 3 pasos (*"Cambia tu cuenta a Profesional en 10 segundos — es gratis"*) con botón *"Ya la cambié, reintentar"*.
- **RN-META-05 (WhatsApp Coexistencia + Pausa Automática por Respuesta Humana):** Cuando un comercio conecta su número actual de WhatsApp Business mediante Coexistencia:
  1. AIPosts advierte claramente: *"No desinstales WhatsApp Business de tu celular; seguirás usándolo normalmente junto con AIPosts."*
  2. Al recibir un webhook `smb_message_echoes` (el comerciante respondió manualmente desde su celular), AIPosts registra el mensaje en el Inbox como `sender_type = 'agent'` y activa automáticamente **Pausa del Bot (`bot_paused = true`, `bot_paused_until = now() + 30 min`)** para que el bot nunca interrumpa al dueño hablando con su cliente.
  3. AIPosts rastrea `last_human_activity_at` y envía una notificación amigable al día 11 si el teléfono principal no reporta actividad (evitando la regla de desconexión automática de 14 días de Meta).
- **RN-META-06 (Auto-Suscripción Inmediata de Webhooks y Selector Múltiple):** Al terminar la autorización de Facebook/WhatsApp, si el usuario administra varias páginas o números, AIPosts muestra un modal sencillo con tarjetas para marcar cuáles conectar al Workspace actual. Inmediatamente después, el backend suscribe los webhooks (`subscribed_apps`) de forma transparente y realiza una prueba de lectura para mostrar el badge verde **"Listo y recibiendo mensajes"**.
- **RN-META-07 (Seguridad de Tokens en Reposo y Cero Exposición Frontend):** Ningún token de acceso de Meta llega jamás al navegador/móvil. El intercambio `code → token` ocurre exclusivamente en Edge Functions (`supabase/functions/`) o `apps/server/` (Linveo). Todos los tokens se almacenan cifrados con `AES-256-GCM` usando clave maestra en secreto de servidor (`META_TOKEN_ENCRYPTION_KEY`) o Supabase Vault.
- **RN-META-08 (Auto-Renovación Silenciosa de Tokens Instagram):** Los tokens Long-Lived de Instagram expiran a los 60 días. Un job programado (`meta-token-refresh`) corre diariamente a las `03:00 America/Caracas` y renueva automáticamente todo token con menos de 15 días restantes, manteniendo la cuenta conectada de forma perpetua sin molestar al comerciante.
- **RN-META-09 (Idempotencia y Firma Criptográfica en Webhooks):** Toda petición `POST /meta/webhook` valida obligatoriamente el header `X-Hub-Signature-256` contra `META_APP_SECRET` y deduplica eventos por `meta_event_id` en `meta_webhook_events` antes de disparar el Flow Engine, respondiendo HTTP `200 OK` en `< 500ms` para cumplir SLA de Meta.
- **RN-META-10 (Publicación Oficial 3-Pasos para Reels y Carruseles):** El motor de Colas (`1m / 5m / 5h`) publica en Instagram mediante el flujo oficial de contenedores (`POST /media` → polling `status_code=FINISHED` → `POST /media_publish`) leyendo el video/imagen desde URL HTTPS pública del Storage (`Supabase Storage` Fase 1 / `Garage S3` Fase 2).
- **RN-META-11 (Respeto a Modo Mock ↔ Supabase ↔ Linveo):** En modo `VITE_DATA_SOURCE=mock`, el Wizard 1-Clic y el generador de Enlace Mágico funcionan 100% de manera interactiva simulando el popup/QR de conexión para demos comerciales con socios y clientes.
- **RN-META-12 (Disciplina Horaria `America/Caracas` UTC-4):** Todas las expiraciones de enlaces mágicos, logs de sincronización, renovaciones de tokens y registros de auditoría utilizan `America/Caracas` (`-04:00`).

---

## 5. Contratos de Datos TypeScript (`packages/core/types/meta-onboarding.types.ts`)

```ts
import type { SocialChannelType } from './index';

export type MetaAuthMethod =
  | 'instagram_login_direct'       // IG OAuth sin Página de FB
  | 'facebook_login_business'      // FB Login for Business (config_id -> System User Token)
  | 'whatsapp_embedded_coexistence'// WhatsApp Embedded Signup conservando app móvil
  | 'whatsapp_embedded_cloud_only' // Número dedicado nuevo en Cloud API
  | 'mock_demo';

export interface ChannelOnboardingLink {
  id: string;
  workspaceId: string;
  workspaceName: string;
  token: string; // token seguro URL-safe (no expone IDs internos)
  magicUrl: string; // ej. https://app.aiposts.com/connect/<token>
  allowedChannels: SocialChannelType[];
  status: 'active' | 'completed' | 'expired' | 'revoked';
  connectedCount: number;
  expiresAtIso: string;
  expiresAtCaracas: string;
  createdByUserId: string;
  createdAtIso: string;
}

export interface MetaCandidateAsset {
  externalAccountId: string; // ig_user_id, page_id o phone_number_id
  parentBusinessId?: string; // waba_id o meta_business_id
  type: SocialChannelType;
  accountName: string;
  handle: string;
  avatarUrl?: string;
  coexistenceMode?: boolean;
  alreadyConnectedWorkspaceId?: string | null;
}

export interface MetaExchangeRequest {
  workspaceId: string;
  magicToken?: string; // si proviene de Enlace Mágico del comerciante
  channelType: 'instagram' | 'facebook' | 'whatsapp';
  authorizationCode: string;
  redirectUri?: string;
  // Metadatos devueltos por evento window.message de WhatsApp Embedded Signup
  embeddedSessionInfo?: {
    wabaId?: string;
    phoneNumberId?: string;
    businessId?: string;
    isCoexistence?: boolean;
  };
}

export interface MetaExchangeResponse {
  status: 'connected' | 'select_assets' | 'requires_ig_professional';
  connectedChannels: Array<{
    id: string;
    type: SocialChannelType;
    accountName: string;
    handle: string;
    coexistenceEnabled: boolean;
    webhookSubscribed: boolean;
  }>;
  candidateAssets?: MetaCandidateAsset[];
  helpAction?: 'switch_ig_to_professional' | 'grant_page_admin' | 'retry';
  friendlyMessage: string; // siempre en lenguaje humano sin jerga técnica
}

export interface MetaWebhookNormalizedEvent {
  eventId: string;
  channelType: 'instagram' | 'facebook' | 'whatsapp';
  externalAccountId: string;
  eventKind: 'inbound_message' | 'human_echo' | 'comment' | 'postback' | 'story_mention' | 'status_update';
  senderExternalId: string;
  senderName?: string;
  text?: string;
  mediaUrl?: string;
  commentId?: string;
  postId?: string;
  receivedAtIso: string;
}
```

---

## 6. Extensión del Esquema de Base de Datos (PostgreSQL + RLS)

Se ejecutará como nueva migración timestamped (`supabase/migrations/YYYYMMDDHHMMSS_meta_one_click_onboarding.sql`):

```sql
-- 1. Extensión de connected_channels para soporte Multi-Tenant Meta Tech Provider + Coexistencia
ALTER TABLE public.connected_channels
  ADD COLUMN IF NOT EXISTS auth_method TEXT NOT NULL DEFAULT 'mock_demo'
    CHECK (auth_method IN (
      'instagram_login_direct',
      'facebook_login_business',
      'whatsapp_embedded_coexistence',
      'whatsapp_embedded_cloud_only',
      'mock_demo'
    )),
  ADD COLUMN IF NOT EXISTS meta_business_id TEXT,
  ADD COLUMN IF NOT EXISTS waba_id TEXT,
  ADD COLUMN IF NOT EXISTS phone_number_id TEXT,
  ADD COLUMN IF NOT EXISTS ig_user_id TEXT,
  ADD COLUMN IF NOT EXISTS page_id TEXT,
  ADD COLUMN IF NOT EXISTS token_iv TEXT,
  ADD COLUMN IF NOT EXISTS token_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS scopes TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS coexistence_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS webhook_subscribed BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS last_human_activity_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_error_friendly TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_connected_channels_external_unique
  ON public.connected_channels (type, external_account_id)
  WHERE external_account_id IS NOT NULL AND status = 'connected';

-- 2. Enlaces Mágicos de Conexión 1-Clic (Onboarding Asistido por WhatsApp/QR)
CREATE TABLE IF NOT EXISTS public.channel_onboarding_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  allowed_channels TEXT[] NOT NULL DEFAULT ARRAY['instagram','whatsapp','facebook'],
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','completed','expired','revoked')),
  connected_count INT NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  created_by UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Registro Idempotente de Eventos Webhook de Meta
CREATE TABLE IF NOT EXISTS public.meta_webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meta_event_id TEXT NOT NULL UNIQUE,
  workspace_id UUID REFERENCES public.workspaces(id) ON DELETE SET NULL,
  channel_type TEXT NOT NULL CHECK (channel_type IN ('instagram','facebook','whatsapp')),
  external_account_id TEXT NOT NULL,
  event_kind TEXT NOT NULL,
  payload_json JSONB NOT NULL,
  processed_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received','processed','ignored','failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Políticas RLS:
-- * connected_channels: el cliente frontend NUNCA lee encrypted_token ni token_iv (se expone vista segura connected_channels_public).
-- * channel_onboarding_links: solo owner/admin del workspace pueden crear/revocar; validación del magic token ocurre en Edge Function con service_role.
-- * meta_webhook_events: acceso exclusivo service_role (backend).
```

---

## 7. Contratos de Endpoints Backend (Supabase Edge Functions → Linveo VPS)

Todos los endpoints siguen interfaz agnóstica (`IMetaOnboardingProvider`) para operar en **Supabase Edge Functions** en Fase 1 y moverse sin cambios de UI a **Express/Fastify en Linveo VPS** en Fase 2:

| Método y Ruta | Propósito | Seguridad |
| :--- | :--- | :--- |
| `POST /meta-onboarding-link` | Crea un Enlace Mágico (`/connect/:token`) + datos para QR con vigencia 24h. | JWT usuario (`owner`/`admin` del workspace) |
| `GET /meta-onboarding-link?token=...` | Devuelve metadatos públicos seguros del enlace (nombre del negocio, canales ya conectados y pendientes) para pintar la pantalla móvil del comerciante. | `token` firmado y vigente |
| `POST /meta-oauth-exchange` | Recibe `authorizationCode` + `channelType` (+ `embeddedSessionInfo` si es WhatsApp), intercambia por Long-Lived / System User Token, cifra en AES-256-GCM, suscribe webhooks (`subscribed_apps`) y guarda en `connected_channels`. | JWT usuario o `magicToken` válido |
| `POST /meta-select-assets` | Cuando el comerciante administra múltiples Páginas FB o números WA, confirma los activos seleccionados y activa webhooks. | JWT usuario o `magicToken` válido |
| `GET /meta-webhook` | Verificación inicial de Meta (`hub.mode`, `hub.verify_token`, `hub.challenge`). | `META_WEBHOOK_VERIFY_TOKEN` |
| `POST /meta-webhook` | Receptor único de los 5,000+ negocios: verifica `X-Hub-Signature-256`, deduplica en `meta_webhook_events`, resuelve `workspace_id`, dispara Flow Engine (comentarios/DMs/WA) o pausa bot por `smb_message_echoes`. | HMAC-SHA256 con `META_APP_SECRET` |
| `POST /meta-publish-dispatch` | Ejecuta publicación en Instagram (3-step Container para Reels/Fotos/Carruseles) y Facebook Page desde `publish_queue`. | Cron interno / `service_role` |
| `POST /meta-token-refresh` | Cron diario (`03:00 UTC-4`): renueva tokens de Instagram con `<15 días` de vida y verifica actividad 14-días en canales WhatsApp Coexistencia. | Cron interno / `service_role` |
| `POST /meta-data-deletion` | Endpoint obligatorio de Meta para solicitudes de borrado de datos del usuario. | `signed_request` verificado |

---

## 8. Diseño de Interfaz UI/UX (Wizard "Conecta tus Redes en 60 Segundos")

Respetando 100% el Design System Dual Smoke (Light Smoke `#F2F3F7`, Lila `#7C3AED`, Accent Lime `#84CC16`) y el lenguaje mínimo sin jerga técnica:

### A. Mejora al Módulo `Tus Redes` (`ChannelsModule.tsx`)
1. **Tarjeta Superior de Acción Rápida (Header Card):**
   - Título: *"Conecta tus redes en 1 minuto"*
   - Botón Principal (Lime Accent): **"Enviar enlace al dueño (WhatsApp / QR)"** → Abre modal con botón directo *"Compartir por WhatsApp"*, botón *"Copiar enlace"* y **Código QR** escaneable en persona (ideal cuando el vendedor está frente al dueño del comercio!).
2. **3 Tarjetas de Conexión Directa 1-Clic (Desktop Grid 2 col / Móvil Stack táctil):**
   - **Instagram:**
     - Subtítulo claro: *"Usa tu cuenta abierta en este equipo. No necesitas página de Facebook."*
     - Botón: **"Conectar mi Instagram"** → Abre popup nativo `Instagram Login`.
   - **WhatsApp:**
     - Subtítulo claro: *"Conserva tu WhatsApp Business en el celular y activa respuestas 24/7 al mismo tiempo."*
     - Badge visual: **"Sin perder tus chats"**.
     - Botón: **"Conectar mi WhatsApp"** → Abre modal oficial `Embedded Signup + Coexistence`.
   - **Facebook:**
     - Subtítulo claro: *"Responde mensajes de Messenger y publica automáticamente en tu página."*
     - Botón: **"Conectar mi Facebook"** → Abre popup `Facebook Login for Business`.
3. **Indicador de Salud Humana:**
   - Verde (`Conectado y activo`), Amarillo (`Necesita reconectar en 1 clic` o `Abre WhatsApp en tu celular esta semana para mantenerlo sincronizado`), Rojo (`Desconectado`).

### B. Nueva Ruta Pública Ultra-Limpia `/connect/:token` (Mobile-First)
- Pensada 100% para abrirse dentro del celular del comerciante cuando toca el Enlace Mágico enviado por WhatsApp:
  - Logo oficial `<AIPostsLogo />` + saludo personalizado: *"Hola, conecta las redes de **[Nombre del Negocio]**"*.
  - Barra de progreso visual (*"0 de 3 redes conectadas"* → *"¡Todo listo!"*).
  - 3 botones táctiles grandes (`min-h-[60px]`): **Conectar Instagram**, **Conectar WhatsApp (sin perder tus chats)**, **Conectar Facebook**.
  - Al finalizar, pantalla de celebración con check verde lima: *"¡Listo! Ya puedes cerrar esta ventana. Tus respuestas automáticas están activas."*

---

## 9. Variables de Entorno Requeridas (`.env`)

### Frontend (`apps/web/.env`) — Solo IDs públicos seguros
```env
VITE_META_APP_ID=                         # ID público de la App Maestra AIPosts
VITE_META_GRAPH_VERSION=v24.0             # Versión activa Graph API
VITE_META_IG_APP_ID=                      # App ID del producto Instagram Login
VITE_META_FB_CONFIG_ID=                   # configuration_id de Facebook Login for Business
VITE_META_WA_CONFIG_ID=                   # configuration_id de WhatsApp Embedded Signup + Coexistence
VITE_PUBLIC_APP_URL=https://app.aiposts.com
```

### Backend / Supabase Secrets (`supabase secrets set ...`) — NUNCA en frontend
```env
META_APP_SECRET=                          # App Secret para intercambio OAuth y firma HMAC Webhook
META_IG_APP_SECRET=                       # Instagram App Secret
META_WEBHOOK_VERIFY_TOKEN=                # Secreto aleatorio de verificación hub.verify_token
META_TOKEN_ENCRYPTION_KEY=                # Clave AES-256-GCM (32 bytes hex) para cifrar tokens en BD
```

---

## 10. Criterios de Aceptación Verificables (Compuerta QA)

- [ ] **CA-01 (Onboarding 1-Clic en Modo Mock y Real):** Desde `Tus Redes`, el usuario puede iniciar los 3 flujos (Instagram directo, WhatsApp Coexistencia y Facebook Business), visualizar el selector de activos si hay múltiples y ver el canal pasar a estado `Conectado` con lenguaje 100% libre de jerga técnica.
- [ ] **CA-02 (Enlace Mágico + QR Funcional):** Un `owner`/`admin` puede generar un enlace `/connect/:token` con QR y botón directo *"Enviar por WhatsApp"*. Al abrir esa ruta en navegador móvil o escritorio sin estar logueado en AIPosts, el comerciante ve el nombre de su negocio y puede conectar sus redes actualizando el estado del Workspace.
- [ ] **CA-03 (Asistente Cuenta Personal IG):** Si el intercambio OAuth devuelve `requires_ig_professional`, la UI muestra el modal visual de 3 pasos para cambiar Instagram a cuenta Profesional en vez de un error técnico.
- [ ] **CA-04 (Seguridad de Tokens y Webhooks):** `connected_channels` cifra `encrypted_token` con AES-256-GCM; la vista pública del frontend jamás expone tokens; `meta-webhook` rechaza con `401` firmas `X-Hub-Signature-256` inválidas y deduplica eventos repetidos por `meta_event_id`.
- [ ] **CA-05 (Coexistencia WhatsApp + Pausa Automática):** Un evento webhook `smb_message_echoes` registra el mensaje del dueño como `agent` en la conversación y pausa el bot durante 30 minutos sin disparar respuestas automáticas duplicadas.
- [ ] **CA-06 (Calidad Estática):** `npm run typecheck`, `oxlint`, `npm test` (incluyendo tests unitarios de firma HMAC, deduplicación, cifrado de tokens y máquina de estados de onboarding) y `vite build` pasan en verde (0 errores).
