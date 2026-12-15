// Fecha y hora: 2026-12-08 14:32:00-04:00
// Cloudflare Worker principal para Kalixto (botDpanaSoft): WhatsApp Cloud API + D1 + Puente Bidireccional Supabase CRM

import { generateChannelAiReply, upsertWorkspaceAiSettings, type AiProviderMode } from './ai-provider-bridge';
import {
  deleteDomainBotRoute,
  extractHostname,
  listDomainBotRoutes,
  resolveSystemOrigin,
  updateConversationSystemInSupabase,
  upsertDomainBotRoute,
  type DomainBadgeTone,
} from './domain-router';
import {
  evaluateAndRunAutomationFlows,
  getChannelBotPolicy,
  listChannelBotPolicies,
  upsertChannelBotPolicy,
  type ChannelBotExecutionMode,
  type SocialChannelType,
} from './flow-executor';
import { processInboundWhatsAppMessage } from './bot-engine';
import { publishPhotoToInstagram } from './instagram-publish';
import {
  fetchPageAccessToken,
  sendInstagramCommentReply,
  sendMetaSocialMessage,
  syncInstagramComments,
  syncPageMessageRequests,
  syncPageSocialInbox,
} from './meta-social-messaging';
import {
  discoverFacebookPages,
  replyToSocialPostComment,
  syncWorkspaceSocialPosts,
} from './social-posts-sync';
import {
  mergeDuplicateInstagramConversations,
  resolveAuthorizedConversation,
  resolveWorkspaceChannelForPublish,
  syncContactAndConversation,
  syncMessageRowToSupabase,
  syncMessagesBatchToSupabase,
  verifySupabaseUserJwt,
  type SupabaseBridgeConfig,
} from './supabase-sync';
import { sendWhatsAppMedia, sendWhatsAppTemplate, sendWhatsAppText, verifyMetaSignature } from './whatsapp-api';

export interface Env {
  DB: D1Database;
  BOT_NAME: string;
  COMPANY_NAME: string;
  COMPANY_WEBSITE: string;
  SALES_WHATSAPP_HUMAN: string;
  BOT_WHATSAPP_NUMBER: string;
  AIPOS_API_URL: string;
  SUPABASE_URL?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
  SUPABASE_SECRET_KEY?: string;
  DEFAULT_WORKSPACE_ID?: string;
  META_WEBHOOK_VERIFY_TOKEN?: string;
  META_APP_SECRET?: string;
  META_AIPOSTS_APP_SECRET?: string;
  WHATSAPP_ACCESS_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
  META_IG_PUBLISH_TOKEN?: string;
  META_IG_USER_ID?: string;
  META_PAGE_ID?: string;
  GEMINI_API_KEY?: string;
  ADMIN_API_KEY?: string;
  OUTBOUND_API_KEY?: string;
  ADMIN_REPORT_PIN?: string;
}

interface MetaWebhookPayload {
  object?: string;
  entry?: Array<{
    id?: string;
    messaging?: Array<{
      sender?: { id?: string };
      recipient?: { id?: string };
      timestamp?: number;
      message?: {
        mid?: string;
        text?: string;
        is_echo?: boolean;
      };
    }>;
    changes?: Array<{
      field?: string;
      value?: {
        metadata?: { phone_number_id?: string };
        contacts?: Array<{ wa_id?: string; profile?: { name?: string } }>;
        messages?: Array<{
          id?: string;
          from?: string;
          type?: string;
          text?: { body?: string };
          interactive?: {
            type?: string;
            button_reply?: { id?: string; title?: string };
            list_reply?: { id?: string; title?: string };
          };
          button?: { text?: string; payload?: string };
        }>;
      };
    }>;
  }>;
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-admin-pin',
};

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS },
  });
}

function getSbConfig(env: Env): SupabaseBridgeConfig {
  return {
    supabaseUrl: env.SUPABASE_URL,
    supabaseSecretKey: env.SUPABASE_SECRET_KEY,
    supabasePublishableKey: env.SUPABASE_PUBLISHABLE_KEY,
    workspaceId: env.DEFAULT_WORKSPACE_ID ?? '11111111-1111-4111-8111-111111111111',
  };
}

function isAuthorizedAdmin(req: Request, env: Env): boolean {
  if (!env.ADMIN_API_KEY) return false;
  return (req.headers.get('Authorization') ?? '') === `Bearer ${env.ADMIN_API_KEY}`;
}

function isAuthorizedOutbound(req: Request, env: Env): boolean {
  const auth = req.headers.get('Authorization') ?? '';
  if (env.OUTBOUND_API_KEY && auth === `Bearer ${env.OUTBOUND_API_KEY}`) return true;
  if (env.ADMIN_API_KEY && auth === `Bearer ${env.ADMIN_API_KEY}`) return true;
  return false;
}

function normalizeWaPhone(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 11) return `58${digits.slice(1)}`;
  if (digits.length === 10 && /^(412|414|416|424|426)/.test(digits)) return `58${digits}`;
  return digits;
}

function getCaracasDayStartUtcIso(): string {
  // Inicio del día actual en America/Caracas (UTC-4) convertido a formato SQLite YYYY-MM-DD HH:MM:SS en UTC
  const nowCaracasMs = Date.now() - 4 * 60 * 60 * 1000;
  const d = new Date(nowCaracasMs);
  const startCaracasUtcMs = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 4, 0, 0);
  return new Date(startCaracasUtcMs).toISOString().replace('T', ' ').slice(0, 19);
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);

    // 1. Healthcheck
    if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '/health')) {
      const counts = await env.DB.prepare(
        'SELECT (SELECT COUNT(*) FROM catalog_items WHERE is_active = 1) AS catalog_count, (SELECT COUNT(*) FROM contacts) AS contacts_count, (SELECT COUNT(*) FROM leads) AS leads_count'
      ).first<{ catalog_count: number; contacts_count: number; leads_count: number }>();

      return jsonResponse({
        ok: true,
        bot_name: env.BOT_NAME,
        service: 'botDpanaSoft',
        company: env.COMPANY_NAME,
        bot_number: env.BOT_WHATSAPP_NUMBER,
        sales_number: env.SALES_WHATSAPP_HUMAN,
        whatsapp_configured: Boolean(env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID),
        supabase_bridge_configured: Boolean(env.SUPABASE_URL && env.SUPABASE_SECRET_KEY),
        gemini_configured: Boolean(env.GEMINI_API_KEY),
        kalixto_ai_provider: 'aipos-api',
        admin_pin_configured: Boolean(env.ADMIN_REPORT_PIN),
        d1_stats: counts ?? { catalog_count: 0, contacts_count: 0, leads_count: 0 },
      });
    }

    // 2. Catálogo público desde D1
    if (request.method === 'GET' && url.pathname === '/api/catalog') {
      const res = await env.DB.prepare(
        'SELECT slug, name, category, tagline, description, price_label, app_url, demo_url FROM catalog_items WHERE is_active = 1 ORDER BY sort_order ASC'
      ).all();
      return jsonResponse({ items: res.results ?? [] });
    }

    // 3. Leads protegidos
    if (request.method === 'GET' && url.pathname === '/api/leads') {
      if (!isAuthorizedAdmin(request, env)) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
      }
      const res = await env.DB.prepare(
        'SELECT l.id, l.interest_app, l.notes, l.status, l.created_at, c.name, c.phone, c.wa_id FROM leads l JOIN contacts c ON l.contact_id = c.id ORDER BY l.created_at DESC LIMIT 100'
      ).all();
      return jsonResponse({ leads: res.results ?? [] });
    }

    // 4. CRM AIPosts -> Enviar mensaje real a WhatsApp + guardar en Supabase y D1
    if (request.method === 'POST' && url.pathname === '/api/crm/send-message') {
      const sbCfg = getSbConfig(env);
      const authUser = await verifySupabaseUserJwt(sbCfg, request.headers.get('Authorization'));
      if (!authUser) return jsonResponse({ error: 'Sesión inválida o expirada' }, 401);

      let body: {
        conversationId?: string;
        text?: string;
        senderType?: 'agent' | 'bot';
        msgType?: 'text' | 'image' | 'audio' | 'document' | 'link';
        mediaUrl?: string;
        attachmentName?: string;
        attachmentMime?: string;
        replyMode?: 'dm' | 'comment';
        targetCommentId?: string;
        mentionUsername?: string;
      };
      try {
        body = (await request.json()) as typeof body;
      } catch {
        return jsonResponse({ error: 'JSON inválido' }, 400);
      }

      const conversationId = String(body.conversationId ?? '').trim();
      const rawText = String(body.text ?? '').trim();
      const mediaUrl = body.mediaUrl ? String(body.mediaUrl).trim() : undefined;
      const msgType = body.msgType ?? 'text';
      const attachmentName = body.attachmentName ? String(body.attachmentName).trim() : undefined;
      const attachmentMime = body.attachmentMime ? String(body.attachmentMime).trim() : undefined;
      const replyMode = body.replyMode;
      const targetCommentId = body.targetCommentId ? String(body.targetCommentId).trim() : undefined;
      const mentionUsername = body.mentionUsername
        ? String(body.mentionUsername).replace(/^@/, '').trim()
        : undefined;
      const senderType = body.senderType === 'bot' ? 'bot' : 'agent';
      const text = rawText || attachmentName || (mediaUrl ? 'Archivo adjunto' : '');
      if (!conversationId || (!text && !mediaUrl)) {
        return jsonResponse({ error: 'conversationId y text o mediaUrl son requeridos' }, 400);
      }

      const convInfo = await resolveAuthorizedConversation(sbCfg, authUser.userId, conversationId);
      if (!convInfo) return jsonResponse({ error: 'Conversación no encontrada o sin permiso' }, 404);

      const phoneId = env.WHATSAPP_PHONE_NUMBER_ID ?? '';
      const waToken = env.WHATSAPP_ACCESS_TOKEN ?? '';
      const finalText =
        replyMode === 'comment' && mentionUsername && !text.startsWith(`@${mentionUsername}`)
          ? `@${mentionUsername} ${text}`
          : text;

      // Enviar realmente según el canal (WhatsApp Cloud API, Facebook Messenger o Instagram Direct/Comment)
      try {
        if (convInfo.channel === 'whatsapp') {
          if (!phoneId || !waToken) {
            return jsonResponse({ error: 'WhatsApp Cloud API no configurado en el Worker' }, 500);
          }
          if (mediaUrl && (msgType === 'image' || msgType === 'audio' || msgType === 'document')) {
            await sendWhatsAppMedia(phoneId, waToken, convInfo.waId, msgType, mediaUrl, rawText || attachmentName);
          } else {
            await sendWhatsAppText(phoneId, waToken, convInfo.waId, finalText);
          }
        } else if (convInfo.channel === 'facebook' || convInfo.channel === 'instagram') {
          const fbChannel = await resolveWorkspaceChannelForPublish(
            sbCfg,
            authUser.userId,
            convInfo.workspaceId,
            'facebook'
          );
          const pageId =
            convInfo.channel === 'instagram'
              ? env.META_PAGE_ID || fbChannel.externalId || '1435390822995576'
              : fbChannel.externalId || env.META_PAGE_ID || '1435390822995576';
          const sysToken = env.META_IG_PUBLISH_TOKEN || fbChannel.accessToken || '';
          if (!pageId || !sysToken) {
            return jsonResponse({ error: 'Canal de Meta (Facebook/Instagram) no configurado.' }, 400);
          }
          const pageToken = await fetchPageAccessToken(pageId, sysToken);

          const hasNumericRecipient = /^\d+$/.test(convInfo.waId);
          const isExplicitDmThread =
            convInfo.threadKind === 'dm' && replyMode !== 'comment' && hasNumericRecipient;

          if (isExplicitDmThread) {
            await sendMetaSocialMessage({
              pageId,
              pageAccessToken: pageToken,
              recipientId: convInfo.waId,
              text: finalText,
              msgType,
              mediaUrl,
            });
          } else if (convInfo.channel === 'instagram' && replyMode === 'comment' && targetCommentId) {
            // Responder explícitamente en la publicación mencionando @usuario
            const commentToken = sysToken || pageToken;
            const pubRes = await fetch(
              `https://graph.facebook.com/v22.0/${encodeURIComponent(targetCommentId)}/replies?access_token=${encodeURIComponent(commentToken)}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: finalText }),
              }
            );
            if (!pubRes.ok) {
              const errTxt = await pubRes.text();
              throw new Error(`Error publicando respuesta en Instagram (${pubRes.status}): ${errTxt}`);
            }
          } else if (convInfo.channel === 'facebook' && replyMode === 'comment' && targetCommentId) {
            // Responder directamente en el comentario de la publicación de Facebook
            const pubRes = await fetch(
              `https://graph.facebook.com/v22.0/${encodeURIComponent(targetCommentId)}/comments?access_token=${encodeURIComponent(pageToken)}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: finalText }),
              }
            );
            if (!pubRes.ok) {
              const errTxt = await pubRes.text();
              throw new Error(`Error publicando respuesta en Facebook (${pubRes.status}): ${errTxt}`);
            }
          } else if (
            convInfo.channel === 'instagram' &&
            (convInfo.waId.startsWith('ig_comment:') || targetCommentId)
          ) {
            // Private Reply por DM desde un hilo de comentario: NUNCA hacer fallback público
            const cid = targetCommentId || convInfo.waId.slice('ig_comment:'.length);
            await sendInstagramCommentReply({
              commentId: cid,
              pageId,
              pageAccessToken: pageToken,
              sysToken,
              text: finalText,
              allowPublicFallback: false,
            });
          } else if (
            convInfo.channel === 'facebook' &&
            targetCommentId &&
            (convInfo.waId.startsWith('fb_') || convInfo.waId.startsWith('handle:'))
          ) {
            // Private Reply por Messenger desde un comentario de publicación de Facebook
            const dmRes = await fetch(
              `https://graph.facebook.com/v22.0/${encodeURIComponent(pageId)}/messages?access_token=${encodeURIComponent(pageToken)}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  recipient: { comment_id: targetCommentId },
                  message: { text: finalText.slice(0, 2000) },
                }),
              }
            );
            if (!dmRes.ok) {
              const errTxt = await dmRes.text();
              throw new Error(`Error enviando Private Reply por Messenger (${dmRes.status}): ${errTxt}`);
            }
          } else if (hasNumericRecipient) {
            await sendMetaSocialMessage({
              pageId,
              pageAccessToken: pageToken,
              recipientId: convInfo.waId,
              text: finalText,
              msgType,
              mediaUrl,
            });
          } else {
            throw new Error(
              `No se puede enviar DM directo a "${convInfo.waId}" porque Meta requiere un ID numérico de usuario o un comentario válido de la publicación.`
            );
          }
        }
      } catch (sendErr) {
        const msg = sendErr instanceof Error ? sendErr.message : 'Error enviando mensaje por canal';
        return jsonResponse({ error: msg }, 400);
      }

      // Guardar en Supabase y pausar el bot automáticamente si respondió un agente humano
      const nowIso = new Date().toISOString();
      const savedId = await syncMessageRowToSupabase(
        { ...sbCfg, workspaceId: convInfo.workspaceId },
        {
          conversationId: convInfo.conversationId,
          senderType,
          text: finalText,
          msgType,
          mediaUrl,
          attachmentName,
          attachmentMime,
          sourceType: replyMode === 'comment' ? 'post_comment' : 'dm',
          sourcePostId: convInfo.sourcePostId ?? undefined,
          sourceExternalCommentId: targetCommentId,
          replyTarget: replyMode,
          sentAtIso: nowIso,
        }
      );

      if (env.SUPABASE_URL && env.SUPABASE_SECRET_KEY) {
        await fetch(`${env.SUPABASE_URL.replace(/\/$/, '')}/rest/v1/conversations?id=eq.${convInfo.conversationId}`, {
          method: 'PATCH',
          headers: { apikey: env.SUPABASE_SECRET_KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            last_message_preview: finalText.slice(0, 180),
            last_message_at: nowIso,
            unread_count: 0,
            ...(senderType === 'agent' ? { bot_paused: true, last_human_reply_at: nowIso } : {}),
          }),
        });
      }

      // Espejo en D1 para coherencia de informes #informe-hoy y pausa humana
      if (convInfo.channel === 'whatsapp') {
        const d1Conv = await env.DB.prepare(
          'SELECT cv.id FROM conversations cv JOIN contacts c ON cv.contact_id = c.id WHERE c.wa_id = ?1'
        )
          .bind(convInfo.waId)
          .first<{ id: string }>();
        if (d1Conv) {
          await env.DB.prepare(
            "INSERT INTO messages (id, conversation_id, direction, msg_type, body) VALUES (?1, ?2, 'outbound', 'agent', ?3)"
          )
            .bind(crypto.randomUUID(), d1Conv.id, text.slice(0, 4000))
            .run();
          if (senderType === 'agent') {
            await env.DB.prepare(
              "UPDATE conversations SET last_human_reply_at = datetime('now'), last_message_at = datetime('now') WHERE id = ?1"
            )
              .bind(d1Conv.id)
              .run();
          }
        }
      }

      return jsonResponse({
        ok: true,
        id: savedId ?? crypto.randomUUID(),
        conversationId: convInfo.conversationId,
        senderType,
        text,
        sentAtIso: nowIso,
        deliveredToWhatsApp: convInfo.channel === 'whatsapp',
      });
    }

    // 5. CRM AIPosts -> Pausar / Reactivar bot Kalixto en tiempo real
    if (request.method === 'POST' && url.pathname === '/api/crm/toggle-bot') {
      const sbCfg = getSbConfig(env);
      const authUser = await verifySupabaseUserJwt(sbCfg, request.headers.get('Authorization'));
      if (!authUser) return jsonResponse({ error: 'Sesión inválida' }, 401);

      const body = (await request.json().catch(() => ({}))) as { conversationId?: string; paused?: boolean };
      if (!body.conversationId || typeof body.paused !== 'boolean') {
        return jsonResponse({ error: 'conversationId y paused son requeridos' }, 400);
      }

      const convInfo = await resolveAuthorizedConversation(sbCfg, authUser.userId, body.conversationId);
      if (!convInfo) return jsonResponse({ error: 'Conversación no encontrada' }, 404);

      if (env.SUPABASE_URL && env.SUPABASE_SECRET_KEY) {
        await fetch(`${env.SUPABASE_URL.replace(/\/$/, '')}/rest/v1/conversations?id=eq.${convInfo.conversationId}`, {
          method: 'PATCH',
          headers: { apikey: env.SUPABASE_SECRET_KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            bot_paused: body.paused,
            last_human_reply_at: body.paused ? new Date().toISOString() : null,
          }),
        });
      }

      await env.DB.prepare(
        body.paused
          ? "UPDATE conversations SET last_human_reply_at = datetime('now') WHERE contact_id IN (SELECT id FROM contacts WHERE wa_id = ?1)"
          : 'UPDATE conversations SET last_human_reply_at = NULL WHERE contact_id IN (SELECT id FROM contacts WHERE wa_id = ?1)'
      )
        .bind(convInfo.waId)
        .run();

      return jsonResponse({ ok: true, conversationId: convInfo.conversationId, botPaused: body.paused });
    }

    // 5b. CRM AIPosts -> Publicar en vivo en Instagram (y actualizar cola en Supabase)
    if (request.method === 'POST' && url.pathname === '/api/crm/publish-social') {
      const sbCfg = getSbConfig(env);
      const authUser = await verifySupabaseUserJwt(sbCfg, request.headers.get('Authorization'));
      if (!authUser) return jsonResponse({ error: 'Sesión inválida o expirada' }, 401);

      let body: {
        workspaceId?: string;
        queueItemId?: string;
        channels?: string[];
        title?: string;
        caption?: string;
        hashtags?: string[];
        imageUrl?: string;
      };
      try {
        body = (await request.json()) as typeof body;
      } catch {
        return jsonResponse({ error: 'JSON inválido' }, 400);
      }

      const workspaceId = String(body.workspaceId || sbCfg.workspaceId).trim();
      const channels = Array.isArray(body.channels) ? body.channels : ['instagram'];
      const imageUrl = String(body.imageUrl ?? '').trim();
      const captionParts = [
        String(body.caption ?? '').trim() || String(body.title ?? '').trim(),
        Array.isArray(body.hashtags) && body.hashtags.length ? body.hashtags.join(' ') : '',
      ].filter(Boolean);
      const fullCaption = captionParts.join('\n\n');

      if (!imageUrl || !imageUrl.startsWith('https://')) {
        return jsonResponse(
          { error: 'Se requiere una URL HTTPS pública de imagen para publicar en Instagram.' },
          400
        );
      }
      if (!fullCaption) {
        return jsonResponse({ error: 'El texto (caption) de la publicación es obligatorio.' }, 400);
      }

      const igChannel = await resolveWorkspaceChannelForPublish(
        sbCfg,
        authUser.userId,
        workspaceId,
        'instagram'
      );
      if (!igChannel.authorized) {
        return jsonResponse({ error: 'Sin permisos sobre este workspace.' }, 403);
      }

      const results: Record<string, unknown> = {};
      if (channels.includes('instagram')) {
        const igUserId = igChannel.externalId || env.META_IG_USER_ID || '';
        const igToken = igChannel.accessToken || env.META_IG_PUBLISH_TOKEN || '';
        if (!igUserId || !igToken) {
          return jsonResponse(
            { error: 'Instagram Business no está configurado o falta el token permanente.' },
            400
          );
        }
        try {
          const igRes = await publishPhotoToInstagram({
            igUserId,
            accessToken: igToken,
            imageUrl,
            caption: fullCaption,
          });
          results.instagram = igRes;
        } catch (err) {
          return jsonResponse(
            { error: err instanceof Error ? err.message : 'Error publicando en Instagram.' },
            502
          );
        }
      }

      const nowIso = new Date().toISOString();
      if (body.queueItemId && env.SUPABASE_URL && env.SUPABASE_SECRET_KEY) {
        await fetch(
          `${env.SUPABASE_URL.replace(/\/$/, '')}/rest/v1/publish_queue?id=eq.${encodeURIComponent(body.queueItemId)}`,
          {
            method: 'PATCH',
            headers: { apikey: env.SUPABASE_SECRET_KEY, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              bucket: 'history',
              status: 'published',
              media_url: imageUrl,
              published_at: nowIso,
            }),
          }
        );
      }

      return jsonResponse({
        ok: true,
        publishedAtIso: nowIso,
        results,
      });
    }

    // 5c. CRM AIPosts -> Sincronizar bandeja de Facebook Messenger e Instagram Direct vía Graph API
    if (request.method === 'POST' && url.pathname === '/api/crm/sync-social-inbox') {
      const sbCfg = getSbConfig(env);
      const authUser = await verifySupabaseUserJwt(sbCfg, request.headers.get('Authorization'));
      if (!authUser) return jsonResponse({ error: 'Sesión inválida o expirada' }, 401);

      const body = (await request.json().catch(() => ({}))) as { workspaceId?: string };
      const workspaceId = String(body.workspaceId || sbCfg.workspaceId).trim();

      const [fbCh, igCh] = await Promise.all([
        resolveWorkspaceChannelForPublish(sbCfg, authUser.userId, workspaceId, 'facebook'),
        resolveWorkspaceChannelForPublish(sbCfg, authUser.userId, workspaceId, 'instagram'),
      ]);
      if (!fbCh.authorized) return jsonResponse({ error: 'Sin permisos sobre este workspace.' }, 403);

      const pageId = fbCh.externalId || env.META_PAGE_ID || '1435390822995576';
      const igUserId = igCh.externalId || env.META_IG_USER_ID || '17841420037558835';
      const sysToken = fbCh.accessToken || igCh.accessToken || env.META_IG_PUBLISH_TOKEN || '';
      if (!pageId || !sysToken) {
        return jsonResponse({ ok: true, messenger: { syncedConversations: 0, syncedMessages: 0 }, instagram: { syncedConversations: 0, syncedMessages: 0 } });
      }

      const pageToken = await fetchPageAccessToken(pageId, sysToken);
      const scopedCfg = { ...sbCfg, workspaceId };
      await mergeDuplicateInstagramConversations(scopedCfg);
      const syncedPosts = await syncWorkspaceSocialPosts({
        sbCfg: scopedCfg,
        pageId,
        igUserId,
        pageAccessToken: pageToken,
        sysToken,
      });
      const fbPages = await discoverFacebookPages(sysToken, pageId, pageToken);
      const messengerResults = await Promise.all(
        fbPages.map(async (p) => {
          const [inboxRes, reqRes] = await Promise.all([
            syncPageSocialInbox({
              pageId: p.id,
              igUserId,
              pageAccessToken: p.accessToken,
              sbCfg: scopedCfg,
              platform: 'messenger',
            }),
            syncPageMessageRequests({
              pageId: p.id,
              igUserId,
              pageAccessToken: p.accessToken,
              sbCfg: scopedCfg,
              platform: 'messenger',
            }),
          ]);
          return {
            syncedConversations: inboxRes.syncedConversations + reqRes.syncedConversations,
            syncedMessages: inboxRes.syncedMessages + reqRes.syncedMessages,
          };
        })
      );
      const [instagram, instagramReq, igComments] = await Promise.all([
        syncPageSocialInbox({ pageId, igUserId, pageAccessToken: pageToken, sbCfg: scopedCfg, platform: 'instagram' }),
        syncPageMessageRequests({ pageId, igUserId, pageAccessToken: pageToken, sbCfg: scopedCfg, platform: 'instagram' }),
        syncInstagramComments({
          igUserId,
          accessToken: sysToken,
          sbCfg: scopedCfg,
          postIdByExternal: syncedPosts.postIdByExternal,
        }),
      ]);

      return jsonResponse({
        ok: true,
        messenger: {
          syncedConversations: messengerResults.reduce((acc, r) => acc + r.syncedConversations, 0),
          syncedMessages: messengerResults.reduce((acc, r) => acc + r.syncedMessages, 0),
        },
        instagram: {
          syncedConversations:
            instagram.syncedConversations + instagramReq.syncedConversations + igComments.syncedConversations,
          syncedMessages: instagram.syncedMessages + instagramReq.syncedMessages + igComments.syncedMessages,
          comments: igComments,
        },
        posts: {
          instagram: syncedPosts.instagram,
          facebook: syncedPosts.facebook,
          facebookPages: syncedPosts.facebookPages,
        },
      });
    }

    // 5d. CRM AIPosts -> Sincronizar publicaciones Facebook e Instagram (métricas + comentarios)
    if (request.method === 'POST' && url.pathname === '/api/crm/sync-social-posts') {
      const sbCfg = getSbConfig(env);
      const authUser = await verifySupabaseUserJwt(sbCfg, request.headers.get('Authorization'));
      if (!authUser) return jsonResponse({ error: 'Sesión inválida o expirada' }, 401);

      const body = (await request.json().catch(() => ({}))) as { workspaceId?: string };
      const workspaceId = String(body.workspaceId || sbCfg.workspaceId).trim();

      const [fbCh, igCh] = await Promise.all([
        resolveWorkspaceChannelForPublish(sbCfg, authUser.userId, workspaceId, 'facebook'),
        resolveWorkspaceChannelForPublish(sbCfg, authUser.userId, workspaceId, 'instagram'),
      ]);
      if (!fbCh.authorized) return jsonResponse({ error: 'Sin permisos sobre este workspace.' }, 403);

      const pageId = fbCh.externalId || env.META_PAGE_ID || '1435390822995576';
      const igUserId = igCh.externalId || env.META_IG_USER_ID || '17841420037558835';
      const sysToken = fbCh.accessToken || igCh.accessToken || env.META_IG_PUBLISH_TOKEN || '';
      if (!pageId || !sysToken) {
        return jsonResponse({ ok: true, instagram: 0, facebook: 0 });
      }
      const pageToken = await fetchPageAccessToken(pageId, sysToken);
      const result = await syncWorkspaceSocialPosts({
        sbCfg: { ...sbCfg, workspaceId },
        pageId,
        igUserId,
        pageAccessToken: pageToken,
        sysToken,
      });
      return jsonResponse({
        ok: true,
        instagram: result.instagram,
        facebook: result.facebook,
        facebookPages: result.facebookPages,
      });
    }

    // 5e. CRM AIPosts -> Responder directamente en comentario de publicación (con @mención) o al DM desde el Modal
    if (request.method === 'POST' && url.pathname === '/api/crm/reply-post-comment') {
      const sbCfg = getSbConfig(env);
      const authUser = await verifySupabaseUserJwt(sbCfg, request.headers.get('Authorization'));
      if (!authUser) return jsonResponse({ error: 'Sesión inválida o expirada' }, 401);

      const body = (await request.json().catch(() => ({}))) as {
        workspaceId?: string;
        socialPostId?: string;
        commentId?: string;
        text?: string;
        target?: 'comment' | 'dm';
        mentionUsername?: string;
      };
      const workspaceId = String(body.workspaceId || sbCfg.workspaceId).trim();
      const socialPostId = String(body.socialPostId ?? '').trim();
      const commentId = String(body.commentId ?? '').trim();
      const text = String(body.text ?? '').trim();
      const target = body.target === 'dm' ? 'dm' : 'comment';
      if (!socialPostId || !commentId || !text) {
        return jsonResponse({ error: 'socialPostId, commentId y text son requeridos' }, 400);
      }

      const [fbCh, igCh] = await Promise.all([
        resolveWorkspaceChannelForPublish(sbCfg, authUser.userId, workspaceId, 'facebook'),
        resolveWorkspaceChannelForPublish(sbCfg, authUser.userId, workspaceId, 'instagram'),
      ]);
      if (!fbCh.authorized) return jsonResponse({ error: 'Sin permisos sobre este workspace.' }, 403);

      // Consultar plataforma, external_post_id y autor desde social_posts / social_post_comments
      let platform: 'instagram' | 'facebook' = 'instagram';
      let externalPostId = '';
      let authorExternalId: string | undefined;
      if (sbCfg.supabaseUrl && sbCfg.supabaseSecretKey) {
        const base = sbCfg.supabaseUrl.replace(/\/$/, '');
        const pRes = await fetch(
          `${base}/rest/v1/social_posts?id=eq.${encodeURIComponent(socialPostId)}&select=platform,external_post_id`,
          { headers: { apikey: sbCfg.supabaseSecretKey } }
        );
        const pRows = (await pRes.json().catch(() => [])) as Array<{
          platform?: string;
          external_post_id?: string;
        }>;
        if (pRows[0]?.platform === 'facebook') platform = 'facebook';
        if (pRows[0]?.external_post_id) externalPostId = pRows[0].external_post_id;

        const cRes = await fetch(
          `${base}/rest/v1/social_post_comments?external_comment_id=eq.${encodeURIComponent(commentId)}&select=author_external_id`,
          { headers: { apikey: sbCfg.supabaseSecretKey } }
        );
        const cRows = (await cRes.json().catch(() => [])) as Array<{ author_external_id?: string }>;
        if (cRows[0]?.author_external_id) authorExternalId = cRows[0].author_external_id;
      }

      const derivedFbPageId =
        platform === 'facebook' && externalPostId.includes('_')
          ? externalPostId.split('_')[0]
          : undefined;
      const pageId = derivedFbPageId || fbCh.externalId || env.META_PAGE_ID || '1435390822995576';
      const sysToken = fbCh.accessToken || igCh.accessToken || env.META_IG_PUBLISH_TOKEN || '';
      const pageToken = await fetchPageAccessToken(pageId, sysToken);

      try {
        const out = await replyToSocialPostComment({
          sbCfg: { ...sbCfg, workspaceId },
          socialPostId,
          externalPostId: externalPostId || undefined,
          commentId,
          platform,
          pageId,
          pageAccessToken: pageToken,
          sysToken,
          target,
          text,
          mentionUsername: body.mentionUsername,
          authorExternalId,
        });
        return jsonResponse({ ok: true, ...out });
      } catch (err) {
        return jsonResponse({ error: err instanceof Error ? err.message : 'Error respondiendo comentario' }, 502);
      }
    }

    // 5f. CRM AIPosts -> Configuración IA Dual + System Prompts por Canal
    if (request.method === 'POST' && url.pathname === '/api/crm/ai-settings') {
      const sbCfg = getSbConfig(env);
      const authUser = await verifySupabaseUserJwt(sbCfg, request.headers.get('Authorization'));
      if (!authUser) return jsonResponse({ error: 'Sesión inválida o expirada' }, 401);

      const body = (await request.json().catch(() => ({}))) as {
        workspaceId?: string;
        providerMode?: AiProviderMode;
        autoReplyEnabled?: boolean;
        modelName?: string;
        apiKey?: string;
        clearApiKey?: boolean;
        businessTemplate?: string;
        genericSystemPrompt?: string;
        channelPrompts?: Record<string, string>;
      };
      const workspaceId = String(body.workspaceId || sbCfg.workspaceId).trim();
      try {
        const config = await upsertWorkspaceAiSettings(sbCfg, authUser.userId, {
          workspaceId,
          providerMode: body.providerMode ?? 'aipos_api',
          autoReplyEnabled: body.autoReplyEnabled ?? true,
          modelName: body.modelName ?? 'aipos-text',
          apiKey: body.apiKey,
          clearApiKey: body.clearApiKey,
          businessTemplate: body.businessTemplate ?? 'generic',
          genericSystemPrompt: body.genericSystemPrompt ?? '',
          channelPrompts: body.channelPrompts ?? {},
        });
        return jsonResponse({ ok: true, config });
      } catch (err) {
        return jsonResponse({ error: err instanceof Error ? err.message : 'Error guardando IA' }, 400);
      }
    }

    // 5g. CRM AIPosts -> Políticas de ejecución de Bots por Canal (worker_only | aiposts_only | both)
    if (request.method === 'GET' && url.pathname === '/api/crm/channel-bot-policies') {
      const sbCfg = getSbConfig(env);
      const authUser = await verifySupabaseUserJwt(sbCfg, request.headers.get('Authorization'));
      if (!authUser) return jsonResponse({ error: 'Sesión inválida o expirada' }, 401);
      const workspaceId = String(url.searchParams.get('workspace_id') || sbCfg.workspaceId).trim();
      const policies = await listChannelBotPolicies({ ...sbCfg, workspaceId });
      return jsonResponse({ ok: true, policies });
    }

    if (request.method === 'POST' && url.pathname === '/api/crm/channel-bot-policies') {
      const sbCfg = getSbConfig(env);
      const authUser = await verifySupabaseUserJwt(sbCfg, request.headers.get('Authorization'));
      if (!authUser) return jsonResponse({ error: 'Sesión inválida o expirada' }, 401);
      const body = (await request.json().catch(() => ({}))) as {
        workspace_id?: string;
        channel?: SocialChannelType;
        execution_mode?: ChannelBotExecutionMode;
        granted_by_user?: boolean;
      };
      const workspaceId = String(body.workspace_id || sbCfg.workspaceId).trim();
      const channel = body.channel;
      const mode = body.execution_mode;
      if (
        !channel ||
        !['whatsapp', 'instagram', 'facebook', 'web_widget'].includes(channel) ||
        !mode ||
        !['worker_only', 'aiposts_only', 'both'].includes(mode)
      ) {
        return jsonResponse({ error: 'Parámetros inválidos (channel / execution_mode)' }, 400);
      }
      try {
        const policy = await upsertChannelBotPolicy(
          { ...sbCfg, workspaceId },
          channel,
          mode,
          body.granted_by_user !== false
        );
        return jsonResponse({ ok: true, policy });
      } catch (err) {
        return jsonResponse(
          { error: err instanceof Error ? err.message : 'Error guardando política de canal' },
          400
        );
      }
    }

    // 5h. CRM AIPosts -> Base de Conocimiento RAG por Workspace
    if (url.pathname === '/api/crm/rag-documents' && (request.method === 'GET' || request.method === 'POST' || request.method === 'DELETE')) {
      const sbCfg = getSbConfig(env);
      const authUser = await verifySupabaseUserJwt(sbCfg, request.headers.get('Authorization'));
      if (!authUser) return jsonResponse({ error: 'Sesión inválida o expirada' }, 401);
      const workspaceId = String(url.searchParams.get('workspace_id') || sbCfg.workspaceId).trim();
      const base = sbCfg.supabaseUrl?.replace(/\/$/, '') || '';
      const sbKey = sbCfg.supabaseSecretKey || '';
      if (!base || !sbKey) return jsonResponse({ error: 'Supabase no configurado' }, 500);
      const sbHdrs = {
        apikey: sbKey,
        Authorization: `Bearer ${sbKey}`,
        'Content-Type': 'application/json',
      };

      if (request.method === 'GET') {
        const res = await fetch(
          `${base}/rest/v1/rag_documents?workspace_id=eq.${encodeURIComponent(workspaceId)}&order=updated_at.desc`,
          { headers: sbHdrs }
        );
        const docs = res.ok ? await res.json().catch(() => []) : [];
        return jsonResponse({ ok: true, documents: docs });
      }

      if (request.method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as {
          title?: string;
          category?: string;
          source_url?: string;
          keywords?: string[];
          content?: string;
          is_active?: boolean;
        };
        if (!body.title?.trim() || !body.content?.trim()) {
          return jsonResponse({ error: 'title y content son obligatorios' }, 400);
        }
        const res = await fetch(`${base}/rest/v1/rag_documents?on_conflict=workspace_id,title`, {
          method: 'POST',
          headers: { ...sbHdrs, Prefer: 'resolution=merge-duplicates,return=representation' },
          body: JSON.stringify({
            workspace_id: workspaceId,
            title: body.title.trim(),
            category: body.category?.trim() || 'apps',
            source_url: body.source_url?.trim() || null,
            keywords: Array.isArray(body.keywords) ? body.keywords : [],
            content: body.content.trim(),
            is_active: body.is_active !== false,
            updated_at: new Date().toISOString(),
          }),
        });
        if (!res.ok) {
          return jsonResponse({ error: await res.text() }, 400);
        }
        const inserted = (await res.json().catch(() => [])) as unknown[];
        return jsonResponse({ ok: true, document: inserted[0] ?? null });
      }

      if (request.method === 'DELETE') {
        const docId = String(url.searchParams.get('id') || '').trim();
        if (!docId) return jsonResponse({ error: 'id requerido' }, 400);
        await fetch(
          `${base}/rest/v1/rag_documents?id=eq.${encodeURIComponent(docId)}&workspace_id=eq.${encodeURIComponent(workspaceId)}`,
          { method: 'DELETE', headers: sbHdrs }
        );
        return jsonResponse({ ok: true });
      }
    }

    // 5i. CRM AIPosts -> Catálogo de Bots Multi-Dominio (GET / POST / DELETE)
    if (
      url.pathname === '/api/crm/domain-bots' &&
      (request.method === 'GET' || request.method === 'POST' || request.method === 'DELETE')
    ) {
      const sbCfg = getSbConfig(env);
      const authUser = await verifySupabaseUserJwt(sbCfg, request.headers.get('Authorization'));
      if (!authUser) return jsonResponse({ error: 'Sesión inválida o expirada' }, 401);
      const workspaceId = String(url.searchParams.get('workspace_id') || sbCfg.workspaceId).trim();
      const wsCfg = { ...sbCfg, workspaceId };

      if (request.method === 'GET') {
        const routes = await listDomainBotRoutes(wsCfg);
        return jsonResponse({ ok: true, routes });
      }

      if (request.method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as {
          systemKey?: string;
          displayName?: string;
          description?: string;
          domainPatterns?: string[];
          detectionKeywords?: string[];
          flowId?: string | null;
          systemPrompt?: string;
          ragFilterKeywords?: string[];
          badgeTone?: DomainBadgeTone;
          metaTemplateName?: string | null;
          metaTemplateLang?: string;
          dailyOutboundLimit?: number;
          isActive?: boolean;
          isDefault?: boolean;
        };
        if (!body.systemKey?.trim() || !body.displayName?.trim()) {
          return jsonResponse({ error: 'systemKey y displayName son obligatorios' }, 400);
        }
        try {
          const route = await upsertDomainBotRoute(wsCfg, authUser.userId, {
            systemKey: body.systemKey,
            displayName: body.displayName,
            description: body.description,
            domainPatterns: Array.isArray(body.domainPatterns) ? body.domainPatterns : [],
            detectionKeywords: Array.isArray(body.detectionKeywords) ? body.detectionKeywords : [],
            flowId: body.flowId ?? null,
            systemPrompt: body.systemPrompt ?? '',
            ragFilterKeywords: Array.isArray(body.ragFilterKeywords) ? body.ragFilterKeywords : [],
            badgeTone: body.badgeTone,
            metaTemplateName: body.metaTemplateName ?? null,
            metaTemplateLang: body.metaTemplateLang ?? 'es',
            dailyOutboundLimit: body.dailyOutboundLimit ?? 200,
            isActive: body.isActive !== false,
            isDefault: Boolean(body.isDefault),
          });
          return jsonResponse({ ok: true, route });
        } catch (err) {
          return jsonResponse(
            { error: err instanceof Error ? err.message : 'Error guardando bot de dominio' },
            400
          );
        }
      }

      if (request.method === 'DELETE') {
        const systemKey = String(url.searchParams.get('system_key') || '').trim();
        if (!systemKey) return jsonResponse({ error: 'system_key requerido' }, 400);
        try {
          await deleteDomainBotRoute(wsCfg, authUser.userId, systemKey);
          return jsonResponse({ ok: true });
        } catch (err) {
          return jsonResponse(
            { error: err instanceof Error ? err.message : 'Error eliminando bot de dominio' },
            400
          );
        }
      }
    }

    // 5j. CRM AIPosts -> Reclasificar manualmente la etiqueta de Sistema / Origen de una conversación
    if (request.method === 'PATCH' && url.pathname === '/api/crm/conversation-system') {
      const sbCfg = getSbConfig(env);
      const authUser = await verifySupabaseUserJwt(sbCfg, request.headers.get('Authorization'));
      if (!authUser) return jsonResponse({ error: 'Sesión inválida o expirada' }, 401);
      const body = (await request.json().catch(() => ({}))) as {
        conversationId?: string;
        sourceSystem?: string;
        sourceDomain?: string | null;
        systemLocked?: boolean;
      };
      const conversationId = String(body.conversationId ?? '').trim();
      const sourceSystem = String(body.sourceSystem ?? '').trim().toLowerCase() || 'unclassified';
      if (!conversationId) return jsonResponse({ error: 'conversationId es requerido' }, 400);

      const convInfo = await resolveAuthorizedConversation(sbCfg, authUser.userId, conversationId);
      if (!convInfo) return jsonResponse({ error: 'Conversación no encontrada o sin permiso' }, 404);

      const locked = typeof body.systemLocked === 'boolean' ? body.systemLocked : sourceSystem !== 'unclassified';
      const ok = await updateConversationSystemInSupabase(
        { ...sbCfg, workspaceId: convInfo.workspaceId },
        {
          conversationId,
          sourceSystem,
          sourceDomain: body.sourceDomain,
          sourceConfidence: locked ? 'manual' : 'default',
          systemLocked: locked,
        }
      );

      // Espejar en D1 si es conversación WhatsApp
      if (convInfo.channel === 'whatsapp' && convInfo.waId) {
        await env.DB.prepare(
          'UPDATE conversations SET source_system = ?1 WHERE contact_id IN (SELECT id FROM contacts WHERE wa_id = ?2)'
        )
          .bind(sourceSystem, convInfo.waId)
          .run()
          .catch(() => null);
      }

      return jsonResponse({ ok, conversationId, sourceSystem, systemLocked: locked });
    }

    // 5k. Puente Saliente Seguro (enCatia / Apps dPana -> botdpanasoft WhatsApp Cloud API + CRM AIPosts)
    if (request.method === 'GET' && url.pathname === '/api/outbound/status') {
      const sbCfg = getSbConfig(env);
      const authorizedByKey = isAuthorizedOutbound(request, env);
      const authUser = authorizedByKey
        ? { userId: 'service' }
        : await verifySupabaseUserJwt(sbCfg, request.headers.get('Authorization'));
      if (!authUser) return jsonResponse({ error: 'No autorizado' }, 401);

      const systemKey = String(url.searchParams.get('system') || 'esmasbarato').trim().toLowerCase();
      const routes = await listDomainBotRoutes(sbCfg);
      const route = routes.find((r) => r.systemKey === systemKey) ?? null;
      const dayStart = getCaracasDayStartUtcIso();
      const countRow = await env.DB.prepare(
        "SELECT COUNT(*) AS cnt FROM outbound_dispatch_log WHERE source_system = ?1 AND status IN ('sent', 'template_sent') AND created_at >= ?2"
      )
        .bind(systemKey, dayStart)
        .first<{ cnt: number }>()
        .catch(() => ({ cnt: 0 }));

      return jsonResponse({
        ok: true,
        configured: Boolean(env.WHATSAPP_PHONE_NUMBER_ID && env.WHATSAPP_ACCESS_TOKEN),
        systemKey,
        displayName: route?.displayName ?? systemKey,
        dailySentCount: Number(countRow?.cnt ?? 0),
        dailyLimit: route?.dailyOutboundLimit ?? 200,
        hasMetaTemplate: Boolean(route?.metaTemplateName),
        metaTemplateName: route?.metaTemplateName ?? null,
        metaTemplateLang: route?.metaTemplateLang ?? 'es',
      });
    }

    if (request.method === 'POST' && url.pathname === '/api/outbound/send') {
      const sbCfg = getSbConfig(env);
      const authorizedByKey = isAuthorizedOutbound(request, env);
      const authUser = authorizedByKey
        ? { userId: 'service' }
        : await verifySupabaseUserJwt(sbCfg, request.headers.get('Authorization'));
      if (!authUser) return jsonResponse({ error: 'API Key o sesión inválida para envío saliente' }, 401);

      const phoneId = env.WHATSAPP_PHONE_NUMBER_ID ?? '';
      const waToken = env.WHATSAPP_ACCESS_TOKEN ?? '';
      if (!phoneId || !waToken) {
        return jsonResponse({ ok: false, code: 'WA_NOT_CONFIGURED', error: 'WhatsApp Cloud API no configurado en botdpanasoft.' }, 500);
      }

      const body = (await request.json().catch(() => ({}))) as {
        recipientPhone?: string;
        recipientName?: string;
        text?: string;
        sourceSystem?: string;
        sourceDomain?: string;
        sourceContext?: string;
        templateKey?: string;
        metaTemplateName?: string;
        metaTemplateLang?: string;
        metaTemplateParams?: string[];
        preferTemplateIfOutside24h?: boolean;
        idempotencyKey?: string;
      };

      const waId = normalizeWaPhone(body.recipientPhone ?? '');
      const text = String(body.text ?? '').trim();
      if (!waId || waId.length < 10 || !text) {
        return jsonResponse({ ok: false, code: 'INVALID_PAYLOAD', error: 'recipientPhone válido y text son obligatorios.' }, 400);
      }

      const routes = await listDomainBotRoutes(sbCfg);
      const origin = resolveSystemOrigin({
        routes,
        explicitSystem: body.sourceSystem || 'esmasbarato',
        sourceDomain: body.sourceDomain || null,
        incomingText: text,
      });
      const systemKey = origin.systemKey === 'unclassified' ? (body.sourceSystem || 'esmasbarato') : origin.systemKey;
      const route = origin.route ?? routes.find((r) => r.systemKey === systemKey) ?? null;
      const dailyLimit = route?.dailyOutboundLimit ?? 200;
      const sourceDomain = extractHostname(body.sourceDomain) || origin.sourceDomain || 'encatia.esmasbarato.com';

      // Idempotencia (evita envíos duplicados en ventana de 10 minutos)
      if (body.idempotencyKey?.trim()) {
        const dup = await env.DB.prepare(
          "SELECT id, status, dispatch_mode FROM outbound_dispatch_log WHERE idempotency_key = ?1 AND status IN ('sent', 'template_sent') LIMIT 1"
        )
          .bind(body.idempotencyKey.trim())
          .first<{ id: string; status: string; dispatch_mode: string }>()
          .catch(() => null);
        if (dup) {
          return jsonResponse({
            ok: true,
            deduplicated: true,
            deliveryMode: dup.dispatch_mode,
            sourceSystem: systemKey,
          });
        }
      }

      // Guardrail Anti-Ban: Límite diario en America/Caracas
      const dayStart = getCaracasDayStartUtcIso();
      const countRow = await env.DB.prepare(
        "SELECT COUNT(*) AS cnt FROM outbound_dispatch_log WHERE source_system = ?1 AND status IN ('sent', 'template_sent') AND created_at >= ?2"
      )
        .bind(systemKey, dayStart)
        .first<{ cnt: number }>()
        .catch(() => ({ cnt: 0 }));
      const dailySentCount = Number(countRow?.cnt ?? 0);
      if (dailySentCount >= dailyLimit) {
        await env.DB.prepare(
          'INSERT INTO outbound_dispatch_log (id, source_system, source_domain, recipient_wa_id, dispatch_mode, status, error_code, idempotency_key) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)'
        )
          .bind(crypto.randomUUID(), systemKey, sourceDomain, waId, 'blocked', 'blocked_rate_limit', 'DAILY_RATE_LIMIT_REACHED', body.idempotencyKey ?? null)
          .run()
          .catch(() => null);
        return jsonResponse(
          {
            ok: false,
            code: 'DAILY_RATE_LIMIT_REACHED',
            error: `Tope diario anti-ban alcanzado (${dailySentCount}/${dailyLimit}) para ${systemKey}.`,
            canFallbackToWaMe: true,
            dailySentCount,
            dailyLimit,
          },
          429
        );
      }

      // Asegurar contacto + conversación en D1 y consultar última interacción entrante (Ventana 24h Meta)
      let d1Contact = await env.DB.prepare('SELECT id FROM contacts WHERE wa_id = ?1')
        .bind(waId)
        .first<{ id: string }>();
      if (!d1Contact) {
        const cid = crypto.randomUUID();
        await env.DB.prepare('INSERT INTO contacts (id, wa_id, name, phone) VALUES (?1, ?2, ?3, ?4)')
          .bind(cid, waId, body.recipientName?.trim() || null, `+${waId}`)
          .run();
        d1Contact = { id: cid };
      }
      let d1Conv = await env.DB.prepare(
        'SELECT id, last_inbound_at FROM conversations WHERE contact_id = ?1'
      )
        .bind(d1Contact.id)
        .first<{ id: string; last_inbound_at: string | null }>();
      if (!d1Conv) {
        const cvId = crypto.randomUUID();
        await env.DB.prepare(
          "INSERT INTO conversations (id, contact_id, status, source_system, source_domain) VALUES (?1, ?2, 'bot_active', ?3, ?4)"
        )
          .bind(cvId, d1Contact.id, systemKey, sourceDomain)
          .run();
        d1Conv = { id: cvId, last_inbound_at: null };
      }

      // También verificar última entrada en tabla messages de D1 si last_inbound_at estaba nulo
      let lastInboundIso = d1Conv.last_inbound_at ? `${d1Conv.last_inbound_at.replace(' ', 'T')}Z` : null;
      if (!lastInboundIso) {
        const lastInMsg = await env.DB.prepare(
          "SELECT created_at FROM messages WHERE conversation_id = ?1 AND direction = 'inbound' ORDER BY created_at DESC LIMIT 1"
        )
          .bind(d1Conv.id)
          .first<{ created_at: string }>();
        if (lastInMsg?.created_at) {
          lastInboundIso = `${lastInMsg.created_at.replace(' ', 'T')}Z`;
        }
      }

      const within24h =
        Boolean(lastInboundIso) && Date.now() - new Date(lastInboundIso!).getTime() < 24 * 60 * 60 * 1000;
      const effectiveTemplate = (body.metaTemplateName?.trim() || route?.metaTemplateName?.trim() || '') || null;
      const effectiveLang = body.metaTemplateLang?.trim() || route?.metaTemplateLang || 'es';

      let sendResult: { ok: boolean; status: number; body: string; messageId?: string };
      let deliveryMode: 'free_text_24h' | 'meta_template';
      let loggedBody = text;

      if (within24h) {
        deliveryMode = 'free_text_24h';
        sendResult = await sendWhatsAppText(phoneId, waToken, waId, text);
      } else if (effectiveTemplate && body.preferTemplateIfOutside24h !== false) {
        deliveryMode = 'meta_template';
        sendResult = await sendWhatsAppTemplate(
          phoneId,
          waToken,
          waId,
          effectiveTemplate,
          effectiveLang,
          body.metaTemplateParams
        );
        loggedBody = `[Plantilla Meta: ${effectiveTemplate}] ${text}`;
      } else {
        await env.DB.prepare(
          'INSERT INTO outbound_dispatch_log (id, source_system, source_domain, recipient_wa_id, dispatch_mode, status, error_code, idempotency_key) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)'
        )
          .bind(crypto.randomUUID(), systemKey, sourceDomain, waId, 'needs_template', 'needs_template', 'META_WINDOW_CLOSED_NEEDS_TEMPLATE', body.idempotencyKey ?? null)
          .run()
          .catch(() => null);
        return jsonResponse(
          {
            ok: false,
            code: 'META_WINDOW_CLOSED_NEEDS_TEMPLATE',
            error: `El contacto +${waId} es nuevo o superó la ventana de 24h de Meta y el bot '${systemKey}' aún no tiene una plantilla Meta aprobada configurada. Configúrala en AIPosts > Bots por Dominio o usa WhatsApp Web (wa.me).`,
            canFallbackToWaMe: true,
            dailySentCount,
            dailyLimit,
            sourceSystem: systemKey,
          },
          409
        );
      }

      if (!sendResult.ok) {
        await env.DB.prepare(
          'INSERT INTO outbound_dispatch_log (id, source_system, source_domain, recipient_wa_id, dispatch_mode, template_name, status, error_code, idempotency_key) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)'
        )
          .bind(
            crypto.randomUUID(),
            systemKey,
            sourceDomain,
            waId,
            deliveryMode,
            effectiveTemplate,
            'failed',
            `META_${sendResult.status}`,
            body.idempotencyKey ?? null
          )
          .run()
          .catch(() => null);
        return jsonResponse(
          {
            ok: false,
            code: 'META_API_ERROR',
            error: `Meta rechazó el envío (${sendResult.status}): ${sendResult.body.slice(0, 300)}`,
            canFallbackToWaMe: true,
            dailySentCount,
            dailyLimit,
          },
          502
        );
      }

      // Éxito: actualizar D1 (marcar origen para cuando responda el comercio) + bitácora + Supabase CRM
      await env.DB.prepare(
        "UPDATE conversations SET source_system = ?1, source_domain = ?2, last_message_at = datetime('now') WHERE id = ?3"
      )
        .bind(systemKey, sourceDomain, d1Conv.id)
        .run();
      await env.DB.prepare(
        'INSERT INTO messages (id, conversation_id, wa_message_id, direction, msg_type, body) VALUES (?1, ?2, ?3, ?4, ?5, ?6)'
      )
        .bind(crypto.randomUUID(), d1Conv.id, sendResult.messageId ?? null, 'outbound', deliveryMode, loggedBody.slice(0, 4000))
        .run()
        .catch(() => null);
      await env.DB.prepare(
        'INSERT INTO outbound_dispatch_log (id, source_system, source_domain, recipient_wa_id, dispatch_mode, template_name, status, idempotency_key) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)'
      )
        .bind(
          crypto.randomUUID(),
          systemKey,
          sourceDomain,
          waId,
          deliveryMode,
          effectiveTemplate,
          deliveryMode === 'meta_template' ? 'template_sent' : 'sent',
          body.idempotencyKey ?? null
        )
        .run()
        .catch(() => null);

      const sbState = await syncContactAndConversation(sbCfg, {
        channel: 'whatsapp',
        waId,
        name: body.recipientName?.trim() || null,
        phone: `+${waId}`,
        lastPreview: loggedBody,
        incrementUnread: false,
        tagToAdd: route?.displayName || systemKey,
        sourceSystem: systemKey,
        sourceDomain,
        sourceConfidence: 'outbound',
      });
      if (sbState) {
        await syncMessageRowToSupabase(sbCfg, {
          conversationId: sbState.conversationId,
          senderType: 'bot',
          text: loggedBody,
          msgType: 'text',
          externalMessageId: sendResult.messageId ? `wa:outbound:${sendResult.messageId}` : undefined,
        });
      }

      return jsonResponse({
        ok: true,
        deliveryMode,
        conversationId: sbState?.conversationId ?? d1Conv.id,
        waMessageId: sendResult.messageId ?? null,
        sourceSystem: systemKey,
        sourceDomain,
        dailySentCount: dailySentCount + 1,
        dailyLimit,
      });
    }

    // 5l. Motor Público Multi-Dominio para Web Widget embebible (POST /api/widget/:widgetId/message)
    const widgetMatch = url.pathname.match(/^\/api\/widget\/([^/]+)\/message$/);
    if (request.method === 'POST' && widgetMatch) {
      const sbCfg = getSbConfig(env);
      const body = (await request.json().catch(() => ({}))) as {
        sessionId?: string;
        visitorName?: string;
        text?: string;
        hostname?: string;
        pageUrl?: string;
        systemHint?: string;
      };
      const text = String(body.text ?? '').trim();
      if (!text) return jsonResponse({ ok: false, error: 'text es requerido' }, 400);

      const originHeader = request.headers.get('Origin') || request.headers.get('Referer') || '';
      const detectedHost =
        extractHostname(body.hostname) ||
        extractHostname(body.pageUrl) ||
        extractHostname(originHeader) ||
        'web.dpana.com.ve';
      const sessionId =
        String(body.sessionId ?? '').trim() || `web_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;

      const routes = await listDomainBotRoutes(sbCfg);
      const resolved = resolveSystemOrigin({
        routes,
        explicitSystem: body.systemHint || null,
        sourceDomain: detectedHost,
        incomingText: text,
      });
      const effectiveRoute = resolved.route ?? routes.find((r) => r.isDefault) ?? routes[0] ?? null;
      const systemKey = resolved.systemKey === 'unclassified' ? (effectiveRoute?.systemKey ?? 'dpanasoft') : resolved.systemKey;
      const nowIso = new Date().toISOString();

      const sbState = await syncContactAndConversation(sbCfg, {
        channel: 'web_widget',
        waId: sessionId,
        name: body.visitorName?.trim() || `Visitante ${detectedHost}`,
        phone: detectedHost,
        lastPreview: text,
        lastMessageAtIso: nowIso,
        lastInboundAtIso: nowIso,
        incrementUnread: true,
        tagToAdd: effectiveRoute?.displayName || systemKey,
        sourceSystem: systemKey,
        sourceDomain: detectedHost,
        sourceConfidence: resolved.confidence === 'default' ? 'domain' : resolved.confidence,
      });

      const conversationId = sbState?.conversationId ?? sessionId;
      if (sbState) {
        await syncMessageRowToSupabase(sbCfg, {
          conversationId: sbState.conversationId,
          senderType: 'contact',
          text,
          msgType: 'text',
          sentAtIso: nowIso,
        });
      }

      const replies: string[] = [];
      if (!sbState?.botPaused) {
        const flowRes = await evaluateAndRunAutomationFlows({
          sbCfg,
          channel: 'web_widget',
          conversationId,
          contactName: body.visitorName?.trim() || 'visitante',
          incomingText: text,
          eventKind: 'dm',
          preferredFlowId: effectiveRoute?.flowId ?? null,
          domainSystemPrompt: effectiveRoute?.systemPrompt,
          ragFilterKeywords: effectiveRoute?.ragFilterKeywords,
          sourceSystem: systemKey,
          fallbackAiposUrl: env.AIPOS_API_URL,
          fallbackGeminiKey: env.GEMINI_API_KEY,
        });
        if (flowRes.matched && flowRes.replies.length > 0) {
          replies.push(...flowRes.replies);
        } else {
          const aiReply = await generateChannelAiReply({
            sbCfg,
            channel: 'web_widget',
            conversationId,
            incomingText: text,
            fallbackAiposUrl: env.AIPOS_API_URL,
            fallbackGeminiKey: env.GEMINI_API_KEY,
            domainSystemPrompt: effectiveRoute?.systemPrompt,
            ragFilterKeywords: effectiveRoute?.ragFilterKeywords,
            sourceSystem: systemKey,
            ignoreAutoReplyFlag: true,
          });
          if (aiReply) replies.push(aiReply);
        }
      }

      if (replies.length === 0) {
        replies.push(
          `¡Hola! Soy el asistente de ${effectiveRoute?.displayName ?? 'dPana Soft'}. Recibimos tu mensaje desde ${detectedHost}. Un asesor también puede atenderte por WhatsApp al ${env.SALES_WHATSAPP_HUMAN}.`
        );
      }

      if (sbState) {
        for (const rep of replies) {
          await syncMessageRowToSupabase(sbCfg, {
            conversationId: sbState.conversationId,
            senderType: 'bot',
            text: rep,
            msgType: 'text',
          });
        }
        await syncContactAndConversation(sbCfg, {
          channel: 'web_widget',
          waId: sessionId,
          name: body.visitorName?.trim() || `Visitante ${detectedHost}`,
          phone: detectedHost,
          lastPreview: replies[replies.length - 1],
          incrementUnread: false,
          sourceSystem: systemKey,
          sourceDomain: detectedHost,
        });
      }

      return jsonResponse({
        ok: true,
        widgetId: widgetMatch[1],
        sessionId,
        conversationId,
        sourceSystem: systemKey,
        sourceDomain: detectedHost,
        botName: effectiveRoute?.displayName ?? 'Kalixto IA',
        messages: replies.map((r) => ({ text: r })),
      });
    }

    // 6. Backfill histórico D1 -> Supabase (protegido por ADMIN_REPORT_PIN)
    if (request.method === 'POST' && url.pathname === '/api/crm/backfill-d1') {
      const pin = request.headers.get('x-admin-pin') ?? '';
      if (!env.ADMIN_REPORT_PIN || pin !== env.ADMIN_REPORT_PIN) {
        return jsonResponse({ error: 'Forbidden' }, 403);
      }
      const result = await backfillD1ToSupabase(env.DB, getSbConfig(env));
      return jsonResponse({ ok: true, ...result });
    }

    // 7. Meta Webhook Handshake (GET)
    if (request.method === 'GET' && url.pathname === '/webhook') {
      const mode = url.searchParams.get('hub.mode');
      const token = url.searchParams.get('hub.verify_token');
      const challenge = url.searchParams.get('hub.challenge');
      const expected = env.META_WEBHOOK_VERIFY_TOKEN ?? 'dpanasoft_wa_verify_2026';

      if (mode === 'subscribe' && token === expected && challenge) {
        return new Response(challenge, { status: 200 });
      }
      return new Response('Forbidden', { status: 403 });
    }

    // 8. Meta Webhook Event Receiver (POST)
    if (request.method === 'POST' && url.pathname === '/webhook') {
      const rawBody = await request.text();
      const webhookSecrets = [env.META_APP_SECRET, env.META_AIPOSTS_APP_SECRET].filter(
        (s): s is string => typeof s === 'string' && s.length > 0
      );
      if (webhookSecrets.length > 0) {
        const sig = request.headers.get('x-hub-signature-256');
        let valid = false;
        for (const sec of webhookSecrets) {
          if (await verifyMetaSignature(rawBody, sig, sec)) {
            valid = true;
            break;
          }
        }
        if (!valid) {
          console.warn(JSON.stringify({ event: 'webhook_invalid_signature' }));
          return jsonResponse({ error: 'Invalid signature' }, 401);
        }
      }

      let payload: MetaWebhookPayload;
      try {
        payload = JSON.parse(rawBody) as MetaWebhookPayload;
      } catch {
        return jsonResponse({ error: 'Invalid JSON' }, 400);
      }

      if (payload.object === 'page' || payload.object === 'instagram') {
        ctx.waitUntil(handleSocialMessagingWebhook(env, payload));
        return jsonResponse({ received: true });
      }

      if (payload.object !== 'whatsapp_business_account') {
        return jsonResponse({ received: true });
      }

      ctx.waitUntil(handleWebhookPayload(env, payload));
      return jsonResponse({ received: true });
    }

    return jsonResponse({ error: 'Not Found' }, 404);
  },
} satisfies ExportedHandler<Env>;

async function backfillD1ToSupabase(
  db: D1Database,
  sbCfg: SupabaseBridgeConfig
): Promise<{ syncedContacts: number; syncedMessages: number }> {
  const convsRes = await db
    .prepare(
      'SELECT cv.id AS d1_conv_id, cv.status, cv.last_message_at, c.id AS d1_contact_id, c.wa_id, c.name, c.phone FROM conversations cv JOIN contacts c ON cv.contact_id = c.id'
    )
    .all<{
      d1_conv_id: string;
      status: string;
      last_message_at: string;
      d1_contact_id: string;
      wa_id: string;
      name: string | null;
      phone: string;
    }>();

  let syncedContacts = 0;
  let syncedMessages = 0;

  for (const row of convsRes.results ?? []) {
    const msgsRes = await db
      .prepare('SELECT id, wa_message_id, direction, msg_type, body, created_at FROM messages WHERE conversation_id = ?1 ORDER BY created_at ASC')
      .bind(row.d1_conv_id)
      .all<{
        id: string;
        wa_message_id: string | null;
        direction: string;
        msg_type: string;
        body: string;
        created_at: string;
      }>();
    const msgs = msgsRes.results ?? [];
    const lastMsg = msgs[msgs.length - 1];
    const lastIso = (lastMsg?.created_at ?? row.last_message_at).replace(' ', 'T') + 'Z';

    const sbState = await syncContactAndConversation(sbCfg, {
      waId: row.wa_id,
      name: row.name,
      phone: row.phone,
      lastPreview: lastMsg?.body ?? 'Conversación WhatsApp',
      lastMessageAtIso: lastIso,
      incrementUnread: false,
      kalixtoMode: row.status === 'kalixto_active',
    });

    if (!sbState) continue;
    syncedContacts++;

    const inserted = await syncMessagesBatchToSupabase(
      sbCfg,
      msgs.map((m) => ({
        conversationId: sbState.conversationId,
        senderType: m.direction === 'inbound' ? 'contact' : m.msg_type === 'agent' ? 'agent' : 'bot',
        text: m.body,
        msgType: m.msg_type,
        externalMessageId: m.wa_message_id ?? `d1:${m.id}`,
        sentAtIso: m.created_at.replace(' ', 'T') + 'Z',
      }))
    );
    syncedMessages += inserted;
  }

  return { syncedContacts, syncedMessages };
}

async function handleWebhookPayload(env: Env, payload: MetaWebhookPayload): Promise<void> {
  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      if (change.field === 'smb_message_echoes') {
        const toWaId = change.value?.contacts?.[0]?.wa_id;
        if (toWaId) {
          await env.DB.prepare(
            "UPDATE conversations SET last_human_reply_at = datetime('now') WHERE contact_id IN (SELECT id FROM contacts WHERE wa_id = ?1)"
          )
            .bind(toWaId)
            .run();
        }
        continue;
      }

      if (change.field !== 'messages') continue;
      const value = change.value;
      if (!value?.messages?.length) continue;

      const contactName = value.contacts?.[0]?.profile?.name ?? null;
      const phoneNumberId = value.metadata?.phone_number_id ?? env.WHATSAPP_PHONE_NUMBER_ID;

      for (const m of value.messages) {
        if (!m.id || !m.from) continue;

        let text = '';
        let interactiveId: string | null = null;

        if (m.type === 'text') {
          text = m.text?.body ?? '';
        } else if (m.type === 'interactive') {
          interactiveId = m.interactive?.button_reply?.id ?? m.interactive?.list_reply?.id ?? null;
          text = m.interactive?.button_reply?.title ?? m.interactive?.list_reply?.title ?? '';
        } else if (m.type === 'button') {
          interactiveId = m.button?.payload ?? null;
          text = m.button?.text ?? '';
        } else {
          text = `[Mensaje tipo ${m.type ?? 'desconocido'}]`;
        }

        await processInboundWhatsAppMessage(
          env.DB,
          {
            ...env,
            WHATSAPP_PHONE_NUMBER_ID: phoneNumberId,
          },
          {
            waMessageId: m.id,
            fromWaId: m.from,
            contactName,
            msgType: m.type ?? 'text',
            text,
            interactiveId,
          }
        );
      }
    }
  }
}

async function handleSocialMessagingWebhook(
  env: Env,
  payload: MetaWebhookPayload
): Promise<void> {
  const sbCfg = getSbConfig(env);
  const channel: 'facebook' | 'instagram' =
    payload.object === 'instagram' ? 'instagram' : 'facebook';

  for (const entry of payload.entry ?? []) {
    for (const evt of entry.messaging ?? []) {
      const senderId = evt.sender?.id;
      const mid = evt.message?.mid;
      const text = evt.message?.text?.trim() || (evt.message ? '[Archivo multimedia]' : '');
      if (!senderId || !text || evt.message?.is_echo) continue;

      const sentAtIso = evt.timestamp
        ? new Date(evt.timestamp).toISOString()
        : new Date().toISOString();

      const domainRoutes = await listDomainBotRoutes(sbCfg);
      const initialSbState = await syncContactAndConversation(sbCfg, {
        channel,
        waId: senderId,
        name: null,
        phone: senderId,
        lastPreview: text,
        lastMessageAtIso: sentAtIso,
        lastInboundAtIso: sentAtIso,
        incrementUnread: true,
        tagToAdd: channel === 'instagram' ? 'Instagram' : 'Facebook',
      });
      const resolvedSocial = resolveSystemOrigin({
        routes: domainRoutes,
        existingSystem: initialSbState?.sourceSystem,
        existingDomain: initialSbState?.sourceDomain,
        systemLocked: Boolean(initialSbState?.systemLocked),
        incomingText: text,
      });
      const sbState =
        initialSbState && resolvedSocial.systemKey !== 'unclassified' && !initialSbState.systemLocked
          ? (await syncContactAndConversation(sbCfg, {
              channel,
              waId: senderId,
              name: null,
              phone: senderId,
              lastPreview: text,
              lastMessageAtIso: sentAtIso,
              lastInboundAtIso: sentAtIso,
              incrementUnread: false,
              sourceSystem: resolvedSocial.systemKey,
              sourceDomain: resolvedSocial.sourceDomain,
              sourceConfidence: resolvedSocial.confidence,
            })) ?? initialSbState
          : initialSbState;

      if (sbState) {
        await syncMessageRowToSupabase(sbCfg, {
          conversationId: sbState.conversationId,
          senderType: 'contact',
          text,
          msgType: 'text',
          sourceType: 'dm',
          externalMessageId: mid ? `meta:${channel}:${mid}` : undefined,
          sentAtIso,
        });

        // Respuesta automática: evaluar primero AutomationFlows de AIPosts si el canal lo permite
        if (!sbState.botPaused) {
          const policy = await getChannelBotPolicy(sbCfg, channel);
          let handledByFlow = false;
          const pageId = env.META_PAGE_ID || '1435390822995576';
          const sysToken = env.META_IG_PUBLISH_TOKEN || '';

          if (policy.aipostsEnabled) {
            const flowRes = await evaluateAndRunAutomationFlows({
              sbCfg,
              channel,
              conversationId: sbState.conversationId,
              contactName: senderId,
              incomingText: text,
              eventKind: 'dm',
              preferredFlowId:
                resolvedSocial.systemKey !== 'unclassified' ? resolvedSocial.route?.flowId : null,
              domainSystemPrompt: resolvedSocial.route?.systemPrompt,
              ragFilterKeywords: resolvedSocial.route?.ragFilterKeywords,
              sourceSystem: resolvedSocial.systemKey,
              fallbackAiposUrl: env.AIPOS_API_URL,
              fallbackGeminiKey: env.GEMINI_API_KEY,
            });
            if (flowRes.matched && flowRes.replies.length > 0 && sysToken) {
              const pageToken = await fetchPageAccessToken(pageId, sysToken);
              for (const replyText of flowRes.replies) {
                const sent = await sendMetaSocialMessage({
                  pageId,
                  pageAccessToken: pageToken,
                  recipientId: senderId,
                  text: replyText,
                }).catch(() => null);
                if (sent) {
                  handledByFlow = true;
                  await syncMessageRowToSupabase(sbCfg, {
                    conversationId: sbState.conversationId,
                    senderType: 'bot',
                    text: replyText,
                    msgType: 'text',
                    sourceType: 'dm',
                    externalMessageId: sent.messageId ? `meta:${channel}:${sent.messageId}` : undefined,
                  });
                }
              }
            }
          }

          if (!handledByFlow && (policy.workerEnabled || policy.executionMode === 'aiposts_only')) {
            const aiReply = await generateChannelAiReply({
              sbCfg,
              channel,
              conversationId: sbState.conversationId,
              incomingText: text,
              domainSystemPrompt: resolvedSocial.route?.systemPrompt,
              ragFilterKeywords: resolvedSocial.route?.ragFilterKeywords,
              sourceSystem: resolvedSocial.systemKey,
              fallbackAiposUrl: env.AIPOS_API_URL,
              fallbackGeminiKey: env.GEMINI_API_KEY,
            });
            if (aiReply && sysToken) {
              const pageToken = await fetchPageAccessToken(pageId, sysToken);
              const sent = await sendMetaSocialMessage({
                pageId,
                pageAccessToken: pageToken,
                recipientId: senderId,
                text: aiReply,
              }).catch(() => null);
              if (sent) {
                await syncMessageRowToSupabase(sbCfg, {
                  conversationId: sbState.conversationId,
                  senderType: 'bot',
                  text: aiReply,
                  msgType: 'text',
                  sourceType: 'dm',
                  externalMessageId: sent.messageId ? `meta:${channel}:${sent.messageId}` : undefined,
                });
              }
            }
          }
        }
      }
    }

    // Soportar comentarios en tiempo real vía entry[].changes[] (ej. Instagram comments consolidados por usuario)
    for (const ch of entry.changes ?? []) {
      if (ch.field !== 'comments' || channel !== 'instagram') continue;
      const val = ch.value as unknown as {
        id?: string;
        text?: string;
        media?: { id?: string };
        from?: { id?: string; username?: string };
      };
      const commentId = String(val?.id ?? '').trim();
      const body = String(val?.text ?? '').trim();
      const username = String(val?.from?.username ?? '').trim();
      const mediaId = String(val?.media?.id ?? '').trim();
      if (!commentId || !body || username.toLowerCase() === 'dpanasoftve') continue;

      const sentAtIso = new Date().toISOString();
      const displayName = username ? `@${username}` : `Instagram ${commentId.slice(-6)}`;
      const consolidatedWaId = val?.from?.id
        ? String(val.from.id)
        : username
          ? `handle:@${username.toLowerCase()}`
          : `ig_comment:${commentId}`;

      const commentDomainRoutes = await listDomainBotRoutes(sbCfg);
      const commentResolved = resolveSystemOrigin({
        routes: commentDomainRoutes,
        incomingText: body,
      });

      const sbState = await syncContactAndConversation(sbCfg, {
        channel: 'instagram',
        waId: consolidatedWaId,
        name: displayName,
        phone: displayName,
        lastPreview: `💬 ${body}`,
        lastMessageAtIso: sentAtIso,
        lastInboundAtIso: sentAtIso,
        incrementUnread: true,
        tagToAdd: 'Instagram',
        threadKey: mediaId ? `post:${mediaId}` : `post_cmt:${commentId}`,
        threadKind: 'post_comment',
        ...(commentResolved.systemKey !== 'unclassified'
          ? {
              sourceSystem: commentResolved.systemKey,
              sourceDomain: commentResolved.sourceDomain,
              sourceConfidence: commentResolved.confidence,
            }
          : {}),
      });

      if (sbState) {
        await syncMessageRowToSupabase(sbCfg, {
          conversationId: sbState.conversationId,
          senderType: 'contact',
          text: body,
          msgType: 'text',
          sourceType: 'post_comment',
          sourceExternalPostId: mediaId || undefined,
          sourceExternalCommentId: commentId,
          externalMessageId: `meta:ig_comment:${commentId}`,
          sentAtIso,
        });

        if (!sbState.botPaused) {
          const policy = await getChannelBotPolicy(sbCfg, 'instagram');
          let handledByFlow = false;
          const pageId = env.META_PAGE_ID || '1435390822995576';
          const sysToken = env.META_IG_PUBLISH_TOKEN || '';

          if (policy.aipostsEnabled && sysToken) {
            const flowRes = await evaluateAndRunAutomationFlows({
              sbCfg,
              channel: 'instagram',
              conversationId: sbState.conversationId,
              contactName: displayName,
              incomingText: body,
              eventKind: 'post_comment',
              externalPostId: mediaId || undefined,
              fallbackAiposUrl: env.AIPOS_API_URL,
              fallbackGeminiKey: env.GEMINI_API_KEY,
            });
            if (flowRes.matched && (flowRes.replies.length > 0 || flowRes.autoPublicCommentReply)) {
              const pageToken = await fetchPageAccessToken(pageId, sysToken);
              if (flowRes.autoPublicCommentReply) {
                const autoPubRes = await fetch(
                  `https://graph.facebook.com/v22.0/${encodeURIComponent(commentId)}/replies`,
                  {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      message: flowRes.autoPublicCommentReply,
                      access_token: sysToken,
                    }),
                  }
                ).catch(() => null);
                if (autoPubRes?.ok) {
                  handledByFlow = true;
                  const pubJson = (await autoPubRes.json().catch(() => ({}))) as { id?: string };
                  await syncMessageRowToSupabase(sbCfg, {
                    conversationId: sbState.conversationId,
                    senderType: 'bot',
                    text: flowRes.autoPublicCommentReply,
                    msgType: 'text',
                    sourceType: 'post_comment',
                    sourceExternalPostId: mediaId || undefined,
                    sourceExternalCommentId: commentId,
                    replyTarget: 'comment',
                    externalMessageId: pubJson.id ? `meta:instagram:flow_pub:${pubJson.id}` : undefined,
                  });
                }
              }
              for (const replyText of flowRes.replies) {
                const sent = await sendInstagramCommentReply({
                  commentId,
                  pageId,
                  pageAccessToken: pageToken,
                  sysToken,
                  text: replyText,
                  allowPublicFallback: true,
                  preferPublicReply: !flowRes.autoPublicCommentReply,
                }).catch(() => null);
                if (sent) {
                  handledByFlow = true;
                  await syncMessageRowToSupabase(sbCfg, {
                    conversationId: sbState.conversationId,
                    senderType: 'bot',
                    text: replyText,
                    msgType: 'text',
                    sourceType: sent.mode === 'private_reply' ? 'dm' : 'post_comment',
                    sourceExternalPostId: mediaId || undefined,
                    sourceExternalCommentId: commentId,
                    replyTarget: sent.mode === 'private_reply' ? 'dm' : 'comment',
                    externalMessageId: sent.externalId ? `meta:instagram:flow:${sent.externalId}` : undefined,
                  });
                }
              }
            }
          }

          if (!handledByFlow && (policy.workerEnabled || policy.executionMode === 'aiposts_only')) {
            const aiReply = await generateChannelAiReply({
              sbCfg,
              channel: 'instagram',
              conversationId: sbState.conversationId,
              incomingText: body,
              fallbackAiposUrl: env.AIPOS_API_URL,
              fallbackGeminiKey: env.GEMINI_API_KEY,
            });
            if (aiReply && sysToken) {
              const pageToken = await fetchPageAccessToken(pageId, sysToken);
              const sent = await sendInstagramCommentReply({
                commentId,
                pageId,
                pageAccessToken: pageToken,
                sysToken,
                text: aiReply,
                allowPublicFallback: true,
                preferPublicReply: true,
              }).catch(() => null);
              if (sent) {
                await syncMessageRowToSupabase(sbCfg, {
                  conversationId: sbState.conversationId,
                  senderType: 'bot',
                  text: aiReply,
                  msgType: 'text',
                  sourceType: sent.mode === 'private_reply' ? 'dm' : 'post_comment',
                  sourceExternalPostId: mediaId || undefined,
                  sourceExternalCommentId: commentId,
                  replyTarget: sent.mode === 'private_reply' ? 'dm' : 'comment',
                  externalMessageId: sent.externalId ? `meta:instagram:ai:${sent.externalId}` : undefined,
                });
              }
            }
          }
        }
      }
    }
  }
}
