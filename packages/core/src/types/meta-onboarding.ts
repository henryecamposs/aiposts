// Fecha y hora: 2026-11-28 11:15:30-04:00
// Contratos TypeScript para Conexión 1-Clic Meta, Proveedores Seleccionables (Cloud API / BYO / Baileys QR) y Enlaces Mágicos

import type { SocialChannelType } from './index.js';

export type ChannelConnectionProvider =
  | 'instagram_login_direct'
  | 'facebook_login_business'
  | 'instagram_byo_token'
  | 'facebook_byo_token'
  | 'whatsapp_cloud_official'
  | 'whatsapp_byo_api'
  | 'whatsapp_baileys_qr'
  | 'mock_demo';

export type ConnectionRiskLevel = 'safe' | 'high_risk';

export interface ChannelProviderOption {
  id: ChannelConnectionProvider;
  channel: 'instagram' | 'facebook' | 'whatsapp';
  title: string;
  subtitle: string;
  badgeText: string;
  badgeTone: 'lime' | 'lila' | 'soft' | 'danger';
  riskLevel: ConnectionRiskLevel;
  requiresBusinessAccount: boolean;
  hasFreeTier: boolean;
  freeTierSummary: string;
  highlights: string[];
  warningMessage?: string;
}

export interface ChannelOnboardingLink {
  id: string;
  workspaceId: string;
  workspaceName: string;
  token: string;
  magicUrl: string;
  allowedChannels: SocialChannelType[];
  status: 'active' | 'completed' | 'expired' | 'revoked';
  connectedCount: number;
  expiresAtLabel: string;
  expiresAtIso: string;
  createdAtIso: string;
}

export interface ConnectChannelInput {
  workspaceId: string;
  channel: 'instagram' | 'facebook' | 'whatsapp';
  provider: ChannelConnectionProvider;
  accountName: string;
  handle: string;
  // Para flujos OAuth 1-Clic (sesión abierta del cliente)
  authorizationCode?: string;
  // Para BYO API Key (WhatsApp / Instagram / Facebook propio de la compañía)
  externalAccountId?: string;
  wabaId?: string;
  accessToken?: string;
  // Obligatorio para WhatsApp Baileys QR (Alto Riesgo)
  riskConsentAccepted?: boolean;
  coexistenceEnabled?: boolean;
}

export interface BaileysQrSession {
  sessionId: string;
  workspaceId: string;
  status: 'awaiting_consent' | 'qr_ready' | 'pairing' | 'connected' | 'disconnected' | 'error';
  qrPayload: string;
  connectedPhone?: string;
  expiresInSec: number;
  antiBanPolicy: {
    minHumanDelayMs: number;
    maxHumanDelayMs: number;
    maxMessagesPerMinute: number;
    autoPauseOnHumanReplyMinutes: number;
  };
  warningBanner: string;
}

export interface MetaWebhookNormalizedEvent {
  eventId: string;
  channelType: 'instagram' | 'facebook' | 'whatsapp';
  externalAccountId: string;
  eventKind: 'inbound_message' | 'human_echo' | 'comment' | 'postback' | 'story_mention' | 'status_update';
  senderExternalId: string;
  senderName?: string;
  text?: string;
  commentId?: string;
  postId?: string;
  receivedAtIso: string;
}

export const CHANNEL_PROVIDER_CATALOG: ChannelProviderOption[] = [
  // === WHATSAPP ===
  {
    id: 'whatsapp_cloud_official',
    channel: 'whatsapp',
    title: 'WhatsApp Oficial Rápido',
    subtitle: 'Conecta tu cuenta oficial sin perder los chats de tu celular.',
    badgeText: 'Recomendado · 24h Gratis',
    badgeTone: 'lime',
    riskLevel: 'safe',
    requiresBusinessAccount: true,
    hasFreeTier: true,
    freeTierSummary: 'Las respuestas a clientes que te escriben (ventana de 24 horas) son gratis e ilimitadas.',
    highlights: [
      '0% riesgo de bloqueo de tu número',
      'Conservas tu app de WhatsApp Business en el celular',
      'Respuestas de atención al cliente gratis dentro de 24h',
    ],
  },
  {
    id: 'whatsapp_byo_api',
    channel: 'whatsapp',
    title: 'Usar mi propia API de WhatsApp',
    subtitle: 'Ideal si tu empresa ya tiene su llave de acceso oficial lista.',
    badgeText: 'Llave propia',
    badgeTone: 'soft',
    riskLevel: 'safe',
    requiresBusinessAccount: true,
    hasFreeTier: true,
    freeTierSummary: 'Control total con tu propia cuenta de empresa y guía paso a paso de activación.',
    highlights: [
      'Pegas tu ID de número y llave de acceso en 30 segundos',
      'Guía paso a paso si aún necesitas activarla',
      '100% compatible con respuestas automáticas y catálogo',
    ],
  },
  {
    id: 'whatsapp_baileys_qr',
    channel: 'whatsapp',
    title: 'Conexión por Código QR (Sin cuenta empresa)',
    subtitle: 'Escanea desde cualquier WhatsApp normal. Uso opcional bajo responsabilidad del negocio.',
    badgeText: 'Opcional · Alto Riesgo',
    badgeTone: 'danger',
    riskLevel: 'high_risk',
    requiresBusinessAccount: false,
    hasFreeTier: true,
    freeTierSummary: 'No requiere WhatsApp Business ni trámite previo, con límites de velocidad para cuidar tu línea.',
    highlights: [
      'Funciona con WhatsApp personal o normal en 10 segundos',
      'Incluye pausas humanas y límite de mensajes por minuto',
      'Se pausa solo si respondes manualmente desde tu teléfono',
    ],
    warningMessage:
      'Aviso importante: esta conexión directa por QR no es oficial de WhatsApp y conlleva riesgo de suspensión temporal o bloqueo si se envían mensajes masivos. Actívala únicamente con autorización de tu empresa y solo para atención entrante moderada.',
  },

  // === INSTAGRAM ===
  {
    id: 'instagram_login_direct',
    channel: 'instagram',
    title: 'Instagram 1-Clic (Sin página de Facebook)',
    subtitle: 'Usa la sesión de Instagram ya abierta en este teléfono o computadora.',
    badgeText: 'Más rápido · Gratis',
    badgeTone: 'lime',
    riskLevel: 'safe',
    requiresBusinessAccount: true,
    hasFreeTier: true,
    freeTierSummary: 'Responde DMs, comentarios y publica Reels y Posts sin costo de plataforma.',
    highlights: [
      'Solo 2 toques usando tu sesión ya abierta',
      'No necesitas crear ni enlazar página de Facebook',
      'Responde comentarios y publica Reels automáticamente',
    ],
  },
  {
    id: 'facebook_login_business',
    channel: 'instagram',
    title: 'Instagram + Facebook juntos',
    subtitle: 'Vincula al mismo tiempo tu Instagram y tu Página de Facebook.',
    badgeText: 'Pack completo',
    badgeTone: 'lila',
    riskLevel: 'safe',
    requiresBusinessAccount: true,
    hasFreeTier: true,
    freeTierSummary: 'Unifica mensajes de Instagram, Messenger y publicaciones cruzadas.',
    highlights: [
      'Un solo permiso conecta ambas redes',
      'Sesión empresarial permanente (no caduca al cambiar clave)',
      'Publicación simultánea en Instagram y Facebook',
    ],
  },
  {
    id: 'instagram_byo_token',
    channel: 'instagram',
    title: 'Conexión directa con llave propia',
    subtitle: 'Para pruebas inmediatas con cuentas reales o agencias avanzadas.',
    badgeText: 'Pruebas / Avanzado',
    badgeTone: 'soft',
    riskLevel: 'safe',
    requiresBusinessAccount: true,
    hasFreeTier: true,
    freeTierSummary: 'Activa hoy mismo pruebas reales mientras se aprueba tu cuenta pública.',
    highlights: [
      'Pega el ID de tu cuenta de Instagram y llave de acceso',
      'Ideal para pruebas reales inmediatas con el equipo',
    ],
  },

  // === FACEBOOK ===
  {
    id: 'facebook_login_business',
    channel: 'facebook',
    title: 'Facebook 1-Clic (Sesión abierta)',
    subtitle: 'Elige tu Página de negocio usando tu Facebook ya abierto.',
    badgeText: 'Recomendado · Gratis',
    badgeTone: 'lime',
    riskLevel: 'safe',
    requiresBusinessAccount: false,
    hasFreeTier: true,
    freeTierSummary: 'Publica en tu Página y responde Messenger automáticamente sin costo.',
    highlights: [
      'Aprovecha tu sesión abierta en el navegador o celular',
      'Permiso empresarial seguro que no se desconecta solo',
    ],
  },
  {
    id: 'facebook_byo_token',
    channel: 'facebook',
    title: 'Conexión directa con llave de Página',
    subtitle: 'Para pruebas inmediatas o páginas administradas por agencia.',
    badgeText: 'Pruebas / Avanzado',
    badgeTone: 'soft',
    riskLevel: 'safe',
    requiresBusinessAccount: false,
    hasFreeTier: true,
    freeTierSummary: 'Pega el ID de tu Página y llave para empezar a publicar hoy mismo.',
    highlights: [
      'Ideal para pruebas reales inmediatas',
      'Publicación directa y respuestas automáticas en Messenger',
    ],
  },
];
