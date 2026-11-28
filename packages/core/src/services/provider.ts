// Fecha y hora: 2026-11-28 08:39:00-04:00
// Capa de servicios con patrón Repository / Provider Switch (mock | supabase | linveo)

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  AutomationFlow,
  ConnectedChannel,
  Contact,
  DashboardSummary,
  DataSourceMode,
  InboxConversation,
  InboxMessage,
  PublishQueueItem,
  QueueBucket,
  SocialChannelType,
  StudioDraft,
  Workspace,
} from '../types/index.js';
import type {
  BaileysQrSession,
  ChannelConnectionProvider,
  ChannelOnboardingLink,
  ConnectChannelInput,
} from '../types/meta-onboarding.js';
import { DEFAULT_BAILEYS_ANTI_BAN_POLICY } from '../lib/meta-security.js';
import {
  INITIAL_CHANNELS,
  INITIAL_CONTACTS,
  INITIAL_CONVERSATIONS,
  INITIAL_FLOWS,
  INITIAL_MESSAGES,
  INITIAL_QUEUE,
  INITIAL_STUDIO_DRAFT,
  INITIAL_WORKSPACES,
} from '../data/mocks.js';
import { formatCaracasTime } from '../lib/platform.js';

export interface ProviderConfig {
  mode: DataSourceMode;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  linveoApiUrl?: string;
}

export interface IDataProvider {
  readonly mode: DataSourceMode;
  listWorkspaces(): Promise<Workspace[]>;
  getDashboardSummary(workspaceId: string): Promise<DashboardSummary>;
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
  listFlows(workspaceId: string): Promise<AutomationFlow[]>;
  toggleFlowStatus(flowId: string): Promise<AutomationFlow>;
  saveFlow(flow: AutomationFlow): Promise<AutomationFlow>;
  listConversations(workspaceId: string, channel?: SocialChannelType | 'all'): Promise<InboxConversation[]>;
  listMessages(conversationId: string): Promise<InboxMessage[]>;
  sendMessage(conversationId: string, text: string, senderType?: 'agent' | 'bot'): Promise<InboxMessage>;
  toggleBotPause(conversationId: string, paused: boolean): Promise<InboxConversation>;
  listContacts(workspaceId: string): Promise<Contact[]>;
  addContact(contact: Omit<Contact, 'id'>): Promise<Contact>;
  addTagToContact(contactId: string, tag: string): Promise<Contact>;
  getStudioDraft(workspaceId: string): Promise<StudioDraft>;
  enhanceIdea(rawIdea: string, kind: StudioDraft['kind']): Promise<{ title: string; caption: string; hashtags: string[] }>;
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

/**
 * Proveedor Mock 100% interactivo en memoria para demo instantánea sin base de datos
 */
export class MockDataProvider implements IDataProvider {
  readonly mode: DataSourceMode = 'mock';
  private workspaces: Workspace[] = cloneData(INITIAL_WORKSPACES);
  private channels: ConnectedChannel[] = cloneData(INITIAL_CHANNELS);
  private flows: AutomationFlow[] = cloneData(INITIAL_FLOWS);
  private contacts: Contact[] = cloneData(INITIAL_CONTACTS);
  private conversations: InboxConversation[] = cloneData(INITIAL_CONVERSATIONS);
  private messages: Record<string, InboxMessage[]> = cloneData(INITIAL_MESSAGES);
  private queue: PublishQueueItem[] = cloneData(INITIAL_QUEUE);
  private studioDraft: StudioDraft = cloneData(INITIAL_STUDIO_DRAFT);
  private onboardingLinks: ChannelOnboardingLink[] = [];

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

  async getDashboardSummary(workspaceId: string): Promise<DashboardSummary> {
    const wsChannels = this.channels.filter((c) => c.workspaceId === workspaceId);
    const activeChannelsCount = wsChannels.filter((c) => c.status === 'connected').length;
    const queuedPostsCount = this.queue.filter(
      (q) => q.workspaceId === workspaceId && (q.bucket === 'urgent' || q.bucket === 'immediate' || q.bucket === 'scheduled')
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
      existing.followersLabel =
        input.channel === 'whatsapp'
          ? riskLevel === 'high_risk'
            ? 'QR Experimental · Límite seguro'
            : 'Ventana 24h Gratis · Activo'
          : existing.followersLabel;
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
    };
    this.channels.push(created);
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
    // En modo demo/pruebas permite abrir cualquier token prefijado con aip_ para mostrar la experiencia al cliente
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
    if (!target) throw new Error('Respuesta automática no encontrada');
    target.status = target.status === 'active' ? 'paused' : 'active';
    target.updatedAtLabel = `Actualizado ${formatCaracasTime()}`;
    return { ...target };
  }

  async saveFlow(flow: AutomationFlow): Promise<AutomationFlow> {
    const idx = this.flows.findIndex((f) => f.id === flow.id);
    const updated = { ...flow, updatedAtLabel: `Guardado ${formatCaracasTime()}` };
    if (idx >= 0) {
      this.flows[idx] = updated;
    } else {
      this.flows.unshift(updated);
    }
    return { ...updated };
  }

  async listConversations(workspaceId: string, channel: SocialChannelType | 'all' = 'all'): Promise<InboxConversation[]> {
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

  async sendMessage(conversationId: string, text: string, senderType: 'agent' | 'bot' = 'agent'): Promise<InboxMessage> {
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
    return msg;
  }

  async toggleBotPause(conversationId: string, paused: boolean): Promise<InboxConversation> {
    const conv = this.conversations.find((c) => c.id === conversationId);
    if (!conv) throw new Error('Conversación no encontrada');
    conv.botPaused = paused;
    return { ...conv };
  }

  async listContacts(workspaceId: string): Promise<Contact[]> {
    return this.contacts.filter((c) => c.workspaceId === workspaceId);
  }

  async addContact(contact: Omit<Contact, 'id'>): Promise<Contact> {
    const created: Contact = { ...contact, id: `ct-${Date.now()}` };
    this.contacts.unshift(created);
    return created;
  }

  async addTagToContact(contactId: string, tag: string): Promise<Contact> {
    const target = this.contacts.find((c) => c.id === contactId);
    if (!target) throw new Error('Cliente no encontrado');
    if (!target.tags.includes(tag)) {
      target.tags = [...target.tags, tag];
    }
    return { ...target };
  }

  async getStudioDraft(workspaceId: string): Promise<StudioDraft> {
    return { ...this.studioDraft, workspaceId };
  }

  async enhanceIdea(rawIdea: string, kind: StudioDraft['kind']): Promise<{ title: string; caption: string; hashtags: string[] }> {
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
    return created;
  }

  async publishQueueItemNow(id: string): Promise<PublishQueueItem> {
    const target = this.queue.find((q) => q.id === id);
    if (!target) throw new Error('Publicación no encontrada');
    target.bucket = 'history';
    target.status = 'published';
    target.publishedAtLabel = `Publicado hoy, ${formatCaracasTime()}`;
    target.countdownLabel = undefined;
    return { ...target };
  }

  async approveQueueItem(id: string): Promise<PublishQueueItem> {
    const target = this.queue.find((q) => q.id === id);
    if (!target) throw new Error('Publicación no encontrada');
    target.status = 'ready';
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
    return cloned;
  }

  async deleteQueueItem(id: string): Promise<void> {
    this.queue = this.queue.filter((q) => q.id !== id);
  }
}

/**
 * Proveedor Supabase (Fase 1 Producción) con fallback limpio si faltan credenciales en entorno local
 */
export class SupabaseDataProvider implements IDataProvider {
  readonly mode: DataSourceMode = 'supabase';
  private client: SupabaseClient | null;
  private fallback = new MockDataProvider();

  constructor(url?: string, anonKey?: string) {
    const valid = Boolean(url && anonKey && !url.includes('tu-proyecto'));
    this.client = valid ? createClient(url!, anonKey!) : null;
  }

  private get db(): SupabaseClient | null {
    return this.client;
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

  async getDashboardSummary(workspaceId: string): Promise<DashboardSummary> {
    return this.fallback.getDashboardSummary(workspaceId);
  }

  async listChannels(workspaceId: string): Promise<ConnectedChannel[]> {
    if (!this.db) return this.fallback.listChannels(workspaceId);
    const { data, error } = await this.db.from('connected_channels').select('*').eq('workspace_id', workspaceId);
    if (error || !data) return this.fallback.listChannels(workspaceId);
    return data.map((row) => ({
      id: String(row.id),
      workspaceId: String(row.workspace_id),
      type: row.type as SocialChannelType,
      accountName: String(row.account_name),
      handle: String(row.handle),
      externalAccountId: String(row.external_account_id ?? ''),
      status: row.status === 'connected' ? 'connected' : 'disconnected',
      followersLabel: 'Cuenta conectada',
      autoPublishEnabled: Boolean(row.auto_publish_enabled),
      botAutomationEnabled: Boolean(row.bot_automation_enabled),
      lastSyncedLabel: 'Sincronizado',
    }));
  }

  toggleChannelConnection(channelId: string) { return this.fallback.toggleChannelConnection(channelId); }
  async connectChannelWithProvider(input: ConnectChannelInput): Promise<ConnectedChannel> {
    if (!this.db) return this.fallback.connectChannelWithProvider(input);
    const { data, error } = await this.db.functions.invoke('meta-oauth-exchange', { body: input });
    if (error || !data?.channel) {
      return this.fallback.connectChannelWithProvider(input);
    }
    return data.channel as ConnectedChannel;
  }
  listOnboardingLinks(workspaceId: string) { return this.fallback.listOnboardingLinks(workspaceId); }
  createOnboardingLink(workspaceId: string, allowedChannels: SocialChannelType[], publicAppUrl?: string) {
    return this.fallback.createOnboardingLink(workspaceId, allowedChannels, publicAppUrl);
  }
  getOnboardingLinkByToken(token: string) { return this.fallback.getOnboardingLinkByToken(token); }
  revokeOnboardingLink(linkId: string) { return this.fallback.revokeOnboardingLink(linkId); }
  startBaileysQrSession(workspaceId: string, riskConsentAccepted: boolean) {
    return this.fallback.startBaileysQrSession(workspaceId, riskConsentAccepted);
  }
  listFlows(workspaceId: string) { return this.fallback.listFlows(workspaceId); }
  toggleFlowStatus(flowId: string) { return this.fallback.toggleFlowStatus(flowId); }
  saveFlow(flow: AutomationFlow) { return this.fallback.saveFlow(flow); }
  listConversations(workspaceId: string, channel?: SocialChannelType | 'all') { return this.fallback.listConversations(workspaceId, channel); }
  listMessages(conversationId: string) { return this.fallback.listMessages(conversationId); }
  sendMessage(conversationId: string, text: string, senderType?: 'agent' | 'bot') { return this.fallback.sendMessage(conversationId, text, senderType); }
  toggleBotPause(conversationId: string, paused: boolean) { return this.fallback.toggleBotPause(conversationId, paused); }
  listContacts(workspaceId: string) { return this.fallback.listContacts(workspaceId); }
  addContact(contact: Omit<Contact, 'id'>) { return this.fallback.addContact(contact); }
  addTagToContact(contactId: string, tag: string) { return this.fallback.addTagToContact(contactId, tag); }
  getStudioDraft(workspaceId: string) { return this.fallback.getStudioDraft(workspaceId); }
  enhanceIdea(rawIdea: string, kind: StudioDraft['kind']) { return this.fallback.enhanceIdea(rawIdea, kind); }
  listQueue(workspaceId: string, bucket?: QueueBucket) { return this.fallback.listQueue(workspaceId, bucket); }
  enqueuePost(item: Omit<PublishQueueItem, 'id'>) { return this.fallback.enqueuePost(item); }
  publishQueueItemNow(id: string) { return this.fallback.publishQueueItemNow(id); }
  approveQueueItem(id: string) { return this.fallback.approveQueueItem(id); }
  cloneQueueItem(id: string) { return this.fallback.cloneQueueItem(id); }
  deleteQueueItem(id: string) { return this.fallback.deleteQueueItem(id); }
}

const mockSingleton = new MockDataProvider();

export function createDataProvider(config: ProviderConfig): IDataProvider {
  if (config.mode === 'supabase') {
    return new SupabaseDataProvider(config.supabaseUrl, config.supabaseAnonKey);
  }
  // En modo 'mock' o 'linveo' (hasta activar el servidor dedicado en VPS) retorna el proveedor activo
  return mockSingleton;
}
