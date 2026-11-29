# Changelog — AIPosts

Todos los cambios notables del proyecto **AIPosts** se registran aquí siguiendo *Keep a Changelog* (estrictamente incremental).

## [Unreleased]

## [2.2.0] - 2026-11-29

### Modificado
- **Sidebar y Header con Fondo Lila Adaptado (`AdaptiveShell.tsx` + `index.css`):**
  - Fondo del sidebar y header unificados con el color lila de la marca (`bg-secondary` / `#E9E1FF` en modo claro y `#2A2145` en modo oscuro), eliminando el fondo blanco plano.
  - Adaptación completa de los elementos de navegación:
    - **Item Activo:** Píldora destacada en `bg-primary text-primary-foreground font-bold shadow-sm shadow-primary/25` con icono blanco, garantizando máxima visibilidad e identidad de marca.
    - **Items Inactivos:** Texto e icono en `text-secondary-foreground/80 hover:bg-primary/15 hover:text-secondary-foreground` con icono en `text-primary`.
    - **Selector de Negocio y Plan:** Contenedores con contraste `bg-background/90` y badge `Plan PRO ● Activo` en verde fluorescente (`text-accent`).
    - **Header:** Títulos en `text-primary`, subtítulos en `text-secondary-foreground/75` y botones adaptados con contraste óptimo.
- **Barra de Datos y Controles del Bot Colapsable (`FlowsModule.tsx`):**
  - La barra superior sobre el lienzo de bots ahora incluye botón chevron para contraer/expandir e inicia contraída por defecto (`botBarCollapsed = true`).
  - En modo contraído, ocupa una sola fila ultra-compacta (`py-2`) mostrando el selector del bot, indicador de operatividad (`🟢 Operativo`), botón `Chat`, botón `Guardar Bot` y botón de alternancia. Al expandir, muestra los botones de `Editar`, `Eliminar`, `Activo/Pausa`, `Duplicar`, así como la fila inferior con la descripción completa, disparador y canales oficiales conectados, maximizando el espacio vertical del lienzo.
- **Eliminación de Sub-Pestaña Redundante en Posts Studio (`PostsStudioModule.tsx`):**
  - Eliminada la pestaña "Crear Video (Reels)" de la barra superior de Posts Studio. La generación de videos verticales queda integrada de forma limpia dentro de "Crear Publicación (IA)" a través del selector multi-formato (`Imagen`, `Video Corto`, `Carrusel`).
- **Reducción de Ancho del Menú Principal (`AdaptiveShell.tsx`):**
  - Ancho de barra lateral desktop optimizado a `w-[196px]` (modo contraído `w-[64px]`) con espaciados y tipografía `text-xs font-semibold`, otorgando mayor espacio horizontal al lienzo y tablas de datos.
- **Limpieza Radical de Jerga Técnica e Infraestructura (Cero Fugas de Plataforma):**
  - Eliminadas todas las menciones a nombres de infraestructura, hosting, bases de datos y frameworks en textos de cara al usuario (*Supabase*, *Linveo*, *VPS*, *React Flow*, *API Array JSON*).
  - Sustitución por terminología de alto valor comercial para el suscriptor:
    - Indicador de estado: `Plan PRO · ● Activo`.
    - Pestañas de bots: `Mis Bots`, `Plantillas de Bots`, `Variables y Datos`.
    - Pestaña de datos del bot: `Variables y Datos del Negocio` y `Datos Automáticos del Negocio y Cliente`.
    - Etiquetas de tipos de datos: `CATÁLOGO`, `TEXTO`, `NÚMERO`, `ENLACE`.
    - Nodos del lienzo y paleta: `Consultar Catálogo`, `Guardar Dato / CRM`, `Carrusel Productos`.
    - Selector de datos: `Modo En Vivo` y `Demostración`.
    - Seguridad de acceso: `Conexión Cifrada y Privada`.
- **Eliminación Total de la Marca de Agua de Librería en el Lienzo:**
  - Ocultada la atribución de React Flow mediante `proOptions={{ hideAttribution: true }}` en `<ReactFlow>` y regla CSS permanente `.react-flow__attribution { display: none !important; }`.

## [2.1.0] - 2026-11-29

### Añadido
- **Motor de Bots Estilo ManyChat Pro (`FlowsModule.tsx` + `@aiposts/core`):**
  - Selector categorizado de 10 disparadores de inicio obligatorio (*Comentarios*, *Me gusta*, *Bienvenidas WhatsApp*, *Carrito WhatsApp*, *Palabras clave*, etc.).
  - 12 tipos de nodos especializados: *Disparador*, *Mensaje*, *Asistente IA con Memoria*, *Condición Sí/No*, *Preguntar Dato*, *Origen API / Tienda*, *Carrusel Multi-Red*, *Ficha Producto*, *Carrito / Checkout*, *Conectar a otro Bot*, *Asignar Agente*, *Acción / Tag*.
  - 8 Plantillas ManyChat pre-construidas listas para usar en 1 clic.
  - Pestaña `{ } Variables y Arrays` con catálogo de variables pre-guardadas del negocio y variables nativas del sistema (`{{producto.sucursal.stock}}`, `{{api_productos}}`, `{{cliente.categoria}}`, etc.).
  - Modales dedicados para Ver (con formato JSON, copia rápida de token y valor) y Editar variables pre-guardadas sin recrearlas.
  - Botón de configuración `⚙️` en cada nodo del lienzo y apertura automática del modal de configuración al agregar o arrastrar nodos.
- **Tienda Omnicanal y Carrito de Compras (`StoreModule.tsx`):**
  - Catálogo de productos manual y sincronizable vía API REST externa.
  - Carrito de compras omnicanal con soporte para retiro en sucursal o delivery y métodos de pago (Pago Móvil, Zelle, Transferencia, Efectivo, Link de pago).
- **CRM Analítico de Clientes (`ContactsModule.tsx`):**
  - Clasificación de clientes (`purchased`, `vip`, `order_in_transit`, `difficult`, `wholesale`, `lead`, `blocked`), historial de compras y bitácora de observaciones con zona horaria de Caracas.
- **Posts Studio Unificado (`PostsStudioModule.tsx`):**
  - Fusión de los ítems de barra lateral en un único acceso con sub-pestañas: *Crear Publicación*, *Crear Video (Reels)* y *Programados y Colas*.
- **Widget Web Embebible (`WebWidgetConfigurator.tsx` + `widget.js`):**
  - Widget para sitios web con Shadow DOM, selector de bot y botón flotante.
- **Orquestador de Migración de Base de Datos (`scripts/20261129_075945_auto_migrate_database.mjs`):**
  - Migración automática y versionada hacia Supabase.

### Modificado
- **Barra de Nodos Contraída por Defecto (`BotNodePalette.tsx`):** La paleta lateral de nodos ahora inicia contraída de forma predeterminada (`w-12`) al cargar cualquier bot (`key={activeFlow.id}`), maximizando el espacio visible del lienzo desde el primer instante.
- **Sidebar Principal sin Alto Fijo (`AdaptiveShell.tsx`):** Reemplazada la clase rígida `h-screen` por `self-stretch min-h-screen` con pie sticky (`sticky bottom-0 bg-card`), asegurando que el sidebar principal de navegación se extienda de forma continua hasta el final absoluto de la página sin dejar espacios vacíos al pie.
- **Lienzo React Flow Determínico:** Migrado a arquitectura oficial `useNodesState` + `useEdgesState` con `onNodeDragStop` y `ReactFlowProvider` permanente para prevenir desincronización de coordenadas.
- **Barra Lateral de Nodos (`BotNodePalette.tsx`):** Altura completa de `h-[640px] xl:h-[680px]` con `items-stretch` para eliminar el espacio vacío inferior respecto al lienzo.
- **Navegación Superior:** Selector de bots en dropdown con botones de acción directa (`Chat`, `Editar`, `Eliminar`, `Activo/Pausa`, `Duplicar`, `Guardar Bot`).
- **Simulador en Slide-Over:** Panel deslizante accesible mediante el botón `Chat` con botón de cierre explícito `X` y backdrop.

### Corregido
- **Renderizado Instantáneo de Conexiones entre Nodos en el Lienzo:** Corregido el fallo donde `handleConnect` actualizaba el estado persistente pero no despachaba la actualización síncrona a `useEdgesState` (`addEdge`), impidiendo que la línea visual se dibujara en el canvas tras el toast. Se agregó `activeFlow?.edges.length` a las dependencias y se sincronizó `setEdges` de inmediato con estilos de línea animados y handles interactivos.
- **Doble Scroll en Modal de Configuración:** Eliminado el contenedor interno `max-h-[75vh] overflow-y-auto` que generaba dos barras de scroll paralelas.
- **Controles de Zoom y Centrado en Modo Dark:** Resuelto el fondo blanco e iconos invisibles en los controles de `@xyflow/react`.
- **Eliminación Segura de Bots:** Validación que exige tipear el nombre exacto del bot antes de permitir la eliminación física.

### Recomendaciones y Pruebas de QA (@QA_Revisor)
1. **Pruebas de Estrés en Lienzo (Grafos > 25 nodos):**
   - Validar rendimiento de renderizado al conectar más de 20 nodos y ejecutar `Organizar Lienzo` (`autoLayoutFlowNodes`).
   - Comprobar que `fitView` encuadra correctamente los nodos periféricos sin cortar etiquetas de handles (`yes`, `no`, `success`, `on_buy`).
2. **Escenarios Límite de Variables:**
   - Inyectar variables inexistentes (ej. `{{variable_inexistente}}`) en nodos de texto y verificar que el simulador y el motor de ejecución muestren un fallback seguro sin romper la ejecución.
   - En variables tipo `array`, probar inyección de JSON malformado para garantizar que el modal de visualización haga fallback a texto plano sin lanzar excepciones en `JSON.parse`.
3. **Validación de Seguridad y RLS en Supabase:**
   - Confirmar que las llamadas a `workspace_subscriptions`, `bot_variables` y `store_orders` aíslen estrictamente los datos por `company_id` / `workspace_id` bajo usuarios con rol `agent` o `editor`.
   - Verificar que los tokens de Instagram/Meta nunca se expongan en las consultas del frontend (`connected_channels_public`).
4. **Pruebas de Regresión Multi-Canal:**
   - Comprobar que el `ChannelCatalogAdapter` formatee adecuadamente las listas en WhatsApp (máximo 3 botones por fila) vs el carrusel en Instagram (tarjetas 1:1 con ratio cuadrado).
   - Verificar que al pausar un bot, los webhooks entrantes de Meta no disparen respuestas automáticas.
- **2026-11-29 (`09:00-04:00`):** Solución Definitiva de Visualización de Nodos en Lienzo React Flow + Botón Config `⚙️` y Modal de Configuración Automático (`FlowsModule.tsx` + `BotNodeCard.tsx`):
  - **Reparación del Renderizado del Lienzo:** Identificado y corregido el bucle de mediciones de dimensiones donde `applyNodeChanges` sobre el estado `draftFlow` re-renderizaba infinitamente e invalidaba el viewport de React Flow. Se migró a la arquitectura oficial `useNodesState` + `useEdgesState` con `onNodeDragStop` y proveedor raíz `<ReactFlowProvider>` persistente.
  - **Auto-Encuadre Garantizado (`fitView`):** Cada vez que se cambia de bot o se añade un nodo, se ejecuta `fitView` con padding seguro asegurando que todos los nodos queden perfectamente visibles en pantalla.
  - **Icono Config `⚙️` en cada Nodo:** Añadido botón visible de configuración `Settings` en la cabecera de `BotNodeCard` y soporte de doble clic para abrir el modal de edición de inmediato.
  - **Modal de Configuración Automático al Agregar o Arrastrar:** Cada vez que el usuario hace clic en un nodo de la barra lateral `BotNodePalette` o lo arrastra y suelta (Drop) en el lienzo, el nodo se coloca en las coordenadas exactas y **se despliega de forma automática el `NodeConfigModal`** para editar título, mensaje, variables `{{...}}`, prompt de IA, sucursales o productos sin tener que buscar inspectores externos.
  - Verificado con `tsc --noEmit` (0 errores), `oxlint` (0 advertencias, 0 errores) y compilación limpia de producción con Vite (`npm run build`).
- **2026-11-29 (`08:46-04:00`):** Unificación de la Barra de Navegación Lateral en **Posts Studio** (`PostsStudioModule.tsx` + `AdaptiveShell.tsx`):
  - Fusión de los tres ítems `Crear`, `Videos` y `Programados` en un único acceso de menú: **`Posts Studio`** (`posts_studio`).
  - Nuevo contenedor unificado con selector de sub-pestañas:
    1. **Crear Publicación (IA):** Generador de posts e imágenes con IA y adaptabilidad multi-red.
    2. **Crear Video (Reels):** Estudio de clips y videos cortos verticales 9:16 impulsados por HyperFrames.
    3. **Programados y Colas:** Bandeja de colas de publicación (Urgentes, En minutos, Programados, Borradores, Publicados) con contador de publicaciones pendientes en tiempo real.
  - Mapeo bidireccional inteligente: los accesos directos del Dashboard y notificaciones enrutan automáticamente a la sub-pestaña correspondiente dentro de `Posts Studio`.
  - Verificado con `tsc --noEmit` (0 errores), `oxlint` (0 advertencias, 0 errores) y compilación limpia de producción con Vite (`npm run build`).
- **2026-11-29 (`08:28-04:00`):** Rediseño UI y Refactor Integral de la Vista de **Bots** (`FlowsModule.tsx` + `BotNodePalette.tsx` + `BotLiveSimulator.tsx`):
  - **Requisito 1 (Selector de Bots en Dropdown):** Eliminada la lista horizontal de botones de bots. Reemplazada por un selector dropdown `<select>` estilizado en la barra superior con indicador operativo (`🟢 / ⏸️`), nombre del bot y conteo de nodos.
  - **Requisito 2 (Barra de Datos y Acciones):** Botones de acción unificados: `Chat` (con indicador visual pulsante), `Editar` (modal rápido para nombre, descripción, disparador y canales), `Eliminar` (modal de seguridad estricto que requiere tipear el nombre exacto del bot para confirmar), `Activo/Pausa`, `Duplicar` y `Guardar Bot`.
  - **Requisito 3 (Simulador Desplegable en Slide-Over):** Eliminada la columna fija derecha del lienzo. Ahora el simulador se despliega como panel lateral deslizante (slide-over drawer) al pulsar el botón `Chat`, con botón explícito de cierre (`X`) en la esquina superior derecha y backdrop suave para cerrar al hacer clic afuera.
  - **Requisito 4 (Controles del Lienzo y Corrección Reactiva):** Estilizados los controles de zoom/centrado de `@xyflow/react` en `apps/web/src/styles/index.css` para Dark Smoke (sin fondo blanco ni iconos invisibles). Corregido el bug de inserción de nodos envolviendo el lienzo con `ReactFlowProvider` + `useReactFlow`, desacoplando la dependencia de re-render de `draftFlow` e implementando inserción reactiva síncrona inmediata en el lienzo.
  - **Requisito 5 (Información Consolidada del Bot):** Consolidada la cabecera del bot con su nombre, badge de estado operativo, disparador y badges de redes sociales activas (Instagram, WhatsApp, Facebook, TikTok).
  - **Requisito 6 (Barra Lateral de Nodos Izquierda):** Componente dedicado `BotNodePalette` a la izquierda del lienzo con buscador en tiempo real, pestañas de categoría (*Todos*, *Chat & IA*, *Lógica & API*, *Ventas*, *Flujo*), descripciones claras y soporte dual: **Drag & Drop** directo sobre el lienzo con coordenadas exactas o **Clic rápido (+)** para agregar y conectar.
  - Verificado con `tsc --noEmit` (0 errores), `oxlint` (0 advertencias, 0 errores), 13/13 tests Vitest y compilación Vite de producción (`npm run build`) limpia.
- **2026-11-29 (`08:01-04:00`):** Creación del orquestador de migración automática de base de datos `scripts/20261129_075945_auto_migrate_database.mjs` (`npm run db:migrate`, `npm run db:migrate:dry` y `npm run db:migrate:force`): detecta automáticamente el proyecto Supabase (`vflwtjqgrlphequdhpwu`), registra control de versiones y checksums SHA-256 en `public._aiposts_migrations`, soporta ejecución directa vía **Supabase Management API HTTP** (`SUPABASE_ACCESS_TOKEN`), **PostgreSQL directo (`DATABASE_URL` / `psql`)** y compila siempre el bundle idempotente unificado `supabase/dist/all_migrations_consolidated.sql`.
- **2026-11-29 (`07:55-04:00`):** Implementación completa de **AIPosts v2.1 — Motor de Bots Estilo ManyChat Pro, Plugin Adaptador Multi-Red, Tienda Local/API con Carrito, CRM Analítico, Widget Web Embebible, Tema Dark por Defecto y Microservicio Linveo VPS** (`specs/manychat-bots-ecommerce-engine.spec.md`):
  - **Módulo `Bots` (renombre de `Respuestas`) + Editor Visual `@xyflow/react`:** Mover nodos, agregar y eliminar conexiones con salidas múltiples (`Sí/No`, `Éxito/Error`, `Botón Comprar`), auto-organizar lienzo en 1 clic, selector categorizado de **10 disparadores** (el disparador es el inicio obligatorio del bot: incluye *Comentario o Me gusta en publicación específica*, *Bienvenida de WhatsApp*, *Carrito/Checkout de WhatsApp*, *Nuevo seguidor*, *Palabra clave*, *Salto desde otro bot* y *Webhook externo*), **12 tipos de nodos**, **8 plantillas listas 1-clic**, gestor de variables/arrays pre-guardados e inspector contextual con inserción rápida de variables `{{...}}`.
  - **Nodo API → Variable `array` Tipada + Plugin Local `ChannelCatalogAdapter`:** Conecta a una API externa o a los productos configurados en Tienda, guarda la respuesta en una variable `array` del sistema (`{{api_productos}}`), permite ordenar y tipar cada campo de salida (`image`, `text`, `number`, `url`, `rating`) y adapta automáticamente el catálogo al formato nativo de **Instagram** (Generic Carousel 1:1), **WhatsApp** (Interactive List / bloques con máx. 3 botones), **Facebook Messenger** y **Web Widget** (verificable en vivo cambiando de red en el Simulador).
  - **Nodo `ai_reply` con `System Instruction Prompt` y Memoria de Conversación:** Conserva el historial multi-turno (`conversationHistory`) por sesión para mantener el contexto de toda la conversación junto con las sucursales y el catálogo.
  - **Módulo `Tienda` (Manual + Importación API + Carrito de Compras):** Catálogo con creación manual o importación desde API externa, variables `{{producto.stock}}`, `{{producto.sucursal.stock}}`, `{{producto.imagen}}`, `{{producto.categoria}}`, `{{producto.valoracion}}` y `{{producto.posicion}}`, `DataTable` con filtros/paginación/menú 3 puntos, gestión de **Pedidos y Carritos**, **Sucursales Pre-guardadas** y **Métodos de Pago** (Pago Móvil, Zelle, Transferencia, Efectivo, Link).
  - **CRM Analítico en `Clientes`:** Clasificación filtrable (`Ya ha comprado`, `Cliente VIP`, `Producto en camino`, `Cliente complicado`, `Mayorista`, `Prospecto`, `Bloqueado`), bloqueo de clientes (pausa bots), bitácora de observaciones con fecha/hora `America/Caracas`, array auditable de productos comprados (`purchasedProducts[]`) y panel de estadísticas analizables (conversión, LTV, ticket promedio y top productos).
  - **Botón y Widget para Sitios Web (`Redes → Widget Web`):** Configurador visual con vista previa interactiva en vivo, 3 modos (*Híbrido Chat Bot + Carrito + WhatsApp/IG/FB*, *Solo Chat Bot*, *Solo Redes*), generador `<script>` 1-clic y script real `apps/web/public/widget.js` encapsulado en Shadow DOM.
  - **Tema Visual (Dark por defecto + Light 45% Primary / 50% Secondary):** Inicialización siempre en `dark-smoke` por defecto y rebalanceo del modo `light-smoke` con ~45% `--primary` en títulos/cabeceras/bordes activos y ~50% `--secondary` en paneles/contenedores.
  - **Persistencia Segura en Supabase + Microservicio Linveo VPS (`apps/server`):** Migración atómica `supabase/migrations/20261129073430_bots_ecommerce_crm_auth_schema.sql` (`workspace_subscriptions`, `bot_variables`, `store_products`, `store_branches`, `store_payment_methods`, `store_orders`, `web_widgets`, `bot_sessions`, `bot_execution_logs`, vista segura `connected_channels_public` con tokens OAuth Instagram/Meta cifrados AES-256-GCM en servidor y Supabase Auth PKCE con `persistSession: true`), persistencia `localStorage` en modo Demo y microservicio Express Dockerizado (`Dockerfile` + `docker-compose.yml`) con endpoints `/api/demo/products`, `/api/bots/proxy-http` (anti-SSRF), `/api/bots/ai-reply`, `/api/bots/execute`, `/api/webhooks/meta`, `/api/webhooks/bot/:ws/:key`, `/api/widget/:id/*` y `/api/meta/tokens/refresh-expiring`. Verificado con 13/13 tests Vitest en verde, `tsc --noEmit` 0 errores, `oxlint` 0 errores y `vite build` limpio.
- **2026-11-28 (`17:58-04:00`):** Configuración del subdominio oficial personalizado **[https://aiposts.dpana.com.ve](https://aiposts.dpana.com.ve)** en Cloudflare Pages y zona DNS `dpana.com.ve`: registro CNAME proxied con SSL Google Trust Services verificado y activo (`status: active`). Actualizado el preset a `vite`, aprovisionadas las variables de entorno de producción (`VITE_PUBLIC_APP_URL=https://aiposts.dpana.com.ve`, `VITE_DATA_SOURCE=mock`, `VITE_DEFAULT_THEME=light-smoke`, `VITE_DEFAULT_TIMEZONE=America/Caracas`, `VITE_META_APP_ID=29382565421396960`, `VITE_META_IG_CONFIG_ID=2526165657907428`, `VITE_SUPABASE_*`) y despliegue exitoso (`1c68f32c`) verificado con HTTP 200 OK.
- **2026-11-28 (`17:45-04:00`):** Despliegue exitoso en **Cloudflare Pages** ([https://aiposts.pages.dev](https://aiposts.pages.dev)) conectado al repositorio GitHub `henryecamposs/aiposts`. Configurado con Node.js 22, compatibilidad `nodejs_compat`, `package-lock.json` sincronizado con todos los workspaces del monorepo (`@aiposts/core`, `@aiposts/web`, `@aiposts/server`), variables de entorno de producción aprovisionadas y verificación HTTP 200 en vivo.
- **2026-11-28 (`17:23-04:00`):** Creación del repositorio oficial en GitHub ([https://github.com/henryecamposs/aiposts](https://github.com/henryecamposs/aiposts)) y sincronización del commit raíz `main`. Regeneración de los 3 creativos publicitarios verticales (9:16 Portrait, 1080×1920 px) para Estados de WhatsApp con Base64 embebido (`docs/marketing/01..03*.png`), resolviendo el bloqueo de URLs locales en Chrome headless que causaba cuadros vacíos y asegurando una vista nítida de la UI real con textos ultra-directos.
- **2026-11-28 (`12:17-04:00`):** Instalación de los servidores oficiales remotos **Meta MCP (Streamable HTTP + OAuth)** en Antigravity (`mcp_config.json`): `meta-whatsapp-business-tools` (`https://mcp.facebook.com/whatsapp_business_tools`) y `meta-devtools` (`https://mcp.facebook.com/devtools`) para administrar directamente cuentas WhatsApp Business, plantillas, webhooks y la App Maestra `AIPosts` (`29382565421396960`).
- **2026-11-28 (`11:58-04:00`):** Configuración real completada en **Meta for Developers** bajo el portfolio **`DPana Soft C.A.`** (`1139919858871957`):
  - Creada App Maestra **`AIPosts`** (`App ID: 29382565421396960`) con ajustes básicos y URLs legales en `https://www.dpana.com.ve` guardados.
  - Creada configuración **Facebook Login for Business — Inicio de Sesión Unificado** (`config_id: 2526165657907428`, System User Token permanente) para Instagram DMs, comentarios y publicación de Reels, con callback `https://www.dpana.com.ve/auth/meta/instagram/callback` implementado en `dpanasoft-web`.
  - Aprovisionado número gratis de pruebas **WhatsApp Cloud API**: `+1 (555) 159-2094` (`Phone Number ID: 1448845361649690`, `WABA ID: 2399032557576900`).
  - Actualizados `apps/web/.env`, `buildMetaOAuthUrl` (soporte Unified Login 2026), `ChannelsModule.tsx`, `MagicConnectPage.tsx` y tests unitarios.
- **2026-11-28 (`11:30-04:00`):** Implementación completa de **Meta 1-Clic Multi-Tenant + Proveedores Seleccionables por Canal**:
  - **Migración SQL + RLS:** `supabase/migrations/20261128111500_meta_one_click_onboarding.sql` (vista segura `connected_channels_public`, `channel_onboarding_links`, `meta_webhook_events`, `meta_data_deletion_requests`).
  - **Core & Seguridad (`@aiposts/core`):** Contratos de proveedores seleccionables (WhatsApp Cloud 24h Gratis / BYO API Key / Baileys QR Experimental Alto Riesgo con consentimiento obligatorio y guardrails anti-bloqueo; Instagram 1-Clic sin Facebook / Pack Meta / Llave Propia), firma HMAC-SHA256 agnóstica al DOM, `BaileysRateGuard`, constructor OAuth 1-Clic y 7 tests Vitest en verde.
  - **Edge Functions & Servidor Baileys:** `meta-oauth-exchange`, `meta-webhook` (HMAC + deduplicación + Coexistencia `smb_message_echoes`), `meta-publish-dispatch` (3-pasos Reels/Posts) y servicio opcional aislado `apps/server/src/baileys/baileys-manager.ts`.
  - **UI Web/Móvil + Legales `dpana.com.ve`:** Wizard 1-Clic con selector de proveedor en `ChannelsModule.tsx`, Enlace Mágico + QR (`/connect/:token`), páginas legales y endpoint Edge Runtime `POST /api/meta/data-deletion` + `<meta name="facebook-domain-verification">` en `dpanasoft-web`.
  - **Meta Developers:** Iniciado registro de la App Maestra **`AIPosts`** bajo el portfolio **`DPana Soft C.A.`** (`1139919858871957`) con Messenger, Instagram y WhatsApp combinados (pausado esperando re-ingreso de contraseña de Henry Campos en el navegador).
- **2026-11-28 (`10:06-04:00`):** Rediseño completo y verificación visual de los 3 creativos teaser verticales (`1080×1920`) para Estados de WhatsApp/Instagram (`docs/marketing/01..03*.png`), corrigiendo carga de vistas internas (100% vector + UI nítida en iPhone bezel), eliminado texto pequeño y aplicando mensajes directos al grano para anuncio de lanzamiento de **AIPosts**.
- **2026-11-28 (`09:46-04:00`):** Creación de la especificación técnica SDD `specs/meta-one-click-onboarding.spec.md` para la arquitectura **Meta Tech Provider Multi-Tenant (1 App Maestra → N Workspaces)** y Onboarding 1-Clic sin fricción: **Instagram API with Instagram Login** (sin Página de Facebook), **WhatsApp Embedded Signup + Coexistencia** (conserva el WhatsApp Business del celular con pausa automática del bot por respuesta humana), **Facebook Login for Business (`config_id`)**, **Enlace Mágico + QR** (`/connect/:token`) para aprovechar la sesión ya abierta del comerciante, contratos TS, extensión SQL/RLS y Edge Functions.
- **2026-11-28 (`09:41-04:00`):** Generación de paquete de 3 creativos comerciales para redes sociales y estados de WhatsApp en formato vertical portrait 9:16 (1080x1920 px) en `docs/marketing/` (01 Respuestas 24/7 y Calificación Inmediata de Leads, 02 Creación Autónoma de Videos Cortos/Reels y Colas, 03 Oferta Comercial $29/mes y Llamado a la Acción Directo para Demo Gratuita) junto a la variante AI generada.
- **2026-11-28 (`09:33-04:00`):** Creación del Brochure y Dossier Ejecutivo para Socio Comercial en HTML (`docs/brochure/aiposts-presentacion-socio-comercial.html`) y compilación a PDF de alta resolución de 6 páginas (`docs/brochure/aiposts-presentacion-socio-comercial.pdf`, 3.88 MB) mediante `html-to-pdf-exporter` (Chrome Headless). Incluye propuesta de valor comercial B2B, intención y utilidad ante el problema de pérdida de ventas en redes, arquitectura de flujos conversacionales, diferenciador tecnológico frente a ManyChat (Estudio de Videos Cortos y Colas de Publicación), estructura de cobro mensual por cliente registrado ($29 a $149/mes) con proyección MRR/ARR y modelo de distribución de alto margen (>80%).
- **2026-11-28 (`08:46-04:00`):** Implementación MVP v1.0 en monorepo (`packages/core` agnóstico al DOM + `apps/web` React 19 + Vite + Tailwind v4) con Design System Dual Smoke (`light-smoke` / `dark-smoke`), `<AIPostsLogo />` oficial, hooks responsivos (`useViewport`, `useBreakpoint`, `useResponsiveMode`), Shell Dual (`/` + `/m` con Bottom Drawer), adaptador `Mock ↔ Supabase` por `.env`, migración SQL+RLS y los 9 módulos funcionales en lenguaje simple sin jerga técnica ni etiquetas `/brag`.
- **2026-11-28 (`08:25-04:00`):** Creación y aprobación del sistema oficial de marca (`brand/*.svg` y `brand/*.png` — isotipo geométrico limpio en "A" y logotipo horizontal CamelCase `AIPosts`).
- **2026-11-28 (`07:55-04:00`):** Inicialización del proyecto `AIPosts` (`205 - 🚀 AIPosts` en Obsidian) mediante `project-init` y `skill-intelligence-router` (importación de skills de diseño `impeccable`, React 19/Vite, Supabase, Linveo VPS, `brag`, `hyperframes` y `mobile-developer`).
- **2026-11-28 (`07:55-04:00`):** Creación de la especificación técnica maestra `specs/aiposts-core-platform.spec.md`, documentos de diseño `PRODUCT.md` y `DESIGN.md`, memoria `.brain/` y prototipos visuales de alta fidelidad (Web Desktop + Web Móvil `/m` en Light Smoke y Dark Smoke).
