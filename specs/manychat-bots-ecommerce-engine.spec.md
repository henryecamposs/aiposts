# Especificación Técnica SDD v2.1: **AIPosts Bots Engine (ManyChat Pro) + Tienda Local/API + CRM Analítico + Widget Web + Auth/Suscripción Segura en Supabase + Microservicio Linveo VPS**

> **Fecha y hora:** `2026-11-29 07:04:00-04:00`  
> **Proyecto:** `AIPosts` (`205 - 🚀 AIPosts`)  
> **Archivo:** `specs/manychat-bots-ecommerce-engine.spec.md`  
> **Autor:** Henry Campos (dPana Soft) & Antigravity SDD Lead  
> **Estado:** `APPROVED — IN IMPLEMENTATION (LOOP AUTÓNOMO)`  
> **Producción Web:** `https://aiposts.dpana.com.ve` (Cloudflare Pages)  
> **Microservicio Backend:** `apps/server` (Linveo VPS · `https://aiposts-api.dpana.com.ve`)  
> **Dependencias Base:** `specs/aiposts-core-platform.spec.md`, `specs/meta-one-click-onboarding.spec.md`, `DESIGN.md`

---

## 0. Decisiones Arquitectónicas Acordadas (`/grill-me` + Addendum v2.1)

| # | Rama de Diseño | Decisión Final |
| :---: | :--- | :--- |
| **1** | **Plataforma y Ejecución** | **Híbrido:** Frontend SPA + `widget.js` en **Cloudflare Pages** (`aiposts.dpana.com.ve`), Motor de Bots en vivo + Proxy API anti-SSRF + IA con memoria + Webhooks + Baileys en **Linveo VPS (`apps/server`)**, persistencia real en **Supabase PostgreSQL/RLS** (+ `localStorage` en modo Demo). |
| **2** | **Disparadores (Inicio Obligatorio)** | **10 Disparadores organizados por categoría** (el disparador es siempre la raíz/inicio del bot), incluyendo: **Comentarios o Me gusta en publicación específica**, **Bienvenida WhatsApp**, **Carrito / Checkout WhatsApp** (cuando acepta/confirma pedido), Nuevo seguidor, Palabra clave, Respuesta a historia, Salto desde otro bot y Webhook entrante. En IG para likes/seguidores se incluye aviso oficial + alternativa 1-clic. |
| **3** | **Nodo API + Plugin Formateador Multi-Red** | El nodo `api_request` soporta **API Externa** o **Productos configurados en Tienda**, guarda el resultado en una **variable tipo `array` del sistema**, permite definir **tipo de cada campo (`image`, `text`, `number`, `url`, `rating`) y orden de envío**, y usa el **Plugin Local Adaptador Multi-Red** para renderizar catálogos/arrays en formato nativo diferente para **Instagram**, **WhatsApp**, **Facebook Messenger** y **Web Widget**. |
| **4** | **Tienda Local + Importación API + Stock por Sucursal** | Nueva sección **`Tienda`** con 4 pestañas (*Catálogo*, *Pedidos y Carritos*, *Sucursales*, *Métodos de Pago*). Los productos pueden **crearse localmente o importarse/sincronizarse desde una API externa**, e incluyen: **`stock`**, **`sucursal.stock`**, **`imagen`**, **`categoria`**, **`valoracion`** y **`posicion`**. |
| **5** | **Nodo `ai_reply` con Memoria** | Incluye campo dedicado **`System Instruction Prompt`** + **memoria conversacional persistente** (`conversation_history` por sesión) para conservar el contexto real a lo largo de toda la conversación. |
| **6** | **CRM Analítico de Clientes** | Repotenciación completa de **`Clientes`**: catalogar/clasificar clientes (`Ya ha comprado`, `VIP`, `Producto en camino`, `Cliente complicado`, `Mayorista`, `Prospecto`, `Bloqueado`), **bloquear/desbloquear** (pausa bots automáticamente), **observaciones con historial**, **array de productos comprados** (`purchasedProducts[]`) y **panel de estadísticas analizables** + filtros avanzados. |
| **7** | **Selector Inteligente de Triggers y Nodos** | Paleta inteligente agrupada por categorías claras (Inicio/Disparadores, Comunicación, Lógica y Datos, Ventas y Catálogo, Flujo y Equipo) con búsqueda rápida. |
| **8** | **Tema Visual (Dark por Defecto + Light 45%/50%)** | La aplicación inicia **SIEMPRE en modo `dark-smoke`** por defecto. En modo **`light-smoke`**, se aplica balance visual de marca con **~45% `--primary`** (títulos, cabeceras de paneles, bordes activos, íconos y acentos) y **~50% `--secondary`** (superficies de contenedores, paneles, sidebar, cards secundarias y chips), 100% con tokens semánticos Tailwind. |
| **9** | **Auth, Suscripción y Conexión Meta Seguras y Legales** | Autenticación real en **Supabase Auth** (`persistSession`, `autoRefreshToken`, PKCE) + tabla **`workspace_subscriptions`** en Supabase con RLS + tokens de Instagram/Facebook/WhatsApp obtenidos exclusivamente vía **OAuth oficial en servidor**, cifrados con **AES-256-GCM** en Supabase (`connected_channels`) con **renovación automática antes de expirar**, y acceso del frontend limitado a la vista segura `connected_channels_public` (cumplimiento 100% Meta Platform Terms y DPA). |
| **10** | **Widget Web + Agentes** | Widget Híbrido embebible (`<script src=".../widget.js">`, Shadow DOM) dentro de **`Redes`** + Asignación de Agente Humano (específico / departamento / Round-Robin) con filtros en **`Mensajes`**. |

---

## 1. Arquitectura General del Sistema

```mermaid
flowchart TB
    subgraph CF["Cloudflare Pages (aiposts.dpana.com.ve)"]
      WEB["AIPosts Web SPA (React 19 + Vite + @xyflow/react)<br/>Inicio Dark Smoke · Light 45% Primary / 50% Secondary"]
      WJS["Widget Embebible (/widget.js · Shadow DOM)"]
    end

    subgraph CORE["@aiposts/core (100% Agnóstico al DOM)"]
      ENGINE["BotGraphEngine (Grafos, Variables Array, Memoria IA, Carrito)"]
      ADAPTER["Plugin Local: ChannelCatalogAdapter<br/>(Formato nativo IG vs WA vs FB vs Web)"]
      SCHEMAS["Zod Schemas + Types + 8 Plantillas ManyChat"]
      PROV["Provider Switch (Supabase Real | Mock+localStorage | Linveo)"]
    end

    subgraph VPS["Linveo VPS (apps/server · Node.js + Express + Docker)"]
      WH["Webhooks (/api/webhooks/meta, /baileys, /bot/:ws/:key)"]
      PROXY["Proxy HTTP Anti-SSRF (/api/bots/proxy-http)"]
      AI["Proxy IA con Memoria (/api/bots/ai-reply · Gemini/OpenAI)"]
      WAPI["Widget API (/api/widget/:id/config y /message)"]
      DEMO["API Demo Catálogo (/api/demo/products)"]
      BAIL["Baileys QR Manager"]
    end

    subgraph SUPA["Supabase (Auth + PostgreSQL + RLS + Vault Cifrado)"]
      AUTH["Supabase Auth (Sesión persistente PKCE)"]
      SUBS["workspace_subscriptions + connected_channels (AES-256-GCM)"]
      T_BOTS["automation_flows + bot_variables + bot_sessions (history) + bot_execution_logs"]
      T_SHOP["store_products (branch_stock, rating, position) + store_branches + store_payment_methods + store_orders"]
      T_CRM["contacts (categories, blocked, notes, purchased_products) + conversations + web_widgets"]
    end

    WEB --> AUTH
    WEB --> CORE
    WJS --> WAPI
    WEB --> PROXY & AI
    WH & WAPI --> ENGINE
    ENGINE --> ADAPTER & PROXY & AI
    BAIL --> WH
    PROV & VPS --> SUPA
```

---

## 2. Reglas de Negocio Detalladas

### 2.1 Renombre, Tema Visual y Filosofía UX
1. **`Respuestas` → `Bots`:** Renombrado en Desktop Sidebar, Mobile `/m` Bottom Bar, headers y enlaces.
2. **Inicio siempre en Dark Mode (`dark-smoke`):**
   - `index.html` inicializa `data-theme="dark-smoke"`, `app.store.ts` fija `theme: 'dark-smoke'` por defecto y `.env.example` / `getEnvDefaults()` establecen `VITE_DEFAULT_THEME=dark-smoke`.
3. **Balance visual en Light Mode (`light-smoke` — 45% Primary / 50% Secondary):**
   - Títulos (`h1`, `h2`, `h3`), cabeceras de paneles/secciones, bordes de enfoque, indicadores activos e íconos principales emplean `--primary` (Lila `#7C3AED` / variaciones semánticas derivadas vía `color-mix` en CSS).
   - Contenedores de paneles, sidebar, barras de herramientas, tarjetas modulares, fondos de filtros, tabs y superficies de soporte emplean `--secondary` (`#EDE9FE` y capas semánticas derivadas con `color-mix`), reservando el blanco puro/neutral (~5%) para campos de entrada de alto contraste y lectura limpia.
   - 100% mediante tokens semánticos CSS/Tailwind (cero colores hardcodeados en componentes).

### 2.2 Selector Inteligente de Disparadores (Inicio Obligatorio del Bot)
Todo Bot inicia obligatoriamente con un nodo raíz **`trigger`** (bloqueado como nodo de entrada — no puede quedar un bot sin disparador). El selector visual organiza los **10 disparadores** en 4 grupos claros:

| Grupo | Tipo (`BotTriggerType`) | Descripción de Negocio | Canales |
| :--- | :--- | :--- | :--- |
| **Publicaciones e Interacciones** | `post_comment_or_like` | **Comentario o Me gusta en una publicación específica** (selector de publicación por ID/URL/etiqueta + respuesta pública automática y/o DM inmediato) | IG, FB *(aviso oficial IG para Likes)* |
| | `post_comment` | Comentario con palabra clave en cualquier publicación o Reel | IG, FB |
| | `post_like_reaction` | Me gusta / Reacción en publicación | FB Page, Webhook, Simulador *(IG con aviso)* |
| | `story_reply_mention` | Respuesta o mención en Historia | IG |
| **WhatsApp Especializado** | `whatsapp_welcome` | **Bienvenida de WhatsApp** (primer mensaje del cliente o reactivación tras inactividad configurable) | WhatsApp (Cloud / Baileys) |
| | `whatsapp_cart_checkout` | **Carrito / Checkout de WhatsApp** (se dispara automáticamente cuando el cliente envía carrito, hace checkout o acepta/confirma su pedido) | WhatsApp (Cloud / Baileys / Web) |
| **Mensajes y Audiencia** | `keyword_message` | Palabra clave o frase escrita por el cliente | WA, IG, FB, Web |
| | `new_follower` | Nuevo seguidor en la cuenta | Webhook, Simulador *(IG/FB con aviso)* |
| **Comercio y Sistemas** | `bot_handoff` | Activado por otro Bot o botón **"Comprar"** | Todos |
| | `incoming_webhook` | Webhook entrante desde microservicio, pasarela o ERP externo | API / Todos |

### 2.3 Selector Inteligente de los 12 Tipos de Nodos (Organizado por Categoría)
Al pulsar **"+ Agregar nodo"** en el lienzo o en el Stepper móvil, se despliega un **Selector Inteligente categorizado con buscador**:

1. **Comunicación:**
   - `message` (**Mensaje y Media**): Texto con `{{variables}}`, imagen/video, botones interactivos ramificados (`btn_<id>`) y respuestas rápidas.
   - `ai_reply` (**Respuesta IA con Memoria**):
     - **`systemInstruction`** (System Prompt editable del comportamiento del asistente).
     - **`keepConversationHistory`** (booleano activado por defecto) + **`maxHistoryTurns`** (ej. últimos 12 turnos) almacenados en `session.conversationHistory` para mantener el contexto real de la charla.
     - Inyección opcional de sucursales, catálogo con stock/valoración y variables del cliente.
2. **Lógica y Datos:**
   - `condition` (**Decisión Sí / No**): Reglas `AND`/`OR` sobre variables, etiquetas, categoría CRM, carrito o sucursal, con 2 salidas visuales `yes` (Lime) y `no` (Destructive).
   - `user_input` (**Pregunta y Guardar Variable**): Captura respuesta validada (texto, número, teléfono, correo, opciones personalizadas o selector dinámico de **Sucursales Pre-guardadas**) y la guarda en una variable del cliente.
   - `api_request` (**Origen de Datos API / Tienda → Variable Array**):
     - **Fuente seleccionable (`dataSourceKind`):**
       1. `external_api` (HTTP `GET`/`POST` con URL, headers, body JSON y proxy anti-SSRF en `apps/server`, + API Demo integrada).
       2. `local_store_products` (devuelve directamente el array de productos configurados en **Tienda**, filtrable por categoría, sucursal con stock > 0 y ordenado por `posicion` o `valoracion`).
     - **Guardado en Variable Array del Sistema:** Guarda el array resultante en una variable tipada `array` (ej. `{{api_productos}}` o `{{catalogo_items}}`).
     - **Mapeo Tipado y Ordenado de Salida (`outputItemMapping[]`):** El usuario define qué campos extraer de cada elemento del array, su **tipo (`image` | `text` | `number` | `url` | `rating`)**, etiqueta opcional y **orden de emisión** (arriba/abajo). Si activa `emitItemsDirectly`, el bot envía ordenadamente cada campo/ítem según su tipo (imagen real, texto formateado, número/precio, valoración) o lo pasa al nodo `carousel` / adaptador multi-red.
     - Salidas: `success` y `error`.
   - `action` (**Acción, Variables y CRM**): Guardar/cargar variable pre-guardada, devolver/mostrar variable, añadir/quitar etiqueta, asignar categoría CRM al cliente, espera (`delay`) o webhook saliente.
3. **Ventas y Catálogo:**
   - `carousel` (**Carrusel / Catálogo Multi-Red**):
     - Usa el **Plugin Local `ChannelCatalogAdapter`** para formatear la misma variable `array` / catálogo de manera nativa distinta según la red social del cliente:
       - **Instagram:** Carrusel horizontal de tarjetas 1:1 (máx. 10) con imagen, precio, valoración y botones postback (`Comprar`, `Ver detalles`).
       - **WhatsApp:** Lista interactiva estructurada (`interactive list` / mensaje de catálogo WA) + tarjetas secuenciales imagen+texto con máximo 3 botones CTA por bloque (regla oficial Meta WA).
       - **Facebook Messenger:** Generic Template Carousel con botones `postback` / `web_url`.
       - **Web Widget:** Tarjetas ricas interactivas con stock por sucursal (`sucursal.stock`), estrellas de `valoracion` y botón directo **"Agregar al carrito"**.
     - El Simulador en vivo permite elegir el **canal a simular** (`WhatsApp`, `Instagram`, `Facebook`, `Web Widget`) para ver visualmente cómo cambia la presentación del catálogo en cada red!
   - `product_card` (**Tarjeta de Producto**): Carga un producto específico de Tienda o desde variable, muestra `imagen`, `nombre`, `categoria`, `precio`, `valoracion`, `stock` / `sucursal.stock`, y botones **"Comprar"** (conecta directo con otro Bot de Compras) y **"Agregar al carrito"**.
   - `cart_checkout` (**Carrito de Compras y Checkout**): `add_item` / `view_cart` (interactivo `+`/`-`) / `checkout` (retiro en sucursal o delivery + Pago Móvil/Zelle/Transferencia/Efectivo/Link + creación real del Pedido en `Tienda → Pedidos` + registro automático en `contact.purchasedProducts[]` del CRM + disparador `whatsapp_cart_checkout`).
4. **Flujo y Equipo:**
   - `goto_bot` (**Conectar a otro Bot**): Salta a otro Bot (ej. *Bot de Compras*) conservando variables, historial IA y carrito.
   - `assign_agent` (**Asignar Agente Humano**): Agente específico, Departamento o Round-Robin, pausa el bot y activa badges/filtros en **Mensajes**.

### 2.4 Variables de Productos, Sucursales y Sistema (`{{...}}`)
Todas accesibles desde el botón **`Insertar dato {{}}`** sin escribir código:
- **Producto:** `{{producto.nombre}}`, `{{producto.sku}}`, `{{producto.precio}}`, `{{producto.stock}}`, `{{producto.sucursal.stock}}`, `{{producto.imagen}}`, `{{producto.categoria}}`, `{{producto.valoracion}}`, `{{producto.posicion}}`.
- **Sucursales y Negocio:** `{{negocio.nombre}}`, `{{negocio.horario}}`, `{{sucursales.lista}}`, `{{sucursal.nombre}}`, `{{sucursal.direccion}}`, `{{sucursal.horario}}`, `{{sucursal.maps}}`, `{{sucursal.stock}}`, `{{pagos.metodos}}`.
- **Arrays del Sistema y Cliente:** `{{api_productos}}` *(array)*, `{{catalogo_items}}` *(array)*, `{{cliente.nombre}}`, `{{cliente.categoria}}`, `{{cliente.productos_comprados}}`, `{{carrito.cantidad}}`, `{{carrito.total}}`, `{{carrito.resumen}}`, `{{pedido.codigo}}`.

### 2.5 Plugin Local `Tienda` (Importación por API + Creación Local + Stock por Sucursal)
1. **Catálogo de Productos (`CatalogTableTab`):**
   - **Dos modos de carga integrados:**
     - **Creación / Edición manual** en Tienda (modal RHF + Zod con `sku`, `name`, `description`, `priceUsd`, `stock`, **`branchStock` por cada sucursal**, `imageUrl`, `category`, `rating` 1–5, `position`, `active`).
     - **Importar / Sincronizar desde API Externa** (modal dedicado: URL de API + JSONPath del array + mapeo de columnas `name`, `priceUsd`, `stock`, `imageUrl`, `category`, `rating`, `position` + preset "API Demo Tienda" para probar en 1 clic).
   - `DataTable` (`@tanstack/react-table`) con orden por `posicion`, búsqueda, filtro por categoría/stock, paginación y menú `MoreVertical`.
2. **Pedidos y Carritos (`OrdersTableTab`):** Tabla de órdenes creadas desde bots/simulador/widget con actualización de estado (`pending → paid → preparing → shipped → delivered / cancelled`), sincronizada automáticamente con el estado CRM (`Producto en camino` / `Ya ha comprado`).
3. **Sucursales (`BranchesTab`):** CRUD de sedes (`nombre`, `ciudad`, `direccion`, `horario`, `telefono`, `mapsUrl`, `active`) enlazado a `branchStock` de los productos y a los nodos de Bots.
4. **Métodos de Pago (`PaymentMethodsTab`):** Pago Móvil, Zelle, Transferencia, Efectivo/Delivery, Link de pago externo.

### 2.6 CRM Analítico de Clientes (`ContactsModule`)
1. **Clasificación / Categorías CRM (`ContactCrmCategory[]`):**
   - `purchased` (*Ya ha comprado*), `vip` (*Cliente VIP*), `order_in_transit` (*Producto en camino*), `difficult` (*Cliente complicado*), `lead` (*Prospecto*), `wholesale` (*Mayorista*), `blocked` (*Bloqueado*).
   - Un cliente puede tener una categoría principal + múltiples flags/etiquetas y filtrarse instantáneamente desde la barra superior del CRM.
2. **Bloquear / Desbloquear cliente:** Acción directa en el menú `MoreVertical` y en el Drawer de ficha del cliente (`isBlocked`, `blockedReason`). Un cliente bloqueado queda excluido de respuestas automáticas de los bots.
3. **Observaciones del cliente:** Notas estructuradas con autor y fecha/hora (`America/Caracas`, UTC-4) editables y agregables desde el perfil del cliente.
4. **Array de Productos Comprados (`purchasedProducts[]`):** Lista auditable de todos los productos comprados (`productId`, `productName`, `sku`, `quantity`, `unitPriceUsd`, `orderCode`, `purchasedAtIso`), alimentada automáticamente al confirmar un pedido en un Bot o manualmente desde Tienda.
5. **Panel de Estadísticas Analizables del CRM:**
   - KPIs calculados en tiempo real: **Total Clientes**, **Ya han comprado (%)**, **Con producto en camino**, **Complicados / Bloqueados**, **Ingresos Totales (LTV)** y **Top Productos Comprados** + resumen visual de distribución por categoría CRM.

### 2.7 Seguridad y Legalidad: Auth, Suscripción y Conexión Instagram/Meta en Supabase
Diseño 100% conforme con **OAuth 2.0**, **Meta Platform Terms** y **Data Protection Assessment (DPA)**:

1. **Inicio de Sesión Seguro en AIPosts (`Supabase Auth`):**
   - Uso de `@supabase/supabase-js` con `flowType: 'pkce'`, `persistSession: true`, `autoRefreshToken: true`.
   - `AuthSecurityLayout` soporta:
     - **Iniciar sesión / Crear cuenta real en Supabase** (cuando `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` están configuradas).
     - **Restauración automática de sesión** al recargar la app (`supabase.auth.getSession()` + `onAuthStateChange`), cargando inmediatamente el workspace, suscripción activa y canales conectados del usuario.
     - **Botón explícito "Entrar en Modo Demo"** para pruebas sin credenciales.
   - **Prohibido:** nunca almacenar contraseñas ni credenciales de Instagram/Meta en `localStorage` ni en texto plano.
2. **Datos de Suscripción en Supabase (`public.workspace_subscriptions`):**
   - Almacena `workspace_id`, `owner_user_id`, `plan_tier` (`starter` | `pro` | `agency`), `status` (`trialing` | `active` | `past_due` | `canceled`), `billing_cycle`, `monthly_price_usd`, `limits_json` (máx. bots, canales, mensajes IA/mes, productos), `current_period_start`, `current_period_end`, `payment_provider`, `external_subscription_id`.
   - Protegida con RLS: solo miembros `owner`/`admin` del workspace pueden leerla; escrituras críticas mediante `service_role` / webhook de facturación.
3. **Persistencia Segura y Legal de Auth de Instagram / Facebook / WhatsApp:**
   - El cliente autoriza 1 vez mediante **Instagram API with Instagram Login** / **Facebook Login for Business** (OAuth oficial).
   - El servidor (`meta-oauth-exchange` / `apps/server`) intercambia el `code` por un **Long-Lived Token** (60 días en IG o System User Token permanente en FB/WA), lo cifra con **AES-256-GCM** (`META_TOKEN_ENCRYPTION_KEY`) y lo guarda en `public.connected_channels` (`encrypted_token`, `token_expires_at`, `token_scopes`, `oauth_provider`, `token_status`, `last_refreshed_at`).
   - El cliente web **nunca recibe el token descifrado**: solo consulta la vista segura `public.connected_channels_public` y mantiene conectividad persistente cada vez que el usuario inicia sesión en AIPosts.
   - **Renovación automática antes de vencimiento:** endpoint/tarea programada en `apps/server` (`POST /api/meta/tokens/refresh-expiring`) que renueva tokens de Instagram que venzan en < 10 días vía `GET https://graph.instagram.com/refresh_access_token` sin pedir al usuario volver a iniciar sesión.
   - **Cumplimiento legal:** soporte de revocación 1-clic (desconectar borra `encrypted_token`) y callback oficial `/api/meta/data-deletion`.

---

## 3. Contratos de Datos e Interfaces Compartidas (`@aiposts/core`)

Se implementarán en `packages/core/src/types/bots-commerce.ts`, `packages/core/src/schemas/bots-commerce.ts`, `packages/core/src/lib/channel-catalog-adapter.ts` y `packages/core/src/lib/bot-engine.ts`:

- **Triggers (10):** `post_comment_or_like`, `post_comment`, `post_like_reaction`, `story_reply_mention`, `whatsapp_welcome`, `whatsapp_cart_checkout`, `keyword_message`, `new_follower`, `bot_handoff`, `incoming_webhook`.
- **Nodos (12):** `trigger`, `message`, `condition`, `user_input`, `api_request`, `carousel`, `product_card`, `ai_reply`, `cart_checkout`, `goto_bot`, `assign_agent`, `action`.
- **`ApiOutputFieldMapping`:**
  ```ts
  export type ApiOutputFieldType = 'image' | 'text' | 'number' | 'url' | 'rating';
  export interface ApiOutputFieldMapping {
    id: string;
    order: number;
    jsonPath: string; // ej: "imageUrl", "name", "priceUsd", "rating"
    label: string;
    fieldType: ApiOutputFieldType;
  }
  ```
- **`StoreProduct` enriquecido:**
  ```ts
  export interface StoreProduct {
    id: string;
    workspaceId: string;
    sku: string;
    name: string;
    description: string;
    priceUsd: number;
    stock: number;
    branchStock: Record<string, number>; // branchId -> stock (variable {{producto.sucursal.stock}})
    category: string; // {{producto.categoria}}
    imageUrl: string; // {{producto.imagen}}
    rating: number; // 1.0 a 5.0 ({{producto.valoracion}})
    position: number; // orden ({{producto.posicion}})
    source: 'manual' | 'api_import';
    externalApiId?: string;
    active: boolean;
  }
  ```
- **`Contact` CRM enriquecido:**
  ```ts
  export type ContactCrmCategory =
    | 'lead'
    | 'purchased'
    | 'vip'
    | 'order_in_transit'
    | 'difficult'
    | 'wholesale'
    | 'blocked';

  export interface ContactObservation {
    id: string;
    text: string;
    authorName: string;
    createdAtLabel: string;
    createdAtIso: string;
  }

  export interface PurchasedProductRecord {
    productId: string;
    sku: string;
    productName: string;
    category: string;
    quantity: number;
    unitPriceUsd: number;
    orderCode: string;
    purchasedAtIso: string;
    purchasedAtLabel: string;
  }
  ```
- **`WorkspaceSubscription`:**
  ```ts
  export interface WorkspaceSubscription {
    id: string;
    workspaceId: string;
    planTier: 'starter' | 'pro' | 'agency';
    status: 'trialing' | 'active' | 'past_due' | 'canceled';
    billingCycle: 'monthly' | 'annual';
    monthlyPriceUsd: number;
    currentPeriodEndIso: string;
    limits: {
      maxBots: number;
      maxChannels: number;
      maxProducts: number;
      aiMessagesPerMonth: number;
    };
  }
  ```

---

## 4. Plantillas Listas 1-Clic (8 Plantillas en `Bots → Plantillas`)

1. **Bienvenida WhatsApp + Menú Interactivo** (`whatsapp_welcome`)
2. **Comentario o Me Gusta en Publicación Específica → Respuesta + DM** (`post_comment_or_like`)
3. **Dirección y Múltiples Sucursales Pre-guardadas** (`keyword_message` + `user_input` branch selector)
4. **Consulta de Producto → Tarjeta + Botón Comprar (→ Bot de Compras)** (`product_card` + `goto_bot`)
5. **Bot de Compras y Carrito WhatsApp / Omnicanal** (`whatsapp_cart_checkout` + `cart_checkout`)
6. **API Externa / Tienda → Variable Array → Carrusel Multi-Red** (`api_request` tipado + `carousel` adaptativo IG/WA/FB/Web)
7. **Bienvenida Nuevo Seguidor + Asistente IA con Memoria** (`new_follower` + `ai_reply` con `systemInstruction` e historial)
8. **Derivación Inteligente a Agente Humano (Ventas / Soporte)** (`condition` Sí/No + `assign_agent` Round-Robin)

---

## 5. Esquema SQL Supabase + Microservicio Linveo VPS

### 5.1 Migración SQL + RLS (`supabase/migrations/YYYYMMDDHHMMSS_bots_ecommerce_crm_auth_schema.sql`)
- Nuevas tablas:
  - `public.workspace_subscriptions`
  - `public.bot_variables` (incluye `value_type IN ('text','number','json','url','array')`)
  - `public.store_products` (con `branch_stock JSONB`, `rating NUMERIC(2,1)`, `position INT`, `source TEXT`, `external_api_id TEXT`)
  - `public.store_branches`
  - `public.store_payment_methods`
  - `public.store_orders`
  - `public.web_widgets`
  - `public.bot_sessions` (con `conversation_history JSONB`, `cart_json JSONB`, `variables_json JSONB`, `waiting_node_id TEXT`)
  - `public.bot_execution_logs`
- Alteraciones seguras:
  - `public.connected_channels`: `token_expires_at`, `token_scopes`, `token_status`, `last_refreshed_at` + actualización de vista segura `public.connected_channels_public` (nunca expone `encrypted_token`).
  - `public.contacts`: `crm_categories TEXT[]`, `is_blocked BOOLEAN`, `blocked_reason TEXT`, `observations_json JSONB`, `purchased_products_json JSONB`, `custom_variables JSONB`.
  - `public.conversations`: `assigned_agent_id`, `assigned_department`, `handoff_reason`, `handoff_at`.
  - `public.automation_flows`: `category`, `is_template`, `variables_schema JSONB`.
- Políticas RLS estrictas por `workspace_id` + `NOTIFY pgrst, 'reload schema';`.

### 5.2 Endpoints `apps/server` (Linveo VPS + Docker)
- `GET /health`
- `GET /api/demo/products` (catálogo JSON con `sku`, `name`, `priceUsd`, `stock`, `branchStock`, `imageUrl`, `category`, `rating`, `position`)
- `POST /api/bots/proxy-http` (Proxy anti-SSRF con mapeo de array tipado)
- `POST /api/bots/ai-reply` (Gemini / OpenAI-compatible con `systemInstruction` + `conversationHistory` + contexto sucursales/catálogo)
- `POST /api/bots/execute` (Motor `BotGraphEngine` + `ChannelCatalogAdapter`)
- `GET / POST /api/webhooks/meta`, `POST /api/webhooks/baileys`, `POST /api/webhooks/bot/:workspaceId/:webhookKey`
- `GET /api/widget/:widgetId/config`, `POST /api/widget/:widgetId/message`
- `POST /api/meta/tokens/refresh-expiring` (renovación automática de tokens Long-Lived de Instagram antes de vencer)
- `Dockerfile` + `docker-compose.yml` listos para Linveo VPS.

---

## 6. Criterios de Aceptación (Compuerta Verde Obligatoria)
1. **Inicio Dark Mode + Light Mode 45% Primary / 50% Secondary** verificados en CSS y `app.store.ts`.
2. **10 Triggers (raíz obligatoria)** y **12 Nodos** en selector categorizado + edición/conexión/eliminación/auto-organización en Canvas (`@xyflow/react`) y Stepper Móvil `/m`.
3. **API → Variable Array tipada (`image`/`text`/`number`/`url`/`rating` ordenados) + Adaptador Multi-Red** (render distinto y verificable para Instagram, WhatsApp, Facebook y Web en el Simulador).
4. **Tienda completa:** creación manual + importación por API, `stock` + `sucursal.stock`, `imagen`, `categoria`, `valoracion`, `posicion`, sucursales, métodos de pago y pedidos creados desde bots.
5. **AI Reply** con `systemInstruction` y memoria de conversación multi-turno probada en tests y simulador.
6. **CRM de Clientes:** categorías, bloqueo, observaciones, `purchasedProducts[]`, estadísticas analizables y filtros en `DataTable`.
7. **Auth Supabase + Suscripciones + OAuth Meta cifrado:** `AuthSecurityLayout` + migración SQL/RLS + renovación automática de tokens en `apps/server`.
8. **QA Verde:** Vitest (`@aiposts/core`), `oxlint`, `tsc --noEmit` (en `core`, `web` y `server`) y `npm run build` con **0 errores**.
