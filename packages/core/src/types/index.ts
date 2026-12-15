// Fecha y hora: 2026-11-29 07:27:30-04:00
// Contratos TypeScript compartidos (100% agnósticos al DOM — compatibles con Web y Expo React Native)

export type DataSourceMode = 'mock' | 'supabase' | 'linveo';
export type ThemeMode = 'light-smoke' | 'dark-smoke';
export type WorkspaceRole = 'owner' | 'admin' | 'agent' | 'editor';
export type SocialChannelType = 'instagram' | 'facebook' | 'whatsapp' | 'tiktok' | 'web_widget';
export type DomainBadgeTone = 'lime' | 'lila' | 'amber' | 'emerald' | 'sky' | 'rose';
export type SystemOriginConfidence = 'manual' | 'domain' | 'outbound' | 'keyword' | 'default';

export interface DomainBotRoute {
  id: string;
  workspaceId: string;
  systemKey: string;
  displayName: string;
  description: string;
  domainPatterns: string[];
  detectionKeywords: string[];
  flowId?: string | null;
  systemPrompt: string;
  ragFilterKeywords: string[];
  badgeTone: DomainBadgeTone;
  metaTemplateName?: string | null;
  metaTemplateLang: string;
  dailyOutboundLimit: number;
  isActive: boolean;
  isDefault: boolean;
  updatedAtIso?: string;
}

export interface UpsertDomainBotRouteInput {
  systemKey: string;
  displayName: string;
  description?: string;
  domainPatterns: string[];
  detectionKeywords: string[];
  flowId?: string | null;
  systemPrompt: string;
  ragFilterKeywords: string[];
  badgeTone?: DomainBadgeTone;
  metaTemplateName?: string | null;
  metaTemplateLang?: string;
  dailyOutboundLimit?: number;
  isActive?: boolean;
  isDefault?: boolean;
}
export type PriorityTier = 'urgent_1m' | 'immediate_5m' | 'scheduled_5h';
export type QueueBucket = 'urgent' | 'immediate' | 'scheduled' | 'repository' | 'history';
export type ApprovalStatus = 'approved' | 'pending_review' | 'paused';

export * from './bots-commerce.js';

import type {
  ActionNodeConfig,
  AiReplyConfig,
  ApiRequestConfig,
  AssignAgentConfig,
  BotChannelType,
  BotInteractiveCard,
  BotTriggerType,
  CarouselConfig,
  CartCheckoutConfig,
  ChannelAdaptedPayload,
  ConditionRule,
  ContactCrmCategory,
  ContactObservation,
  FlowNodeType,
  NodeButtonItem,
  ProductCardConfig,
  PurchasedProductRecord,
  TriggerNodeConfig,
  UserInputConfig,
} from './bots-commerce.js';

export interface AppUser {
  id: string;
  fullName: string;
  email: string;
  avatarInitials: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  category: string;
  timezone: string;
  role: WorkspaceRole;
  brandKit: {
    primaryHex: string;
    voiceTone: string;
    defaultHashtags: string[];
    whatsappContact?: string;
    websiteUrl?: string;
  };
  createdAtIso: string;
}

import type { ChannelConnectionProvider, ConnectionRiskLevel } from './meta-onboarding.js';

export interface ConnectedChannel {
  id: string;
  workspaceId: string;
  type: SocialChannelType;
  accountName: string;
  handle: string;
  externalAccountId: string;
  status: 'connected' | 'needs_attention' | 'disconnected';
  followersLabel: string;
  autoPublishEnabled: boolean;
  botAutomationEnabled: boolean;
  lastSyncedLabel: string;
  connectionProvider?: ChannelConnectionProvider;
  providerLabel?: string;
  riskLevel?: ConnectionRiskLevel;
  coexistenceEnabled?: boolean;
  webhookSubscribed?: boolean;
  tokenExpiresAtIso?: string;
  tokenStatus?: 'valid' | 'expiring_soon' | 'expired';
}

export interface FlowNode {
  id: string;
  type: FlowNodeType;
  orderIndex: number;
  position: { x: number; y: number };
  title: string;
  subtitle: string;
  body: string;
  mediaUrl?: string;
  buttons?: NodeButtonItem[];
  quickReplies?: string[];
  delayLabel?: string;
  tagToAdd?: string;
  triggerConfig?: TriggerNodeConfig;
  conditionConfig?: {
    logic: 'AND' | 'OR';
    rules: ConditionRule[];
  };
  userInputConfig?: UserInputConfig;
  apiConfig?: ApiRequestConfig;
  carouselConfig?: CarouselConfig;
  productCardConfig?: ProductCardConfig;
  aiConfig?: AiReplyConfig;
  cartConfig?: CartCheckoutConfig;
  gotoBotConfig?: {
    targetBotId: string;
    targetBotName?: string;
  };
  assignAgentConfig?: AssignAgentConfig;
  actionConfig?: ActionNodeConfig;
}

export interface FlowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
  label?: string;
  tone?: 'primary' | 'lime' | 'destructive' | 'muted';
}

export interface AutomationFlow {
  id: string;
  workspaceId: string;
  name: string;
  description: string;
  category?: 'ventas' | 'whatsapp' | 'interaccion' | 'api_ia' | 'soporte';
  channels: SocialChannelType[];
  botChannels?: BotChannelType[];
  triggerType: BotTriggerType;
  triggerKeywords: string[];
  targetPostId?: string;
  targetPostLabel?: string;
  status: 'active' | 'paused' | 'draft';
  stats: {
    runs: number;
    replies: number;
    conversionPercent: number;
  };
  nodes: FlowNode[];
  edges: FlowEdge[];
  updatedAtLabel: string;
}

export interface Contact {
  id: string;
  workspaceId: string;
  fullName: string;
  handle: string;
  avatarInitials: string;
  primaryChannel: SocialChannelType;
  phone?: string;
  email?: string;
  city?: string;
  tags: string[];
  crmCategories?: ContactCrmCategory[];
  isBlocked?: boolean;
  blockedReason?: string;
  observations?: ContactObservation[];
  purchasedProducts?: PurchasedProductRecord[];
  customVariables?: Record<string, string>;
  subscribed: boolean;
  within24hWindow: boolean;
  lastActiveLabel: string;
}

export interface InboxConversation {
  id: string;
  workspaceId: string;
  contactId: string;
  contact: Contact;
  channel: SocialChannelType;
  status: 'open' | 'resolved';
  botPaused: boolean;
  unreadCount: number;
  lastMessagePreview: string;
  lastMessageTime: string;
  suggestedReply?: string;
  assignedAgentId?: string;
  assignedAgentName?: string;
  assignedDepartment?: 'ventas' | 'soporte' | 'pedidos';
  handoffReason?: string;
  threadKind?: 'dm' | 'post_comment';
  sourceSystem?: string;
  sourceDomain?: string;
  sourceConfidence?: SystemOriginConfidence;
  systemLocked?: boolean;
  lastInboundAt?: string;
  sourcePost?: {
    id: string;
    caption?: string;
    thumbnailUrl?: string;
    platform?: SocialChannelType;
  };
}

export interface InboxMessage {
  id: string;
  conversationId: string;
  senderType: 'contact' | 'bot' | 'agent';
  text: string;
  msgType?: InboxMessageType;
  mediaUrl?: string;
  attachmentName?: string;
  attachmentMime?: string;
  sourceType?: 'dm' | 'post_comment';
  sourcePostId?: string;
  sourceExternalPostId?: string;
  sourceExternalCommentId?: string;
  sourcePostThumbnail?: string;
  sourcePostTitle?: string;
  replyTarget?: 'dm' | 'comment';
  quickReplies?: string[];
  cards?: BotInteractiveCard[];
  adaptedChannelPayload?: ChannelAdaptedPayload;
  sentAtLabel: string;
}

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

export interface UpdateWorkspaceAiConfigInput {
  workspaceId: string;
  providerMode: AiProviderMode;
  autoReplyEnabled: boolean;
  modelName: string;
  apiKey?: string;
  clearApiKey?: boolean;
  businessTemplate: AiBusinessTemplateId;
  genericSystemPrompt: string;
  channelPrompts: Partial<Record<SocialChannelType, string>>;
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

export interface SendRichMessageInput {
  conversationId: string;
  text: string;
  senderType?: 'agent' | 'bot';
  msgType?: InboxMessageType;
  mediaUrl?: string;
  attachmentName?: string;
  attachmentMime?: string;
  replyMode?: 'dm' | 'comment';
  targetCommentId?: string;
  mentionUsername?: string;
}

export interface ReplyPostCommentInput {
  workspaceId: string;
  socialPostId: string;
  commentId: string;
  text: string;
  target: 'comment' | 'dm';
  mentionUsername?: string;
}

export type ContentFormat = '1:1' | '4:5' | '9:16';
export type ContentKind = 'post' | 'video' | 'carousel';

export interface VideoScene {
  id: string;
  label: string;
  durationSec: number;
  headline: string;
  subtitle: string;
  accentTone: 'lila' | 'soft' | 'lime';
}

export interface StudioDraft {
  id: string;
  workspaceId: string;
  kind: ContentKind;
  format: ContentFormat;
  title: string;
  ideaInput: string;
  caption: string;
  hashtags: string[];
  mediaGradient: string;
  mediaPreviewLabel: string;
  coverSecond: number;
  includeVoice: boolean;
  includeMusic: boolean;
  scenes: VideoScene[];
  targetChannels: SocialChannelType[];
  updatedAtLabel: string;
}

export interface PublishQueueItem {
  id: string;
  workspaceId: string;
  bucket: QueueBucket;
  priorityTier: PriorityTier;
  title: string;
  caption: string;
  hashtags: string[];
  kind: ContentKind;
  format: ContentFormat;
  mediaGradient: string;
  mediaPreviewLabel: string;
  mediaUrl?: string;
  permalink?: string;
  coverSecond?: number;
  channels: SocialChannelType[];
  status: 'ready' | 'pending_review' | 'published' | 'paused';
  scheduledLabel: string;
  countdownLabel?: string;
  publishedAtLabel?: string;
}

export interface DashboardSummary {
  automatedMessages24h: number;
  messagesGrowthPercent: number;
  responseRatePercent: number;
  queuedPostsCount: number;
  activeChannelsCount: number;
  totalChannelsCount: number;
}
