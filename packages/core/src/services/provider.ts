// Fecha y hora: 2026-11-29 07:35:00-04:00
// Capa de servicios con patrón Repository / Provider Switch (mock + localStorage | supabase | linveo)

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  AgentMember,
  AppUser,
  AutomationFlow,
  BotVariable,
  ConnectedChannel,
  Contact,
  ContactCrmCategory,
  DashboardSummary,
  DataSourceMode,
  InboxConversation,
  InboxMessage,
  PaymentMethodConfig,
  PublishQueueItem,
  PurchasedProductRecord,
  QueueBucket,
  SocialChannelType,
  StoreBranch,
  StoreOrder,
  StoreProduct,
  StudioDraft,
  WebWidgetConfig,
  Workspace,
  WorkspaceSubscription,
} from '../types/index.js';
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
import { formatCaracasTime, getPlatformStorage } from '../lib/platform.js';

export interface ProviderConfig {
  mode: DataSourceMode;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  linveoApiUrl?: string;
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
  getDashboardSummary(workspaceId: string): Promise<DashboardSummary>;
  getSubscription(workspaceId: string): Promise<WorkspaceSubscription>;
  authenticateWithSupabase(
    email: string,
    password: string,
    isSignUp?: boolean
  ): Promise<{ user: AppUser; mode: 'supabase_auth' | 'demo_fallback' }>;
  restoreSupabaseSession(): Promise<AppUser | null>;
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
  sendMessage(conversationId: string, text: string, senderType?: 'agent' | 'bot'): Promise<InboxMessage>;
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

  // Studio + Colas
  getStudioDraft(workspaceId: string): Promise<StudioDraft>;
  enhanceIdea(
    rawIdea: string,
    kind: StudioDraft['kind']
  ): Promise<{ title: string; caption: string; hashtags: string[] }>;
  listQueue(workspaceId: string, bucket?: QueueBucket): Promise<PublishQueueItem[]>;
  enqueuePost(item: Omit<PublishQueueItem, 'id'>): Promise<PublishQueueItem>;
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

  async getSubscription(workspaceId: string): Promise<WorkspaceSubscription> {
    return (
      this.subscriptions.find((s) => s.workspaceId === workspaceId) ??
      this.subscriptions[0]
    );
  }

  async authenticateWithSupabase(
    email: string,
    _password: string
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

  async sendMessage(
    conversationId: string,
    text: string,
    senderType: 'agent' | 'bot' = 'agent'
  ): Promise<InboxMessage> {
    const time = formatCaracasTime();
    const msg: InboxMessage = {
      id: `msg-${Date.now()}`,
      conversationId,
      senderType,
      text,
      sentAtLabel: time,
    };
    this.messages[conversationId] = [...(this.messages[conversationId] ?? []), msg];
    const conv = this.conversations.find((c) => c.id === conversationId);
    if (conv) {
      conv.lastMessagePreview = text;
      conv.lastMessageTime = time;
      conv.unreadCount = 0;
    }
    this.persistToStorage();
    return msg;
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
}

/**
 * Proveedor Supabase (Fase 1 Producción) con Auth PKCE persistente, vista segura de canales y fallback limpio
 */
export class SupabaseDataProvider implements IDataProvider {
  readonly mode: DataSourceMode = 'supabase';
  private client: SupabaseClient | null;
  private fallback = new MockDataProvider();

  constructor(url?: string, anonKey?: string) {
    const valid = Boolean(url && anonKey && !url.includes('tu-proyecto'));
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

  private get db(): SupabaseClient | null {
    return this.client;
  }

  async authenticateWithSupabase(
    email: string,
    password: string,
    isSignUp = false
  ): Promise<{ user: AppUser; mode: 'supabase_auth' | 'demo_fallback' }> {
    if (!this.db) {
      return this.fallback.authenticateWithSupabase(email, password);
    }
    const res = isSignUp
      ? await this.db.auth.signUp({ email, password })
      : await this.db.auth.signInWithPassword({ email, password });

    if (res.error || !res.data.user) {
      return this.fallback.authenticateWithSupabase(email, password);
    }
    const u = res.data.user;
    const fullName = String(u.user_metadata?.full_name ?? u.email?.split('@')[0] ?? 'Usuario AIPosts');
    return {
      user: {
        id: u.id,
        fullName,
        email: u.email ?? email,
        avatarInitials: fullName.slice(0, 2).toUpperCase(),
      },
      mode: 'supabase_auth',
    };
  }

  async restoreSupabaseSession(): Promise<AppUser | null> {
    if (!this.db) return null;
    const { data } = await this.db.auth.getSession();
    const u = data.session?.user;
    if (!u) return null;
    const fullName = String(u.user_metadata?.full_name ?? u.email?.split('@')[0] ?? 'Usuario AIPosts');
    return {
      id: u.id,
      fullName,
      email: u.email ?? '',
      avatarInitials: fullName.slice(0, 2).toUpperCase(),
    };
  }

  async listWorkspaces(): Promise<Workspace[]> {
    if (!this.db) return this.fallback.listWorkspaces();
    const { data, error } = await this.db.from('workspaces').select('*').order('created_at', { ascending: true });
    if (error || !data?.length) return this.fallback.listWorkspaces();
    return data.map((row) => ({
      id: String(row.id),
      name: String(row.name),
      slug: String(row.slug),
      category: String(row.category ?? 'Negocio'),
      timezone: String(row.timezone ?? 'America/Caracas'),
      role: 'owner',
      brandKit: row.brand_kit ?? { primaryHex: '#7C3AED', voiceTone: 'Cercano', defaultHashtags: [] },
      createdAtIso: String(row.created_at),
    }));
  }

  async getSubscription(workspaceId: string): Promise<WorkspaceSubscription> {
    if (!this.db) return this.fallback.getSubscription(workspaceId);
    const { data, error } = await this.db
      .from('workspace_subscriptions')
      .select('*')
      .eq('workspace_id', workspaceId)
      .maybeSingle();
    if (error || !data) return this.fallback.getSubscription(workspaceId);
    return {
      id: String(data.id),
      workspaceId: String(data.workspace_id),
      planTier: (data.plan_tier as WorkspaceSubscription['planTier']) ?? 'pro',
      planLabel: String(data.plan_label ?? 'Plan Comercial Pro'),
      status: (data.status as WorkspaceSubscription['status']) ?? 'active',
      billingCycle: (data.billing_cycle as WorkspaceSubscription['billingCycle']) ?? 'monthly',
      monthlyPriceUsd: Number(data.monthly_price_usd ?? 79),
      currentPeriodEndIso: String(data.current_period_end ?? new Date().toISOString()),
      currentPeriodEndLabel: 'Suscripción activa en Supabase',
      limits: data.limits_json ?? { maxBots: 50, maxChannels: 10, maxProducts: 2000, aiMessagesPerMonth: 25000 },
    };
  }

  async getDashboardSummary(workspaceId: string): Promise<DashboardSummary> {
    return this.fallback.getDashboardSummary(workspaceId);
  }

  async listChannels(workspaceId: string): Promise<ConnectedChannel[]> {
    if (!this.db) return this.fallback.listChannels(workspaceId);
    // Consulta exclusivamente la vista pública segura connected_channels_public (sin encrypted_token)
    const { data, error } = await this.db
      .from('connected_channels_public')
      .select('*')
      .eq('workspace_id', workspaceId);
    if (error || !data?.length) return this.fallback.listChannels(workspaceId);
    return data.map((row) => ({
      id: String(row.id),
      workspaceId: String(row.workspace_id),
      type: row.type as SocialChannelType,
      accountName: String(row.account_name),
      handle: String(row.handle),
      externalAccountId: String(row.external_account_id ?? ''),
      status: row.status === 'connected' ? 'connected' : 'disconnected',
      followersLabel: 'Conectado en Supabase (Token cifrado)',
      autoPublishEnabled: Boolean(row.auto_publish_enabled),
      botAutomationEnabled: Boolean(row.bot_automation_enabled),
      lastSyncedLabel: 'Sincronizado',
      connectionProvider: row.connection_provider as ChannelConnectionProvider | undefined,
      tokenStatus: (row.token_status as ConnectedChannel['tokenStatus']) ?? 'valid',
      tokenExpiresAtIso: row.token_expires_at ? String(row.token_expires_at) : undefined,
    }));
  }

  toggleChannelConnection(channelId: string) {
    return this.fallback.toggleChannelConnection(channelId);
  }
  async connectChannelWithProvider(input: ConnectChannelInput): Promise<ConnectedChannel> {
    if (!this.db) return this.fallback.connectChannelWithProvider(input);
    const { data, error } = await this.db.functions.invoke('meta-oauth-exchange', { body: input });
    if (error || !data?.channel) {
      return this.fallback.connectChannelWithProvider(input);
    }
    return data.channel as ConnectedChannel;
  }
  listOnboardingLinks(workspaceId: string) {
    return this.fallback.listOnboardingLinks(workspaceId);
  }
  createOnboardingLink(workspaceId: string, allowedChannels: SocialChannelType[], publicAppUrl?: string) {
    return this.fallback.createOnboardingLink(workspaceId, allowedChannels, publicAppUrl);
  }
  getOnboardingLinkByToken(token: string) {
    return this.fallback.getOnboardingLinkByToken(token);
  }
  revokeOnboardingLink(linkId: string) {
    return this.fallback.revokeOnboardingLink(linkId);
  }
  startBaileysQrSession(workspaceId: string, riskConsentAccepted: boolean) {
    return this.fallback.startBaileysQrSession(workspaceId, riskConsentAccepted);
  }
  listFlows(workspaceId: string) {
    return this.fallback.listFlows(workspaceId);
  }
  toggleFlowStatus(flowId: string) {
    return this.fallback.toggleFlowStatus(flowId);
  }
  saveFlow(flow: AutomationFlow) {
    return this.fallback.saveFlow(flow);
  }
  deleteFlow(flowId: string) {
    return this.fallback.deleteFlow(flowId);
  }
  duplicateFlow(flowId: string) {
    return this.fallback.duplicateFlow(flowId);
  }
  listBotVariables(workspaceId: string) {
    return this.fallback.listBotVariables(workspaceId);
  }
  saveBotVariable(variable: BotVariable) {
    return this.fallback.saveBotVariable(variable);
  }
  deleteBotVariable(id: string) {
    return this.fallback.deleteBotVariable(id);
  }
  listProducts(workspaceId: string) {
    return this.fallback.listProducts(workspaceId);
  }
  saveProduct(product: StoreProduct) {
    return this.fallback.saveProduct(product);
  }
  deleteProduct(id: string) {
    return this.fallback.deleteProduct(id);
  }
  importProductsFromApi(workspaceId: string, items: Array<Omit<StoreProduct, 'id' | 'workspaceId'>>) {
    return this.fallback.importProductsFromApi(workspaceId, items);
  }
  listBranches(workspaceId: string) {
    return this.fallback.listBranches(workspaceId);
  }
  saveBranch(branch: StoreBranch) {
    return this.fallback.saveBranch(branch);
  }
  deleteBranch(id: string) {
    return this.fallback.deleteBranch(id);
  }
  listPaymentMethods(workspaceId: string) {
    return this.fallback.listPaymentMethods(workspaceId);
  }
  savePaymentMethod(method: PaymentMethodConfig) {
    return this.fallback.savePaymentMethod(method);
  }
  deletePaymentMethod(id: string) {
    return this.fallback.deletePaymentMethod(id);
  }
  listOrders(workspaceId: string) {
    return this.fallback.listOrders(workspaceId);
  }
  createOrder(order: Omit<StoreOrder, 'id'>) {
    return this.fallback.createOrder(order);
  }
  updateOrderStatus(orderId: string, status: StoreOrder['status']) {
    return this.fallback.updateOrderStatus(orderId, status);
  }
  listWebWidgets(workspaceId: string) {
    return this.fallback.listWebWidgets(workspaceId);
  }
  saveWebWidget(widget: WebWidgetConfig) {
    return this.fallback.saveWebWidget(widget);
  }
  listAgents(workspaceId: string) {
    return this.fallback.listAgents(workspaceId);
  }
  listConversations(workspaceId: string, channel?: SocialChannelType | 'all') {
    return this.fallback.listConversations(workspaceId, channel);
  }
  listMessages(conversationId: string) {
    return this.fallback.listMessages(conversationId);
  }
  sendMessage(conversationId: string, text: string, senderType?: 'agent' | 'bot') {
    return this.fallback.sendMessage(conversationId, text, senderType);
  }
  toggleBotPause(conversationId: string, paused: boolean) {
    return this.fallback.toggleBotPause(conversationId, paused);
  }
  assignConversationAgent(conversationId: string, agentId: string, department: 'ventas' | 'soporte' | 'pedidos') {
    return this.fallback.assignConversationAgent(conversationId, agentId, department);
  }
  listContacts(workspaceId: string) {
    return this.fallback.listContacts(workspaceId);
  }
  addContact(contact: Omit<Contact, 'id'>) {
    return this.fallback.addContact(contact);
  }
  addTagToContact(contactId: string, tag: string) {
    return this.fallback.addTagToContact(contactId, tag);
  }
  updateContactCrm(contactId: string, patch: UpdateContactCrmPatch) {
    return this.fallback.updateContactCrm(contactId, patch);
  }
  getStudioDraft(workspaceId: string) {
    return this.fallback.getStudioDraft(workspaceId);
  }
  enhanceIdea(rawIdea: string, kind: StudioDraft['kind']) {
    return this.fallback.enhanceIdea(rawIdea, kind);
  }
  listQueue(workspaceId: string, bucket?: QueueBucket) {
    return this.fallback.listQueue(workspaceId, bucket);
  }
  enqueuePost(item: Omit<PublishQueueItem, 'id'>) {
    return this.fallback.enqueuePost(item);
  }
  publishQueueItemNow(id: string) {
    return this.fallback.publishQueueItemNow(id);
  }
  approveQueueItem(id: string) {
    return this.fallback.approveQueueItem(id);
  }
  cloneQueueItem(id: string) {
    return this.fallback.cloneQueueItem(id);
  }
  deleteQueueItem(id: string) {
    return this.fallback.deleteQueueItem(id);
  }
}

const mockSingleton = new MockDataProvider();

export function createDataProvider(config: ProviderConfig): IDataProvider {
  if (config.mode === 'supabase') {
    return new SupabaseDataProvider(config.supabaseUrl, config.supabaseAnonKey);
  }
  return mockSingleton;
}
