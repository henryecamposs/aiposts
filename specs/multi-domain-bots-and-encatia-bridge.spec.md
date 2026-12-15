# Especificación SDD: Motor Multi-Dominio de Bots, Calificación por Sistema y Puente Saliente enCatia (`botdpanasoft` + AIPosts)

> **Fecha y hora:** 2026-12-14 23:35:00-04:00 (America/Caracas)
> **Estado:** Pendiente de aprobación explícita del usuario
> **Proyectos impactados:** `AIPosts` (Web CRM + Supabase + Worker `bot-dpanasoft`), `enCatia` (`*.esmasbarato.com`), Segundo Cerebro Obsidian (`205 - 🚀 AIPosts` y `295 - 🎯 enCatia`).

---

## 1. Objetivo y Alcance

Evolucionar `botdpanasoft` y **AIPosts CRM** para operar como un **enrutador inteligente multi-dominio y multi-sistema**, capaz de:
1. **Detectar el origen web/sistema** de cada mensaje entrante o saliente (`*.esmasbarato.com`, `aipossuite.com`, `aipos.dpana.com.ve`, `dpana.com.ve`, `yaestaa.com`, `aiposts.dpana.com.ve` y futuros dominios configurables).
2. **Activar el bot especializado correspondiente al origen** (5 bots iniciales precargados y administrables desde AIPosts), filtrando su contexto RAG y prompt del sistema por producto.
3. **Calificar y filtrar conversaciones por Sistema / Origen** en *Mensajes y Agentes* de AIPosts mediante un campo dedicado (`source_system` + `source_domain`), con badge visual distintivo, barra de filtro combinable y reclasificación manual que re-enruta el bot activo.
4. **Habilitar envío saliente real desde `enCatia` (`*.esmasbarato.com`) a través de `botdpanasoft`** con soporte de ventana de 24h de Meta, plantillas Meta configurables, límites anti-ban y fallback opcional a `wa.me`, dejando cada envío registrado en AIPosts bajo el sistema `esmasbarato` para que las respuestas del comercio las atienda el **Bot EsMasBarato**.
5. **Documentar en Obsidian** (`205 - 🚀 AIPosts` y `295 - 🎯 enCatia`) el catálogo de bots, reglas de enrutamiento por dominio, contratos API y operación anti-ban.
6. **Fuera de alcance en esta iteración:** No incrustar el widget visual flotante (`widget.js`) todavía en las páginas públicas de `enCatia`, `aipos-web` ni `dpanasoft-web` (el motor, endpoint `/api/widget/...` y script `widget.js` quedan 100% operativos y listos para pegar cuando el usuario decida).

---

## 2. Reglas de Negocio

### 2.1 Catálogo Inicial de 5 Bots por Dominio (Extensible)
Cada bot de sistema vincula un slug de sistema, patrones de dominio (`wildcard` y exactos), un flujo en `automation_flows`, un prompt de sistema, alcance de RAG (`rag_keywords`/`rag_category`), plantilla Meta saliente por defecto y metadatos visuales (nombre, color semántico/token):

| `system_key` | Nombre del Bot | Dominios / Rutas detectadas | Alcance Principal |
| :--- | :--- | :--- | :--- |
| `esmasbarato` | **Bot EsMasBarato / enCatia** | `*.esmasbarato.com`, `esmasbarato.com`, `encatia.esmasbarato.com`, `qpones.esmasbarato.com` | Registro y verificación de comercios en directorio/vitrina, ofertas Cashea, qPones QR, seguimiento de invitaciones enviadas desde `enCatia`. |
| `aipos` | **Bot AIPOS Suite & Express** | `aipossuite.com`, `*.aipossuite.com`, `aipos.dpana.com.ve` | POS offline, SENIAT (Prov. 0071 / Imprenta Digital), tasa BCV, nómina LOTTT, AIPOS Express y activación de demo 30 días. |
| `dpanasoft` | **Bot dPana Soft Corporativo** | `dpana.com.ve`, `www.dpana.com.ve`, `pay.dpana.com.ve` | Ingeniería a medida, apps móviles, Pasarela R4, agentes IA Kalixto, cotizaciones corporativas y catálogo general. |
| `yaestaa` | **Bot YaEstaa Sportbars 3D** | `yaestaa.com`, `*.yaestaa.com` | Suite SaaS B2B para sportbars (+18), POS de barra, pantallas de subastas 3D, remates fijos y cupones QR. |
| `aiposts` | **Bot AIPosts CRM & Marketing IA** | `aiposts.dpana.com.ve` | Plataforma omnicanal (WhatsApp/IG/FB), bots visuales, publicación directa con IA y CRM para empresas. |

### 2.2 Algoritmo de Detección de Origen y Enrutamiento (Prioridad Determinística)
Para cualquier conversación o mensaje entrante en `botdpanasoft`, el origen (`source_system`, `source_domain`) se resuelve en este orden estricto:
1. **Override manual en CRM (`system_locked = true`):** Si un agente reclasificó manualmente el sistema en AIPosts, se respeta y se usa el bot de ese sistema.
2. **Origen explícito de Web Widget / API (`Origin` header, `sourceDomain` o `systemKey`):** Matching wildcard (ej. `encatia.esmasbarato.com` → `*.esmasbarato.com` → `esmasbarato`).
3. **Origen heredado de envío saliente (`enCatia` → `botdpanasoft`):** Al enviar un mensaje desde `enCatia`, la conversación en Supabase + D1 se crea/actualiza con `source_system = 'esmasbarato'` y `source_domain = '<host de encatia>'`. Cuando el comercio responda por WhatsApp, hereda automáticamente `esmasbarato` y responde el **Bot EsMasBarato**.
4. **Código de referencia / URL en el texto entrante:** Detección de marcadores tipo `[REF:esmasbarato]`, URLs mencionadas (`esmasbarato.com`, `aipossuite.com`, `yaestaa.com`, `dpana.com.ve`, `aiposts.dpana.com.ve`).
5. **Clasificación por palabras clave / intención (NLP + IA):** Si no hubo origen previo, se evalúan las palabras clave configuradas en cada dominio (`esmasbarato`/`catia`/`cashea`/`qpones`, `aipos`/`seniat`/`pos`/`fiscal`, `yaestaa`/`sportbar`/`subasta`, `aiposts`/`crm`, `dpana`/`pasarela r4`). Si persiste ambiguo, queda en `dpanasoft` (o `unclassified` si el usuario solo dijo "hola") hasta detectar intención.

### 2.3 Ventana de 24h de Meta, Plantillas y Protección Anti-Ban en Envíos Salientes
1. **Verificación automática de ventana 24h (D1 + Supabase):** Antes de enviar por WhatsApp Cloud API desde `/api/outbound/send`, `botdpanasoft` consulta `last_inbound_at` del contacto:
   - **Dentro de 24h (`< 24h` desde último mensaje entrante del cliente):** Envía texto libre (`sendWhatsAppText`) con el cuerpo redactado en `enCatia`.
   - **Fuera de 24h o cliente nuevo:**
     - Si el bot del sistema tiene configurada una **plantilla Meta aprobada** (`meta_template_name`, `meta_template_lang`) y el cliente solicita modo automático/plantilla, dispara `sendWhatsAppTemplate` pasando variables parametrizadas.
     - Si no hay plantilla custom aprobada (o el caller indica `require24hOrTemplate: true`), retorna código estructurado `META_WINDOW_CLOSED_NEEDS_TEMPLATE` con detalle claro para que `enCatia` ofrezca **fallback en 1 clic a `wa.me`** o envío con plantilla de prueba/configurada (sin fallar silenciosamente ni arriesgar bloqueos).
2. **Guardrails Anti-Ban en `botdpanasoft` (D1 `outbound_rate_limits`):**
   - Límite configurable por defecto: máx. **200 mensajes/día** por defecto (ajustable hasta el tier real de Meta, inicialmente 250/24h para evitar tope brusco) y **máx. 1 mensaje cada 3 segundos** por destinatario / deduplicación de idempotencia en ventana de 10 minutos para evitar envíos duplicados accidentales.
   - Registro completo de cada intento (`sent`, `template_sent`, `blocked_rate_limit`, `needs_template`, `failed`) en D1 y en `messages` de Supabase CRM.

### 2.4 Calificación por Sistema en AIPosts Inbox
- Cada conversación en `conversations` guarda:
  - `source_system TEXT` (`esmasbarato` | `aipos` | `dpanasoft` | `yaestaa` | `aiposts` | `unclassified`)
  - `source_domain TEXT` (ej. `encatia.esmasbarato.com`, `aipossuite.com`, `whatsapp`)
  - `source_confidence TEXT` (`manual` | `domain` | `outbound` | `keyword` | `default`)
  - `system_locked BOOLEAN DEFAULT false`
- En **Mensajes y Agentes (`InboxModule`)**:
  - Nueva fila compacta de filtros por **Sistema / Origen**: `Todos`, `EsMasBarato`, `AIPOS`, `dPana Soft`, `YaEstaa`, `AIPosts`, `Sin clasificar` (con contador de chats por sistema y combinable con filtro de Canal y Leídos/No leídos).
  - Badge visual por sistema en cada item de la lista y en el header de la conversación (usando tokens semánticos del tema, sin colores hardcodeados arbitrarios).
  - Selector **"Sistema / Bot Asignado"** en el panel derecho del contacto para reclasificar manualmente (`system_locked = true`), con botón para volver a detección automática.

---

## 3. Contratos de Datos y Migraciones

### 3.1 Migración Supabase (`AIPosts/supabase/migrations/20261214234000_domain_bots_and_system_qualification.sql`)
1. **Tabla `public.domain_bot_routes`** (con RLS aislado por `workspace_id`):
   - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
   - `workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE`
   - `system_key TEXT NOT NULL` (unique por `workspace_id`)
   - `display_name TEXT NOT NULL`
   - `description TEXT`
   - `domain_patterns TEXT[] NOT NULL DEFAULT '{}'` (ej. `ARRAY['*.esmasbarato.com','esmasbarato.com']`)
   - `detection_keywords TEXT[] NOT NULL DEFAULT '{}'`
   - `flow_id UUID REFERENCES public.automation_flows(id) ON DELETE SET NULL`
   - `system_prompt TEXT NOT NULL`
   - `rag_filter_keywords TEXT[] NOT NULL DEFAULT '{}'`
   - `badge_tone TEXT NOT NULL DEFAULT 'lila'` (`lime` | `lila` | `amber` | `emerald` | `sky` | `rose`)
   - `meta_template_name TEXT` (nullable; nombre exacto de plantilla Meta para contactos fuera de 24h)
   - `meta_template_lang TEXT NOT NULL DEFAULT 'es'`
   - `daily_outbound_limit INTEGER NOT NULL DEFAULT 200`
   - `is_active BOOLEAN NOT NULL DEFAULT true`
   - `is_default BOOLEAN NOT NULL DEFAULT false`
   - `created_at TIMESTAMPTZ DEFAULT now()`, `updated_at TIMESTAMPTZ DEFAULT now()`
2. **Columnas en `public.conversations`**:
   - `source_system TEXT NOT NULL DEFAULT 'unclassified'`
   - `source_domain TEXT`
   - `source_confidence TEXT NOT NULL DEFAULT 'default'`
   - `system_locked BOOLEAN NOT NULL DEFAULT false`
   - `last_inbound_at TIMESTAMPTZ`
   - Índices: `(workspace_id, source_system, updated_at DESC)`
3. **Seed inicial** para el workspace de dPana Soft (`11111111-1111-4111-8111-111111111111`):
   - 5 flujos activos en `automation_flows` (uno por cada sistema: `Bot EsMasBarato`, `Bot AIPOS`, `Bot dPana Soft`, `Bot YaEstaa`, `Bot AIPosts`) + sus 5 filas correspondientes en `domain_bot_routes`.
4. **`NOTIFY pgrst, 'reload schema';`** al cierre de la transacción.

### 3.2 Migración D1 (`AIPosts/workers/bot-dpanasoft/migrations/0002_domain_routing_and_outbound_guard.sql`)
- `ALTER TABLE conversations ADD COLUMN source_system TEXT DEFAULT 'unclassified';`
- `ALTER TABLE conversations ADD COLUMN source_domain TEXT;`
- `ALTER TABLE conversations ADD COLUMN last_inbound_at TEXT;`
- Tabla `outbound_dispatch_log` (`id`, `source_system`, `source_domain`, `recipient_wa_id`, `dispatch_mode`, `template_name`, `status`, `error_code`, `idempotency_key`, `created_at`) para control diario anti-ban y deduplicación.

### 3.3 Interfaces TypeScript Compartidas (`@aiposts/core`)
- `SystemOriginKey = 'esmasbarato' | 'aipos' | 'dpanasoft' | 'yaestaa' | 'aiposts' | 'unclassified' | (string & {})`
- `DomainBotRoute` (refleja `domain_bot_routes` en camelCase)
- Extensión de `InboxConversation`: `sourceSystem`, `sourceDomain`, `sourceConfidence`, `systemLocked`, `lastInboundAt`
- Extensión de `SocialChannelType`: ya incluye `'web_widget'`.

---

## 4. Contratos de Endpoints / APIs

### 4.1 Worker `botdpanasoft` (`https://botdpanasoft.dpana.workers.dev`)

1. **`POST /api/outbound/send`** *(Puente saliente autenticado para `enCatia` y apps dPana)*
   - **Auth:** Header `Authorization: Bearer <OUTBOUND_API_KEY>` (validado contra `env.OUTBOUND_API_KEY` o `env.ADMIN_API_KEY`).
   - **Request:**
     ```json
     {
       "recipientPhone": "584141234567",
       "recipientName": "Bodegón La Esquina",
       "text": "Hola Bodegón La Esquina...",
       "sourceSystem": "esmasbarato",
       "sourceDomain": "encatia.esmasbarato.com",
       "sourceContext": "queue_mobile_dispatch:geo_scanner",
       "templateKey": "merchant_invitation",
       "metaTemplateName": "opcional_override",
       "metaTemplateLang": "es",
       "metaTemplateParams": ["Bodegón La Esquina"],
       "preferTemplateIfOutside24h": true,
       "idempotencyKey": "optional-uuid"
     }
     ```
   - **Response (`200 OK`):**
     ```json
     {
       "ok": true,
       "deliveryMode": "free_text_24h" | "meta_template",
       "conversationId": "uuid",
       "waMessageId": "wamid...",
       "sourceSystem": "esmasbarato",
       "dailySentCount": 14,
       "dailyLimit": 200
     }
     ```
   - **Response estructurada cuando falta ventana 24h y no hay plantilla (`409 Conflict`):**
     ```json
     {
       "ok": false,
       "code": "META_WINDOW_CLOSED_NEEDS_TEMPLATE",
       "error": "El contacto no tiene ventana de 24h abierta y no hay plantilla Meta aprobada configurada para 'esmasbarato'.",
       "canFallbackToWaMe": true,
       "dailySentCount": 14,
       "dailyLimit": 200
     }
     ```
   - **Response anti-ban (`429 Too Many Requests`):** `{ "ok": false, "code": "DAILY_RATE_LIMIT_REACHED", ... }`.

2. **`POST /api/widget/:widgetId/message`** *(Chat Web Multi-Dominio)*
   - **Entrada:** `{ sessionId?, visitorName?, text, pageUrl?, hostname?, systemHint? }` + lectura automática del header `Origin` / `Referer`.
   - **Proceso:** Detecta `sourceDomain` → resuelve `DomainBotRoute` → sincroniza conversación `channel = 'web_widget'` en Supabase con `source_system` y `source_domain` → ejecuta el bot/flujo + RAG filtrado por sistema → guarda y devuelve `{ ok, sessionId, conversationId, sourceSystem, botName, messages: [{ text }] }`.

3. **`GET /api/crm/domain-bots` & `POST /api/crm/domain-bots`** *(Auth: JWT Supabase del usuario)*
   - Lista y crea/actualiza rutas de bots por dominio (incluyendo `domainPatterns`, `detectionKeywords`, `systemPrompt`, `metaTemplateName`, `metaTemplateLang`, `dailyOutboundLimit`, `flowId`, `isActive`).

4. **`PATCH /api/crm/conversation-system`** *(Auth: JWT Supabase del usuario)*
   - Body: `{ conversationId, sourceSystem, systemLocked: boolean }` → actualiza la etiqueta de calificación de sistema en Supabase y D1.

5. **`GET /api/outbound/status`** *(Auth: Bearer key o JWT)*
   - Retorna estado del puente saliente por sistema: envíos de hoy, límite diario anti-ban, si WhatsApp API está conectado y si tiene plantilla Meta configurada.

### 4.2 Cloudflare Pages Function en `enCatia` (`enCatia/functions/api/bot-send.ts`)
- Proxy seguro server-side que recibe la solicitud del panel admin de `enCatia` y reenvía a `BOTDPANASOFT_URL/api/outbound/send` inyectando `BOTDPANASOFT_API_KEY` desde variables de entorno privadas de Cloudflare Pages (nunca expuestas al cliente).
- También soporta `GET /api/bot-send?action=status&system=esmasbarato` para mostrar en tiempo real el indicador del estado del bot y cupo diario anti-ban en el panel de `enCatia`.

---

## 5. Interfaces de Usuario y Estado

### 5.1 AIPosts Web (`apps/web`)
1. **`InboxModule.tsx` (Mensajes y Agentes):**
   - Filtro de canales incluye `Web` (`web_widget`) además de `Instagram`, `WhatsApp`, `Facebook`.
   - Nueva fila compacta de filtros por **Sistema / Origen** (`Todos`, `EsMasBarato`, `AIPOS`, `dPana Soft`, `YaEstaa`, `AIPosts`, `Sin clasificar`).
   - Cada tarjeta de conversación muestra su **badge de calificación de sistema** + dominio de origen (si aplica).
   - Panel derecho de detalle del contacto añade selector **"Sistema / Bot Asignado"** con estado (`Auto-detectado` vs `Fijado manual`) para reclasificar en 1 clic.
2. **`FlowsModule.tsx` (Constructor de Bots):**
   - Nueva pestaña/sección **"Bots por Dominio y Origen Web"** donde se administran los 5 bots (y se pueden crear más para cualquier dominio futuro): dominios wildcard (`*.esmasbarato.com`), palabras clave, flujo vinculado, prompt de sistema, plantilla Meta saliente (`metaTemplateName` + idioma) y límite diario anti-ban.
3. **`WebWidgetConfigurator.tsx` & `public/widget.js`:**
   - Actualizado para apuntar a `https://botdpanasoft.dpana.workers.dev`, enviar automáticamente `window.location.hostname` y `window.location.href`, mantener `sessionId` en `localStorage`, y mostrar en el configurador el código universal multi-dominio listo para pegar en cualquier web.

### 5.2 `enCatia` (`*.esmasbarato.com`)
- Ver detalle completo en la especificación compañera [`enCatia/specs/24-botdpanasoft-outbound-channel.spec.md`](file:///C:/Users/DELL/Documents/dPana%20Projects/enCatia/specs/24-botdpanasoft-outbound-channel.spec.md).

---

## 6. Documentación en Obsidian

Al finalizar el bucle en verde:
1. Crear nota dedicada **`205 - 🚀 AIPosts/710 - 🤖 Catálogo de Bots Multi-Dominio y Puente enCatia.md`** documentando los 5 bots, tabla de dominios, flujo de detección, configuración de plantillas Meta, límites anti-ban y guía para agregar nuevos dominios.
2. Actualizar las notas `000`, `200`, `300`, `400`, `500`, `900` de **`205 - 🚀 AIPosts`** y las notas `000`, `300`, `400`, `500`, `900` de **`295 - 🎯 enCatia`** con enlaces cruzados `[[...]]`.
3. Actualizar `CHANGELOG.md` y `.brain/` en ambos proyectos (`AIPosts` y `enCatia`).

---

## 7. Criterios de Aceptación Verificables

1. `npx tsc --noEmit` y build (`npm run build`) en verde en `AIPosts/workers/bot-dpanasoft`, `AIPosts/apps/web` y `enCatia`.
2. Migración Supabase aplicada con 5 `domain_bot_routes` y 5 flujos activos + columnas `source_system`, `source_domain`, `source_confidence`, `system_locked`, `last_inbound_at` en `conversations`.
3. Migración D1 aplicada en `botdpanasoft` y Worker desplegado en Cloudflare (`https://botdpanasoft.dpana.workers.dev`).
4. Prueba en vivo contra `/api/widget/wgt_auto/message` simulando `hostname: "encatia.esmasbarato.com"`, `"aipossuite.com"`, `"yaestaa.com"` y `"dpana.com.ve"` confirmando que cada uno selecciona el bot correcto, responde con contexto RAG de ese sistema y crea la conversación calificada en AIPosts.
5. Prueba en vivo contra `/api/outbound/send` verificando registro en AIPosts con `source_system = 'esmasbarato'`, respeto de ventana 24h / respuesta estructurada `META_WINDOW_CLOSED_NEEDS_TEMPLATE` y contador anti-ban.
6. Verificación en `enCatia`: switch global `Canal de envío: Bot dPanaSoft` vs `WhatsApp Web`, botón rápido por mensaje en Cola y GeoScanner, y manejo claro de fallback a `wa.me` cuando Meta requiere plantilla.
7. Documentación completa sincronizada en Obsidian (`205 - 🚀 AIPosts` y `295 - 🎯 enCatia`).
