// Fecha y hora: 2026-11-29 07:35:00-04:00
// Capa de servicios con patrón Repository / Provider Switch (mock + localStorage | supabase | linveo)

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  AgentMember,
  AiBusinessTemplateId,
  AiProviderMode,
  AppUser,
  AutomationFlow,
  BotVariable,
  ChannelBotExecutionMode,
  ChannelBotPolicy,
  ConnectedChannel,
  Contact,
  ContactCrmCategory,
  DashboardSummary,
  DataSourceMode,
  DomainBotRoute,
  InboxConversation,
  InboxMessage,
  InboxMessageType,
  PaymentMethodConfig,
  PublishQueueItem,
  PurchasedProductRecord,
  QueueBucket,
  ReplyPostCommentInput,
  SendRichMessageInput,
  SocialChannelType,
  SocialPostCommentItem,
  SocialPostItem,
  StoreBranch,
  StoreOrder,
  StoreProduct,
  StudioDraft,
  SystemOriginConfidence,
  UpdateWorkspaceAiConfigInput,
  UpsertDomainBotRouteInput,
  WebWidgetConfig,
  Workspace,
  WorkspaceAiConfig,
  WorkspaceSubscription,
} from '../types/index.js';
import { GENERIC_DEFAULT_SYSTEM_PROMPT } from '../data/ai-templates.js';
import type {
  BaileysQrSession,
  ChannelConnectionProvider,
  ChannelOnboardingLink,
  ConnectChannelInput,
} from '../types/meta-onboarding.js';
import { DEFAULT_BAILEYS_ANTI_BAN_POLICY } from '../lib/meta-security.js';
import {
  INITIAL_AGENTS,
  INITIAL_BOT_VARIABLES,
  INITIAL_BRANCHES,
  INITIAL_CHANNELS,
  INITIAL_CONTACTS,
  INITIAL_CONVERSATIONS,
  INITIAL_FLOWS,
  INITIAL_MESSAGES,
  INITIAL_PAYMENT_METHODS,
  INITIAL_PRODUCTS,
  INITIAL_QUEUE,
  INITIAL_STORE_ORDERS,
  INITIAL_STUDIO_DRAFT,
  INITIAL_SUBSCRIPTIONS,
  INITIAL_WEB_WIDGETS,
  INITIAL_WORKSPACES,
  MOCK_USER,
} from '../data/mocks.js';
import { formatCaracasTime, formatFriendlyDate, getPlatformStorage } from '../lib/platform.js';

export interface ProviderConfig {
  mode: DataSourceMode;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  botWorkerUrl?: string;
  linveoApiUrl?: string;
}

export interface CreateWorkspaceInput {
  name: string;
  category?: string;
  whatsappContact?: string;
  voiceTone?: string;
}

export interface UpdateWorkspaceInput {
  name: string;
  category: string;
  voiceTone: string;
  whatsappContact?: string;
}

export interface UpdateContactCrmPatch {
  crmCategories?: ContactCrmCategory[];
  isBlocked?: boolean;
  blockedReason?: string;
  observationText?: string;
  authorName?: string;
  purchasedProduct?: PurchasedProductRecord;
}

export interface IDataProvider {
  readonly mode: DataSourceMode;
  listWorkspaces(): Promise<Workspace[]>;
  createWorkspace(input: CreateWorkspaceInput): Promise<Workspace>;
  updateWorkspace(workspaceId: string, input: UpdateWorkspaceInput): Promise<Workspace>;
  getDashboardSummary(workspaceId: string): Promise<DashboardSummary>;
  getSubscription(workspaceId: string): Promise<WorkspaceSubscription>;
  authenticateWithSupabase(
    email: string,
    password: string,
    isSignUp?: boolean,
    companyName?: string
  ): Promise<{ user: AppUser; mode: 'supabase_auth' | 'demo_fallback' }>;
  restoreSupabaseSession(): Promise<AppUser | null>;
  signOut(): Promise<void>;
  subscribeToInboxChanges(workspaceId: string, onChange: () => void): () => void;
  syncSocialInbox(workspaceId: string): Promise<{ messenger: number; instagram: number }>;
  listChannels(workspaceId: string): Promise<ConnectedChannel[]>;
  toggleChannelConnection(channelId: string): Promise<ConnectedChannel>;
  connectChannelWithProvider(input: ConnectChannelInput): Promise<ConnectedChannel>;
  listOnboardingLinks(workspaceId: string): Promise<ChannelOnboardingLink[]>;
  createOnboardingLink(
    workspaceId: string,
    allowedChannels: SocialChannelType[],
    publicAppUrl?: string
  ): Promise<ChannelOnboardingLink>;
  getOnboardingLinkByToken(token: string): Promise<ChannelOnboardingLink | null>;
  revokeOnboardingLink(linkId: string): Promise<void>;
  startBaileysQrSession(workspaceId: string, riskConsentAccepted: boolean): Promise<BaileysQrSession>;

  // Bots (Flows) + Variables
  listFlows(workspaceId: string): Promise<AutomationFlow[]>;
  toggleFlowStatus(flowId: string): Promise<AutomationFlow>;
  saveFlow(flow: AutomationFlow): Promise<AutomationFlow>;
  deleteFlow(flowId: string): Promise<void>;
  duplicateFlow(flowId: string): Promise<AutomationFlow>;
  listBotVariables(workspaceId: string): Promise<BotVariable[]>;
  saveBotVariable(variable: BotVariable): Promise<BotVariable>;
  deleteBotVariable(id: string): Promise<void>;

  // Tienda Local / API (Catálogo, Sucursales, Pagos, Pedidos)
  listProducts(workspaceId: string): Promise<StoreProduct[]>;
  saveProduct(product: StoreProduct): Promise<StoreProduct>;
  deleteProduct(id: string): Promise<void>;
  importProductsFromApi(
    workspaceId: string,
    items: Array<Omit<StoreProduct, 'id' | 'workspaceId'>>
  ): Promise<StoreProduct[]>;
  listBranches(workspaceId: string): Promise<StoreBranch[]>;
  saveBranch(branch: StoreBranch): Promise<StoreBranch>;
  deleteBranch(id: string): Promise<void>;
  listPaymentMethods(workspaceId: string): Promise<PaymentMethodConfig[]>;
  savePaymentMethod(method: PaymentMethodConfig): Promise<PaymentMethodConfig>;
  deletePaymentMethod(id: string): Promise<void>;
  listOrders(workspaceId: string): Promise<StoreOrder[]>;
  createOrder(order: Omit<StoreOrder, 'id'>): Promise<StoreOrder>;
  updateOrderStatus(orderId: string, status: StoreOrder['status']): Promise<StoreOrder>;

  // Widget Web
  listWebWidgets(workspaceId: string): Promise<WebWidgetConfig[]>;
  saveWebWidget(widget: WebWidgetConfig): Promise<WebWidgetConfig>;

  // Mensajes + Agentes + CRM Clientes
  listAgents(workspaceId: string): Promise<AgentMember[]>;
  listConversations(workspaceId: string, channel?: SocialChannelType | 'all'): Promise<InboxConversation[]>;
  listMessages(conversationId: string): Promise<InboxMessage[]>;
  markConversationRead(conversationId: string): Promise<void>;
  sendMessage(conversationId: string, text: string, senderType?: 'agent' | 'bot'): Promise<InboxMessage>;
  sendRichMessage(input: SendRichMessageInput): Promise<InboxMessage>;
  uploadChatAttachment(
    workspaceId: string,
    file: Blob,
    fileName: string
  ): Promise<{ url: string; mime: string; name: string }>;
  toggleBotPause(conversationId: string, paused: boolean): Promise<InboxConversation>;
  assignConversationAgent(
    conversationId: string,
    agentId: string,
    department: 'ventas' | 'soporte' | 'pedidos'
  ): Promise<InboxConversation>;
  listContacts(workspaceId: string): Promise<Contact[]>;
  addContact(contact: Omit<Contact, 'id'>): Promise<Contact>;
  addTagToContact(contactId: string, tag: string): Promise<Contact>;
  updateContactCrm(contactId: string, patch: UpdateContactCrmPatch): Promise<Contact>;

  // Publicaciones FB/IG + Analíticas + Comentarios
  listSocialPosts(
    workspaceId: string,
    platform?: 'instagram' | 'facebook' | 'all'
  ): Promise<SocialPostItem[]>;
  syncSocialPosts(workspaceId: string): Promise<{
    instagram: number;
    facebook: number;
    facebookPages?: Array<{
      id: string;
      name: string;
      postsCount: number;
      commentsCount: number;
      error?: string;
    }>;
  }>;
  replyPostComment(input: ReplyPostCommentInput): Promise<void>;
  subscribeToSocialPostsChanges(workspaceId: string, onChange: () => void): () => void;

  // Configuración IA Dual + Prompts por Canal
  getWorkspaceAiConfig(workspaceId: string): Promise<WorkspaceAiConfig>;
  saveWorkspaceAiConfig(input: UpdateWorkspaceAiConfigInput): Promise<WorkspaceAiConfig>;

  // Políticas de ejecución de Bots por Canal (Worker vs AIPosts vs Ambos)
  listChannelBotPolicies(workspaceId: string): Promise<ChannelBotPolicy[]>;
  saveChannelBotPolicy(input: {
    workspaceId: string;
    channel: SocialChannelType;
    executionMode: ChannelBotExecutionMode;
    grantedByUser?: boolean;
  }): Promise<ChannelBotPolicy>;

  // Bots Multi-Dominio y Calificación por Sistema en Mensajería
  listDomainBotRoutes(workspaceId: string): Promise<DomainBotRoute[]>;
  saveDomainBotRoute(workspaceId: string, input: UpsertDomainBotRouteInput): Promise<DomainBotRoute>;
  deleteDomainBotRoute(workspaceId: string, systemKey: string): Promise<void>;
  updateConversationSystem(input: {
    conversationId: string;
    sourceSystem: string;
    sourceDomain?: string | null;
    systemLocked?: boolean;
  }): Promise<{ ok: boolean; sourceSystem: string; systemLocked: boolean }>;

  // Studio + Colas
  getStudioDraft(workspaceId: string): Promise<StudioDraft>;
  enhanceIdea(
    rawIdea: string,
    kind: StudioDraft['kind']
  ): Promise<{ title: string; caption: string; hashtags: string[] }>;
  listQueue(workspaceId: string, bucket?: QueueBucket): Promise<PublishQueueItem[]>;
  enqueuePost(item: Omit<PublishQueueItem, 'id'>): Promise<PublishQueueItem>;
  uploadPostMedia(workspaceId: string, file: Blob, fileName: string): Promise<string>;
  publishPostDirect(input: {
    workspaceId: string;
    channels: SocialChannelType[];
    title: string;
    caption: string;
    hashtags: string[];
    kind: PublishQueueItem['kind'];
    format: PublishQueueItem['format'];
    imageUrl: string;
  }): Promise<PublishQueueItem>;
  publishQueueItemNow(id: string): Promise<PublishQueueItem>;
  approveQueueItem(id: string): Promise<PublishQueueItem>;
  cloneQueueItem(id: string): Promise<PublishQueueItem>;
  deleteQueueItem(id: string): Promise<void>;
}

function cloneData<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

const DEMO_STORAGE_KEY = 'aiposts_demo_state_v21';

interface PersistedDemoSnapshot {
  channels: ConnectedChannel[];
  flows: AutomationFlow[];
  botVariables: BotVariable[];
  products: StoreProduct[];
  branches: StoreBranch[];
  paymentMethods: PaymentMethodConfig[];
  orders: StoreOrder[];
  webWidgets: WebWidgetConfig[];
  contacts: Contact[];
  conversations: InboxConversation[];
  messages: Record<string, InboxMessage[]>;
  queue: PublishQueueItem[];
}

/**
 * Proveedor Mock con persistencia real en localStorage (nada se pierde al recargar la página)
 */
export class MockDataProvider implements IDataProvider {
  readonly mode: DataSourceMode = 'mock';
  private workspaces: Workspace[] = cloneData(INITIAL_WORKSPACES);
  private subscriptions: WorkspaceSubscription[] = cloneData(INITIAL_SUBSCRIPTIONS);
  private agents: AgentMember[] = cloneData(INITIAL_AGENTS);
  private channels: ConnectedChannel[] = cloneData(INITIAL_CHANNELS);
  private flows: AutomationFlow[] = cloneData(INITIAL_FLOWS);
  private botVariables: BotVariable[] = cloneData(INITIAL_BOT_VARIABLES);
  private products: StoreProduct[] = cloneData(INITIAL_PRODUCTS);
  private branches: StoreBranch[] = cloneData(INITIAL_BRANCHES);
  private paymentMethods: PaymentMethodConfig[] = cloneData(INITIAL_PAYMENT_METHODS);
  private orders: StoreOrder[] = cloneData(INITIAL_STORE_ORDERS);
  private webWidgets: WebWidgetConfig[] = cloneData(INITIAL_WEB_WIDGETS);
  private contacts: Contact[] = cloneData(INITIAL_CONTACTS);
  private conversations: InboxConversation[] = cloneData(INITIAL_CONVERSATIONS);
  private socialPosts: SocialPostItem[] = [];
  private aiConfigs: Record<string, WorkspaceAiConfig> = {};
  private messages: Record<string, InboxMessage[]> = cloneData(INITIAL_MESSAGES);
  private queue: PublishQueueItem[] = cloneData(INITIAL_QUEUE);
  private studioDraft: StudioDraft = cloneData(INITIAL_STUDIO_DRAFT);
  private onboardingLinks: ChannelOnboardingLink[] = [];

  constructor() {
    this.hydrateFromStorage();
  }

  private hydrateFromStorage(): void {
    try {
      const raw = getPlatformStorage().getItem(DEMO_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<PersistedDemoSnapshot>;
      if (Array.isArray(parsed.channels) && parsed.channels.length) this.channels = parsed.channels;
      if (Array.isArray(parsed.flows) && parsed.flows.length) this.flows = parsed.flows;
      if (Array.isArray(parsed.botVariables) && parsed.botVariables.length) this.botVariables = parsed.botVariables;
      if (Array.isArray(parsed.products) && parsed.products.length) this.products = parsed.products;
      if (Array.isArray(parsed.branches) && parsed.branches.length) this.branches = parsed.branches;
      if (Array.isArray(parsed.paymentMethods) && parsed.paymentMethods.length)
        this.paymentMethods = parsed.paymentMethods;
      if (Array.isArray(parsed.orders) && parsed.orders.length) this.orders = parsed.orders;
      if (Array.isArray(parsed.webWidgets) && parsed.webWidgets.length) this.webWidgets = parsed.webWidgets;
      if (Array.isArray(parsed.contacts) && parsed.contacts.length) this.contacts = parsed.contacts;
      if (Array.isArray(parsed.conversations) && parsed.conversations.length)
        this.conversations = parsed.conversations;
      if (parsed.messages && typeof parsed.messages === 'object') this.messages = parsed.messages;
      if (Array.isArray(parsed.queue) && parsed.queue.length) this.queue = parsed.queue;
    } catch {
      // Ignorar si el storage está vacío o corrupto
    }
  }

  private persistToStorage(): void {
    try {
      const snap: PersistedDemoSnapshot = {
        channels: this.channels,
        flows: this.flows,
        botVariables: this.botVariables,
        products: this.products,
        branches: this.branches,
        paymentMethods: this.paymentMethods,
        orders: this.orders,
        webWidgets: this.webWidgets,
        contacts: this.contacts,
        conversations: this.conversations,
        messages: this.messages,
        queue: this.queue,
      };
      getPlatformStorage().setItem(DEMO_STORAGE_KEY, JSON.stringify(snap));
    } catch {
      // Fallback silencioso
    }
  }

  private resolveProviderLabel(provider: ChannelConnectionProvider): string {
    const labels: Record<ChannelConnectionProvider, string> = {
      instagram_login_direct: 'Instagram 1-Clic Oficial',
      facebook_login_business: 'Facebook Oficial',
      instagram_byo_token: 'Instagram · Llave propia',
      facebook_byo_token: 'Facebook · Llave propia',
      whatsapp_cloud_official: 'WhatsApp Oficial (24h Gratis)',
      whatsapp_byo_api: 'WhatsApp · API Propia',
      whatsapp_baileys_qr: 'WhatsApp QR · Experimental (Alto Riesgo)',
      mock_demo: 'Modo Demo',
    };
    return labels[provider];
  }

  async listWorkspaces(): Promise<Workspace[]> {
    return [...this.workspaces];
  }

  async createWorkspace(input: CreateWorkspaceInput): Promise<Workspace> {
    const slug = `${input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'negocio'}-${Date.now().toString(36).slice(-4)}`;
    const created: Workspace = {
      id: `ws-${Date.now()}`,
      name: input.name.trim(),
      slug,
      category: input.category?.trim() || 'Negocio',
      timezone: 'America/Caracas',
      role: 'owner',
      brandKit: {
        primaryHex: '#7C3AED',
        voiceTone: input.voiceTone?.trim() || 'Cercano y claro',
        defaultHashtags: [],
        whatsappContact: input.whatsappContact?.trim(),
      },
      createdAtIso: new Date().toISOString(),
    };
    this.workspaces.push(created);
    return created;
  }

  async updateWorkspace(workspaceId: string, input: UpdateWorkspaceInput): Promise<Workspace> {
    const target = this.workspaces.find((w) => w.id === workspaceId);
    if (!target) throw new Error('Negocio no encontrado');
    target.name = input.name.trim();
    target.category = input.category.trim();
    target.brandKit = {
      ...target.brandKit,
      voiceTone: input.voiceTone.trim(),
      whatsappContact: input.whatsappContact?.trim(),
    };
    return { ...target };
  }

  async getSubscription(workspaceId: string): Promise<WorkspaceSubscription> {
    return (
      this.subscriptions.find((s) => s.workspaceId === workspaceId) ??
      this.subscriptions[0]
    );
  }

  async authenticateWithSupabase(
    email: string,
    _password: string,
    _isSignUp = false,
    _companyName?: string
  ): Promise<{ user: AppUser; mode: 'supabase_auth' | 'demo_fallback' }> {
    const namePart = email.split('@')[0] || 'Henry Campos';
    const user: AppUser = {
      id: MOCK_USER.id,
      fullName: email === MOCK_USER.email ? MOCK_USER.fullName : namePart,
      email,
      avatarInitials: namePart.slice(0, 2).toUpperCase(),
    };
    return { user, mode: 'demo_fallback' };
  }

  async restoreSupabaseSession(): Promise<AppUser | null> {
    return null;
  }

  async signOut(): Promise<void> {
    return;
  }

  subscribeToInboxChanges(_workspaceId: string, _onChange: () => void): () => void {
    return () => undefined;
  }

  async syncSocialInbox(_workspaceId: string): Promise<{ messenger: number; instagram: number }> {
    return { messenger: 0, instagram: 0 };
  }

  async getDashboardSummary(workspaceId: string): Promise<DashboardSummary> {
    const wsChannels = this.channels.filter((c) => c.workspaceId === workspaceId);
    const activeChannelsCount = wsChannels.filter((c) => c.status === 'connected').length;
    const queuedPostsCount = this.queue.filter(
      (q) =>
        q.workspaceId === workspaceId &&
        (q.bucket === 'urgent' || q.bucket === 'immediate' || q.bucket === 'scheduled')
    ).length;
    const wsFlows = this.flows.filter((f) => f.workspaceId === workspaceId);
    const totalRuns = wsFlows.reduce((acc, f) => acc + f.stats.runs, 0);

    return {
      automatedMessages24h: totalRuns > 0 ? totalRuns : 1428,
      messagesGrowthPercent: 24,
      responseRatePercent: 89,
      queuedPostsCount,
      activeChannelsCount,
      totalChannelsCount: wsChannels.length || 4,
    };
  }

  async listChannels(workspaceId: string): Promise<ConnectedChannel[]> {
    return this.channels.filter((c) => c.workspaceId === workspaceId);
  }

  async toggleChannelConnection(channelId: string): Promise<ConnectedChannel> {
    const target = this.channels.find((c) => c.id === channelId);
    if (!target) throw new Error('Red no encontrada');
    target.status = target.status === 'connected' ? 'disconnected' : 'connected';
    target.lastSyncedLabel = target.status === 'connected' ? 'Recién conectado' : 'Sin conectar';
    this.persistToStorage();
    return { ...target };
  }

  async connectChannelWithProvider(input: ConnectChannelInput): Promise<ConnectedChannel> {
    if (input.provider === 'whatsapp_baileys_qr' && !input.riskConsentAccepted) {
      throw new Error('Debes aceptar el aviso de alto riesgo para conectar WhatsApp por Código QR.');
    }

    const existing = this.channels.find(
      (c) => c.workspaceId === input.workspaceId && c.type === input.channel
    );
    const riskLevel = input.provider === 'whatsapp_baileys_qr' ? 'high_risk' : 'safe';
    const providerLabel = this.resolveProviderLabel(input.provider);

    if (existing) {
      existing.accountName = input.accountName.trim() || existing.accountName;
      existing.handle = input.handle.trim() || existing.handle;
      existing.externalAccountId =
        input.externalAccountId?.trim() || `${input.channel}_${Date.now()}`;
      existing.status = 'connected';
      existing.connectionProvider = input.provider;
      existing.providerLabel = providerLabel;
      existing.riskLevel = riskLevel;
      existing.coexistenceEnabled =
        input.provider === 'whatsapp_cloud_official' ? (input.coexistenceEnabled ?? true) : false;
      existing.webhookSubscribed = input.provider !== 'whatsapp_baileys_qr';
      existing.lastSyncedLabel = `Conectado ${formatCaracasTime()}`;
      existing.tokenStatus = 'valid';
      existing.followersLabel =
        input.channel === 'whatsapp'
          ? riskLevel === 'high_risk'
            ? 'QR Experimental · Límite seguro'
            : 'Ventana 24h Gratis · Activo'
          : existing.followersLabel;
      this.persistToStorage();
      return { ...existing };
    }

    const created: ConnectedChannel = {
      id: `ch-${input.channel}-${Date.now()}`,
      workspaceId: input.workspaceId,
      type: input.channel,
      accountName: input.accountName.trim(),
      handle: input.handle.trim(),
      externalAccountId: input.externalAccountId?.trim() || `${input.channel}_${Date.now()}`,
      status: 'connected',
      followersLabel:
        input.channel === 'whatsapp'
          ? riskLevel === 'high_risk'
            ? 'QR Experimental · Límite seguro'
            : 'Ventana 24h Gratis · Activo'
          : 'Cuenta conectada',
      autoPublishEnabled: input.channel !== 'whatsapp',
      botAutomationEnabled: true,
      lastSyncedLabel: `Conectado ${formatCaracasTime()}`,
      connectionProvider: input.provider,
      providerLabel,
      riskLevel,
      coexistenceEnabled:
        input.provider === 'whatsapp_cloud_official' ? (input.coexistenceEnabled ?? true) : false,
      webhookSubscribed: input.provider !== 'whatsapp_baileys_qr',
      tokenStatus: 'valid',
    };
    this.channels.push(created);
    this.persistToStorage();
    return { ...created };
  }

  async listOnboardingLinks(workspaceId: string): Promise<ChannelOnboardingLink[]> {
    return this.onboardingLinks.filter((l) => l.workspaceId === workspaceId && l.status !== 'revoked');
  }

  async createOnboardingLink(
    workspaceId: string,
    allowedChannels: SocialChannelType[],
    publicAppUrl = 'https://www.dpana.com.ve'
  ): Promise<ChannelOnboardingLink> {
    const ws = this.workspaces.find((w) => w.id === workspaceId);
    const token = `aip_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const cleanBase = publicAppUrl.replace(/\/$/, '');
    const created: ChannelOnboardingLink = {
      id: `link-${Date.now()}`,
      workspaceId,
      workspaceName: ws?.name ?? 'Mi Negocio',
      token,
      magicUrl: `${cleanBase}/connect/${token}`,
      allowedChannels: allowedChannels.length ? allowedChannels : ['instagram', 'whatsapp', 'facebook'],
      status: 'active',
      connectedCount: 0,
      expiresAtLabel: 'Válido por 24 horas',
      expiresAtIso: expires.toISOString(),
      createdAtIso: new Date().toISOString(),
    };
    this.onboardingLinks.unshift(created);
    return { ...created };
  }

  async getOnboardingLinkByToken(token: string): Promise<ChannelOnboardingLink | null> {
    const found = this.onboardingLinks.find((l) => l.token === token && l.status === 'active');
    if (found) return { ...found };
    if (token.startsWith('aip_')) {
      const ws = this.workspaces[0];
      return {
        id: `demo-${token}`,
        workspaceId: ws.id,
        workspaceName: ws.name,
        token,
        magicUrl: `/connect/${token}`,
        allowedChannels: ['instagram', 'whatsapp', 'facebook'],
        status: 'active',
        connectedCount: 0,
        expiresAtLabel: 'Válido por 24 horas',
        expiresAtIso: new Date(Date.now() + 24 * 3600_000).toISOString(),
        createdAtIso: new Date().toISOString(),
      };
    }
    return null;
  }

  async revokeOnboardingLink(linkId: string): Promise<void> {
    const target = this.onboardingLinks.find((l) => l.id === linkId);
    if (target) target.status = 'revoked';
  }

  async startBaileysQrSession(workspaceId: string, riskConsentAccepted: boolean): Promise<BaileysQrSession> {
    if (!riskConsentAccepted) {
      throw new Error('Se requiere autorización expresa del negocio antes de iniciar sesión QR experimental.');
    }
    const sessionId = `wa-qr-${workspaceId}-${Date.now().toString(36)}`;
    return {
      sessionId,
      workspaceId,
      status: 'qr_ready',
      qrPayload: `2@AIPOSTS_BAILEYS_QR_${sessionId}_PROTECTED_ANTI_BAN`,
      expiresInSec: 45,
      antiBanPolicy: { ...DEFAULT_BAILEYS_ANTI_BAN_POLICY },
      warningBanner:
        'Modo experimental activo con protección anti-bloqueo: retardo humano (2.5–5.5s), máximo 12 mensajes/min y pausa automática al responder desde tu celular.',
    };
  }

  async listFlows(workspaceId: string): Promise<AutomationFlow[]> {
    return this.flows.filter((f) => f.workspaceId === workspaceId);
  }

  async toggleFlowStatus(flowId: string): Promise<AutomationFlow> {
    const target = this.flows.find((f) => f.id === flowId);
    if (!target) throw new Error('Bot no encontrado');
    target.status = target.status === 'active' ? 'paused' : 'active';
    target.updatedAtLabel = `Actualizado ${formatCaracasTime()}`;
    this.persistToStorage();
    return { ...target };
  }

  async saveFlow(flow: AutomationFlow): Promise<AutomationFlow> {
    // Garantizar que siempre tenga un nodo trigger como inicio del bot
    const hasTrigger = flow.nodes.some((n) => n.type === 'trigger');
    const safeNodes = hasTrigger
      ? flow.nodes
      : [
          {
            id: `trig-${Date.now()}`,
            type: 'trigger' as const,
            orderIndex: 0,
            position: { x: 40, y: 100 },
            title: 'Inicio del Bot',
            subtitle: 'Disparador principal',
            body: `Activador: ${flow.triggerType}`,
          },
          ...flow.nodes,
        ];

    const idx = this.flows.findIndex((f) => f.id === flow.id);
    const updated: AutomationFlow = {
      ...flow,
      nodes: safeNodes,
      updatedAtLabel: `Guardado ${formatCaracasTime()}`,
    };
    if (idx >= 0) {
      this.flows[idx] = updated;
    } else {
      this.flows.unshift(updated);
    }
    this.persistToStorage();
    return cloneData(updated);
  }

  async deleteFlow(flowId: string): Promise<void> {
    this.flows = this.flows.filter((f) => f.id !== flowId);
    this.persistToStorage();
  }

  async duplicateFlow(flowId: string): Promise<AutomationFlow> {
    const source = this.flows.find((f) => f.id === flowId);
    if (!source) throw new Error('Bot no encontrado');
    const copy: AutomationFlow = {
      ...cloneData(source),
      id: `flow-copy-${Date.now()}`,
      name: `${source.name} (Copia)`,
      updatedAtLabel: `Duplicado ${formatCaracasTime()}`,
    };
    this.flows.unshift(copy);
    this.persistToStorage();
    return copy;
  }

  async listBotVariables(workspaceId: string): Promise<BotVariable[]> {
    return this.botVariables.filter((v) => v.workspaceId === workspaceId || v.workspaceId === 'ws-aipos');
  }

  async saveBotVariable(variable: BotVariable): Promise<BotVariable> {
    const idx = this.botVariables.findIndex((v) => v.id === variable.id);
    if (idx >= 0) {
      this.botVariables[idx] = { ...variable };
    } else {
      this.botVariables.unshift({ ...variable });
    }
    this.persistToStorage();
    return { ...variable };
  }

  async deleteBotVariable(id: string): Promise<void> {
    this.botVariables = this.botVariables.filter((v) => v.id !== id);
    this.persistToStorage();
  }

  async listProducts(workspaceId: string): Promise<StoreProduct[]> {
    return this.products
      .filter((p) => p.workspaceId === workspaceId || p.workspaceId === 'ws-aipos')
      .sort((a, b) => a.position - b.position);
  }

  async saveProduct(product: StoreProduct): Promise<StoreProduct> {
    const idx = this.products.findIndex((p) => p.id === product.id);
    if (idx >= 0) {
      this.products[idx] = { ...product };
    } else {
      this.products.push({ ...product });
    }
    this.persistToStorage();
    return { ...product };
  }

  async deleteProduct(id: string): Promise<void> {
    this.products = this.products.filter((p) => p.id !== id);
    this.persistToStorage();
  }

  async importProductsFromApi(
    workspaceId: string,
    items: Array<Omit<StoreProduct, 'id' | 'workspaceId'>>
  ): Promise<StoreProduct[]> {
    const created: StoreProduct[] = items.map((item, i) => ({
      ...item,
      id: `prod-api-${Date.now()}-${i}`,
      workspaceId,
      source: 'api_import',
    }));
    this.products = [...created, ...this.products];
    this.persistToStorage();
    return created;
  }

  async listBranches(workspaceId: string): Promise<StoreBranch[]> {
    return this.branches.filter((b) => b.workspaceId === workspaceId || b.workspaceId === 'ws-aipos');
  }

  async saveBranch(branch: StoreBranch): Promise<StoreBranch> {
    const idx = this.branches.findIndex((b) => b.id === branch.id);
    if (idx >= 0) {
      this.branches[idx] = { ...branch };
    } else {
      this.branches.push({ ...branch });
    }
    this.persistToStorage();
    return { ...branch };
  }

  async deleteBranch(id: string): Promise<void> {
    this.branches = this.branches.filter((b) => b.id !== id);
    this.persistToStorage();
  }

  async listPaymentMethods(workspaceId: string): Promise<PaymentMethodConfig[]> {
    return this.paymentMethods.filter((pm) => pm.workspaceId === workspaceId || pm.workspaceId === 'ws-aipos');
  }

  async savePaymentMethod(method: PaymentMethodConfig): Promise<PaymentMethodConfig> {
    const idx = this.paymentMethods.findIndex((pm) => pm.id === method.id);
    if (idx >= 0) {
      this.paymentMethods[idx] = { ...method };
    } else {
      this.paymentMethods.push({ ...method });
    }
    this.persistToStorage();
    return { ...method };
  }

  async deletePaymentMethod(id: string): Promise<void> {
    this.paymentMethods = this.paymentMethods.filter((pm) => pm.id !== id);
    this.persistToStorage();
  }

  async listOrders(workspaceId: string): Promise<StoreOrder[]> {
    return this.orders.filter((o) => o.workspaceId === workspaceId || o.workspaceId === 'ws-aipos');
  }

  async createOrder(order: Omit<StoreOrder, 'id'>): Promise<StoreOrder> {
    const created: StoreOrder = {
      ...order,
      id: `ord-${Date.now()}`,
    };
    this.orders.unshift(created);

    // Actualizar automáticamente al cliente en el CRM con los productos comprados y categoría
    const targetContact =
      this.contacts.find((c) => c.id === order.contactId) ??
      this.contacts.find((c) => c.fullName.toLowerCase() === order.contactName.toLowerCase());

    if (targetContact) {
      const existingCats = new Set<ContactCrmCategory>(targetContact.crmCategories ?? ['lead']);
      existingCats.add('purchased');
      existingCats.add('order_in_transit');
      targetContact.crmCategories = Array.from(existingCats);

      const newRecords: PurchasedProductRecord[] = order.items.map((item) => ({
        productId: item.productId,
        sku: item.sku,
        productName: item.name,
        category: item.category ?? 'General',
        quantity: item.quantity,
        unitPriceUsd: item.priceUsd,
        orderCode: order.orderCode,
        purchasedAtIso: order.createdAtIso,
        purchasedAtLabel: order.createdAtLabel,
      }));
      targetContact.purchasedProducts = [...newRecords, ...(targetContact.purchasedProducts ?? [])];
    }

    this.persistToStorage();
    return created;
  }

  async updateOrderStatus(orderId: string, status: StoreOrder['status']): Promise<StoreOrder> {
    const target = this.orders.find((o) => o.id === orderId);
    if (!target) throw new Error('Pedido no encontrado');
    target.status = status;
    this.persistToStorage();
    return { ...target };
  }

  async listWebWidgets(workspaceId: string): Promise<WebWidgetConfig[]> {
    return this.webWidgets.filter((w) => w.workspaceId === workspaceId || w.workspaceId === 'ws-aipos');
  }

  async saveWebWidget(widget: WebWidgetConfig): Promise<WebWidgetConfig> {
    const idx = this.webWidgets.findIndex((w) => w.id === widget.id);
    if (idx >= 0) {
      this.webWidgets[idx] = { ...widget };
    } else {
      this.webWidgets.unshift({ ...widget });
    }
    this.persistToStorage();
    return { ...widget };
  }

  async listAgents(workspaceId: string): Promise<AgentMember[]> {
    return this.agents.filter((a) => a.workspaceId === workspaceId || a.workspaceId === 'ws-aipos');
  }

  async listConversations(
    workspaceId: string,
    channel: SocialChannelType | 'all' = 'all'
  ): Promise<InboxConversation[]> {
    return this.conversations
      .filter((c) => c.workspaceId === workspaceId && (channel === 'all' || c.channel === channel))
      .map((c) => {
        const freshContact = this.contacts.find((ct) => ct.id === c.contactId) ?? c.contact;
        return { ...c, contact: freshContact };
      });
  }

  async listMessages(conversationId: string): Promise<InboxMessage[]> {
    return [...(this.messages[conversationId] ?? [])];
  }

  async markConversationRead(conversationId: string): Promise<void> {
    const conv = this.conversations.find((c) => c.id === conversationId);
    if (conv && conv.unreadCount > 0) {
      conv.unreadCount = 0;
      this.persistToStorage();
    }
  }

  async sendMessage(
    conversationId: string,
    text: string,
    senderType: 'agent' | 'bot' = 'agent'
  ): Promise<InboxMessage> {
    return this.sendRichMessage({ conversationId, text, senderType });
  }

  async sendRichMessage(input: SendRichMessageInput): Promise<InboxMessage> {
    const time = formatCaracasTime();
    const senderType = input.senderType ?? 'agent';
    const msg: InboxMessage = {
      id: `msg-${Date.now()}`,
      conversationId: input.conversationId,
      senderType,
      text: input.text,
      msgType: input.msgType ?? 'text',
      mediaUrl: input.mediaUrl,
      attachmentName: input.attachmentName,
      attachmentMime: input.attachmentMime,
      replyTarget: input.replyMode,
      sentAtLabel: time,
    };
    this.messages[input.conversationId] = [...(this.messages[input.conversationId] ?? []), msg];
    const conv = this.conversations.find((c) => c.id === input.conversationId);
    if (conv) {
      conv.lastMessagePreview = input.text || input.attachmentName || 'Archivo adjunto';
      conv.lastMessageTime = time;
      conv.unreadCount = 0;
    }
    this.persistToStorage();
    return msg;
  }

  async uploadChatAttachment(
    _workspaceId: string,
    file: Blob,
    fileName: string
  ): Promise<{ url: string; mime: string; name: string }> {
    return {
      url: `https://aiposts.dpana.com.ve/demo-attachments/${encodeURIComponent(fileName)}`,
      mime: file.type || 'application/octet-stream',
      name: fileName,
    };
  }

  async toggleBotPause(conversationId: string, paused: boolean): Promise<InboxConversation> {
    const conv = this.conversations.find((c) => c.id === conversationId);
    if (!conv) throw new Error('Conversación no encontrada');
    conv.botPaused = paused;
    this.persistToStorage();
    return { ...conv };
  }

  async assignConversationAgent(
    conversationId: string,
    agentId: string,
    department: 'ventas' | 'soporte' | 'pedidos'
  ): Promise<InboxConversation> {
    const conv = this.conversations.find((c) => c.id === conversationId);
    if (!conv) throw new Error('Conversación no encontrada');
    const agent = this.agents.find((a) => a.id === agentId) ?? this.agents[0];
    conv.assignedAgentId = agent?.id;
    conv.assignedAgentName = agent?.fullName;
    conv.assignedDepartment = department;
    conv.botPaused = true;
    this.persistToStorage();
    return { ...conv };
  }

  async listContacts(workspaceId: string): Promise<Contact[]> {
    return this.contacts.filter((c) => c.workspaceId === workspaceId);
  }

  async addContact(contact: Omit<Contact, 'id'>): Promise<Contact> {
    const created: Contact = {
      ...contact,
      id: `ct-${Date.now()}`,
      crmCategories: contact.crmCategories ?? ['lead'],
      isBlocked: contact.isBlocked ?? false,
      observations: contact.observations ?? [],
      purchasedProducts: contact.purchasedProducts ?? [],
    };
    this.contacts.unshift(created);
    this.persistToStorage();
    return created;
  }

  async addTagToContact(contactId: string, tag: string): Promise<Contact> {
    const target = this.contacts.find((c) => c.id === contactId);
    if (!target) throw new Error('Cliente no encontrado');
    if (!target.tags.includes(tag)) {
      target.tags = [...target.tags, tag];
    }
    this.persistToStorage();
    return { ...target };
  }

  async updateContactCrm(contactId: string, patch: UpdateContactCrmPatch): Promise<Contact> {
    const target = this.contacts.find((c) => c.id === contactId);
    if (!target) throw new Error('Cliente no encontrado');

    if (patch.crmCategories) {
      target.crmCategories = [...patch.crmCategories];
    }
    if (patch.isBlocked !== undefined) {
      target.isBlocked = patch.isBlocked;
      target.blockedReason = patch.blockedReason;
      const cats = new Set<ContactCrmCategory>(target.crmCategories ?? ['lead']);
      if (patch.isBlocked) {
        cats.add('blocked');
      } else {
        cats.delete('blocked');
      }
      target.crmCategories = Array.from(cats);
    }
    if (patch.observationText?.trim()) {
      const time = formatCaracasTime();
      const obs = {
        id: `obs-${Date.now()}`,
        text: patch.observationText.trim(),
        authorName: patch.authorName ?? 'Henry Campos',
        createdAtLabel: `Hoy, ${time}`,
        createdAtIso: new Date().toISOString(),
      };
      target.observations = [obs, ...(target.observations ?? [])];
    }
    if (patch.purchasedProduct) {
      target.purchasedProducts = [patch.purchasedProduct, ...(target.purchasedProducts ?? [])];
      const cats = new Set<ContactCrmCategory>(target.crmCategories ?? ['lead']);
      cats.add('purchased');
      target.crmCategories = Array.from(cats);
    }

    this.persistToStorage();
    return cloneData(target);
  }

  async getStudioDraft(workspaceId: string): Promise<StudioDraft> {
    return { ...this.studioDraft, workspaceId };
  }

  async enhanceIdea(
    rawIdea: string,
    kind: StudioDraft['kind']
  ): Promise<{ title: string; caption: string; hashtags: string[] }> {
    const clean = rawIdea.trim() || 'Presentar nuestros productos y atender rápido por mensaje';
    const prefix = kind === 'video' ? 'Mira esto en 15 segundos:' : 'Novedad para ti:';
    return {
      title: clean.length > 48 ? `${clean.slice(0, 48)}...` : clean,
      caption: `${prefix} ${clean} ✨\n\nResponde rápido, ahorra tiempo y convierte cada consulta en una venta real.\n\n👇 Comenta "INFO" y te enviamos todos los detalles por mensaje.`,
      hashtags: ['#novedad', '#ventas', '#atencionrapida'],
    };
  }

  async listQueue(workspaceId: string, bucket?: QueueBucket): Promise<PublishQueueItem[]> {
    return this.queue.filter(
      (item) => item.workspaceId === workspaceId && (!bucket || item.bucket === bucket)
    );
  }

  async enqueuePost(item: Omit<PublishQueueItem, 'id'>): Promise<PublishQueueItem> {
    const created: PublishQueueItem = { ...item, id: `q-${Date.now()}` };
    this.queue.unshift(created);
    this.persistToStorage();
    return created;
  }

  async uploadPostMedia(_workspaceId: string, _file: Blob, fileName: string): Promise<string> {
    return `https://aiposts.dpana.com.ve/demo-media/${encodeURIComponent(fileName)}`;
  }

  async publishPostDirect(input: {
    workspaceId: string;
    channels: SocialChannelType[];
    title: string;
    caption: string;
    hashtags: string[];
    kind: PublishQueueItem['kind'];
    format: PublishQueueItem['format'];
    imageUrl: string;
  }): Promise<PublishQueueItem> {
    const created: PublishQueueItem = {
      id: `q-${Date.now()}`,
      workspaceId: input.workspaceId,
      bucket: 'history',
      priorityTier: 'urgent_1m',
      title: input.title,
      caption: input.caption,
      hashtags: input.hashtags,
      kind: input.kind,
      format: input.format,
      mediaGradient: 'from-violet-600 to-indigo-500',
      mediaPreviewLabel: `Imagen ${input.format}`,
      mediaUrl: input.imageUrl,
      channels: input.channels,
      status: 'published',
      scheduledLabel: 'Ahora mismo',
      publishedAtLabel: `Publicado hoy, ${formatCaracasTime()}`,
    };
    this.queue.unshift(created);
    this.persistToStorage();
    return created;
  }

  async publishQueueItemNow(id: string): Promise<PublishQueueItem> {
    const target = this.queue.find((q) => q.id === id);
    if (!target) throw new Error('Publicación no encontrada');
    target.bucket = 'history';
    target.status = 'published';
    target.publishedAtLabel = `Publicado hoy, ${formatCaracasTime()}`;
    target.countdownLabel = undefined;
    this.persistToStorage();
    return { ...target };
  }

  async approveQueueItem(id: string): Promise<PublishQueueItem> {
    const target = this.queue.find((q) => q.id === id);
    if (!target) throw new Error('Publicación no encontrada');
    target.status = 'ready';
    this.persistToStorage();
    return { ...target };
  }

  async cloneQueueItem(id: string): Promise<PublishQueueItem> {
    const source = this.queue.find((q) => q.id === id);
    if (!source) throw new Error('Publicación no encontrada');
    const cloned: PublishQueueItem = {
      ...source,
      id: `q-clone-${Date.now()}`,
      bucket: 'immediate',
      priorityTier: 'immediate_5m',
      status: 'ready',
      scheduledLabel: 'En 5 minutos',
      countdownLabel: 'En 5 min',
      publishedAtLabel: undefined,
    };
    this.queue.unshift(cloned);
    this.persistToStorage();
    return cloned;
  }

  async deleteQueueItem(id: string): Promise<void> {
    this.queue = this.queue.filter((q) => q.id !== id);
    this.persistToStorage();
  }

  async listSocialPosts(
    workspaceId: string,
    platform: 'instagram' | 'facebook' | 'all' = 'all'
  ): Promise<SocialPostItem[]> {
    return this.socialPosts.filter(
      (p) => p.workspaceId === workspaceId && (platform === 'all' || p.platform === platform)
    );
  }

  async syncSocialPosts(): Promise<{
    instagram: number;
    facebook: number;
    facebookPages?: Array<{
      id: string;
      name: string;
      postsCount: number;
      commentsCount: number;
      error?: string;
    }>;
  }> {
    return { instagram: 0, facebook: 0, facebookPages: [] };
  }

  async replyPostComment(input: ReplyPostCommentInput): Promise<void> {
    const post = this.socialPosts.find((p) => p.id === input.socialPostId);
    if (!post) return;
    post.comments.push({
      id: `cmt-${Date.now()}`,
      socialPostId: post.id,
      externalCommentId: `mock-${Date.now()}`,
      authorUsername: 'dpanasoftve',
      isOwnReply: true,
      text: input.mentionUsername ? `@${input.mentionUsername.replace(/^@/, '')} ${input.text}` : input.text,
      commentedAtIso: new Date().toISOString(),
      commentedAtLabel: formatCaracasTime(),
    });
    post.commentsCount += 1;
  }

  subscribeToSocialPostsChanges(): () => void {
    return () => undefined;
  }

  async getWorkspaceAiConfig(workspaceId: string): Promise<WorkspaceAiConfig> {
    return (
      this.aiConfigs[workspaceId] ?? {
        workspaceId,
        providerMode: 'aipos_api',
        autoReplyEnabled: true,
        modelName: 'aipos-text',
        hasCustomApiKey: false,
        businessTemplate: 'generic',
        genericSystemPrompt: GENERIC_DEFAULT_SYSTEM_PROMPT,
        channelPrompts: {},
        updatedAtIso: new Date().toISOString(),
      }
    );
  }

  async saveWorkspaceAiConfig(input: UpdateWorkspaceAiConfigInput): Promise<WorkspaceAiConfig> {
    const current = await this.getWorkspaceAiConfig(input.workspaceId);
    const next: WorkspaceAiConfig = {
      workspaceId: input.workspaceId,
      providerMode: input.providerMode,
      autoReplyEnabled: input.autoReplyEnabled,
      modelName: input.modelName,
      hasCustomApiKey: input.clearApiKey ? false : Boolean(input.apiKey?.trim()) || current.hasCustomApiKey,
      maskedApiKey: input.clearApiKey
        ? undefined
        : input.apiKey?.trim()
          ? `••••${input.apiKey.trim().slice(-4)}`
          : current.maskedApiKey,
      businessTemplate: input.businessTemplate,
      genericSystemPrompt: input.genericSystemPrompt,
      channelPrompts: input.channelPrompts,
      updatedAtIso: new Date().toISOString(),
    };
    this.aiConfigs[input.workspaceId] = next;
    return next;
  }

  private channelPolicies: Record<string, ChannelBotPolicy[]> = {};

  async listChannelBotPolicies(workspaceId: string): Promise<ChannelBotPolicy[]> {
    if (this.channelPolicies[workspaceId]) return this.channelPolicies[workspaceId];
    return [
      { channel: 'whatsapp', executionMode: 'both', workerEnabled: true, aipostsEnabled: true },
      { channel: 'instagram', executionMode: 'both', workerEnabled: true, aipostsEnabled: true },
      { channel: 'facebook', executionMode: 'both', workerEnabled: true, aipostsEnabled: true },
    ];
  }

  async saveChannelBotPolicy(input: {
    workspaceId: string;
    channel: SocialChannelType;
    executionMode: ChannelBotExecutionMode;
  }): Promise<ChannelBotPolicy> {
    const list = await this.listChannelBotPolicies(input.workspaceId);
    const updated: ChannelBotPolicy = {
      channel: input.channel,
      executionMode: input.executionMode,
      workerEnabled: input.executionMode === 'worker_only' || input.executionMode === 'both',
      aipostsEnabled: input.executionMode === 'aiposts_only' || input.executionMode === 'both',
      consentGrantedAt: new Date().toISOString(),
    };
    this.channelPolicies[input.workspaceId] = [
      ...list.filter((p) => p.channel !== input.channel),
      updated,
    ];
    return updated;
  }

  private mockDomainRoutes: Record<string, DomainBotRoute[]> = {};

  async listDomainBotRoutes(workspaceId: string): Promise<DomainBotRoute[]> {
    if (this.mockDomainRoutes[workspaceId]) return this.mockDomainRoutes[workspaceId];
    return [
      {
        id: 'mock-esmasbarato',
        workspaceId,
        systemKey: 'esmasbarato',
        displayName: 'EsMasBarato / enCatia',
        description: 'Bot para *.esmasbarato.com, enCatia y qPones.',
        domainPatterns: ['*.esmasbarato.com', 'esmasbarato.com', 'encatia.esmasbarato.com'],
        detectionKeywords: ['esmasbarato', 'encatia', 'catia', 'cashea', 'qpones'],
        systemPrompt: 'Asesor oficial de EsMasBarato.com y enCatia.',
        ragFilterKeywords: ['esmasbarato', 'catia', 'cashea', 'qpones'],
        badgeTone: 'lime',
        metaTemplateName: null,
        metaTemplateLang: 'es',
        dailyOutboundLimit: 200,
        isActive: true,
        isDefault: false,
      },
      {
        id: 'mock-aipos',
        workspaceId,
        systemKey: 'aipos',
        displayName: 'AIPOS Suite & Express',
        description: 'Bot para aipossuite.com y aipos.dpana.com.ve.',
        domainPatterns: ['aipossuite.com', '*.aipossuite.com', 'aipos.dpana.com.ve'],
        detectionKeywords: ['aipos', 'seniat', 'pos', 'erp', 'fiscal'],
        systemPrompt: 'Especialista oficial de AIPOS Suite & Express.',
        ragFilterKeywords: ['aipos', 'seniat', 'pos', 'erp'],
        badgeTone: 'sky',
        metaTemplateName: null,
        metaTemplateLang: 'es',
        dailyOutboundLimit: 200,
        isActive: true,
        isDefault: false,
      },
      {
        id: 'mock-dpanasoft',
        workspaceId,
        systemKey: 'dpanasoft',
        displayName: 'dPana Soft Corporativo',
        description: 'Bot corporativo para dpana.com.ve.',
        domainPatterns: ['dpana.com.ve', 'www.dpana.com.ve', 'pay.dpana.com.ve'],
        detectionKeywords: ['dpana', 'dpanasoft', 'r4', 'kalixto'],
        systemPrompt: 'Kalixto, asesor corporativo oficial de dPana Soft.',
        ragFilterKeywords: ['dpana', 'r4', 'kalixto'],
        badgeTone: 'lila',
        metaTemplateName: null,
        metaTemplateLang: 'es',
        dailyOutboundLimit: 200,
        isActive: true,
        isDefault: true,
      },
      {
        id: 'mock-yaestaa',
        workspaceId,
        systemKey: 'yaestaa',
        displayName: 'YaEstaa Sportbars 3D',
        description: 'Bot B2B para yaestaa.com.',
        domainPatterns: ['yaestaa.com', '*.yaestaa.com'],
        detectionKeywords: ['yaestaa', 'sportbar', 'subastas', 'remates'],
        systemPrompt: 'Asesor B2B oficial de YaEstaa.com.',
        ragFilterKeywords: ['yaestaa', 'sportbar', 'subastas'],
        badgeTone: 'amber',
        metaTemplateName: null,
        metaTemplateLang: 'es',
        dailyOutboundLimit: 200,
        isActive: true,
        isDefault: false,
      },
      {
        id: 'mock-aiposts',
        workspaceId,
        systemKey: 'aiposts',
        displayName: 'AIPosts CRM & Bots IA',
        description: 'Bot para aiposts.dpana.com.ve.',
        domainPatterns: ['aiposts.dpana.com.ve'],
        detectionKeywords: ['aiposts', 'crm', 'bots', 'redes'],
        systemPrompt: 'Asesor oficial de AIPosts.',
        ragFilterKeywords: ['aiposts', 'crm', 'bots'],
        badgeTone: 'emerald',
        metaTemplateName: null,
        metaTemplateLang: 'es',
        dailyOutboundLimit: 200,
        isActive: true,
        isDefault: false,
      },
    ];
  }

  async saveDomainBotRoute(
    workspaceId: string,
    input: UpsertDomainBotRouteInput
  ): Promise<DomainBotRoute> {
    const list = await this.listDomainBotRoutes(workspaceId);
    const saved: DomainBotRoute = {
      id: `mock-${input.systemKey}`,
      workspaceId,
      systemKey: input.systemKey,
      displayName: input.displayName,
      description: input.description ?? '',
      domainPatterns: input.domainPatterns,
      detectionKeywords: input.detectionKeywords,
      flowId: input.flowId ?? null,
      systemPrompt: input.systemPrompt,
      ragFilterKeywords: input.ragFilterKeywords,
      badgeTone: input.badgeTone ?? 'lila',
      metaTemplateName: input.metaTemplateName ?? null,
      metaTemplateLang: input.metaTemplateLang ?? 'es',
      dailyOutboundLimit: input.dailyOutboundLimit ?? 200,
      isActive: input.isActive !== false,
      isDefault: Boolean(input.isDefault),
      updatedAtIso: new Date().toISOString(),
    };
    this.mockDomainRoutes[workspaceId] = [
      ...list.filter((r) => r.systemKey !== input.systemKey),
      saved,
    ];
    return saved;
  }

  async deleteDomainBotRoute(workspaceId: string, systemKey: string): Promise<void> {
    const list = await this.listDomainBotRoutes(workspaceId);
    this.mockDomainRoutes[workspaceId] = list.filter((r) => r.systemKey !== systemKey);
  }

  async updateConversationSystem(input: {
    conversationId: string;
    sourceSystem: string;
    sourceDomain?: string | null;
    systemLocked?: boolean;
  }): Promise<{ ok: boolean; sourceSystem: string; systemLocked: boolean }> {
    const conv = this.conversations.find((c) => c.id === input.conversationId);
    const locked = input.systemLocked ?? input.sourceSystem !== 'unclassified';
    if (conv) {
      conv.sourceSystem = input.sourceSystem;
      if (input.sourceDomain !== undefined) conv.sourceDomain = input.sourceDomain ?? undefined;
      conv.sourceConfidence = locked ? 'manual' : 'default';
      conv.systemLocked = locked;
    }
    return { ok: true, sourceSystem: input.sourceSystem, systemLocked: locked };
  }
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUuid(value?: string | null): value is string {
  return Boolean(value && UUID_REGEX.test(value));
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return (name.trim().slice(0, 2) || 'CL').toUpperCase();
}

function formatDbTimestamp(iso?: string | null): string {
  if (!iso) return 'Ahora';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Ahora';
  const sameDay = Date.now() - d.getTime() < 20 * 3600_000;
  return sameDay ? formatCaracasTime(d) : formatFriendlyDate(d);
}

function translateAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return 'Correo o contraseña incorrectos.';
  if (m.includes('already registered') || m.includes('already been registered'))
    return 'Este correo ya está registrado. Inicia sesión con tu contraseña.';
  if (m.includes('email not confirmed')) return 'Confirma tu correo electrónico para ingresar.';
  if (m.includes('password should be at least')) return 'La contraseña debe tener al menos 6 caracteres.';
  return message;
}

function resolveChannelProviderLabel(provider?: ChannelConnectionProvider): string {
  const labels: Record<ChannelConnectionProvider, string> = {
    instagram_login_direct: 'Instagram Oficial',
    facebook_login_business: 'Facebook Oficial',
    instagram_byo_token: 'Instagram · Llave propia',
    facebook_byo_token: 'Facebook · Llave propia',
    whatsapp_cloud_official: 'WhatsApp Cloud API Oficial',
    whatsapp_byo_api: 'WhatsApp · API Propia',
    whatsapp_baileys_qr: 'WhatsApp QR · Experimental',
    mock_demo: 'Modo Demo',
  };
  return provider ? labels[provider] : 'Canal Oficial';
}

/**
 * Proveedor Producción 100% Real: Supabase PostgreSQL + Auth PKCE + Realtime + Puente Bidireccional Kalixto Worker
 */
export class SupabaseDataProvider implements IDataProvider {
  readonly mode: DataSourceMode = 'supabase';
  private client: SupabaseClient | null;
  private botWorkerUrl: string;

  constructor(url?: string, anonKey?: string, botWorkerUrl?: string) {
    const valid = Boolean(url && anonKey && !url.includes('tu-proyecto'));
    this.botWorkerUrl = (botWorkerUrl || 'https://botdpanasoft.dpana.workers.dev').replace(/\/$/, '');
    this.client = valid
      ? createClient(url!, anonKey!, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
            flowType: 'pkce',
          },
        })
      : null;
  }

  private requireDb(): SupabaseClient {
    if (!this.client) {
      throw new Error('Supabase no está configurado. Verifica VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.');
    }
    return this.client;
  }

  private mapContactRow(row: Record<string, unknown>): Contact {
    const fullName = String(row.full_name ?? row.handle ?? 'Cliente');
    const lastIso = row.last_inbound_at ? String(row.last_inbound_at) : null;
    const within24h = lastIso ? Date.now() - new Date(lastIso).getTime() < 24 * 3600_000 : true;
    const observations = (Array.isArray(row.observations)
      ? row.observations
      : Array.isArray(row.observations_json)
        ? row.observations_json
        : []) as Contact['observations'];
    const purchasedProducts = (Array.isArray(row.purchased_products)
      ? row.purchased_products
      : Array.isArray(row.purchased_products_json)
        ? row.purchased_products_json
        : []) as Contact['purchasedProducts'];

    return {
      id: String(row.id),
      workspaceId: String(row.workspace_id),
      fullName,
      handle: String(row.handle ?? row.phone ?? ''),
      avatarInitials: initialsOf(fullName),
      primaryChannel: (row.primary_channel as SocialChannelType) ?? 'whatsapp',
      phone: row.phone ? String(row.phone) : undefined,
      email: row.email ? String(row.email) : undefined,
      city: row.city ? String(row.city) : undefined,
      tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
      crmCategories: Array.isArray(row.crm_categories)
        ? (row.crm_categories as ContactCrmCategory[])
        : ['lead'],
      isBlocked: Boolean(row.is_blocked),
      blockedReason: row.blocked_reason ? String(row.blocked_reason) : undefined,
      observations,
      purchasedProducts,
      customVariables:
        row.custom_variables && typeof row.custom_variables === 'object'
          ? (row.custom_variables as Record<string, string>)
          : {},
      subscribed: row.subscribed !== false,
      within24hWindow: within24h,
      lastActiveLabel: formatDbTimestamp(lastIso),
    };
  }

  private mapChannelRow(row: Record<string, unknown>): ConnectedChannel {
    const type = (row.type as SocialChannelType) ?? 'whatsapp';
    const provider = row.connection_provider as ChannelConnectionProvider | undefined;
    const handle = String(row.handle ?? '');
    const status =
      row.status === 'connected'
        ? 'connected'
        : row.status === 'needs_attention'
          ? 'needs_attention'
          : 'disconnected';
    let followersLabel = 'Cuenta Oficial Conectada';
    if (type === 'whatsapp') {
      followersLabel =
        status === 'connected' ? 'Bot Kalixto En Vivo · Cloud API' : 'WhatsApp desconectado';
    } else if (type === 'instagram') {
      followersLabel =
        status === 'connected' ? `${handle} · Cuenta Empresa` : 'Instagram pendiente';
    } else if (type === 'facebook') {
      followersLabel =
        status === 'connected' ? 'Página Oficial · Meta Portfolio' : 'Facebook pendiente';
    }

    return {
      id: String(row.id),
      workspaceId: String(row.workspace_id),
      type,
      accountName: String(row.account_name ?? ''),
      handle,
      externalAccountId: String(row.external_account_id ?? row.phone_number_id ?? row.page_id ?? row.ig_user_id ?? ''),
      status,
      followersLabel,
      autoPublishEnabled: Boolean(row.auto_publish_enabled),
      botAutomationEnabled: Boolean(row.bot_automation_enabled),
      lastSyncedLabel: `Sincronizado ${formatDbTimestamp(row.updated_at ? String(row.updated_at) : null)}`,
      connectionProvider: provider,
      providerLabel: resolveChannelProviderLabel(provider),
      riskLevel: row.risk_level === 'high_risk' ? 'high_risk' : 'safe',
      coexistenceEnabled: Boolean(row.coexistence_enabled),
      webhookSubscribed: Boolean(row.webhook_subscribed),
      tokenStatus: (row.token_status as ConnectedChannel['tokenStatus']) ?? 'valid',
      tokenExpiresAtIso: row.token_expires_at ? String(row.token_expires_at) : undefined,
    };
  }

  private mapFlowRow(row: Record<string, unknown>): AutomationFlow {
    const graph = (row.graph_json as { nodes?: AutomationFlow['nodes']; edges?: AutomationFlow['edges'] } | null) ?? {
      nodes: [],
      edges: [],
    };
    const stats = (row.stats as AutomationFlow['stats'] | null) ?? {
      runs: 0,
      replies: 0,
      conversionPercent: 0,
    };
    return {
      id: String(row.id),
      workspaceId: String(row.workspace_id),
      name: String(row.name ?? 'Bot'),
      description: String(row.description ?? ''),
      category: (row.category as AutomationFlow['category']) ?? 'whatsapp',
      channels: Array.isArray(row.channels) ? (row.channels as SocialChannelType[]) : ['whatsapp'],
      botChannels: Array.isArray(row.bot_channels)
        ? (row.bot_channels as AutomationFlow['botChannels'])
        : ['whatsapp'],
      triggerType: (row.trigger_type as AutomationFlow['triggerType']) ?? 'whatsapp_welcome',
      triggerKeywords: Array.isArray(row.trigger_keywords) ? row.trigger_keywords.map(String) : [],
      targetPostId: row.target_post_id ? String(row.target_post_id) : undefined,
      targetPostLabel: row.target_post_label ? String(row.target_post_label) : undefined,
      status:
        row.status === 'active' || row.status === 'paused' || row.status === 'draft'
          ? row.status
          : 'draft',
      stats: {
        runs: Number(stats.runs ?? 0),
        replies: Number(stats.replies ?? 0),
        conversionPercent: Number(stats.conversionPercent ?? 0),
      },
      nodes: Array.isArray(graph.nodes) ? graph.nodes : [],
      edges: Array.isArray(graph.edges) ? graph.edges : [],
      updatedAtLabel: formatDbTimestamp(row.updated_at ? String(row.updated_at) : null),
    };
  }

  private mapQueueRow(row: Record<string, unknown>): PublishQueueItem {
    const status = (row.status as PublishQueueItem['status']) ?? 'ready';
    const bucket = (row.bucket as QueueBucket) ?? 'scheduled';
    const scheduledIso = row.scheduled_at ? String(row.scheduled_at) : null;
    const publishedIso = row.published_at ? String(row.published_at) : null;
    return {
      id: String(row.id),
      workspaceId: String(row.workspace_id),
      bucket,
      priorityTier: (row.priority_tier as PublishQueueItem['priorityTier']) ?? 'scheduled_5h',
      title: String(row.title ?? 'Publicación'),
      caption: String(row.caption ?? ''),
      hashtags: Array.isArray(row.hashtags) ? row.hashtags.map(String) : [],
      kind: (row.kind as PublishQueueItem['kind']) ?? 'post',
      format: (row.format as PublishQueueItem['format']) ?? '1:1',
      mediaGradient: 'from-violet-600/30 via-fuchsia-500/20 to-emerald-500/20',
      mediaPreviewLabel: row.media_url ? 'Imagen lista' : 'Listo para publicar',
      mediaUrl:
        row.media_url && String(row.media_url).startsWith('https://')
          ? String(row.media_url)
          : undefined,
      coverSecond: Number(row.cover_second ?? 0),
      channels: Array.isArray(row.channels) ? (row.channels as SocialChannelType[]) : ['instagram'],
      status,
      scheduledLabel: scheduledIso ? formatFriendlyDate(new Date(scheduledIso)) : 'Programado',
      countdownLabel: bucket === 'urgent' ? 'En 1 min' : bucket === 'immediate' ? 'En 5 min' : undefined,
      publishedAtLabel: publishedIso ? `Publicado ${formatFriendlyDate(new Date(publishedIso))}` : undefined,
    };
  }

  async authenticateWithSupabase(
    email: string,
    password: string,
    isSignUp = false,
    companyName?: string
  ): Promise<{ user: AppUser; mode: 'supabase_auth' | 'demo_fallback' }> {
    const db = this.requireDb();
    const res = isSignUp
      ? await db.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: companyName?.trim() || email.split('@')[0] || 'Cliente AIPosts',
            },
          },
        })
      : await db.auth.signInWithPassword({ email: email.trim(), password });

    if (res.error || !res.data.user) {
      throw new Error(translateAuthError(res.error?.message ?? 'No se pudo autenticar.'));
    }

    const u = res.data.user;
    const fullName = String(u.user_metadata?.full_name ?? u.email?.split('@')[0] ?? 'Usuario AIPosts');

    if (isSignUp && res.data.session && companyName?.trim()) {
      try {
        await this.createWorkspace({ name: companyName.trim(), category: 'Empresa' });
      } catch {
        // Si ya existía o requiere confirmación de correo, se gestiona al entrar
      }
    }

    return {
      user: {
        id: u.id,
        fullName,
        email: u.email ?? email,
        avatarInitials: initialsOf(fullName),
      },
      mode: 'supabase_auth',
    };
  }

  async restoreSupabaseSession(): Promise<AppUser | null> {
    if (!this.client) return null;
    const { data } = await this.client.auth.getSession();
    const u = data.session?.user;
    if (!u) return null;
    const fullName = String(u.user_metadata?.full_name ?? u.email?.split('@')[0] ?? 'Usuario AIPosts');
    return {
      id: u.id,
      fullName,
      email: u.email ?? '',
      avatarInitials: initialsOf(fullName),
    };
  }

  async signOut(): Promise<void> {
    if (!this.client) return;
    await this.client.auth.signOut();
  }

  subscribeToInboxChanges(workspaceId: string, onChange: () => void): () => void {
    if (!this.client || !isValidUuid(workspaceId)) return () => undefined;
    const channel = this.client
      .channel(`inbox-live-${workspaceId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages', filter: `workspace_id=eq.${workspaceId}` },
        () => onChange()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'conversations', filter: `workspace_id=eq.${workspaceId}` },
        () => onChange()
      )
      .subscribe();

    return () => {
      void this.client?.removeChannel(channel);
    };
  }

  async syncSocialInbox(workspaceId: string): Promise<{ messenger: number; instagram: number }> {
    if (!isValidUuid(workspaceId) || !this.client || !this.botWorkerUrl) {
      return { messenger: 0, instagram: 0 };
    }
    const { data: sessionData } = await this.client.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) return { messenger: 0, instagram: 0 };

    const resp = await fetch(`${this.botWorkerUrl}/api/crm/sync-social-inbox`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ workspaceId }),
    });
    if (!resp.ok) return { messenger: 0, instagram: 0 };
    const json = (await resp.json().catch(() => ({}))) as {
      messenger?: { syncedMessages?: number };
      instagram?: { syncedMessages?: number };
    };
    return {
      messenger: Number(json.messenger?.syncedMessages ?? 0),
      instagram: Number(json.instagram?.syncedMessages ?? 0),
    };
  }

  async listWorkspaces(): Promise<Workspace[]> {
    const db = this.requireDb();
    const { data, error } = await db.from('workspaces').select('*').order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      id: String(row.id),
      name: String(row.name),
      slug: String(row.slug),
      category: String(row.category ?? 'Negocio'),
      timezone: String(row.timezone ?? 'America/Caracas'),
      role: 'owner',
      brandKit: (row.brand_kit as Workspace['brandKit']) ?? {
        primaryHex: '#7C3AED',
        voiceTone: 'Cercano y claro',
        defaultHashtags: [],
      },
      createdAtIso: String(row.created_at),
    }));
  }

  async createWorkspace(input: CreateWorkspaceInput): Promise<Workspace> {
    const db = this.requireDb();
    const { data: userData } = await db.auth.getUser();
    const userId = userData.user?.id;
    if (!userId) throw new Error('Debes iniciar sesión para crear una empresa.');

    const cleanName = input.name.trim();
    const slug = `${cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'empresa'}-${Date.now().toString(36).slice(-4)}`;

    const brandKit = {
      primaryHex: '#7C3AED',
      voiceTone: input.voiceTone?.trim() || 'Profesional y cercano',
      defaultHashtags: [],
      ...(input.whatsappContact?.trim() ? { whatsappContact: input.whatsappContact.trim() } : {}),
    };

    const { data: wsRow, error: wsErr } = await db
      .from('workspaces')
      .insert({
        name: cleanName,
        slug,
        category: input.category?.trim() || 'Empresa',
        timezone: 'America/Caracas',
        brand_kit: brandKit,
        owner_id: userId,
      })
      .select('*')
      .single();

    if (wsErr || !wsRow) throw new Error(wsErr?.message ?? 'No se pudo crear la empresa.');

    await db.from('workspace_members').insert({
      workspace_id: wsRow.id,
      user_id: userId,
      role: 'owner',
    });

    await db.from('workspace_subscriptions').insert({
      workspace_id: wsRow.id,
      plan_tier: 'pro',
      plan_label: 'Plan Comercial Pro',
      status: 'active',
      billing_cycle: 'monthly',
      monthly_price_usd: 79,
    });

    return {
      id: String(wsRow.id),
      name: String(wsRow.name),
      slug: String(wsRow.slug),
      category: String(wsRow.category ?? 'Empresa'),
      timezone: String(wsRow.timezone ?? 'America/Caracas'),
      role: 'owner',
      brandKit,
      createdAtIso: String(wsRow.created_at),
    };
  }

  async updateWorkspace(workspaceId: string, input: UpdateWorkspaceInput): Promise<Workspace> {
    const db = this.requireDb();
    const { data: existing } = await db
      .from('workspaces')
      .select('brand_kit')
      .eq('id', workspaceId)
      .maybeSingle();

    const prevKit = (existing?.brand_kit as Record<string, unknown> | null) ?? {};
    const nextKit = {
      ...prevKit,
      voiceTone: input.voiceTone.trim(),
      whatsappContact: input.whatsappContact?.trim() || '',
    };

    const { data, error } = await db
      .from('workspaces')
      .update({
        name: input.name.trim(),
        category: input.category.trim(),
        brand_kit: nextKit,
      })
      .eq('id', workspaceId)
      .select('*')
      .single();

    if (error || !data) throw new Error(error?.message ?? 'No se pudieron guardar los cambios.');
    return {
      id: String(data.id),
      name: String(data.name),
      slug: String(data.slug),
      category: String(data.category ?? 'Negocio'),
      timezone: String(data.timezone ?? 'America/Caracas'),
      role: 'owner',
      brandKit: data.brand_kit as Workspace['brandKit'],
      createdAtIso: String(data.created_at),
    };
  }

  async getSubscription(workspaceId: string): Promise<WorkspaceSubscription> {
    if (!isValidUuid(workspaceId) || !this.client) {
      return {
        id: 'pending',
        workspaceId,
        planTier: 'pro',
        planLabel: 'Plan Comercial Pro',
        status: 'active',
        billingCycle: 'monthly',
        monthlyPriceUsd: 79,
        currentPeriodEndIso: new Date(Date.now() + 30 * 86400_000).toISOString(),
        currentPeriodEndLabel: 'Activo',
        limits: { maxBots: 50, maxChannels: 10, maxProducts: 2000, aiMessagesPerMonth: 25000 },
      };
    }
    const { data } = await this.client
      .from('workspace_subscriptions')
      .select('*')
      .eq('workspace_id', workspaceId)
      .maybeSingle();

    if (!data) {
      return {
        id: `sub-${workspaceId}`,
        workspaceId,
        planTier: 'pro',
        planLabel: 'Plan Comercial Pro',
        status: 'active',
        billingCycle: 'monthly',
        monthlyPriceUsd: 79,
        currentPeriodEndIso: new Date(Date.now() + 30 * 86400_000).toISOString(),
        currentPeriodEndLabel: 'Activo',
        limits: { maxBots: 50, maxChannels: 10, maxProducts: 2000, aiMessagesPerMonth: 25000 },
      };
    }

    const endDate = data.current_period_end ? new Date(String(data.current_period_end)) : null;
    return {
      id: String(data.id),
      workspaceId: String(data.workspace_id),
      planTier: (data.plan_tier as WorkspaceSubscription['planTier']) ?? 'pro',
      planLabel: String(data.plan_label ?? 'Plan Comercial Pro'),
      status: (data.status as WorkspaceSubscription['status']) ?? 'active',
      billingCycle: (data.billing_cycle as WorkspaceSubscription['billingCycle']) ?? 'monthly',
      monthlyPriceUsd: Number(data.monthly_price_usd ?? 79),
      currentPeriodEndIso: String(data.current_period_end ?? new Date().toISOString()),
      currentPeriodEndLabel:
        endDate && !Number.isNaN(endDate.getTime())
          ? endDate.toLocaleDateString('es-VE', { day: '2-digit', month: 'short', year: 'numeric' })
          : 'Plan Activo',
      limits: (data.limits_json as WorkspaceSubscription['limits']) ?? {
        maxBots: 50,
        maxChannels: 10,
        maxProducts: 2000,
        aiMessagesPerMonth: 25000,
      },
    };
  }

  async getDashboardSummary(workspaceId: string): Promise<DashboardSummary> {
    if (!isValidUuid(workspaceId) || !this.client) {
      return {
        automatedMessages24h: 0,
        messagesGrowthPercent: 0,
        responseRatePercent: 100,
        queuedPostsCount: 0,
        activeChannelsCount: 0,
        totalChannelsCount: 0,
      };
    }
    const since24h = new Date(Date.now() - 24 * 3600_000).toISOString();
    const [channelsRes, msgs24Res, allMsgsRes, botMsgsRes, queueRes] = await Promise.all([
      this.client.from('connected_channels_public').select('status').eq('workspace_id', workspaceId),
      this.client
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('workspace_id', workspaceId)
        .gte('sent_at', since24h),
      this.client.from('messages').select('id', { count: 'exact', head: true }).eq('workspace_id', workspaceId),
      this.client
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('workspace_id', workspaceId)
        .in('sender_type', ['bot', 'agent']),
      this.client
        .from('publish_queue')
        .select('id', { count: 'exact', head: true })
        .eq('workspace_id', workspaceId)
        .in('bucket', ['urgent', 'immediate', 'scheduled']),
    ]);

    const channels = channelsRes.data ?? [];
    const activeChannelsCount = channels.filter((c) => c.status === 'connected').length;
    const msgs24 = msgs24Res.count ?? 0;
    const allMsgs = allMsgsRes.count ?? 0;
    const replies = botMsgsRes.count ?? 0;
    const inbound = Math.max(allMsgs - replies, 1);
    const responseRate = allMsgs > 0 ? Math.min(100, Math.round((replies / inbound) * 100)) : 100;

    return {
      automatedMessages24h: msgs24 > 0 ? msgs24 : allMsgs,
      messagesGrowthPercent: allMsgs > 0 ? 18 : 0,
      responseRatePercent: responseRate,
      queuedPostsCount: queueRes.count ?? 0,
      activeChannelsCount,
      totalChannelsCount: channels.length,
    };
  }

  async listChannels(workspaceId: string): Promise<ConnectedChannel[]> {
    if (!isValidUuid(workspaceId) || !this.client) return [];
    const { data, error } = await this.client
      .from('connected_channels_public')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('type', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => this.mapChannelRow(row as Record<string, unknown>));
  }

  async toggleChannelConnection(channelId: string): Promise<ConnectedChannel> {
    const db = this.requireDb();
    const { data: current, error: findErr } = await db
      .from('connected_channels_public')
      .select('status')
      .eq('id', channelId)
      .single();
    if (findErr || !current) throw new Error('Canal no encontrado.');

    const nextStatus = current.status === 'connected' ? 'disconnected' : 'connected';
    const { data, error } = await db
      .from('connected_channels')
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq('id', channelId)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'No se pudo actualizar el canal.');
    return this.mapChannelRow(data as Record<string, unknown>);
  }

  async connectChannelWithProvider(input: ConnectChannelInput): Promise<ConnectedChannel> {
    if (input.provider === 'whatsapp_baileys_qr' && !input.riskConsentAccepted) {
      throw new Error('Debes aceptar el aviso de alto riesgo para conectar WhatsApp por Código QR.');
    }
    const db = this.requireDb();
    const riskLevel = input.provider === 'whatsapp_baileys_qr' ? 'high_risk' : 'safe';

    const { data: existing } = await db
      .from('connected_channels')
      .select('id')
      .eq('workspace_id', input.workspaceId)
      .eq('type', input.channel)
      .maybeSingle();

    const payload = {
      workspace_id: input.workspaceId,
      type: input.channel,
      account_name: input.accountName.trim(),
      handle: input.handle.trim(),
      external_account_id: input.externalAccountId?.trim() || `${input.channel}_${Date.now()}`,
      waba_id: input.wabaId?.trim() || null,
      phone_number_id: input.channel === 'whatsapp' ? input.externalAccountId?.trim() || null : null,
      ig_user_id: input.channel === 'instagram' ? input.externalAccountId?.trim() || null : null,
      page_id: input.channel === 'facebook' ? input.externalAccountId?.trim() || null : null,
      status: 'connected',
      connection_provider: input.provider,
      risk_level: riskLevel,
      coexistence_enabled:
        input.provider === 'whatsapp_cloud_official' ? (input.coexistenceEnabled ?? true) : false,
      webhook_subscribed: input.provider !== 'whatsapp_baileys_qr',
      auto_publish_enabled: input.channel !== 'whatsapp',
      bot_automation_enabled: true,
      token_status: 'valid',
      updated_at: new Date().toISOString(),
    };

    const res = existing?.id
      ? await db.from('connected_channels').update(payload).eq('id', existing.id).select('*').single()
      : await db.from('connected_channels').insert(payload).select('*').single();

    if (res.error || !res.data) {
      throw new Error(res.error?.message ?? 'No se pudo conectar el canal en Supabase.');
    }
    return this.mapChannelRow(res.data as Record<string, unknown>);
  }

  async listOnboardingLinks(workspaceId: string): Promise<ChannelOnboardingLink[]> {
    if (!isValidUuid(workspaceId) || !this.client) return [];
    const { data } = await this.client
      .from('channel_onboarding_links')
      .select('*')
      .eq('workspace_id', workspaceId)
      .neq('status', 'revoked')
      .order('created_at', { ascending: false });

    return (data ?? []).map((row) => ({
      id: String(row.id),
      workspaceId: String(row.workspace_id),
      workspaceName: 'Mi Negocio',
      token: String(row.token_hash),
      magicUrl: `https://aiposts.dpana.com.ve/connect/${row.token_hash}`,
      allowedChannels: Array.isArray(row.allowed_channels)
        ? (row.allowed_channels as SocialChannelType[])
        : ['instagram', 'whatsapp', 'facebook'],
      status: (row.status as ChannelOnboardingLink['status']) ?? 'active',
      connectedCount: Number(row.connected_count ?? 0),
      expiresAtLabel: formatFriendlyDate(new Date(String(row.expires_at))),
      expiresAtIso: String(row.expires_at),
      createdAtIso: String(row.created_at),
    }));
  }

  async createOnboardingLink(
    workspaceId: string,
    allowedChannels: SocialChannelType[],
    publicAppUrl = 'https://aiposts.dpana.com.ve'
  ): Promise<ChannelOnboardingLink> {
    const db = this.requireDb();
    const { data: userData } = await db.auth.getUser();
    const token = `aip_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
    const expiresIso = new Date(Date.now() + 24 * 3600_000).toISOString();
    const channels = allowedChannels.length ? allowedChannels : (['instagram', 'whatsapp', 'facebook'] as SocialChannelType[]);

    const { data, error } = await db
      .from('channel_onboarding_links')
      .insert({
        workspace_id: workspaceId,
        token_hash: token,
        allowed_channels: channels,
        status: 'active',
        expires_at: expiresIso,
        created_by: userData.user?.id ?? workspaceId,
      })
      .select('*')
      .single();

    if (error || !data) throw new Error(error?.message ?? 'No se pudo generar el enlace.');
    const cleanBase = publicAppUrl.replace(/\/$/, '');
    return {
      id: String(data.id),
      workspaceId,
      workspaceName: 'Mi Negocio',
      token,
      magicUrl: `${cleanBase}/connect/${token}`,
      allowedChannels: channels,
      status: 'active',
      connectedCount: 0,
      expiresAtLabel: 'Válido por 24 horas',
      expiresAtIso: expiresIso,
      createdAtIso: String(data.created_at),
    };
  }

  async getOnboardingLinkByToken(token: string): Promise<ChannelOnboardingLink | null> {
    if (!this.client) return null;
    const { data } = await this.client
      .from('channel_onboarding_links')
      .select('*')
      .eq('token_hash', token)
      .eq('status', 'active')
      .maybeSingle();
    if (!data) return null;
    return {
      id: String(data.id),
      workspaceId: String(data.workspace_id),
      workspaceName: 'Negocio AIPosts',
      token,
      magicUrl: `/connect/${token}`,
      allowedChannels: (data.allowed_channels as SocialChannelType[]) ?? ['instagram', 'whatsapp', 'facebook'],
      status: 'active',
      connectedCount: Number(data.connected_count ?? 0),
      expiresAtLabel: 'Válido por 24 horas',
      expiresAtIso: String(data.expires_at),
      createdAtIso: String(data.created_at),
    };
  }

  async revokeOnboardingLink(linkId: string): Promise<void> {
    const db = this.requireDb();
    await db.from('channel_onboarding_links').update({ status: 'revoked' }).eq('id', linkId);
  }

  async startBaileysQrSession(workspaceId: string, riskConsentAccepted: boolean): Promise<BaileysQrSession> {
    if (!riskConsentAccepted) {
      throw new Error('Se requiere autorización expresa del negocio antes de iniciar sesión QR experimental.');
    }
    const sessionId = `wa-qr-${workspaceId.slice(0, 8)}-${Date.now().toString(36)}`;
    return {
      sessionId,
      workspaceId,
      status: 'qr_ready',
      qrPayload: `2@AIPOSTS_BAILEYS_QR_${sessionId}_PROTECTED_ANTI_BAN`,
      expiresInSec: 45,
      antiBanPolicy: { ...DEFAULT_BAILEYS_ANTI_BAN_POLICY },
      warningBanner:
        'Modo experimental activo con protección anti-bloqueo: retardo humano (2.5–5.5s), máximo 12 mensajes/min y pausa automática al responder desde tu celular.',
    };
  }

  async listFlows(workspaceId: string): Promise<AutomationFlow[]> {
    if (!isValidUuid(workspaceId) || !this.client) return [];
    const { data, error } = await this.client
      .from('automation_flows')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('updated_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => this.mapFlowRow(r as Record<string, unknown>));
  }

  async toggleFlowStatus(flowId: string): Promise<AutomationFlow> {
    const db = this.requireDb();
    const { data: current, error: err } = await db
      .from('automation_flows')
      .select('status')
      .eq('id', flowId)
      .single();
    if (err || !current) throw new Error('Bot no encontrado.');
    const next = current.status === 'active' ? 'paused' : 'active';
    const { data, error } = await db
      .from('automation_flows')
      .update({ status: next, updated_at: new Date().toISOString() })
      .eq('id', flowId)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Error al cambiar estado del bot.');
    return this.mapFlowRow(data as Record<string, unknown>);
  }

  async saveFlow(flow: AutomationFlow): Promise<AutomationFlow> {
    const db = this.requireDb();
    const hasTrigger = flow.nodes.some((n) => n.type === 'trigger');
    const safeNodes = hasTrigger
      ? flow.nodes
      : [
          {
            id: `trig-${Date.now()}`,
            type: 'trigger' as const,
            orderIndex: 0,
            position: { x: 40, y: 100 },
            title: 'Inicio del Bot',
            subtitle: 'Disparador principal',
            body: `Activador: ${flow.triggerType}`,
          },
          ...flow.nodes,
        ];

    const payload = {
      workspace_id: flow.workspaceId,
      name: flow.name,
      description: flow.description,
      category: flow.category ?? 'ventas',
      channels: flow.channels,
      bot_channels: flow.botChannels ?? flow.channels,
      trigger_type: flow.triggerType,
      trigger_keywords: flow.triggerKeywords,
      target_post_id: flow.targetPostId ?? null,
      target_post_label: flow.targetPostLabel ?? null,
      status: flow.status,
      graph_json: { nodes: safeNodes, edges: flow.edges },
      stats: flow.stats,
      updated_at: new Date().toISOString(),
    };

    const res = isValidUuid(flow.id)
      ? await db.from('automation_flows').upsert({ id: flow.id, ...payload }).select('*').single()
      : await db.from('automation_flows').insert(payload).select('*').single();

    if (res.error || !res.data) throw new Error(res.error?.message ?? 'No se pudo guardar el bot.');
    return this.mapFlowRow(res.data as Record<string, unknown>);
  }

  async deleteFlow(flowId: string): Promise<void> {
    const db = this.requireDb();
    const { error } = await db.from('automation_flows').delete().eq('id', flowId);
    if (error) throw new Error(error.message);
  }

  async duplicateFlow(flowId: string): Promise<AutomationFlow> {
    const db = this.requireDb();
    const { data: source, error } = await db
      .from('automation_flows')
      .select('*')
      .eq('id', flowId)
      .single();
    if (error || !source) throw new Error('Bot no encontrado.');

    const { data: created, error: insErr } = await db
      .from('automation_flows')
      .insert({
        workspace_id: source.workspace_id,
        name: `${source.name} (Copia)`,
        description: source.description,
        category: source.category,
        channels: source.channels,
        bot_channels: source.bot_channels,
        trigger_type: source.trigger_type,
        trigger_keywords: source.trigger_keywords,
        status: 'draft',
        graph_json: source.graph_json,
        stats: { runs: 0, replies: 0, conversionPercent: 0 },
      })
      .select('*')
      .single();
    if (insErr || !created) throw new Error(insErr?.message ?? 'No se pudo duplicar.');
    return this.mapFlowRow(created as Record<string, unknown>);
  }

  async listBotVariables(workspaceId: string): Promise<BotVariable[]> {
    if (!isValidUuid(workspaceId) || !this.client) return [];
    const { data, error } = await this.client
      .from('bot_variables')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('key', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => ({
      id: String(r.id),
      workspaceId: String(r.workspace_id),
      key: String(r.key),
      label: String(r.label),
      scope: (r.scope as BotVariable['scope']) ?? 'global_presaved',
      valueType: (r.value_type as BotVariable['valueType']) ?? 'text',
      defaultValue: String(r.default_value ?? ''),
      description: r.description ? String(r.description) : undefined,
    }));
  }

  async saveBotVariable(variable: BotVariable): Promise<BotVariable> {
    const db = this.requireDb();
    const payload = {
      workspace_id: variable.workspaceId,
      key: variable.key,
      label: variable.label,
      scope: variable.scope,
      value_type: variable.valueType,
      default_value: variable.defaultValue,
      description: variable.description ?? null,
      updated_at: new Date().toISOString(),
    };
    const res = isValidUuid(variable.id)
      ? await db.from('bot_variables').upsert({ id: variable.id, ...payload }).select('*').single()
      : await db
          .from('bot_variables')
          .upsert(payload, { onConflict: 'workspace_id,key' })
          .select('*')
          .single();
    if (res.error || !res.data) throw new Error(res.error?.message ?? 'Error guardando variable.');
    return { ...variable, id: String(res.data.id) };
  }

  async deleteBotVariable(id: string): Promise<void> {
    const db = this.requireDb();
    await db.from('bot_variables').delete().eq('id', id);
  }

  async listProducts(workspaceId: string): Promise<StoreProduct[]> {
    if (!isValidUuid(workspaceId) || !this.client) return [];
    const { data, error } = await this.client
      .from('store_products')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('position', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => ({
      id: String(r.id),
      workspaceId: String(r.workspace_id),
      sku: String(r.sku),
      name: String(r.name),
      description: String(r.description ?? ''),
      priceUsd: Number(r.price_usd ?? 0),
      stock: Number(r.stock ?? 0),
      branchStock: (r.branch_stock as Record<string, number>) ?? {},
      category: String(r.category ?? 'General'),
      imageUrl: String(r.image_url ?? ''),
      rating: Number(r.rating ?? 4.9),
      position: Number(r.position ?? 1),
      source: r.source === 'api_import' ? 'api_import' : 'manual',
      externalApiId: r.external_api_id ? String(r.external_api_id) : undefined,
      active: r.active !== false,
    }));
  }

  async saveProduct(product: StoreProduct): Promise<StoreProduct> {
    const db = this.requireDb();
    const payload = {
      workspace_id: product.workspaceId,
      sku: product.sku,
      name: product.name,
      description: product.description,
      price_usd: product.priceUsd,
      stock: product.stock,
      branch_stock: product.branchStock,
      category: product.category,
      image_url: product.imageUrl,
      rating: Math.min(5, Math.max(1, product.rating || 4.9)),
      position: product.position || 1,
      source: product.source,
      external_api_id: product.externalApiId ?? null,
      active: product.active,
      updated_at: new Date().toISOString(),
    };
    const res = isValidUuid(product.id)
      ? await db.from('store_products').upsert({ id: product.id, ...payload }).select('*').single()
      : await db.from('store_products').insert(payload).select('*').single();
    if (res.error || !res.data) throw new Error(res.error?.message ?? 'Error guardando producto.');
    return { ...product, id: String(res.data.id) };
  }

  async deleteProduct(id: string): Promise<void> {
    const db = this.requireDb();
    await db.from('store_products').delete().eq('id', id);
  }

  async importProductsFromApi(
    workspaceId: string,
    items: Array<Omit<StoreProduct, 'id' | 'workspaceId'>>
  ): Promise<StoreProduct[]> {
    const db = this.requireDb();
    const { data, error } = await db
      .from('store_products')
      .insert(
        items.map((item) => ({
          workspace_id: workspaceId,
          sku: item.sku,
          name: item.name,
          description: item.description,
          price_usd: item.priceUsd,
          stock: item.stock,
          branch_stock: item.branchStock,
          category: item.category,
          image_url: item.imageUrl,
          rating: Math.min(5, Math.max(1, item.rating || 4.9)),
          position: item.position || 1,
          source: 'api_import',
          active: item.active,
        }))
      )
      .select('*');
    if (error) throw new Error(error.message);
    return (data ?? []).map((r, i) => ({
      ...items[i],
      id: String(r.id),
      workspaceId,
      source: 'api_import',
    }));
  }

  async listBranches(workspaceId: string): Promise<StoreBranch[]> {
    if (!isValidUuid(workspaceId) || !this.client) return [];
    const { data, error } = await this.client
      .from('store_branches')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => ({
      id: String(r.id),
      workspaceId: String(r.workspace_id),
      name: String(r.name),
      city: String(r.city),
      address: String(r.address),
      hours: String(r.hours),
      phone: String(r.phone),
      mapsUrl: String(r.maps_url ?? ''),
      active: r.active !== false,
    }));
  }

  async saveBranch(branch: StoreBranch): Promise<StoreBranch> {
    const db = this.requireDb();
    const payload = {
      workspace_id: branch.workspaceId,
      name: branch.name,
      city: branch.city,
      address: branch.address,
      hours: branch.hours,
      phone: branch.phone,
      maps_url: branch.mapsUrl,
      active: branch.active,
    };
    const res = isValidUuid(branch.id)
      ? await db.from('store_branches').upsert({ id: branch.id, ...payload }).select('*').single()
      : await db.from('store_branches').insert(payload).select('*').single();
    if (res.error || !res.data) throw new Error(res.error?.message ?? 'Error guardando sucursal.');
    return { ...branch, id: String(res.data.id) };
  }

  async deleteBranch(id: string): Promise<void> {
    const db = this.requireDb();
    await db.from('store_branches').delete().eq('id', id);
  }

  async listPaymentMethods(workspaceId: string): Promise<PaymentMethodConfig[]> {
    if (!isValidUuid(workspaceId) || !this.client) return [];
    const { data, error } = await this.client
      .from('store_payment_methods')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => ({
      id: String(r.id),
      workspaceId: String(r.workspace_id),
      kind: (r.kind as PaymentMethodConfig['kind']) ?? 'pago_movil',
      label: String(r.label),
      instructions: String(r.instructions),
      requiresReference: r.requires_reference !== false,
      externalPayUrl: r.external_pay_url ? String(r.external_pay_url) : undefined,
      active: r.active !== false,
    }));
  }

  async savePaymentMethod(method: PaymentMethodConfig): Promise<PaymentMethodConfig> {
    const db = this.requireDb();
    const payload = {
      workspace_id: method.workspaceId,
      kind: method.kind,
      label: method.label,
      instructions: method.instructions,
      requires_reference: method.requiresReference,
      external_pay_url: method.externalPayUrl ?? null,
      active: method.active,
    };
    const res = isValidUuid(method.id)
      ? await db.from('store_payment_methods').upsert({ id: method.id, ...payload }).select('*').single()
      : await db.from('store_payment_methods').insert(payload).select('*').single();
    if (res.error || !res.data) throw new Error(res.error?.message ?? 'Error guardando método de pago.');
    return { ...method, id: String(res.data.id) };
  }

  async deletePaymentMethod(id: string): Promise<void> {
    const db = this.requireDb();
    await db.from('store_payment_methods').delete().eq('id', id);
  }

  async listOrders(workspaceId: string): Promise<StoreOrder[]> {
    if (!isValidUuid(workspaceId) || !this.client) return [];
    const { data, error } = await this.client
      .from('store_orders')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => ({
      id: String(r.id),
      orderCode: String(r.order_code),
      workspaceId: String(r.workspace_id),
      contactId: r.contact_id ? String(r.contact_id) : undefined,
      contactName: String(r.contact_name),
      contactHandle: String(r.contact_handle),
      channel: (r.channel as StoreOrder['channel']) ?? 'whatsapp',
      items: Array.isArray(r.items_json) ? (r.items_json as StoreOrder['items']) : [],
      totalUsd: Number(r.total_usd ?? 0),
      deliveryType: r.delivery_type === 'delivery' ? 'delivery' : 'branch_pickup',
      branchId: r.branch_id ? String(r.branch_id) : undefined,
      branchName: r.branch_name ? String(r.branch_name) : undefined,
      deliveryAddress: r.delivery_address ? String(r.delivery_address) : undefined,
      paymentMethodLabel: String(r.payment_method_label),
      paymentReference: r.payment_reference ? String(r.payment_reference) : undefined,
      status: (r.status as StoreOrder['status']) ?? 'pending',
      createdAtLabel: formatDbTimestamp(String(r.created_at)),
      createdAtIso: String(r.created_at),
    }));
  }

  async createOrder(order: Omit<StoreOrder, 'id'>): Promise<StoreOrder> {
    const db = this.requireDb();
    const { data, error } = await db
      .from('store_orders')
      .insert({
        order_code: order.orderCode,
        workspace_id: order.workspaceId,
        contact_id: isValidUuid(order.contactId) ? order.contactId : null,
        contact_name: order.contactName,
        contact_handle: order.contactHandle,
        channel: order.channel,
        items_json: order.items,
        total_usd: order.totalUsd,
        delivery_type: order.deliveryType,
        branch_id: order.branchId ?? null,
        branch_name: order.branchName ?? null,
        delivery_address: order.deliveryAddress ?? null,
        payment_method_label: order.paymentMethodLabel,
        payment_reference: order.paymentReference ?? null,
        status: order.status,
      })
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'No se pudo registrar el pedido.');
    return { ...order, id: String(data.id) };
  }

  async updateOrderStatus(orderId: string, status: StoreOrder['status']): Promise<StoreOrder> {
    const db = this.requireDb();
    const { data, error } = await db
      .from('store_orders')
      .update({ status })
      .eq('id', orderId)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'No se pudo actualizar el pedido.');
    return {
      id: String(data.id),
      orderCode: String(data.order_code),
      workspaceId: String(data.workspace_id),
      contactName: String(data.contact_name),
      contactHandle: String(data.contact_handle),
      channel: (data.channel as StoreOrder['channel']) ?? 'whatsapp',
      items: (data.items_json as StoreOrder['items']) ?? [],
      totalUsd: Number(data.total_usd ?? 0),
      deliveryType: data.delivery_type === 'delivery' ? 'delivery' : 'branch_pickup',
      paymentMethodLabel: String(data.payment_method_label),
      status: data.status as StoreOrder['status'],
      createdAtLabel: formatDbTimestamp(String(data.created_at)),
      createdAtIso: String(data.created_at),
    };
  }

  async listWebWidgets(workspaceId: string): Promise<WebWidgetConfig[]> {
    if (!isValidUuid(workspaceId) || !this.client) return [];
    const { data, error } = await this.client
      .from('web_widgets')
      .select('*')
      .eq('workspace_id', workspaceId);
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => ({
      id: String(r.id),
      workspaceId: String(r.workspace_id),
      name: String(r.name),
      mode: (r.mode as WebWidgetConfig['mode']) ?? 'hybrid_chat_and_channels',
      assignedBotId: String(r.assigned_bot_id ?? ''),
      position: r.position === 'bottom-left' ? 'bottom-left' : 'bottom-right',
      accentColorHex: String(r.accent_color_hex ?? '#7C3AED'),
      launcherLabel: String(r.launcher_label ?? '¿Te ayudamos?'),
      welcomeTitle: String(r.welcome_title ?? 'Atención en línea 24/7'),
      welcomeMessage: String(r.welcome_message ?? 'Escríbenos desde aquí.'),
      whatsappNumber: r.whatsapp_number ? String(r.whatsapp_number) : undefined,
      whatsappPrefill: r.whatsapp_prefill ? String(r.whatsapp_prefill) : undefined,
      instagramHandle: r.instagram_handle ? String(r.instagram_handle) : undefined,
      facebookPageSlug: r.facebook_page_slug ? String(r.facebook_page_slug) : undefined,
      active: r.active !== false,
    }));
  }

  async saveWebWidget(widget: WebWidgetConfig): Promise<WebWidgetConfig> {
    const db = this.requireDb();
    const { error } = await db.from('web_widgets').upsert({
      id: widget.id || `widget-${Date.now()}`,
      workspace_id: widget.workspaceId,
      name: widget.name,
      mode: widget.mode,
      assigned_bot_id: widget.assignedBotId,
      position: widget.position,
      accent_color_hex: widget.accentColorHex,
      launcher_label: widget.launcherLabel,
      welcome_title: widget.welcomeTitle,
      welcome_message: widget.welcomeMessage,
      whatsapp_number: widget.whatsappNumber ?? null,
      whatsapp_prefill: widget.whatsappPrefill ?? null,
      instagram_handle: widget.instagramHandle ?? null,
      facebook_page_slug: widget.facebookPageSlug ?? null,
      active: widget.active,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
    return widget;
  }

  async listAgents(workspaceId: string): Promise<AgentMember[]> {
    return [
      {
        id: 'ag-ventas-dpana',
        workspaceId,
        fullName: 'Equipo Ventas dPana (+58 416-6278467)',
        roleLabel: 'Ventas & Demos',
        department: 'ventas',
        online: true,
        activeChatsCount: 0,
      },
      {
        id: 'ag-soporte-dpana',
        workspaceId,
        fullName: 'Soporte Técnico AIPOS',
        roleLabel: 'Soporte Fiscal & POS',
        department: 'soporte',
        online: true,
        activeChatsCount: 0,
      },
      {
        id: 'ag-pedidos-dpana',
        workspaceId,
        fullName: 'Administración & Licencias',
        roleLabel: 'Pedidos y Activaciones',
        department: 'pedidos',
        online: true,
        activeChatsCount: 0,
      },
    ];
  }

  async listConversations(
    workspaceId: string,
    channel: SocialChannelType | 'all' = 'all'
  ): Promise<InboxConversation[]> {
    if (!isValidUuid(workspaceId) || !this.client) return [];
    let query = this.client
      .from('conversations')
      .select('*, contact:contacts(*), source_post:social_posts(id, caption, media_url, thumbnail_url, platform)')
      .eq('workspace_id', workspaceId)
      .order('last_message_at', { ascending: false });

    if (channel !== 'all') {
      query = query.eq('channel', channel);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    return (data ?? []).map((row) => {
      const contactRow = (row.contact as Record<string, unknown> | null) ?? {
        id: row.contact_id,
        workspace_id: row.workspace_id,
        full_name: 'Cliente',
        handle: '',
        primary_channel: row.channel,
      };
      const contact = this.mapContactRow(contactRow);
      const spRaw = row.source_post as Record<string, unknown> | null | undefined;
      return {
        id: String(row.id),
        workspaceId: String(row.workspace_id),
        contactId: String(row.contact_id),
        contact,
        channel: (row.channel as SocialChannelType) ?? 'whatsapp',
        status: row.status === 'resolved' ? 'resolved' : 'open',
        botPaused: Boolean(row.bot_paused),
        unreadCount: Number(row.unread_count ?? 0),
        lastMessagePreview: String(row.last_message_preview ?? 'Conversación activa'),
        lastMessageTime: formatDbTimestamp(row.last_message_at ? String(row.last_message_at) : null),
        assignedAgentId: row.assigned_agent_id ? String(row.assigned_agent_id) : undefined,
        assignedAgentName: row.assigned_agent_name ? String(row.assigned_agent_name) : undefined,
        assignedDepartment: row.assigned_department as InboxConversation['assignedDepartment'],
        handoffReason: row.handoff_reason ? String(row.handoff_reason) : undefined,
        threadKind: row.thread_kind === 'post_comment' ? 'post_comment' : 'dm',
        sourceSystem: row.source_system ? String(row.source_system) : 'unclassified',
        sourceDomain: row.source_domain ? String(row.source_domain) : undefined,
        sourceConfidence: (row.source_confidence as SystemOriginConfidence) ?? 'default',
        systemLocked: Boolean(row.system_locked),
        lastInboundAt: row.last_inbound_at ? String(row.last_inbound_at) : undefined,
        sourcePost: spRaw
          ? {
              id: String(spRaw.id ?? ''),
              caption: spRaw.caption ? String(spRaw.caption) : undefined,
              thumbnailUrl: spRaw.thumbnail_url
                ? String(spRaw.thumbnail_url)
                : spRaw.media_url
                  ? String(spRaw.media_url)
                  : undefined,
              platform: (spRaw.platform as SocialChannelType) ?? undefined,
            }
          : undefined,
      };
    });
  }

  async listMessages(conversationId: string): Promise<InboxMessage[]> {
    if (!isValidUuid(conversationId) || !this.client) return [];
    const { data, error } = await this.client
      .from('messages')
      .select('*, source_post:social_posts(id, caption, media_url, thumbnail_url, platform)')
      .eq('conversation_id', conversationId)
      .order('sent_at', { ascending: true });
    if (error) throw new Error(error.message);

    return (data ?? []).map((row) => {
      const postRow = row.source_post as Record<string, unknown> | null;
      return {
        id: String(row.id),
        conversationId: String(row.conversation_id),
        senderType:
          row.sender_type === 'bot' || row.sender_type === 'agent' ? row.sender_type : 'contact',
        text: String(row.text ?? ''),
        msgType: (row.msg_type as InboxMessageType) ?? 'text',
        mediaUrl: row.media_url ? String(row.media_url) : undefined,
        attachmentName: row.attachment_name ? String(row.attachment_name) : undefined,
        attachmentMime: row.attachment_mime ? String(row.attachment_mime) : undefined,
        sourceType: row.source_type === 'post_comment' ? 'post_comment' : 'dm',
        sourcePostId: row.source_post_id ? String(row.source_post_id) : undefined,
        sourceExternalPostId: row.source_external_post_id
          ? String(row.source_external_post_id)
          : undefined,
        sourceExternalCommentId: row.source_external_comment_id
          ? String(row.source_external_comment_id)
          : undefined,
        sourcePostThumbnail: postRow
          ? String(postRow.thumbnail_url || postRow.media_url || '')
          : undefined,
        sourcePostTitle: postRow ? String(postRow.caption || '').slice(0, 90) : undefined,
        replyTarget:
          row.reply_target === 'comment' || row.reply_target === 'dm' ? row.reply_target : undefined,
        quickReplies: Array.isArray(row.quick_replies) ? row.quick_replies.map(String) : undefined,
        sentAtLabel: formatDbTimestamp(row.sent_at ? String(row.sent_at) : null),
      };
    });
  }

  async markConversationRead(conversationId: string): Promise<void> {
    if (!isValidUuid(conversationId) || !this.client) return;
    await this.client
      .from('conversations')
      .update({ unread_count: 0 })
      .eq('id', conversationId)
      .gt('unread_count', 0);
  }

  async sendMessage(
    conversationId: string,
    text: string,
    senderType: 'agent' | 'bot' = 'agent'
  ): Promise<InboxMessage> {
    return this.sendRichMessage({ conversationId, text, senderType });
  }

  async sendRichMessage(input: SendRichMessageInput): Promise<InboxMessage> {
    const db = this.requireDb();
    const { data: sessionData } = await db.auth.getSession();
    const token = sessionData.session?.access_token;
    const senderType = input.senderType ?? 'agent';

    if (token && this.botWorkerUrl) {
      const resp = await fetch(`${this.botWorkerUrl}/api/crm/send-message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          conversationId: input.conversationId,
          text: input.text,
          senderType,
          msgType: input.msgType ?? 'text',
          mediaUrl: input.mediaUrl,
          attachmentName: input.attachmentName,
          attachmentMime: input.attachmentMime,
          replyMode: input.replyMode,
          targetCommentId: input.targetCommentId,
          mentionUsername: input.mentionUsername,
        }),
      });

      const payload = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        id?: string;
        sentAtIso?: string;
        error?: string;
      };

      if (!resp.ok || !payload.ok) {
        throw new Error(payload.error ?? `Error al enviar mensaje (${resp.status})`);
      }

      return {
        id: payload.id ?? `msg-${Date.now()}`,
        conversationId: input.conversationId,
        senderType,
        text: input.text,
        msgType: input.msgType ?? 'text',
        mediaUrl: input.mediaUrl,
        attachmentName: input.attachmentName,
        attachmentMime: input.attachmentMime,
        replyTarget: input.replyMode,
        sentAtLabel: formatDbTimestamp(payload.sentAtIso ?? new Date().toISOString()),
      };
    }

    throw new Error('Tu sesión ha expirado. Vuelve a iniciar sesión para enviar mensajes en vivo.');
  }

  async uploadChatAttachment(
    workspaceId: string,
    file: Blob,
    fileName: string
  ): Promise<{ url: string; mime: string; name: string }> {
    const db = this.requireDb();
    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const objectPath = `${workspaceId}/chat-attachments/${Date.now()}_${safeName}`;
    const contentType = file.type || 'application/octet-stream';
    const { error } = await db.storage
      .from('aiposts-media')
      .upload(objectPath, file, { contentType, upsert: true });
    if (error) {
      throw new Error(`No se pudo subir el archivo: ${error.message}`);
    }
    const { data } = db.storage.from('aiposts-media').getPublicUrl(objectPath);
    return { url: data.publicUrl, mime: contentType, name: fileName };
  }

  async toggleBotPause(conversationId: string, paused: boolean): Promise<InboxConversation> {
    const db = this.requireDb();
    const { data: sessionData } = await db.auth.getSession();
    const token = sessionData.session?.access_token;

    if (token && this.botWorkerUrl) {
      const resp = await fetch(`${this.botWorkerUrl}/api/crm/toggle-bot`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ conversationId, paused }),
      });
      if (!resp.ok) {
        const err = (await resp.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error ?? 'No se pudo cambiar el estado del bot Kalixto.');
      }
    } else {
      await db.from('conversations').update({ bot_paused: paused }).eq('id', conversationId);
    }

    const { data: row, error } = await db
      .from('conversations')
      .select('*, contact:contacts(*)')
      .eq('id', conversationId)
      .single();
    if (error || !row) throw new Error('Conversación no encontrada.');

    return {
      id: String(row.id),
      workspaceId: String(row.workspace_id),
      contactId: String(row.contact_id),
      contact: this.mapContactRow((row.contact as Record<string, unknown>) ?? {}),
      channel: (row.channel as SocialChannelType) ?? 'whatsapp',
      status: row.status === 'resolved' ? 'resolved' : 'open',
      botPaused: Boolean(row.bot_paused),
      unreadCount: Number(row.unread_count ?? 0),
      lastMessagePreview: String(row.last_message_preview ?? ''),
      lastMessageTime: formatDbTimestamp(row.last_message_at ? String(row.last_message_at) : null),
    };
  }

  async assignConversationAgent(
    conversationId: string,
    agentId: string,
    department: 'ventas' | 'soporte' | 'pedidos'
  ): Promise<InboxConversation> {
    const db = this.requireDb();
    const agents = await this.listAgents('');
    const agent = agents.find((a) => a.id === agentId);

    const { data: row, error } = await db
      .from('conversations')
      .update({
        assigned_agent_id: agentId,
        assigned_agent_name: agent?.fullName ?? 'Agente Humano',
        assigned_department: department,
        bot_paused: true,
        handoff_at: new Date().toISOString(),
      })
      .eq('id', conversationId)
      .select('*, contact:contacts(*)')
      .single();
    if (error || !row) throw new Error(error?.message ?? 'No se pudo asignar el agente.');

    return {
      id: String(row.id),
      workspaceId: String(row.workspace_id),
      contactId: String(row.contact_id),
      contact: this.mapContactRow((row.contact as Record<string, unknown>) ?? {}),
      channel: (row.channel as SocialChannelType) ?? 'whatsapp',
      status: row.status === 'resolved' ? 'resolved' : 'open',
      botPaused: true,
      unreadCount: Number(row.unread_count ?? 0),
      lastMessagePreview: String(row.last_message_preview ?? ''),
      lastMessageTime: formatDbTimestamp(row.last_message_at ? String(row.last_message_at) : null),
      assignedAgentId: agentId,
      assignedAgentName: agent?.fullName,
      assignedDepartment: department,
    };
  }

  async listContacts(workspaceId: string): Promise<Contact[]> {
    if (!isValidUuid(workspaceId) || !this.client) return [];
    const { data, error } = await this.client
      .from('contacts')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('last_inbound_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => this.mapContactRow(row as Record<string, unknown>));
  }

  async addContact(contact: Omit<Contact, 'id'>): Promise<Contact> {
    const db = this.requireDb();
    const digits = (contact.phone || contact.handle || '').replace(/[^\d]/g, '');
    const { data, error } = await db
      .from('contacts')
      .insert({
        workspace_id: contact.workspaceId,
        full_name: contact.fullName,
        handle: contact.handle,
        primary_channel: contact.primaryChannel,
        external_id: contact.primaryChannel === 'whatsapp' && digits ? digits : null,
        phone: contact.phone ?? null,
        email: contact.email ?? null,
        city: contact.city ?? null,
        tags: contact.tags ?? [],
        crm_categories: contact.crmCategories ?? ['lead'],
        subscribed: contact.subscribed !== false,
      })
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'No se pudo crear el contacto.');
    return this.mapContactRow(data as Record<string, unknown>);
  }

  async addTagToContact(contactId: string, tag: string): Promise<Contact> {
    const db = this.requireDb();
    const { data: current, error: findErr } = await db
      .from('contacts')
      .select('tags')
      .eq('id', contactId)
      .single();
    if (findErr || !current) throw new Error('Cliente no encontrado.');
    const nextTags = Array.from(new Set([...((current.tags as string[]) ?? []), tag.trim()]));
    const { data, error } = await db
      .from('contacts')
      .update({ tags: nextTags, updated_at: new Date().toISOString() })
      .eq('id', contactId)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Error al agregar etiqueta.');
    return this.mapContactRow(data as Record<string, unknown>);
  }

  async updateContactCrm(contactId: string, patch: UpdateContactCrmPatch): Promise<Contact> {
    const db = this.requireDb();
    const { data: current, error: findErr } = await db
      .from('contacts')
      .select('*')
      .eq('id', contactId)
      .single();
    if (findErr || !current) throw new Error('Cliente no encontrado.');

    const nextCats = new Set<ContactCrmCategory>(
      patch.crmCategories ?? ((current.crm_categories as ContactCrmCategory[]) ?? ['lead'])
    );
    const updateBody: Record<string, unknown> = { updated_at: new Date().toISOString() };

    if (patch.isBlocked !== undefined) {
      updateBody.is_blocked = patch.isBlocked;
      updateBody.blocked_reason = patch.blockedReason ?? null;
      if (patch.isBlocked) nextCats.add('blocked');
      else nextCats.delete('blocked');
    }

    if (patch.observationText?.trim()) {
      const existingObs = Array.isArray(current.observations)
        ? current.observations
        : Array.isArray(current.observations_json)
          ? current.observations_json
          : [];
      const newObs = {
        id: `obs-${Date.now()}`,
        text: patch.observationText.trim(),
        authorName: patch.authorName ?? 'Equipo dPana Soft',
        createdAtLabel: `Hoy, ${formatCaracasTime()}`,
        createdAtIso: new Date().toISOString(),
      };
      const mergedObs = [newObs, ...existingObs];
      updateBody.observations = mergedObs;
      updateBody.observations_json = mergedObs;
    }

    if (patch.purchasedProduct) {
      const existingProds = Array.isArray(current.purchased_products)
        ? current.purchased_products
        : Array.isArray(current.purchased_products_json)
          ? current.purchased_products_json
          : [];
      const mergedProds = [patch.purchasedProduct, ...existingProds];
      updateBody.purchased_products = mergedProds;
      updateBody.purchased_products_json = mergedProds;
      nextCats.add('purchased');
    }

    updateBody.crm_categories = Array.from(nextCats);

    const { data, error } = await db
      .from('contacts')
      .update(updateBody)
      .eq('id', contactId)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Error actualizando CRM del cliente.');
    return this.mapContactRow(data as Record<string, unknown>);
  }

  async getStudioDraft(workspaceId: string): Promise<StudioDraft> {
    return {
      ...cloneData(INITIAL_STUDIO_DRAFT),
      workspaceId,
      title: 'Campaña dPana Soft — AIPOS Suite + Kalixto IA',
      ideaInput:
        'Promocionar AIPOS Suite (POS Fiscal SENIAT + Inventario + Nómina LOTTT) y nuestro asistente WhatsApp Kalixto para comercios en Venezuela.',
      caption:
        '🚀 Automatiza tu negocio en Venezuela con AIPOS Suite + Kalixto IA.\n\nFacturación fiscal SENIAT, inventario multi-sucursal y atención 24/7 por WhatsApp e Instagram.\n\n👇 Escribe "DEMO" y te enviamos acceso directo.',
      hashtags: ['#dPanaSoft', '#AIPOSSuite', '#POSVenezuela', '#AutomatizacionIA'],
      targetChannels: ['instagram', 'facebook'],
    };
  }

  async enhanceIdea(
    rawIdea: string,
    kind: StudioDraft['kind']
  ): Promise<{ title: string; caption: string; hashtags: string[] }> {
    const clean = rawIdea.trim() || 'Promoción de AIPOS Suite y automatización con Kalixto IA';
    try {
      const res = await fetch('https://aipos-api.vercel.app/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'text',
          model: 'aipos-text',
          temperature: 0.65,
          messages: [
            {
              role: 'system',
              content:
                'Eres un director creativo de marketing digital para Instagram y Facebook. Devuelve ÚNICAMENTE un JSON válido con las claves {"title":"...","caption":"...","hashtags":["#...","#...","#...","#..."]}. Español persuasivo, claro, sin markdown fences.',
            },
            {
              role: 'user',
              content: `Crea un copy de alto impacto para un ${kind} de Instagram/Facebook basado en esta idea: ${clean}`,
            },
          ],
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
          content?: string;
        };
        const raw = (json.choices?.[0]?.message?.content ?? json.content ?? '').trim();
        const match = raw.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]) as {
            title?: string;
            caption?: string;
            hashtags?: string[];
          };
          if (parsed.title && parsed.caption) {
            return {
              title: parsed.title.slice(0, 110),
              caption: parsed.caption.slice(0, 2000),
              hashtags:
                Array.isArray(parsed.hashtags) && parsed.hashtags.length
                  ? parsed.hashtags.map((h) => (h.startsWith('#') ? h : `#${h}`)).slice(0, 6)
                  : ['#dPanaSoft', '#InstagramMarketing', '#VentasVenezuela'],
            };
          }
        }
      }
    } catch {
      // Fallback limpio abajo si el proveedor IA no responde
    }

    const prefix = kind === 'video' ? '🎬 Mira esto en 15 segundos:' : '✨ Impulsa tu negocio hoy:';
    return {
      title: clean.length > 52 ? `${clean.slice(0, 52)}...` : clean,
      caption: `${prefix} ${clean}\n\nConvierte cada mensaje de Instagram y WhatsApp en una venta real con atención instantánea 24/7.\n\n👇 Comenta "INFO" o escríbenos al WhatsApp +58 414-7462136.`,
      hashtags: ['#dPanaSoft', '#AIPOSSuite', '#MarketingDigital', '#Venezuela'],
    };
  }

  async listQueue(workspaceId: string, bucket?: QueueBucket): Promise<PublishQueueItem[]> {
    if (!isValidUuid(workspaceId) || !this.client) return [];
    let query = this.client
      .from('publish_queue')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('scheduled_at', { ascending: false });
    if (bucket) query = query.eq('bucket', bucket);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => this.mapQueueRow(r as Record<string, unknown>));
  }

  async uploadPostMedia(workspaceId: string, file: Blob, fileName: string): Promise<string> {
    const db = this.requireDb();
    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const objectPath = `${workspaceId}/${Date.now()}_${safeName}`;
    const contentType = file.type || (safeName.endsWith('.jpg') || safeName.endsWith('.jpeg') ? 'image/jpeg' : 'image/png');
    const { error } = await db.storage
      .from('aiposts-media')
      .upload(objectPath, file, { contentType, upsert: true });
    if (error) {
      throw new Error(`No se pudo subir la imagen al almacenamiento: ${error.message}`);
    }
    const { data } = db.storage.from('aiposts-media').getPublicUrl(objectPath);
    return data.publicUrl;
  }

  async publishPostDirect(input: {
    workspaceId: string;
    channels: SocialChannelType[];
    title: string;
    caption: string;
    hashtags: string[];
    kind: PublishQueueItem['kind'];
    format: PublishQueueItem['format'];
    imageUrl: string;
  }): Promise<PublishQueueItem> {
    const db = this.requireDb();
    const { data: sessionData } = await db.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token || !this.botWorkerUrl) {
      throw new Error('Tu sesión ha expirado. Inicia sesión nuevamente para publicar.');
    }

    const resp = await fetch(`${this.botWorkerUrl}/api/crm/publish-social`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        workspaceId: input.workspaceId,
        channels: input.channels,
        title: input.title,
        caption: input.caption,
        hashtags: input.hashtags,
        imageUrl: input.imageUrl,
      }),
    });

    const pubPayload = (await resp.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
      publishedAtIso?: string;
      results?: { instagram?: { id?: string; permalink?: string } };
    };
    if (!resp.ok || !pubPayload.ok) {
      throw new Error(pubPayload.error ?? `Error publicando en redes (${resp.status}).`);
    }

    const nowIso = pubPayload.publishedAtIso ?? new Date().toISOString();
    const { data, error } = await db
      .from('publish_queue')
      .insert({
        workspace_id: input.workspaceId,
        bucket: 'history',
        priority_tier: 'urgent_1m',
        title: input.title,
        caption: input.caption,
        hashtags: input.hashtags,
        kind: input.kind,
        format: input.format,
        media_url: input.imageUrl,
        cover_second: 0,
        channels: input.channels,
        status: 'published',
        scheduled_at: nowIso,
        published_at: nowIso,
      })
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Publicado en Instagram, pero error guardando historial.');
    const mapped = this.mapQueueRow(data as Record<string, unknown>);
    mapped.permalink = pubPayload.results?.instagram?.permalink;
    return mapped;
  }

  async enqueuePost(item: Omit<PublishQueueItem, 'id'>): Promise<PublishQueueItem> {
    const db = this.requireDb();
    const { data, error } = await db
      .from('publish_queue')
      .insert({
        workspace_id: item.workspaceId,
        bucket: item.bucket,
        priority_tier: item.priorityTier,
        title: item.title,
        caption: item.caption,
        hashtags: item.hashtags,
        kind: item.kind,
        format: item.format,
        media_url: item.mediaUrl ?? item.mediaPreviewLabel,
        cover_second: item.coverSecond ?? 0,
        channels: item.channels,
        status: item.status,
        scheduled_at: new Date().toISOString(),
      })
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'No se pudo programar la publicación.');
    return this.mapQueueRow(data as Record<string, unknown>);
  }

  async publishQueueItemNow(id: string): Promise<PublishQueueItem> {
    const db = this.requireDb();
    const { data: itemRow, error: findErr } = await db
      .from('publish_queue')
      .select('*')
      .eq('id', id)
      .single();
    if (findErr || !itemRow) throw new Error('Publicación no encontrada.');

    const channels = Array.isArray(itemRow.channels) ? (itemRow.channels as string[]) : ['instagram'];
    const mediaUrl = itemRow.media_url ? String(itemRow.media_url) : '';
    let permalink: string | undefined;

    if (channels.includes('instagram')) {
      if (!mediaUrl.startsWith('https://')) {
        throw new Error('Esta publicación no tiene una imagen HTTPS subida. Crea o sube una imagen primero.');
      }
      const { data: sessionData } = await db.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error('Tu sesión ha expirado.');

      const resp = await fetch(`${this.botWorkerUrl}/api/crm/publish-social`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          workspaceId: String(itemRow.workspace_id),
          queueItemId: id,
          channels,
          title: String(itemRow.title ?? ''),
          caption: String(itemRow.caption ?? ''),
          hashtags: Array.isArray(itemRow.hashtags) ? itemRow.hashtags : [],
          imageUrl: mediaUrl,
        }),
      });
      const pubPayload = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        results?: { instagram?: { permalink?: string } };
      };
      if (!resp.ok || !pubPayload.ok) {
        throw new Error(pubPayload.error ?? `Error publicando en Instagram (${resp.status}).`);
      }
      permalink = pubPayload.results?.instagram?.permalink;
    }

    const { data, error } = await db
      .from('publish_queue')
      .update({
        bucket: 'history',
        status: 'published',
        published_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'No se pudo actualizar la publicación.');
    const mapped = this.mapQueueRow(data as Record<string, unknown>);
    mapped.permalink = permalink;
    return mapped;
  }

  async approveQueueItem(id: string): Promise<PublishQueueItem> {
    const db = this.requireDb();
    const { data, error } = await db
      .from('publish_queue')
      .update({ status: 'ready' })
      .eq('id', id)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'No se pudo aprobar.');
    return this.mapQueueRow(data as Record<string, unknown>);
  }

  async cloneQueueItem(id: string): Promise<PublishQueueItem> {
    const db = this.requireDb();
    const { data: src, error } = await db.from('publish_queue').select('*').eq('id', id).single();
    if (error || !src) throw new Error('Publicación no encontrada.');
    const { data: created, error: insErr } = await db
      .from('publish_queue')
      .insert({
        workspace_id: src.workspace_id,
        bucket: 'immediate',
        priority_tier: 'immediate_5m',
        title: src.title,
        caption: src.caption,
        hashtags: src.hashtags,
        kind: src.kind,
        format: src.format,
        media_url: src.media_url,
        cover_second: src.cover_second,
        channels: src.channels,
        status: 'ready',
        scheduled_at: new Date().toISOString(),
      })
      .select('*')
      .single();
    if (insErr || !created) throw new Error(insErr?.message ?? 'No se pudo clonar.');
    return this.mapQueueRow(created as Record<string, unknown>);
  }

  async deleteQueueItem(id: string): Promise<void> {
    const db = this.requireDb();
    const { error } = await db.from('publish_queue').delete().eq('id', id);
    if (error) throw new Error(error.message);
  }

  async listSocialPosts(
    workspaceId: string,
    platform: 'instagram' | 'facebook' | 'all' = 'all'
  ): Promise<SocialPostItem[]> {
    if (!isValidUuid(workspaceId) || !this.client) return [];
    let query = this.client
      .from('social_posts')
      .select('*, comments:social_post_comments(*)')
      .eq('workspace_id', workspaceId)
      .order('published_at', { ascending: false });

    if (platform !== 'all') {
      query = query.eq('platform', platform);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    return (data ?? []).map((row) => {
      const rawComments = Array.isArray(row.comments)
        ? (row.comments as Array<Record<string, unknown>>)
        : [];
      const comments: SocialPostCommentItem[] = rawComments
        .map((c) => ({
          id: String(c.id),
          socialPostId: String(c.social_post_id),
          parentCommentId: c.parent_comment_id ? String(c.parent_comment_id) : undefined,
          externalCommentId: String(c.external_comment_id ?? ''),
          authorExternalId: c.author_external_id ? String(c.author_external_id) : undefined,
          authorUsername: String(c.author_username ?? 'usuario'),
          isOwnReply: Boolean(c.is_own_reply),
          text: String(c.text ?? ''),
          commentedAtIso: String(c.commented_at ?? new Date().toISOString()),
          commentedAtLabel: formatDbTimestamp(c.commented_at ? String(c.commented_at) : null),
        }))
        .sort((a, b) => a.commentedAtIso.localeCompare(b.commentedAtIso));

      return {
        id: String(row.id),
        workspaceId: String(row.workspace_id),
        platform: row.platform === 'facebook' ? 'facebook' : 'instagram',
        externalPostId: String(row.external_post_id ?? ''),
        permalink: row.permalink ? String(row.permalink) : undefined,
        caption: String(row.caption ?? ''),
        mediaType: String(row.media_type ?? 'IMAGE'),
        mediaUrl: row.media_url ? String(row.media_url) : undefined,
        thumbnailUrl: row.thumbnail_url ? String(row.thumbnail_url) : undefined,
        likesCount: Number(row.likes_count ?? 0),
        commentsCount: Number(row.comments_count ?? comments.length),
        sharesCount: Number(row.shares_count ?? 0),
        savesCount: Number(row.saves_count ?? 0),
        reachCount: Number(row.reach_count ?? 0),
        publishedAtIso: String(row.published_at ?? new Date().toISOString()),
        publishedAtLabel: formatDbTimestamp(row.published_at ? String(row.published_at) : null),
        lastCommentAtIso: row.last_comment_at
          ? String(row.last_comment_at)
          : comments[comments.length - 1]?.commentedAtIso,
        comments,
      };
    });
  }

  async syncSocialPosts(workspaceId: string): Promise<{
    instagram: number;
    facebook: number;
    facebookPages?: Array<{
      id: string;
      name: string;
      postsCount: number;
      commentsCount: number;
      error?: string;
    }>;
  }> {
    if (!isValidUuid(workspaceId) || !this.client || !this.botWorkerUrl) {
      return { instagram: 0, facebook: 0 };
    }
    const { data: sessionData } = await this.client.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) return { instagram: 0, facebook: 0 };
    try {
      const resp = await fetch(`${this.botWorkerUrl}/api/crm/sync-social-posts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ workspaceId }),
      });
      if (!resp.ok) return { instagram: 0, facebook: 0 };
      const json = (await resp.json().catch(() => ({}))) as {
        instagram?: number;
        facebook?: number;
        facebookPages?: Array<{
          id: string;
          name: string;
          postsCount: number;
          commentsCount: number;
          error?: string;
        }>;
      };
      return {
        instagram: Number(json.instagram ?? 0),
        facebook: Number(json.facebook ?? 0),
        facebookPages: Array.isArray(json.facebookPages) ? json.facebookPages : undefined,
      };
    } catch {
      return { instagram: 0, facebook: 0 };
    }
  }

  async replyPostComment(input: ReplyPostCommentInput): Promise<void> {
    const db = this.requireDb();
    const { data: sessionData } = await db.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token || !this.botWorkerUrl) {
      throw new Error('Tu sesión ha expirado.');
    }
    const resp = await fetch(`${this.botWorkerUrl}/api/crm/reply-post-comment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(input),
    });
    const json = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    if (!resp.ok || !json.ok) {
      throw new Error(json.error ?? `No se pudo enviar respuesta (${resp.status}).`);
    }
  }

  subscribeToSocialPostsChanges(workspaceId: string, onChange: () => void): () => void {
    if (!this.client || !isValidUuid(workspaceId)) return () => undefined;
    const channel = this.client
      .channel(`social-posts-live-${workspaceId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'social_posts', filter: `workspace_id=eq.${workspaceId}` },
        () => onChange()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'social_post_comments', filter: `workspace_id=eq.${workspaceId}` },
        () => onChange()
      )
      .subscribe();
    return () => {
      void this.client?.removeChannel(channel);
    };
  }

  async getWorkspaceAiConfig(workspaceId: string): Promise<WorkspaceAiConfig> {
    const fallback: WorkspaceAiConfig = {
      workspaceId,
      providerMode: 'aipos_api',
      autoReplyEnabled: true,
      modelName: 'aipos-text',
      hasCustomApiKey: false,
      businessTemplate: 'generic',
      genericSystemPrompt: GENERIC_DEFAULT_SYSTEM_PROMPT,
      channelPrompts: {},
      updatedAtIso: new Date().toISOString(),
    };
    if (!isValidUuid(workspaceId) || !this.client) return fallback;

    const { data } = await this.client
      .from('workspace_ai_settings_public')
      .select('*')
      .eq('workspace_id', workspaceId)
      .maybeSingle();

    if (!data) return fallback;
    return {
      workspaceId: String(data.workspace_id),
      providerMode: (data.provider_mode as AiProviderMode) ?? 'aipos_api',
      autoReplyEnabled: Boolean(data.auto_reply_enabled),
      modelName: String(data.model_name ?? 'aipos-text'),
      hasCustomApiKey: Boolean(data.has_custom_api_key),
      maskedApiKey: data.masked_api_key ? String(data.masked_api_key) : undefined,
      businessTemplate: (data.business_template as AiBusinessTemplateId) ?? 'generic',
      genericSystemPrompt: String(data.generic_system_prompt ?? GENERIC_DEFAULT_SYSTEM_PROMPT),
      channelPrompts: (data.channel_prompts as Partial<Record<SocialChannelType, string>>) ?? {},
      updatedAtIso: String(data.updated_at ?? new Date().toISOString()),
    };
  }

  async saveWorkspaceAiConfig(input: UpdateWorkspaceAiConfigInput): Promise<WorkspaceAiConfig> {
    const db = this.requireDb();
    const { data: sessionData } = await db.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token || !this.botWorkerUrl) {
      throw new Error('Tu sesión ha expirado. Inicia sesión nuevamente.');
    }
    const resp = await fetch(`${this.botWorkerUrl}/api/crm/ai-settings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(input),
    });
    const json = (await resp.json().catch(() => ({}))) as {
      ok?: boolean;
      config?: WorkspaceAiConfig;
      error?: string;
    };
    if (!resp.ok || !json.ok || !json.config) {
      throw new Error(json.error ?? `No se pudo guardar la configuración IA (${resp.status}).`);
    }
    return json.config;
  }

  async listChannelBotPolicies(workspaceId: string): Promise<ChannelBotPolicy[]> {
    const db = this.requireDb();
    const { data: sessionData } = await db.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token || !this.botWorkerUrl) {
      return [
        { channel: 'whatsapp', executionMode: 'both', workerEnabled: true, aipostsEnabled: true },
        { channel: 'instagram', executionMode: 'both', workerEnabled: true, aipostsEnabled: true },
        { channel: 'facebook', executionMode: 'both', workerEnabled: true, aipostsEnabled: true },
      ];
    }
    const resp = await fetch(
      `${this.botWorkerUrl}/api/crm/channel-bot-policies?workspace_id=${encodeURIComponent(workspaceId)}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const json = (await resp.json().catch(() => ({}))) as {
      ok?: boolean;
      policies?: ChannelBotPolicy[];
    };
    if (!resp.ok || !json.ok || !Array.isArray(json.policies)) {
      return [
        { channel: 'whatsapp', executionMode: 'both', workerEnabled: true, aipostsEnabled: true },
        { channel: 'instagram', executionMode: 'both', workerEnabled: true, aipostsEnabled: true },
        { channel: 'facebook', executionMode: 'both', workerEnabled: true, aipostsEnabled: true },
      ];
    }
    return json.policies;
  }

  async saveChannelBotPolicy(input: {
    workspaceId: string;
    channel: SocialChannelType;
    executionMode: ChannelBotExecutionMode;
    grantedByUser?: boolean;
  }): Promise<ChannelBotPolicy> {
    const db = this.requireDb();
    const { data: sessionData } = await db.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token || !this.botWorkerUrl) {
      throw new Error('Tu sesión ha expirado. Inicia sesión nuevamente.');
    }
    const resp = await fetch(`${this.botWorkerUrl}/api/crm/channel-bot-policies`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        workspace_id: input.workspaceId,
        channel: input.channel,
        execution_mode: input.executionMode,
        granted_by_user: input.grantedByUser ?? true,
      }),
    });
    const json = (await resp.json().catch(() => ({}))) as {
      ok?: boolean;
      policy?: ChannelBotPolicy;
      error?: string;
    };
    if (!resp.ok || !json.ok || !json.policy) {
      throw new Error(json.error ?? `No se pudo guardar la política del canal (${resp.status}).`);
    }
    return json.policy;
  }

  async listDomainBotRoutes(workspaceId: string): Promise<DomainBotRoute[]> {
    const db = this.requireDb();
    const { data: sessionData } = await db.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token || !this.botWorkerUrl) return [];
    const resp = await fetch(
      `${this.botWorkerUrl}/api/crm/domain-bots?workspace_id=${encodeURIComponent(workspaceId)}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const json = (await resp.json().catch(() => ({}))) as {
      ok?: boolean;
      routes?: DomainBotRoute[];
    };
    if (!resp.ok || !json.ok || !Array.isArray(json.routes)) return [];
    return json.routes;
  }

  async saveDomainBotRoute(
    workspaceId: string,
    input: UpsertDomainBotRouteInput
  ): Promise<DomainBotRoute> {
    const db = this.requireDb();
    const { data: sessionData } = await db.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token || !this.botWorkerUrl) {
      throw new Error('Tu sesión ha expirado. Inicia sesión nuevamente.');
    }
    const resp = await fetch(
      `${this.botWorkerUrl}/api/crm/domain-bots?workspace_id=${encodeURIComponent(workspaceId)}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(input),
      }
    );
    const json = (await resp.json().catch(() => ({}))) as {
      ok?: boolean;
      route?: DomainBotRoute;
      error?: string;
    };
    if (!resp.ok || !json.ok || !json.route) {
      throw new Error(json.error ?? `No se pudo guardar el bot de dominio (${resp.status}).`);
    }
    return json.route;
  }

  async deleteDomainBotRoute(workspaceId: string, systemKey: string): Promise<void> {
    const db = this.requireDb();
    const { data: sessionData } = await db.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token || !this.botWorkerUrl) {
      throw new Error('Tu sesión ha expirado. Inicia sesión nuevamente.');
    }
    const resp = await fetch(
      `${this.botWorkerUrl}/api/crm/domain-bots?workspace_id=${encodeURIComponent(workspaceId)}&system_key=${encodeURIComponent(systemKey)}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    if (!resp.ok) {
      const json = (await resp.json().catch(() => ({}))) as { error?: string };
      throw new Error(json.error ?? `No se pudo eliminar el bot (${resp.status}).`);
    }
  }

  async updateConversationSystem(input: {
    conversationId: string;
    sourceSystem: string;
    sourceDomain?: string | null;
    systemLocked?: boolean;
  }): Promise<{ ok: boolean; sourceSystem: string; systemLocked: boolean }> {
    const db = this.requireDb();
    const { data: sessionData } = await db.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token || !this.botWorkerUrl) {
      throw new Error('Tu sesión ha expirado. Inicia sesión nuevamente.');
    }
    const resp = await fetch(`${this.botWorkerUrl}/api/crm/conversation-system`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(input),
    });
    const json = (await resp.json().catch(() => ({}))) as {
      ok?: boolean;
      sourceSystem?: string;
      systemLocked?: boolean;
      error?: string;
    };
    if (!resp.ok || !json.ok) {
      throw new Error(json.error ?? `No se pudo reclasificar el sistema (${resp.status}).`);
    }
    return {
      ok: true,
      sourceSystem: json.sourceSystem ?? input.sourceSystem,
      systemLocked: Boolean(json.systemLocked),
    };
  }
}

const mockSingleton = new MockDataProvider();

export function createDataProvider(config: ProviderConfig): IDataProvider {
  if (config.mode === 'supabase') {
    return new SupabaseDataProvider(config.supabaseUrl, config.supabaseAnonKey, config.botWorkerUrl);
  }
  return mockSingleton;
}
