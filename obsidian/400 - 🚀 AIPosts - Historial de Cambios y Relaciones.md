---
title: 📜 Historial de Cambios y Registro de Decisiones
project: AIPosts
tags: [changelog, adr, historial, decisiones]
type: changelog
---

# 📜 Historial de Cambios y Registro de Decisiones (ADR)

## 📌 Registro de Decisiones Arquitectónicas (.brain/history/decision_log.md)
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






---

## 📄 CHANGELOG.md Completo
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


---
## 🤖 Análisis de la IA: Evolución del Sistema
* **Trazabilidad Arquitectónica**: Las decisiones registradas (ADRs) demuestran una resolución efectiva de problemas de layout y modularización de componentes.
* **Control de Versiones**: El seguimiento con Keep a Changelog asegura transparencia en los despliegues.

---
## 🔗 Referencias Relacionadas
[[000 - 🚀 AIPosts - Visión General|🚀 Visión General]]
