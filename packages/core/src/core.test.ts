// Fecha y hora: 2026-11-28 08:40:30-04:00
// Pruebas unitarias del núcleo @aiposts/core (Zod, RBAC, Simulador de Flujos y MockDataProvider)

import { describe, expect, it } from 'vitest';
import {
  BaileysRateGuard,
  baileysConsentSchema,
  buildMetaOAuthUrl,
  canPerform,
  computeMetaSignature256,
  createPostSchema,
  INITIAL_FLOWS,
  MockDataProvider,
  runFlowSimulation,
  verifyMetaSignature256,
  whatsappByoSchema,
} from './index.js';

describe('@aiposts/core — Contratos, Seguridad y Servicios', () => {
  it('valida roles RBAC correctamente por workspace', () => {
    expect(canPerform('owner', 'workspace:manage')).toBe(true);
    expect(canPerform('agent', 'inbox:reply')).toBe(true);
    expect(canPerform('agent', 'workspace:manage')).toBe(false);
    expect(canPerform('editor', 'content:create')).toBe(true);
    expect(canPerform('editor', 'channels:connect')).toBe(false);
  });

  it('valida formularios de publicación con Zod', () => {
    const valid = createPostSchema.safeParse({
      title: 'Oferta de fin de semana',
      caption: 'Comenta INFO para recibir nuestro catálogo al instante.',
      kind: 'video',
      format: '9:16',
      channels: ['instagram', 'facebook'],
      priorityTier: 'immediate_5m',
    });
    expect(valid.success).toBe(true);

    const invalid = createPostSchema.safeParse({
      title: 'Hi',
      caption: 'No',
      kind: 'post',
      format: '1:1',
      channels: [],
      priorityTier: 'urgent_1m',
    });
    expect(invalid.success).toBe(false);
  });

  it('ejecuta el simulador de respuestas automáticas al detectar palabra clave', () => {
    const flow = INITIAL_FLOWS[0];
    const replies = runFlowSimulation(flow, 'Hola, precio por favor');
    expect(replies.length).toBeGreaterThanOrEqual(2);
    expect(replies[0].sender).toBe('bot');
    expect(replies[0].quickReplies).toContain('Ver Planes');
  });

  it('permite encolar, aprobar, publicar y clonar en MockDataProvider', async () => {
    const provider = new MockDataProvider();
    const created = await provider.enqueuePost({
      workspaceId: 'ws-aipos',
      bucket: 'urgent',
      priorityTier: 'urgent_1m',
      title: 'Publicación de prueba',
      caption: 'Mensaje de prueba listo para redes.',
      hashtags: ['#prueba'],
      kind: 'post',
      format: '1:1',
      mediaGradient: 'from-violet-600 to-lime-400',
      mediaPreviewLabel: 'Imagen 1:1',
      channels: ['instagram'],
      status: 'pending_review',
      scheduledLabel: 'En 1 min',
    });
    expect(created.id).toBeTruthy();

    const approved = await provider.approveQueueItem(created.id);
    expect(approved.status).toBe('ready');

    const published = await provider.publishQueueItemNow(created.id);
    expect(published.bucket).toBe('history');
    expect(published.status).toBe('published');

    const cloned = await provider.cloneQueueItem(created.id);
    expect(cloned.bucket).toBe('immediate');
    expect(cloned.id).not.toBe(created.id);
  });

  it('verifica firma criptográfica HMAC-SHA256 de Webhooks Meta y rechaza firmas alteradas', async () => {
    const raw = JSON.stringify({ object: 'whatsapp_business_account', entry: [{ id: '12345' }] });
    const secret = 'dpana_meta_test_secret_2026';
    const validSig = await computeMetaSignature256(raw, secret);

    expect(validSig.startsWith('sha256=')).toBe(true);
    expect(await verifyMetaSignature256(raw, validSig, secret)).toBe(true);
    expect(await verifyMetaSignature256(raw, 'sha256=deadbeef', secret)).toBe(false);
    expect(await verifyMetaSignature256(`${raw} `, validSig, secret)).toBe(false);
  });

  it('exige consentimiento de alto riesgo para Baileys QR y aplica guardrails anti-bloqueo', async () => {
    const provider = new MockDataProvider();
    await expect(provider.startBaileysQrSession('ws-aipos', false)).rejects.toThrow();

    const qrSession = await provider.startBaileysQrSession('ws-aipos', true);
    expect(qrSession.status).toBe('qr_ready');
    expect(qrSession.antiBanPolicy.maxMessagesPerMinute).toBeLessThanOrEqual(15);

    const badConsent = baileysConsentSchema.safeParse({
      accountName: 'WhatsApp Tienda',
      phoneDisplay: '+58 412 5551234',
      riskConsentAccepted: false,
    });
    expect(badConsent.success).toBe(false);

    const guard = new BaileysRateGuard(2);
    expect(guard.canSend('ws-aipos', 1000).allowed).toBe(true);
    guard.recordSend('ws-aipos', 1000);
    guard.recordSend('ws-aipos', 2000);
    expect(guard.canSend('ws-aipos', 3000).allowed).toBe(false);
    expect(guard.canSend('ws-aipos', 65_000).allowed).toBe(true);
  });

  it('permite seleccionar proveedores por canal, construir OAuth 1-Clic y generar Enlace Mágico', async () => {
    const provider = new MockDataProvider();

    const byoCheck = whatsappByoSchema.safeParse({
      accountName: 'WhatsApp Empresa',
      phoneDisplay: '+58 414 1234567',
      phoneNumberId: '104829104821',
      wabaId: '991827364512',
      accessToken: 'EAAGm0PX4ZCpsBA_valid_demo_token_long_enough',
    });
    expect(byoCheck.success).toBe(true);

    const connected = await provider.connectChannelWithProvider({
      workspaceId: 'ws-aipos',
      channel: 'whatsapp',
      provider: 'whatsapp_byo_api',
      accountName: 'WhatsApp Empresa',
      handle: '+58 414 1234567',
      externalAccountId: '104829104821',
    });
    expect(connected.connectionProvider).toBe('whatsapp_byo_api');
    expect(connected.riskLevel).toBe('safe');

    const link = await provider.createOnboardingLink(
      'ws-aipos',
      ['instagram', 'whatsapp'],
      'https://www.dpana.com.ve'
    );
    expect(link.magicUrl).toContain('https://www.dpana.com.ve/connect/');
    const resolved = await provider.getOnboardingLinkByToken(link.token);
    expect(resolved?.workspaceId).toBe('ws-aipos');

    const igUrl = buildMetaOAuthUrl({
      channel: 'instagram',
      appId: '29382565421396960',
      configId: '2526165657907428',
      redirectUri: 'https://www.dpana.com.ve/auth/meta/instagram/callback',
      state: 'ws-aipos',
    });
    expect(igUrl).toContain('facebook.com/v24.0/dialog/oauth');
    expect(igUrl).toContain('config_id=2526165657907428');

    const igDirectFallback = buildMetaOAuthUrl({
      channel: 'instagram',
      appId: '29382565421396960',
      redirectUri: 'https://www.dpana.com.ve/auth/meta/instagram/callback',
      state: 'ws-aipos',
    });
    expect(igDirectFallback).toContain('instagram.com/oauth/authorize');
    expect(igDirectFallback).toContain('force_authentication=0');
  });
});
