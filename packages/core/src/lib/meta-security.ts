// Fecha y hora: 2026-11-28 11:28:00-04:00
// Utilidades criptográficas y guardrails multiplataforma (100% agnóstico al DOM: Edge / Deno / Node 20 / Browser / Expo)

import type { BaileysQrSession } from '../types/meta-onboarding.js';

export const DEFAULT_BAILEYS_ANTI_BAN_POLICY: BaileysQrSession['antiBanPolicy'] = {
  minHumanDelayMs: 2500,
  maxHumanDelayMs: 5500,
  maxMessagesPerMinute: 12,
  autoPauseOnHumanReplyMinutes: 30,
};

interface MinimalSubtleCrypto {
  importKey(
    format: 'raw',
    keyData: Uint8Array,
    algorithm: { name: 'HMAC'; hash: 'SHA-256' },
    extractable: boolean,
    keyUsages: ['sign']
  ): Promise<unknown>;
  sign(algorithm: 'HMAC', key: unknown, data: Uint8Array): Promise<ArrayBuffer>;
}

function getRuntimeSubtleCrypto(): MinimalSubtleCrypto {
  const g = globalThis as unknown as { crypto?: { subtle?: MinimalSubtleCrypto } };
  if (!g.crypto?.subtle) {
    throw new Error('Web Crypto API (crypto.subtle) no disponible en este runtime.');
  }
  return g.crypto.subtle;
}

function encodeUtf8(str: string): Uint8Array {
  const g = globalThis as unknown as { TextEncoder?: new () => { encode(input: string): Uint8Array } };
  if (g.TextEncoder) {
    return new g.TextEncoder().encode(str);
  }
  // Fallback puro UTF-8 agnóstico (por compatibilidad en runtimes sin TextEncoder global)
  const utf8 = unescape(encodeURIComponent(str));
  const out = new Uint8Array(utf8.length);
  for (let i = 0; i < utf8.length; i += 1) {
    out[i] = utf8.charCodeAt(i);
  }
  return out;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeEqualString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function buildQuery(params: Record<string, string | undefined>): string {
  return Object.entries(params)
    .filter((entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1].length > 0)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
}

/**
 * Calcula firma HMAC-SHA256 estilo Meta ("sha256=<hex>") usando Web Crypto API estándar.
 */
export async function computeMetaSignature256(rawBody: string, appSecret: string): Promise<string> {
  const subtle = getRuntimeSubtleCrypto();
  const key = await subtle.importKey(
    'raw',
    encodeUtf8(appSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuffer = await subtle.sign('HMAC', key, encodeUtf8(rawBody));
  return `sha256=${toHex(new Uint8Array(sigBuffer))}`;
}

/**
 * Verifica el header X-Hub-Signature-256 de Meta en tiempo constante.
 */
export async function verifyMetaSignature256(
  rawBody: string,
  signatureHeader: string | null | undefined,
  appSecret: string
): Promise<boolean> {
  if (!signatureHeader || !signatureHeader.startsWith('sha256=') || !appSecret) {
    return false;
  }
  const expected = await computeMetaSignature256(rawBody, appSecret);
  return timingSafeEqualString(expected.toLowerCase(), signatureHeader.trim().toLowerCase());
}

/**
 * Guardrail anti-bloqueo para el adaptador opcional Baileys (rate-limiter deslizante por ventana de 60s).
 */
export class BaileysRateGuard {
  private timestampsByWorkspace = new Map<string, number[]>();

  constructor(private readonly maxPerMinute = DEFAULT_BAILEYS_ANTI_BAN_POLICY.maxMessagesPerMinute) {}

  canSend(workspaceId: string, nowMs = Date.now()): { allowed: boolean; remaining: number; retryAfterMs: number } {
    const windowStart = nowMs - 60_000;
    const recent = (this.timestampsByWorkspace.get(workspaceId) ?? []).filter((ts) => ts > windowStart);
    this.timestampsByWorkspace.set(workspaceId, recent);

    if (recent.length >= this.maxPerMinute) {
      const oldest = recent[0] ?? nowMs;
      return {
        allowed: false,
        remaining: 0,
        retryAfterMs: Math.max(1000, oldest + 60_000 - nowMs),
      };
    }

    return {
      allowed: true,
      remaining: this.maxPerMinute - recent.length,
      retryAfterMs: 0,
    };
  }

  recordSend(workspaceId: string, nowMs = Date.now()): void {
    const windowStart = nowMs - 60_000;
    const recent = (this.timestampsByWorkspace.get(workspaceId) ?? []).filter((ts) => ts > windowStart);
    recent.push(nowMs);
    this.timestampsByWorkspace.set(workspaceId, recent);
  }
}

/**
 * Calcula retardo humano aleatorio entre min y max para no disparar filtros anti-bot en sesiones QR.
 */
export function computeHumanTypingDelayMs(
  minMs = DEFAULT_BAILEYS_ANTI_BAN_POLICY.minHumanDelayMs,
  maxMs = DEFAULT_BAILEYS_ANTI_BAN_POLICY.maxHumanDelayMs
): number {
  const safeMin = Math.max(1000, minMs);
  const safeMax = Math.max(safeMin, maxMs);
  return Math.floor(safeMin + Math.random() * (safeMax - safeMin));
}

/**
 * Construye las URLs oficiales de autorización 1-Clic de Meta aprovechando la sesión abierta del navegador/móvil.
 * Soporta el nuevo Unified Login 2026 de Meta (config_id -> System User Access Token permanente) para Instagram, Facebook y WhatsApp.
 */
export function buildMetaOAuthUrl(params: {
  channel: 'instagram' | 'facebook' | 'whatsapp';
  appId: string;
  igAppId?: string;
  configId?: string;
  redirectUri: string;
  state: string;
  graphVersion?: string;
}): string {
  const version = params.graphVersion ?? 'v24.0';

  // Apps modernas de Meta (2026+) usan Inicio de Sesión Unificado vía dialog/oauth + config_id (SUAT que nunca expira)
  if (params.channel === 'instagram' && params.configId) {
    const unifiedQuery = buildQuery({
      client_id: params.appId,
      config_id: params.configId,
      display: 'popup',
      override_default_response_type: 'true',
      redirect_uri: params.redirectUri,
      response_type: 'code',
      state: params.state,
    });
    return `https://www.facebook.com/${version}/dialog/oauth?${unifiedQuery}`;
  }

  if (params.channel === 'instagram') {
    const query = buildQuery({
      enable_fb_login: '0',
      force_authentication: '0',
      client_id: params.igAppId || params.appId,
      redirect_uri: params.redirectUri,
      response_type: 'code',
      scope: [
        'instagram_business_basic',
        'instagram_business_manage_messages',
        'instagram_business_manage_comments',
        'instagram_business_content_publish',
      ].join(','),
      state: params.state,
    });
    return `https://www.instagram.com/oauth/authorize?${query}`;
  }

  const query = buildQuery({
    client_id: params.appId,
    redirect_uri: params.redirectUri,
    response_type: 'code',
    override_default_response_type: 'true',
    config_id: params.configId,
    extras:
      params.channel === 'whatsapp'
        ? JSON.stringify({
            featureType: 'whatsapp_business_app_onboarding',
            sessionInfoVersion: '3',
          })
        : undefined,
    state: params.state,
  });
  return `https://www.facebook.com/${version}/dialog/oauth?${query}`;
}
