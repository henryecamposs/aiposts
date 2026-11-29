// Fecha y hora: 2026-11-29 07:52:45-04:00
// Suite de Pruebas Unitarias @aiposts/core v2.1 (Motor de Grafos ManyChat, Adaptador Multi-Red, API Array Tipada, Carrito, IA con Memoria, CRM Analítico y Seguridad)

import { describe, expect, it } from 'vitest';
import {
  adaptCatalogForChannel,
  autoLayoutFlowNodes,
  BaileysRateGuard,
  baileysConsentSchema,
  BOT_TEMPLATES,
  buildMetaOAuthUrl,
  buildOrderedTypedOutputs,
  canPerform,
  computeCrmAnalytics,
  computeMetaSignature256,
  createInitialBotSession,
  createPostSchema,
  executeBotTurn,
  INITIAL_CONTACTS,
  INITIAL_FLOWS,
  INITIAL_PRODUCTS,
  MockDataProvider,
  normalizeCatalogCards,
  runFlowSimulation,
  storeProductsToRawArray,
  useAppStore,
  verifyMetaSignature256,
  whatsappByoSchema,
} from './index.js';

describe('@aiposts/core — Contratos, Seguridad, Bots Engine v2.1, Tienda y CRM', () => {
  it('inicia siempre en modo dark-smoke por defecto', () => {
    expect(useAppStore.getState().theme).toBe('dark-smoke');
  });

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

  it('ejecuta el Bot de Sucursales Pre-guardadas con user_input + condición Sí/No y devuelve dirección y stock de sede', () => {
    const branchFlow = BOT_TEMPLATES[0].createFlow('ws-aipos');
    const session = createInitialBotSession({
      workspaceId: 'ws-aipos',
      botId: branchFlow.id,
      channel: 'whatsapp',
    });

    // Turno 1: Cliente pregunta por dirección -> el bot muestra las sucursales pre-guardadas y espera respuesta
    const turn1 = executeBotTurn({
      flow: branchFlow,
      session,
      incomingText: 'Hola, ¿cuál es la dirección de la tienda?',
    });
    expect(turn1.messages.length).toBe(1);
    expect(turn1.messages[0].text).toContain('Sede Caracas — Chacao');
    expect(turn1.session.waitingNodeId).toBe('n-ask-branch');

    // Turno 2: Cliente responde "Valencia" -> guarda variable, evalúa condición Sí y devuelve datos de Sede Valencia
    const turn2 = executeBotTurn({
      flow: branchFlow,
      session: turn1.session,
      incomingText: 'Sede Valencia',
    });
    expect(turn2.session.variables['sucursal_elegida']).toContain('Valencia');
    expect(turn2.messages[0].text).toContain('Av. Bolívar Norte');
  });

  it('mapea respuestas API a variable array en orden tipado (image/text/number/rating) y las adapta por red social (Instagram vs WhatsApp)', () => {
    const rawArray = storeProductsToRawArray(INITIAL_PRODUCTS);
    const typedOutputs = buildOrderedTypedOutputs(rawArray, [
      { id: '1', order: 1, jsonPath: 'imageUrl', label: 'Imagen', fieldType: 'image' },
      { id: '2', order: 2, jsonPath: 'name', label: 'Nombre', fieldType: 'text' },
      { id: '3', order: 3, jsonPath: 'priceUsd', label: 'Precio', fieldType: 'number' },
      { id: '4', order: 4, jsonPath: 'rating', label: 'Valoración', fieldType: 'rating' },
    ]);

    expect(typedOutputs[0].type).toBe('image');
    expect(typedOutputs[1].type).toBe('text');
    expect(typedOutputs[2].type).toBe('number');
    expect(typedOutputs[2].value).toContain('$');
    expect(typedOutputs[3].type).toBe('rating');
    expect(typedOutputs[3].value).toContain('★');

    const cards = normalizeCatalogCards({ rawItems: rawArray });
    const igPayload = adaptCatalogForChannel({ channel: 'instagram', cards, orderedTypedOutputs: typedOutputs });
    const waPayload = adaptCatalogForChannel({ channel: 'whatsapp', cards, orderedTypedOutputs: typedOutputs });

    expect(igPayload.presentationKind).toBe('instagram_generic_carousel');
    expect(waPayload.presentationKind).toBe('whatsapp_interactive_list');
    expect(waPayload.cards[0].title).toContain('#1');
  });

  it('conecta una Tarjeta de Producto (con sucursal.stock, valoración y posición) al Bot de Compras y crea un Pedido de Carrito', () => {
    const productFlow = INITIAL_FLOWS.find((f) => f.id === 'flow-producto-card')!;
    const purchaseFlow = INITIAL_FLOWS.find((f) => f.id === 'flow-bot-compras')!;

    const session = createInitialBotSession({
      workspaceId: 'ws-aipos',
      botId: productFlow.id,
      channel: 'instagram',
    });

    // 1. Cliente pregunta por producto -> recibe tarjeta con variables {{producto.*}}
    const turn1 = executeBotTurn({
      flow: productFlow,
      allFlows: INITIAL_FLOWS,
      session,
      incomingText: 'Quiero info de la licencia AIPOS',
    });
    expect(turn1.messages[0].cards?.length).toBe(1);
    expect(turn1.messages[0].cards?.[0].branchStockLabel).toContain('disponibles');

    // 2. Cliente pulsa botón Comprar -> agrega al carrito, salta a flow-bot-compras y confirma pedido
    const turn2 = executeBotTurn({
      flow: productFlow,
      allFlows: [productFlow, purchaseFlow],
      session: turn1.session,
      incomingText: 'Comprar ahora',
      actionButtonPayload: {
        actionType: 'buy_now',
        productId: 'prod-pos-pro',
        targetBotId: 'flow-bot-compras',
      },
    });

    expect(turn2.activeFlow.id).toBe('flow-bot-compras');
    expect(turn2.session.cart.length).toBe(1);
    expect(turn2.createdOrder?.orderCode).toContain('ORD-2026-');
    expect(turn2.createdOrder?.totalUsd).toBe(49);
  });

  it('conserva la memoria de conversación multi-turno y el System Instruction Prompt en nodos ai_reply', () => {
    const aiFlow = BOT_TEMPLATES[6].createFlow('ws-aipos');
    const session = createInitialBotSession({
      workspaceId: 'ws-aipos',
      botId: aiFlow.id,
      channel: 'instagram',
    });

    const turn1 = executeBotTurn({
      flow: aiFlow,
      session,
      incomingText: 'Hola, acabo de seguirlos, ¿tienen impresoras térmicas?',
      triggerOverride: 'new_follower',
    });
    expect(turn1.session.conversationHistory.length).toBe(2);

    const turn2 = executeBotTurn({
      flow: aiFlow,
      session: turn1.session,
      incomingText: '¿Y cuánto cuesta el envío?',
      triggerOverride: 'new_follower',
    });
    expect(turn2.session.conversationHistory.length).toBe(4);
    expect(turn2.messages[0].text).toContain('Memoria activa');
  });

  it('calcula estadísticas analíticas del CRM y permite catalogar, bloquear, observar y registrar compras', async () => {
    const analytics = computeCrmAnalytics(INITIAL_CONTACTS);
    expect(analytics.totalContacts).toBeGreaterThanOrEqual(6);
    expect(analytics.purchasedContactsCount).toBeGreaterThanOrEqual(3);
    expect(analytics.totalRevenueUsd).toBeGreaterThan(0);
    expect(analytics.topPurchasedProducts.length).toBeGreaterThan(0);

    const provider = new MockDataProvider();
    const updated = await provider.updateContactCrm('ct-3', {
      crmCategories: ['difficult', 'order_in_transit'],
      isBlocked: true,
      blockedReason: 'Prueba de bloqueo CRM',
      observationText: 'Observación de auditoría QA',
      authorName: 'Henry Campos',
    });

    expect(updated.isBlocked).toBe(true);
    expect(updated.crmCategories).toContain('blocked');
    expect(updated.crmCategories).toContain('order_in_transit');
    expect(updated.observations?.[0].text).toBe('Observación de auditoría QA');

    const organized = autoLayoutFlowNodes(INITIAL_FLOWS[0].nodes, INITIAL_FLOWS[0].edges);
    expect(organized.length).toBe(INITIAL_FLOWS[0].nodes.length);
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
  });
});
