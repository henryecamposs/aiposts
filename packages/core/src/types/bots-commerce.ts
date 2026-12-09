// Fecha y hora: 2026-11-29 07:26:30-04:00
// Contratos TypeScript para Bots Engine (ManyChat Pro), Adaptador Multi-Red, Tienda Local/API, CRM Analítico, Widget Web y Suscripción

import type { SocialChannelType } from './index.js';

export type BotChannelType = SocialChannelType | 'web_widget';

export type BotTriggerType =
  | 'post_comment_or_like'
  | 'post_comment'
  | 'post_like_reaction'
  | 'story_reply_mention'
  | 'whatsapp_welcome'
  | 'whatsapp_cart_checkout'
  | 'keyword_message'
  | 'new_follower'
  | 'bot_handoff'
  | 'incoming_webhook'
  // Alias de compatibilidad hacia atrás
  | 'comment_keyword'
  | 'dm_keyword'
  | 'story_mention'
  | 'whatsapp_inbound';

export type FlowNodeType =
  | 'trigger'
  | 'message'
  | 'condition'
  | 'user_input'
  | 'api_request'
  | 'carousel'
  | 'product_card'
  | 'ai_reply'
  | 'cart_checkout'
  | 'goto_bot'
  | 'assign_agent'
  | 'action'
  // Alias de compatibilidad hacia atrás
  | 'delay'
  | 'action_tag';

export interface NodeButtonItem {
  id: string;
  label: string;
  actionType: 'next_node' | 'open_url' | 'goto_bot' | 'add_to_cart' | 'buy_product' | 'select_branch';
  targetBotId?: string;
  productId?: string;
  branchId?: string;
  url?: string;
}

export interface ConditionRule {
  id: string;
  variable: string;
  operator: 'equals' | 'not_equals' | 'contains' | 'gt' | 'lt' | 'exists' | 'has_tag' | 'has_crm_category';
  value: string;
}

export type ApiOutputFieldType = 'image' | 'text' | 'number' | 'url' | 'rating';

export interface ApiOutputFieldMapping {
  id: string;
  order: number;
  jsonPath: string;
  label: string;
  fieldType: ApiOutputFieldType;
}

export interface ApiRequestConfig {
  dataSourceKind: 'external_api' | 'local_store_products';
  method: 'GET' | 'POST';
  url: string;
  headers: Array<{ key: string; value: string }>;
  bodyJson?: string;
  responsePath: string;
  saveToVariable: string; // Variable tipo array del sistema (ej. "api_productos")
  useDemoPreset?: 'none' | 'demo_catalog_api' | 'demo_branches_api';
  storeCategoryFilter?: string;
  storeOnlyInStock?: boolean;
  emitItemsDirectly?: boolean;
  outputItemMapping: ApiOutputFieldMapping[];
}

export interface CarouselConfig {
  sourceType: 'api_variable' | 'local_catalog' | 'local_branches';
  variableName?: string;
  categoryFilter?: string;
  branchIdForStock?: string;
  maxItems: number;
  fieldMap: {
    title: string;
    subtitle: string;
    price: string;
    imageUrl: string;
    rating?: string;
    stock?: string;
    category?: string;
  };
  primaryButtonLabel: string;
  primaryButtonAction: 'add_to_cart' | 'buy_now' | 'open_url' | 'select_branch';
  targetBuyBotId?: string;
  adaptPerChannel: boolean;
}

export interface ProductCardConfig {
  sourceMode: 'specific_product' | 'from_variable';
  productId?: string;
  variableName?: string;
  branchIdForStock?: string;
  showStock: boolean;
  showRating: boolean;
  buyButtonLabel: string;
  buyTargetBotId?: string;
  enableAddToCart: boolean;
}

export interface UserInputConfig {
  prompt: string;
  variableName: string;
  validationType: 'text' | 'number' | 'phone' | 'email' | 'choice' | 'branch_selector';
  choices: Array<{ id: string; label: string; value: string }>;
  branchOptionsFromStore?: boolean;
  branchPerOption?: boolean;
}

export type PostMatchMode = 'specific_post' | 'caption_match' | 'all_posts';
export type ChannelBotExecutionMode = 'worker_only' | 'aiposts_only' | 'both';

export interface ChannelBotPolicy {
  channel: SocialChannelType;
  executionMode: ChannelBotExecutionMode;
  workerEnabled: boolean;
  aipostsEnabled: boolean;
  consentGrantedAt?: string;
}

export interface AiReplyConfig {
  useChannelAiConfig?: boolean;
  systemInstruction: string;
  keepConversationHistory: boolean;
  maxHistoryTurns: number;
  includeBranchesContext: boolean;
  includeCatalogContext: boolean;
  includeVariablesContext: boolean;
  saveReplyToVariable?: string;
  temperature: number;
}

export interface CartCheckoutConfig {
  mode: 'add_item' | 'view_cart' | 'checkout';
  productId?: string;
  quantity?: number;
  allowDelivery: boolean;
  allowBranchPickup: boolean;
  requirePaymentReference: boolean;
  confirmationMessage: string;
}

export interface AssignAgentConfig {
  mode: 'specific_agent' | 'department' | 'round_robin';
  agentId?: string;
  department?: 'ventas' | 'soporte' | 'pedidos';
  pauseBot: boolean;
  notifyChannel: 'in_app' | 'whatsapp_alert' | 'webhook';
  handoffMessage: string;
}

export interface ActionNodeConfig {
  actionKind:
    | 'set_variable'
    | 'show_variable'
    | 'add_tag'
    | 'remove_tag'
    | 'set_crm_category'
    | 'delay'
    | 'outgoing_webhook';
  variableName?: string;
  variableValue?: string;
  tagName?: string;
  crmCategory?: ContactCrmCategory;
  delaySeconds?: number;
  webhookUrl?: string;
}

export interface TriggerNodeConfig {
  triggerType: BotTriggerType;
  keywords: string[];
  matchMode: 'contains' | 'exact' | 'any';
  postMatchMode?: PostMatchMode;
  targetPostId?: string;
  targetPostExternalId?: string;
  targetPostPlatform?: 'instagram' | 'facebook';
  targetPostLabel?: string;
  postCaptionKeywords?: string[];
  postCaptionMatchLogic?: 'any' | 'all';
  autoPublicCommentReply?: string;
  inactivityHoursForWelcome?: number;
  webhookKey?: string;
}

export interface BotVariable {
  id: string;
  workspaceId: string;
  key: string;
  label: string;
  scope: 'global_presaved' | 'contact_field' | 'system_array';
  valueType: 'text' | 'number' | 'json' | 'url' | 'array';
  defaultValue: string;
  description?: string;
}

export interface StoreBranch {
  id: string;
  workspaceId: string;
  name: string;
  city: string;
  address: string;
  hours: string;
  phone: string;
  mapsUrl: string;
  active: boolean;
}

export interface StoreProduct {
  id: string;
  workspaceId: string;
  sku: string;
  name: string;
  description: string;
  priceUsd: number;
  stock: number;
  branchStock: Record<string, number>; // branchId -> stock ({{producto.sucursal.stock}})
  category: string; // {{producto.categoria}}
  imageUrl: string; // {{producto.imagen}}
  rating: number; // {{producto.valoracion}} (1.0 - 5.0)
  position: number; // {{producto.posicion}}
  source: 'manual' | 'api_import';
  externalApiId?: string;
  active: boolean;
}

export interface PaymentMethodConfig {
  id: string;
  workspaceId: string;
  kind: 'pago_movil' | 'zelle' | 'transferencia' | 'efectivo' | 'link_pago';
  label: string;
  instructions: string;
  requiresReference: boolean;
  externalPayUrl?: string;
  active: boolean;
}

export interface CartItem {
  productId: string;
  sku: string;
  name: string;
  priceUsd: number;
  quantity: number;
  imageUrl?: string;
  category?: string;
}

export interface StoreOrder {
  id: string;
  orderCode: string;
  workspaceId: string;
  contactId?: string;
  contactName: string;
  contactHandle: string;
  channel: BotChannelType;
  items: CartItem[];
  totalUsd: number;
  deliveryType: 'delivery' | 'branch_pickup';
  branchId?: string;
  branchName?: string;
  deliveryAddress?: string;
  paymentMethodLabel: string;
  paymentReference?: string;
  status: 'pending' | 'paid' | 'preparing' | 'shipped' | 'delivered' | 'cancelled';
  createdAtLabel: string;
  createdAtIso: string;
}

export interface WebWidgetConfig {
  id: string;
  workspaceId: string;
  name: string;
  mode: 'hybrid_chat_and_channels' | 'chat_only' | 'channels_only';
  assignedBotId: string;
  position: 'bottom-right' | 'bottom-left';
  accentColorHex: string;
  launcherLabel: string;
  welcomeTitle: string;
  welcomeMessage: string;
  whatsappNumber?: string;
  whatsappPrefill?: string;
  instagramHandle?: string;
  facebookPageSlug?: string;
  active: boolean;
}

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

export interface CrmAnalyticsSummary {
  totalContacts: number;
  purchasedContactsCount: number;
  purchasedConversionPercent: number;
  inTransitContactsCount: number;
  difficultContactsCount: number;
  blockedContactsCount: number;
  vipContactsCount: number;
  totalRevenueUsd: number;
  averageTicketUsd: number;
  categoryBreakdown: Record<ContactCrmCategory, number>;
  topPurchasedProducts: Array<{
    productId: string;
    productName: string;
    totalUnits: number;
    totalRevenueUsd: number;
  }>;
}

export interface WorkspaceSubscription {
  id: string;
  workspaceId: string;
  planTier: 'starter' | 'pro' | 'agency';
  planLabel: string;
  status: 'trialing' | 'active' | 'past_due' | 'canceled';
  billingCycle: 'monthly' | 'annual';
  monthlyPriceUsd: number;
  currentPeriodEndIso: string;
  currentPeriodEndLabel: string;
  limits: {
    maxBots: number;
    maxChannels: number;
    maxProducts: number;
    aiMessagesPerMonth: number;
  };
}

export interface AgentMember {
  id: string;
  workspaceId: string;
  fullName: string;
  roleLabel: string;
  department: 'ventas' | 'soporte' | 'pedidos';
  online: boolean;
  activeChatsCount: number;
}

export interface BotConversationTurn {
  role: 'user' | 'assistant';
  text: string;
  timestampIso: string;
}

export interface BotInteractiveCard {
  id: string;
  title: string;
  subtitle: string;
  priceUsd?: number;
  imageUrl?: string;
  category?: string;
  rating?: number;
  stock?: number;
  branchStockLabel?: string;
  position?: number;
  primaryButtonLabel: string;
  primaryButtonAction: 'add_to_cart' | 'buy_now' | 'open_url' | 'select_branch';
  secondaryButtonLabel?: string;
  targetBotId?: string;
  productId?: string;
  branchId?: string;
  externalUrl?: string;
}

export interface ChannelAdaptedPayload {
  channel: BotChannelType;
  presentationKind:
    | 'instagram_generic_carousel'
    | 'whatsapp_interactive_list'
    | 'facebook_messenger_carousel'
    | 'web_rich_catalog_grid';
  headerText: string;
  protocolSummary: string;
  cards: BotInteractiveCard[];
  orderedTypedOutputs?: Array<{
    type: ApiOutputFieldType;
    label: string;
    value: string;
  }>;
}

export interface BotSessionState {
  sessionId: string;
  workspaceId: string;
  activeBotId: string;
  channel: BotChannelType;
  waitingNodeId: string | null;
  selectedBranchId: string | null;
  variables: Record<string, unknown>;
  cart: CartItem[];
  conversationHistory: BotConversationTurn[];
  assignedAgentName?: string;
  assignedDepartment?: string;
  botPaused: boolean;
  visitedNodeIds: string[];
}

export interface BotTemplate {
  id: string;
  name: string;
  category: 'ventas' | 'whatsapp' | 'interaccion' | 'api_ia' | 'soporte';
  badgeLabel: string;
  description: string;
  triggerType: BotTriggerType;
  channels: BotChannelType[];
  highlights: string[];
  createFlow: (workspaceId: string) => import('./index.js').AutomationFlow;
}

export interface TriggerCatalogEntry {
  type: BotTriggerType;
  group: 'Publicaciones e Interacciones' | 'WhatsApp Especializado' | 'Mensajes y Audiencia' | 'Comercio y Sistemas';
  label: string;
  description: string;
  recommendedChannels: BotChannelType[];
  igComplianceNote?: string;
}

export const TRIGGER_CATALOG: TriggerCatalogEntry[] = [
  {
    type: 'post_comment_or_like',
    group: 'Publicaciones e Interacciones',
    label: 'Comentario o Me gusta en publicación específica',
    description: 'Detecta comentarios o reacciones en un post elegido, responde en público y envía DM automático.',
    recommendedChannels: ['instagram', 'facebook'],
    igComplianceNote:
      'En Instagram los comentarios disparan DM 100% oficial; para Likes se recomienda activar también palabra clave en comentario o webhook.',
  },
  {
    type: 'post_comment',
    group: 'Publicaciones e Interacciones',
    label: 'Comentario en cualquier publicación o Reel',
    description: 'Se activa cuando comentan una palabra clave (ej. PRECIO, CATÁLOGO) en tus posts.',
    recommendedChannels: ['instagram', 'facebook'],
  },
  {
    type: 'post_like_reaction',
    group: 'Publicaciones e Interacciones',
    label: 'Me gusta / Reacción en publicación',
    description: 'Ideal para páginas de Facebook, campañas con webhook y pruebas interactivas.',
    recommendedChannels: ['facebook', 'instagram'],
    igComplianceNote:
      'Meta oficial envía webhooks de reacciones en Facebook Page. En Instagram combina este disparador con Comentario o Respuesta a Historia.',
  },
  {
    type: 'story_reply_mention',
    group: 'Publicaciones e Interacciones',
    label: 'Respuesta o mención en Historia',
    description: 'Envía oferta o catálogo apenas alguien responde o reacciona a tu historia.',
    recommendedChannels: ['instagram'],
  },
  {
    type: 'whatsapp_welcome',
    group: 'WhatsApp Especializado',
    label: 'Bienvenida de WhatsApp',
    description: 'Saluda automáticamente cuando un cliente escribe por primera vez o vuelve tras varias horas.',
    recommendedChannels: ['whatsapp'],
  },
  {
    type: 'whatsapp_cart_checkout',
    group: 'WhatsApp Especializado',
    label: 'Carrito / Checkout de WhatsApp',
    description: 'Se dispara cuando la persona hace checkout, envía carrito de compra o acepta/confirma un pedido.',
    recommendedChannels: ['whatsapp', 'web_widget'],
  },
  {
    type: 'keyword_message',
    group: 'Mensajes y Audiencia',
    label: 'Palabra clave en mensaje directo',
    description: 'Activa el bot cuando el cliente escribe palabras como DIRECCIÓN, COMPRAR, SUCURSAL o PRECIO.',
    recommendedChannels: ['whatsapp', 'instagram', 'facebook', 'web_widget'],
  },
  {
    type: 'new_follower',
    group: 'Mensajes y Audiencia',
    label: 'Nuevo seguidor en la cuenta',
    description: 'Da la bienvenida y presenta tu catálogo o asistente IA a los nuevos seguidores.',
    recommendedChannels: ['instagram', 'facebook'],
    igComplianceNote:
      'Por política anti-spam de Meta en IG, acompáñalo con mensaje de bienvenida (Icebreaker) o respuesta a historia.',
  },
  {
    type: 'bot_handoff',
    group: 'Comercio y Sistemas',
    label: 'Llamado desde otro Bot o botón Comprar',
    description: 'Permite usar este bot como sub-flujo reutilizable (ej. Bot de Compras y Checkout).',
    recommendedChannels: ['whatsapp', 'instagram', 'facebook', 'web_widget'],
  },
  {
    type: 'incoming_webhook',
    group: 'Comercio y Sistemas',
    label: 'Webhook externo / Integraciones',
    description: 'Recibe datos en tiempo real desde tu sistema, tienda online o pasarela de pago.',
    recommendedChannels: ['whatsapp', 'instagram', 'facebook', 'web_widget'],
  },
];

export interface NodeCatalogEntry {
  type: FlowNodeType;
  category: 'Comunicación' | 'Lógica y Datos' | 'Ventas y Catálogo' | 'Flujo y Equipo';
  label: string;
  shortBadge: string;
  description: string;
  defaultTitle: string;
  defaultSubtitle: string;
  defaultBody: string;
}

export const NODE_TYPE_CATALOG: NodeCatalogEntry[] = [
  {
    type: 'message',
    category: 'Comunicación',
    label: 'Mensaje, Imagen y Botones',
    shortBadge: 'Mensaje',
    description: 'Envía texto con {{variables}}, imágenes devueltas al cliente y botones con caminos propios.',
    defaultTitle: 'Mensaje al cliente',
    defaultSubtitle: 'Texto + imagen + botones',
    defaultBody: '¡Hola {{cliente.nombre}}! Con gusto te ayudamos en {{negocio.nombre}}.',
  },
  {
    type: 'ai_reply',
    category: 'Comunicación',
    label: 'Respuesta de IA con Memoria',
    shortBadge: 'Respuesta IA',
    description: 'Incluye System Instruction Prompt y conserva la conversación para mantener todo el contexto.',
    defaultTitle: 'Asistente IA con memoria',
    defaultSubtitle: 'Contexto + sucursales + catálogo',
    defaultBody: 'Responde dudas del cliente recordando toda la conversación y los productos de la tienda.',
  },
  {
    type: 'condition',
    category: 'Lógica y Datos',
    label: 'Decisión (Sí o No)',
    shortBadge: 'Sí / No',
    description: 'Toma decisiones según la respuesta del cliente, variables, stock, etiquetas o carrito.',
    defaultTitle: '¿Cumple la condición?',
    defaultSubtitle: 'Bifurcación Sí / No',
    defaultBody: 'Evalúa si la respuesta o variable coincide y divide el camino en Sí o No.',
  },
  {
    type: 'user_input',
    category: 'Lógica y Datos',
    label: 'Preguntar y Guardar Variable',
    shortBadge: 'Capturar dato',
    description: 'Pregunta al cliente (o muestra sucursales pre-guardadas) y guarda la respuesta en una variable.',
    defaultTitle: 'Preguntar al cliente',
    defaultSubtitle: 'Guarda respuesta en variable',
    defaultBody: '¿Cuál de nuestras sucursales te queda más cerca?',
  },
  {
    type: 'api_request',
    category: 'Lógica y Datos',
    label: 'Consultar Catálogo o Datos Externos',
    shortBadge: 'Catálogo / Datos',
    description: 'Obtiene productos del catálogo o de un servicio externo, organizando imágenes, textos y precios automáticamente.',
    defaultTitle: 'Consultar Catálogo de Productos',
    defaultSubtitle: 'Carga productos para mostrarlos al cliente',
    defaultBody: 'Obtiene la lista de productos disponibles y los prepara para el chat en {{api_productos}}.',
  },
  {
    type: 'action',
    category: 'Lógica y Datos',
    label: 'Guardar Dato o Clasificar Cliente',
    shortBadge: 'Guardar Dato / CRM',
    description: 'Guarda información del cliente, asigna etiquetas o lo clasifica en tus listas de contactos.',
    defaultTitle: 'Guardar información del cliente',
    defaultSubtitle: 'Datos y clasificación de clientes',
    defaultBody: 'Registra los datos del cliente y lo clasifica automáticamente.',
  },
  {
    type: 'carousel',
    category: 'Ventas y Catálogo',
    label: 'Carrusel de Productos Multi-Red',
    shortBadge: 'Carrusel Productos',
    description: 'Muestra tu catálogo de productos adaptado al formato oficial de Instagram, WhatsApp, Facebook o Web.',
    defaultTitle: 'Carrusel de productos',
    defaultSubtitle: 'Adaptado a IG / WA / FB / Web',
    defaultBody: 'Presenta los productos desde {{api_productos}} o Tienda con imagen, precio, valoración y botón Comprar.',
  },
  {
    type: 'product_card',
    category: 'Ventas y Catálogo',
    label: 'Tarjeta de Producto + Botón Comprar',
    shortBadge: 'Ficha Producto',
    description: 'Devuelve un producto específico con stock por sucursal, imagen, valoración y botón que conecta al Bot de Compras.',
    defaultTitle: 'Ficha de producto',
    defaultSubtitle: 'Card con botón Comprar',
    defaultBody: 'Muestra {{producto.nombre}} con precio, stock y botón directo de compra.',
  },
  {
    type: 'cart_checkout',
    category: 'Ventas y Catálogo',
    label: 'Carrito de Compras y Checkout',
    shortBadge: 'Carrito / Venta',
    description: 'Agrega al carrito, muestra resumen o cierra la venta con entrega/sucursal y métodos de pago.',
    defaultTitle: 'Carrito y cierre de pedido',
    defaultSubtitle: 'Checkout en el chat',
    defaultBody: 'Confirma productos del carrito, sucursal o delivery y método de pago.',
  },
  {
    type: 'goto_bot',
    category: 'Flujo y Equipo',
    label: 'Conectar con otro Bot',
    shortBadge: 'Ir a otro Bot',
    description: 'Transfiere al cliente a otro bot (por ejemplo al Bot de Compras) conservando variables y carrito.',
    defaultTitle: 'Conectar con Bot de Compras',
    defaultSubtitle: 'Salto entre bots',
    defaultBody: 'Continúa la conversación en el Bot seleccionado manteniendo el carrito activo.',
  },
  {
    type: 'assign_agent',
    category: 'Flujo y Equipo',
    label: 'Asignar Agente Humano',
    shortBadge: 'Asignar Agente',
    description: 'Conecta un asesor humano (específico, departamento o rotación), pausa el bot y avisa en Mensajes.',
    defaultTitle: 'Conectar con un agente',
    defaultSubtitle: 'Pausa bot y asigna asesor',
    defaultBody: 'Un asesor de nuestro equipo continuará atendiéndote en este mismo chat.',
  },
];

export interface SystemVariableInfo {
  token: string;
  label: string;
  category: 'Producto' | 'Sucursales y Negocio' | 'Catálogo y Listas' | 'Cliente y Carrito';
  example: string;
  description?: string;
}

export const SYSTEM_VARIABLE_CATALOG: SystemVariableInfo[] = [
  // Producto (incluye todos los solicitados: sucursal.stock, imagen, categoria, valoracion, posicion)
  { token: '{{producto.nombre}}', label: 'Nombre del producto', category: 'Producto', example: 'Plan AIPOS Pro + Hardware' },
  { token: '{{producto.precio}}', label: 'Precio del producto (USD)', category: 'Producto', example: '$49.00' },
  { token: '{{producto.stock}}', label: 'Stock total disponible', category: 'Producto', example: '28 unidades' },
  { token: '{{producto.sucursal.stock}}', label: 'Stock en la sucursal elegida', category: 'Producto', example: '12 disponibles en Sede Chacao' },
  { token: '{{producto.imagen}}', label: 'URL de imagen del producto', category: 'Producto', example: 'https://images.unsplash.com/...' },
  { token: '{{producto.categoria}}', label: 'Categoría del producto', category: 'Producto', example: 'Planes y Equipos POS' },
  { token: '{{producto.valoracion}}', label: 'Valoración del producto (★)', category: 'Producto', example: '4.9 ★' },
  { token: '{{producto.posicion}}', label: 'Posición en el catálogo', category: 'Producto', example: '#1 Destacado' },
  // Sucursales y Negocio
  { token: '{{negocio.nombre}}', label: 'Nombre del negocio', category: 'Sucursales y Negocio', example: 'AIPOS Suite' },
  { token: '{{negocio.horario}}', label: 'Horario general', category: 'Sucursales y Negocio', example: 'Lun a Sáb 8:00 a. m. - 6:00 p. m.' },
  { token: '{{sucursales.lista}}', label: 'Lista de todas las sucursales', category: 'Sucursales y Negocio', example: '1. Sede Chacao · 2. Sede Valencia · 3. Sede Maracaibo' },
  { token: '{{sucursal.nombre}}', label: 'Nombre de sucursal seleccionada', category: 'Sucursales y Negocio', example: 'Sede Caracas — Chacao' },
  { token: '{{sucursal.direccion}}', label: 'Dirección de la sucursal', category: 'Sucursales y Negocio', example: 'Av. Francisco de Miranda, Torre Europa, Piso 4' },
  { token: '{{sucursal.horario}}', label: 'Horario de la sucursal', category: 'Sucursales y Negocio', example: '8:30 a. m. a 5:30 p. m.' },
  { token: '{{sucursal.maps}}', label: 'Enlace Google Maps de sucursal', category: 'Sucursales y Negocio', example: 'https://maps.google.com/?q=Chacao+Caracas' },
  { token: '{{sucursal.stock}}', label: 'Resumen de stock de la sucursal', category: 'Sucursales y Negocio', example: 'Stock disponible para retiro inmediato' },
  { token: '{{pagos.metodos}}', label: 'Métodos de pago activos', category: 'Sucursales y Negocio', example: 'Pago Móvil, Zelle, Efectivo y Tarjeta' },
  // Catálogo y Listas
  { token: '{{api_productos}}', label: 'Catálogo de productos cargado en el bot', category: 'Catálogo y Listas', example: '[Lista con 4 productos mapeados]' },
  { token: '{{catalogo_items}}', label: 'Productos del catálogo ordenados por posición', category: 'Catálogo y Listas', example: '[Lista ordenada por posición y valoración]' },
  // Cliente y Carrito
  { token: '{{cliente.nombre}}', label: 'Nombre del cliente', category: 'Cliente y Carrito', example: 'María González' },
  { token: '{{cliente.categoria}}', label: 'Categoría del cliente', category: 'Cliente y Carrito', example: 'VIP · Ya ha comprado' },
  { token: '{{cliente.productos_comprados}}', label: 'Lista de compras anteriores del cliente', category: 'Cliente y Carrito', example: 'Plan Pro (x1), Impresora Térmica (x2)' },
  { token: '{{ultima_respuesta}}', label: 'Última respuesta escrita por el cliente', category: 'Cliente y Carrito', example: 'Sede Chacao' },
  { token: '{{carrito.cantidad}}', label: 'Cantidad de artículos en carrito', category: 'Cliente y Carrito', example: '2' },
  { token: '{{carrito.total}}', label: 'Monto total del carrito (USD)', category: 'Cliente y Carrito', example: '$84.00' },
  { token: '{{carrito.resumen}}', label: 'Detalle de productos en el carrito', category: 'Cliente y Carrito', example: '1x Plan Pro ($49) + 1x Lector QR ($35)' },
  { token: '{{pedido.codigo}}', label: 'Código del pedido confirmado', category: 'Cliente y Carrito', example: 'ORD-2026-481' },
];
