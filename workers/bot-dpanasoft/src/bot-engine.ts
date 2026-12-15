// Fecha y hora: 2026-12-07 19:26:00-04:00
// Motor conversacional de Kalixto (botDpanaSoft) con menú de 4 opciones, modo Kalixto (aipos-api) y D1

import { tryHandleAdminCommand } from './admin-reports';
import { generateChannelAiReply } from './ai-provider-bridge';
import { listDomainBotRoutes, resolveSystemOrigin } from './domain-router';
import { evaluateAndRunAutomationFlows, getChannelBotPolicy } from './flow-executor';
import { generateGroundedReply, type CatalogItemRow, type HistoryMsg } from './gemini';
import { generateKalixtoAiposReply } from './kalixto';
import {
  syncContactAndConversation,
  syncMessageRowToSupabase,
  type SupabaseBridgeConfig,
} from './supabase-sync';
import {
  markMessageAsRead,
  sendWhatsAppButtons,
  sendWhatsAppList,
  sendWhatsAppText,
} from './whatsapp-api';

export interface InboundMessage {
  waMessageId: string;
  fromWaId: string;
  contactName: string | null;
  msgType: string;
  text: string;
  interactiveId: string | null;
}

export async function processInboundWhatsAppMessage(
  db: D1Database,
  env: {
    BOT_NAME: string;
    WHATSAPP_PHONE_NUMBER_ID?: string;
    WHATSAPP_ACCESS_TOKEN?: string;
    GEMINI_API_KEY?: string;
    ADMIN_REPORT_PIN?: string;
    SALES_WHATSAPP_HUMAN: string;
    COMPANY_WEBSITE: string;
    AIPOS_API_URL: string;
    SUPABASE_URL?: string;
    SUPABASE_SECRET_KEY?: string;
    SUPABASE_PUBLISHABLE_KEY?: string;
    DEFAULT_WORKSPACE_ID?: string;
  },
  msg: InboundMessage
): Promise<void> {
  // 1. Idempotencia
  const existing = await db
    .prepare('SELECT id FROM messages WHERE wa_message_id = ?1')
    .bind(msg.waMessageId)
    .first<{ id: string }>();
  if (existing) return;

  // 2. Contacto y conversación en D1
  const contactId = await upsertContact(db, msg.fromWaId, msg.contactName);
  const conv = await getOrCreateConversation(db, contactId);

  // 3. Log mensaje entrante en D1
  const incomingBody = msg.interactiveId ? `[${msg.interactiveId}] ${msg.text}` : msg.text;
  await db
    .prepare(
      'INSERT INTO messages (id, conversation_id, wa_message_id, direction, msg_type, body) VALUES (?1, ?2, ?3, ?4, ?5, ?6)'
    )
    .bind(crypto.randomUUID(), conv.id, msg.waMessageId, 'inbound', msg.msgType, incomingBody)
    .run();

  await db
    .prepare("UPDATE conversations SET last_message_at = datetime('now'), last_inbound_at = datetime('now') WHERE id = ?1")
    .bind(conv.id)
    .run();

  // 3b. Resolver calificación de sistema / origen multi-dominio + Espejo en vivo hacia Supabase CRM
  const sbCfg: SupabaseBridgeConfig = {
    supabaseUrl: env.SUPABASE_URL,
    supabaseSecretKey: env.SUPABASE_SECRET_KEY,
    supabasePublishableKey: env.SUPABASE_PUBLISHABLE_KEY,
    workspaceId: env.DEFAULT_WORKSPACE_ID ?? '11111111-1111-4111-8111-111111111111',
  };
  const nowIso = new Date().toISOString();
  const domainRoutes = await listDomainBotRoutes(sbCfg);

  const initialSbState = await syncContactAndConversation(sbCfg, {
    waId: msg.fromWaId,
    name: msg.contactName,
    phone: `+${msg.fromWaId}`,
    lastPreview: msg.text || incomingBody,
    lastMessageAtIso: nowIso,
    lastInboundAtIso: nowIso,
    incrementUnread: true,
    kalixtoMode: conv.status === 'kalixto_active',
  });

  const resolvedOrigin = resolveSystemOrigin({
    routes: domainRoutes,
    existingSystem: initialSbState?.sourceSystem ?? conv.source_system,
    existingDomain: initialSbState?.sourceDomain ?? conv.source_domain,
    systemLocked: Boolean(initialSbState?.systemLocked),
    incomingText: msg.text,
  });

  // Persistir sistema detectado en D1 y Supabase si cambió o fue detectado por primera vez
  if (
    resolvedOrigin.systemKey !== 'unclassified' &&
    (resolvedOrigin.systemKey !== conv.source_system || resolvedOrigin.sourceDomain !== conv.source_domain)
  ) {
    await db
      .prepare('UPDATE conversations SET source_system = ?1, source_domain = ?2 WHERE id = ?3')
      .bind(resolvedOrigin.systemKey, resolvedOrigin.sourceDomain ?? null, conv.id)
      .run()
      .catch(() => null);
  }

  const sbState =
    initialSbState && resolvedOrigin.systemKey !== 'unclassified' && !initialSbState.systemLocked
      ? (await syncContactAndConversation(sbCfg, {
          waId: msg.fromWaId,
          name: msg.contactName,
          phone: `+${msg.fromWaId}`,
          lastPreview: msg.text || incomingBody,
          lastMessageAtIso: nowIso,
          lastInboundAtIso: nowIso,
          incrementUnread: false,
          kalixtoMode: conv.status === 'kalixto_active',
          sourceSystem: resolvedOrigin.systemKey,
          sourceDomain: resolvedOrigin.sourceDomain,
          sourceConfidence: resolvedOrigin.confidence,
          systemLocked: true,
        })) ?? initialSbState
      : initialSbState;

  if (sbState) {
    await syncMessageRowToSupabase(sbCfg, {
      conversationId: sbState.conversationId,
      senderType: 'contact',
      text: incomingBody,
      msgType: msg.msgType,
      externalMessageId: msg.waMessageId,
    });
  }

  const normalized = msg.text.trim().toLowerCase();
  const isMenuReset = /^(menu|menú|inicio|salir|volver)$/.test(normalized);

  // 4. Pausa por agente humano: respetar tanto bot_paused en AIPosts CRM (Supabase) como last_human_reply_at en D1
  if (sbState?.botPaused && !isMenuReset && !normalized.startsWith('#') && normalized !== '@commands') {
    return;
  }
  if (conv.last_human_reply_at && !isMenuReset && !normalized.startsWith('#') && normalized !== '@commands') {
    const diffMs = Date.now() - new Date(conv.last_human_reply_at + 'Z').getTime();
    if (diffMs >= 0 && diffMs < 30 * 60 * 1000) return;
  }

  const phoneId = env.WHATSAPP_PHONE_NUMBER_ID ?? '';
  const token = env.WHATSAPP_ACCESS_TOKEN ?? '';
  if (!phoneId || !token) return;

  await markMessageAsRead(phoneId, token, msg.waMessageId);

  // 5. Comandos administrativos (@commands, #informe-*, PIN)
  if (!msg.interactiveId) {
    const handledAdmin = await tryHandleAdminCommand(
      db,
      phoneId,
      token,
      env.ADMIN_REPORT_PIN,
      msg.fromWaId,
      msg.text
    );
    if (handledAdmin) return;
  }

  // 5b. Política de ejecución del canal WhatsApp (worker_only | aiposts_only | both) + Flujos AIPosts
  const waPolicy = await getChannelBotPolicy(sbCfg, 'whatsapp');
  const logAipostsReply = async (replyBody: string) => {
    await logOutbound(db, conv.id, 'text', replyBody);
    if (sbState) {
      await syncMessageRowToSupabase(sbCfg, {
        conversationId: sbState.conversationId,
        senderType: 'bot',
        text: replyBody,
        msgType: 'text',
      });
      await syncContactAndConversation(sbCfg, {
        waId: msg.fromWaId,
        name: msg.contactName,
        phone: `+${msg.fromWaId}`,
        lastPreview: replyBody,
        incrementUnread: false,
      });
    }
  };

  const isSpecializedDomainBot =
    !isMenuReset &&
    !msg.interactiveId &&
    resolvedOrigin.route !== null &&
    resolvedOrigin.systemKey !== 'unclassified' &&
    resolvedOrigin.systemKey !== 'dpanasoft';

  if (waPolicy.aipostsEnabled && !msg.interactiveId && !isMenuReset) {
    const flowRes = await evaluateAndRunAutomationFlows({
      sbCfg,
      channel: 'whatsapp',
      conversationId: sbState?.conversationId ?? conv.id,
      contactName: msg.contactName ?? 'cliente',
      incomingText: msg.text,
      eventKind: 'dm',
      preferredFlowId: isSpecializedDomainBot ? resolvedOrigin.route?.flowId : null,
      domainSystemPrompt: resolvedOrigin.route?.systemPrompt,
      ragFilterKeywords: resolvedOrigin.route?.ragFilterKeywords,
      sourceSystem: resolvedOrigin.systemKey,
      fallbackAiposUrl: env.AIPOS_API_URL,
      fallbackGeminiKey: env.GEMINI_API_KEY,
    });
    if (flowRes.matched && flowRes.replies.length > 0) {
      for (const replyText of flowRes.replies) {
        await sendWhatsAppText(phoneId, token, msg.fromWaId, replyText);
        await logAipostsReply(replyText);
      }
      return;
    }
  }

  // Si la conversación pertenece a un sistema especializado (ej. esmasbarato enviado desde enCatia, aipos, yaestaa, aiposts),
  // responder con el Bot IA + RAG filtrado de ese sistema automáticamente
  if (isSpecializedDomainBot && resolvedOrigin.route) {
    const domainReply = await generateChannelAiReply({
      sbCfg,
      channel: 'whatsapp',
      conversationId: sbState?.conversationId ?? conv.id,
      incomingText: msg.text,
      fallbackAiposUrl: env.AIPOS_API_URL,
      fallbackGeminiKey: env.GEMINI_API_KEY,
      domainSystemPrompt: resolvedOrigin.route.systemPrompt,
      ragFilterKeywords: resolvedOrigin.route.ragFilterKeywords,
      sourceSystem: resolvedOrigin.systemKey,
      ignoreAutoReplyFlag: true,
    });
    if (domainReply) {
      await sendWhatsAppText(phoneId, token, msg.fromWaId, domainReply);
      await logAipostsReply(domainReply);
      return;
    }
  }

  // Si el usuario cedió WhatsApp exclusivamente a AIPosts (desactivó el bot worker), no ejecutar el menú Kalixto
  if (waPolicy.executionMode === 'aiposts_only') {
    if (sbState) {
      const aiFallback = await generateChannelAiReply({
        sbCfg,
        channel: 'whatsapp',
        conversationId: sbState.conversationId,
        incomingText: msg.text,
        fallbackAiposUrl: env.AIPOS_API_URL,
        fallbackGeminiKey: env.GEMINI_API_KEY,
        domainSystemPrompt: resolvedOrigin.route?.systemPrompt,
        ragFilterKeywords: resolvedOrigin.route?.ragFilterKeywords,
        sourceSystem: resolvedOrigin.systemKey,
      });
      if (aiFallback) {
        await sendWhatsAppText(phoneId, token, msg.fromWaId, aiFallback);
        await logAipostsReply(aiFallback);
      }
    }
    return;
  }

  // 6. Catálogo desde D1
  const catalogRes = await db
    .prepare(
      'SELECT slug, name, category, tagline, description, price_label, app_url, demo_url FROM catalog_items WHERE is_active = 1 ORDER BY sort_order ASC'
    )
    .all<CatalogItemRow>();
  const catalog = catalogRes.results ?? [];

  const logOutboundAll = async (msgType: string, replyBody: string, kalixtoMode?: boolean, tag?: string) => {
    await logOutbound(db, conv.id, msgType, replyBody);
    if (sbState) {
      await syncMessageRowToSupabase(sbCfg, {
        conversationId: sbState.conversationId,
        senderType: 'bot',
        text: replyBody,
        msgType,
      });
      await syncContactAndConversation(sbCfg, {
        waId: msg.fromWaId,
        name: msg.contactName,
        phone: `+${msg.fromWaId}`,
        lastPreview: replyBody,
        incrementUnread: false,
        kalixtoMode,
        tagToAdd: tag,
      });
    }
  };

  const sendAndLogText = async (replyBody: string, kalixtoMode?: boolean, tag?: string) => {
    await sendWhatsAppText(phoneId, token, msg.fromWaId, replyBody);
    await logOutboundAll('text', replyBody, kalixtoMode, tag);
  };

  // 7. Si el usuario estaba en modo Kalixto y escribió "menu" (o tocó un botón del menú), salir de modo Kalixto
  if (isMenuReset || msg.interactiveId === 'MENU_MAIN') {
    await setConversationStatus(db, conv.id, 'bot_active');
  }

  const action = msg.interactiveId ?? (isMenuReset ? 'MENU_MAIN' : detectShortcut(normalized));

  // 8. Menú Principal (Lista interactiva con 4 opciones incluido Hablar con Kalixto)
  if (action === 'MENU_MAIN') {
    const greeting =
      `¡Hola${msg.contactName ? ` *${msg.contactName}*` : ''}! 👋 Soy *${env.BOT_NAME}*, el asistente de *dPana Soft, C.A.* (${env.COMPANY_WEBSITE}).\n\n` +
      'Automatizamos tu negocio en Venezuela con POS fiscal SENIAT, fidelización QR e Inteligencia Artificial.\n\n' +
      'Toca *Ver Opciones* para elegir qué deseas hacer:';
    await sendWhatsAppList(
      phoneId,
      token,
      msg.fromWaId,
      `${env.BOT_NAME} — dPana Soft`,
      greeting,
      'Ver Opciones',
      'Menú Principal',
      [
        {
          id: 'MENU_APPS',
          title: '⭐ Apps Estrella',
          description: 'AIPOS, AIPOS Express, EsMasBarato, qPones, YaEstaa',
        },
        {
          id: 'MODE_KALIXTO',
          title: '🤖 Hablar con Kalixto',
          description: 'Agente IA exclusivo de nuestros 5 proyectos estrella',
        },
        {
          id: 'MENU_SERVICES',
          title: '💼 Servicios y Web',
          description: 'Desarrollo web, apps móviles, R4, IA y tarifas',
        },
        {
          id: 'TALK_HUMAN',
          title: '👨‍💻 Hablar con Asesor',
          description: `Atención directa con ventas (${env.SALES_WHATSAPP_HUMAN})`,
        },
      ]
    );
    await logOutboundAll('interactive_list', greeting, false);
    return;
  }

  // 9. Activar modo conversación con Kalixto (segundo proveedor: aipos-api)
  if (action === 'MODE_KALIXTO') {
    await setConversationStatus(db, conv.id, 'kalixto_active');
    const kalixtoWelcome =
      `🤖 *¡Hola! Soy Kalixto*, el agente de IA de *dPana Soft*.\n\n` +
      `Estoy conectado a nuestro motor inteligente para responder tus dudas exclusivamente sobre nuestras *5 aplicaciones estrella*:\n` +
      `• *AIPOS Suite* y *AIPOS Express*\n` +
      `• *EsMasBarato.com*\n` +
      `• *qPones*\n` +
      `• *YaEstaa.com*\n\n` +
      `✍️ *Escríbeme tu pregunta ahora.*\n` +
      `💡 _Para volver al menú principal en cualquier momento, escribe la palabra_ *menu*.`;
    await sendAndLogText(kalixtoWelcome, true, 'Kalixto IA');
    return;
  }

  // 10. Si la conversación está en modo Kalixto y no es un botón de otro menú, responder con aipos-api
  if (conv.status === 'kalixto_active' && !msg.interactiveId) {
    const flagship = catalog.filter((c) => c.category === 'flagship');
    const historyRes = await db
      .prepare(
        'SELECT direction, body FROM messages WHERE conversation_id = ?1 ORDER BY created_at DESC LIMIT 6'
      )
      .bind(conv.id)
      .all<HistoryMsg>();
    const history = (historyRes.results ?? []).reverse();

    const kalixtoReply = await generateKalixtoAiposReply(
      env.AIPOS_API_URL,
      msg.text,
      flagship,
      history,
      env.SALES_WHATSAPP_HUMAN
    );

    const finalReply =
      (kalixtoReply ??
        `🤖 Soy *Kalixto*. Solo puedo asesorarte sobre nuestras 5 apps estrella: *AIPOS Suite*, *AIPOS Express*, *EsMasBarato.com*, *qPones* y *YaEstaa.com*.`) +
      `\n\n_Escribe *menu* en cualquier momento para volver al menú principal._`;

    await sendAndLogText(finalReply, true);
    return;
  }

  // Si tocó algún botón de menú mientras estaba en Kalixto, regresar estado a bot_active
  if (conv.status === 'kalixto_active' && msg.interactiveId) {
    await setConversationStatus(db, conv.id, 'bot_active');
  }

  if (action === 'MENU_APPS') {
    const flagship = catalog.filter((c) => c.category === 'flagship');
    await sendWhatsAppList(
      phoneId,
      token,
      msg.fromWaId,
      'Nuestras 5 Aplicaciones Estrella',
      'Selecciona una plataforma para ver sus beneficios, precios reales y enlace de demo en vivo:',
      'Ver Apps',
      'Apps Estrella dPanaSoft',
      flagship.map((app) => ({
        id: `APP_${app.slug}`,
        title: app.name,
        description: app.tagline,
      }))
    );
    await logOutboundAll('interactive_list', 'Lista de 5 Apps Estrella enviada', false);
    return;
  }

  if (action === 'MENU_SERVICES') {
    const services = catalog.filter((c) => c.category === 'service');
    const lines = services
      .map((s) => `• *${s.name}* — _${s.price_label}_\n  ${s.tagline}\n  🔗 ${s.app_url}`)
      .join('\n\n');
    const body =
      `💼 *Servicios a Medida — dPana Soft*\n\n${lines}\n\n` +
      `¿Quieres cotizar alguno? Escríbeme tu idea o toca *Hablar con Asesor*.`;
    await sendWhatsAppButtons(phoneId, token, msg.fromWaId, body.slice(0, 1020), [
      { id: 'MENU_APPS', title: '⭐ Ver Apps Estrella' },
      { id: 'MODE_KALIXTO', title: '🤖 Hablar con Kalixto' },
      { id: 'TALK_HUMAN', title: '👨‍💻 Cotizar Proyecto' },
    ]);
    await logOutboundAll('interactive', body, false, 'Servicios Web');
    return;
  }

  if (action === 'TALK_HUMAN') {
    await createLead(db, contactId, 'Asesoría Comercial General', msg.text);
    const body =
      `✅ *¡Solicitud registrada!*\n\n` +
      `Un especialista de *dPana Soft* te atenderá en breve por este mismo chat o directamente al WhatsApp de ventas: ${env.SALES_WHATSAPP_HUMAN}\n\n` +
      `Mientras tanto, puedes escribir *"menu"* si deseas volver a ver nuestras aplicaciones.`;
    await sendAndLogText(body, false, 'Quiere Asesor');
    return;
  }

  if (action && action.startsWith('APP_')) {
    const slug = action.replace('APP_', '');
    const app = catalog.find((c) => c.slug === slug);
    if (app) {
      await createLead(db, contactId, app.name, `Consultó ficha de ${app.name}`);
      const body =
        `🚀 *${app.name}*\n` +
        `_${app.tagline}_\n\n` +
        `${app.description}\n\n` +
        `💰 *Precio:* ${app.price_label}\n` +
        `🌐 *Web:* ${app.app_url}\n` +
        `🎮 *Demo en vivo:* ${app.demo_url}`;
      await sendWhatsAppButtons(phoneId, token, msg.fromWaId, body.slice(0, 1020), [
        { id: 'MODE_KALIXTO', title: '🤖 Preguntar Kalixto' },
        { id: 'TALK_HUMAN', title: '💬 Quiero Demo/Compra' },
        { id: 'MENU_MAIN', title: '🏠 Menú Principal' },
      ]);
      await logOutboundAll('interactive', body, false, app.name);
      return;
    }
  }

  // 11. Respuesta general con IA Dual configurada del Workspace (aipos-api / Gemini / OpenAI + System Prompt WhatsApp) o Gemini fallback
  const historyRes = await db
    .prepare(
      'SELECT direction, body FROM messages WHERE conversation_id = ?1 ORDER BY created_at DESC LIMIT 6'
    )
    .bind(conv.id)
    .all<HistoryMsg>();
  const history = (historyRes.results ?? []).reverse();

  let aiReply: string | null = null;
  if (sbState) {
    aiReply = await generateChannelAiReply({
      sbCfg,
      channel: 'whatsapp',
      conversationId: sbState.conversationId,
      incomingText: msg.text,
      fallbackAiposUrl: env.AIPOS_API_URL,
      fallbackGeminiKey: env.GEMINI_API_KEY,
    });
  }
  if (!aiReply) {
    aiReply = await generateGroundedReply(
      env.GEMINI_API_KEY ?? '',
      msg.text,
      catalog,
      history,
      env.SALES_WHATSAPP_HUMAN
    );
  }

  if (aiReply) {
    await sendWhatsAppButtons(
      phoneId,
      token,
      msg.fromWaId,
      aiReply.slice(0, 1020),
      [
        { id: 'MENU_APPS', title: '⭐ Apps Estrella' },
        { id: 'MODE_KALIXTO', title: '🤖 Hablar con Kalixto' },
        { id: 'TALK_HUMAN', title: '👨‍💻 Hablar con Asesor' },
      ],
      'Escribe "menu" para ver todas las opciones'
    );
    await logOutboundAll('text', aiReply, false);
    return;
  }

  const fallback =
    `Soy *${env.BOT_NAME}* de *dPana Soft* (${env.COMPANY_WEBSITE}).\n` +
    `Nuestras 5 apps estrella son: *AIPOS Suite*, *AIPOS Express*, *EsMasBarato.com*, *qPones* y *YaEstaa.com*.`;
  await sendWhatsAppButtons(phoneId, token, msg.fromWaId, fallback, [
    { id: 'MENU_APPS', title: '⭐ Ver Apps Estrella' },
    { id: 'MODE_KALIXTO', title: '🤖 Hablar con Kalixto' },
    { id: 'TALK_HUMAN', title: '👨‍💻 Hablar con Asesor' },
  ]);
  await logOutboundAll('interactive', fallback, false);
}

function detectShortcut(text: string): string | null {
  if (!text) return 'MENU_MAIN';
  if (/^(hola|buenas|buenos dias|buenas tardes|buenas noches|menu|menú|inicio|hi|hello|start)/.test(text)) {
    return 'MENU_MAIN';
  }
  if (/(kalixto|hablar con kalixto)/.test(text)) return 'MODE_KALIXTO';
  if (/(asesor|humano|vendedor|cotizar|comprar|soporte|llamar)/.test(text)) return 'TALK_HUMAN';
  if (/(aipos express|express)/.test(text)) return 'APP_aipos-express';
  if (/(aipos|pos|seniat|fiscal|inventario|factur)/.test(text)) return 'APP_aipos';
  if (/(qpon|cupon|sello)/.test(text)) return 'APP_qpones';
  if (/(esmasbarato|barato|cashea)/.test(text)) return 'APP_esmasbarato';
  if (/(yaestaa|remate|sportbar|hipic)/.test(text)) return 'APP_yaestaa';
  if (/(servicio|pagina web|landing|precio|tarifa)/.test(text)) return 'MENU_SERVICES';
  return null;
}

async function upsertContact(db: D1Database, waId: string, name: string | null): Promise<string> {
  const existing = await db
    .prepare('SELECT id FROM contacts WHERE wa_id = ?1')
    .bind(waId)
    .first<{ id: string }>();
  if (existing) {
    if (name) {
      await db
        .prepare("UPDATE contacts SET name = ?1, updated_at = datetime('now') WHERE id = ?2")
        .bind(name, existing.id)
        .run();
    }
    return existing.id;
  }
  const id = crypto.randomUUID();
  await db
    .prepare('INSERT INTO contacts (id, wa_id, name, phone) VALUES (?1, ?2, ?3, ?4)')
    .bind(id, waId, name, `+${waId}`)
    .run();
  return id;
}

async function getOrCreateConversation(
  db: D1Database,
  contactId: string
): Promise<{
  id: string;
  status: string;
  last_human_reply_at: string | null;
  source_system: string | null;
  source_domain: string | null;
  last_inbound_at: string | null;
}> {
  const existing = await db
    .prepare(
      'SELECT id, status, last_human_reply_at, source_system, source_domain, last_inbound_at FROM conversations WHERE contact_id = ?1'
    )
    .bind(contactId)
    .first<{
      id: string;
      status: string;
      last_human_reply_at: string | null;
      source_system: string | null;
      source_domain: string | null;
      last_inbound_at: string | null;
    }>();
  if (existing) return existing;

  const id = crypto.randomUUID();
  await db
    .prepare("INSERT INTO conversations (id, contact_id, status, source_system) VALUES (?1, ?2, 'bot_active', 'unclassified')")
    .bind(id, contactId)
    .run();
  return {
    id,
    status: 'bot_active',
    last_human_reply_at: null,
    source_system: 'unclassified',
    source_domain: null,
    last_inbound_at: null,
  };
}

async function setConversationStatus(
  db: D1Database,
  conversationId: string,
  status: 'bot_active' | 'kalixto_active'
): Promise<void> {
  await db
    .prepare('UPDATE conversations SET status = ?1 WHERE id = ?2')
    .bind(status, conversationId)
    .run();
}

async function createLead(
  db: D1Database,
  contactId: string,
  interestApp: string,
  notes: string
): Promise<void> {
  await db
    .prepare('INSERT INTO leads (id, contact_id, interest_app, notes) VALUES (?1, ?2, ?3, ?4)')
    .bind(crypto.randomUUID(), contactId, interestApp, notes.slice(0, 500))
    .run();
}

async function logOutbound(
  db: D1Database,
  conversationId: string,
  msgType: string,
  body: string
): Promise<void> {
  await db
    .prepare(
      'INSERT INTO messages (id, conversation_id, direction, msg_type, body) VALUES (?1, ?2, ?3, ?4, ?5)'
    )
    .bind(crypto.randomUUID(), conversationId, 'outbound', msgType, body.slice(0, 4000))
    .run();
}
