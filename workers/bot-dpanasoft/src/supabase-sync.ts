// Fecha y hora: 2026-12-08 14:30:00-04:00
// Puente bidireccional en vivo entre Cloudflare Worker (Kalixto + D1) y Supabase CRM (AIPosts)

export interface SupabaseBridgeConfig {
  supabaseUrl?: string;
  supabaseSecretKey?: string;
  supabasePublishableKey?: string;
  workspaceId: string;
}

export interface SyncedConversationState {
  contactId: string;
  conversationId: string;
  botPaused: boolean;
}

function sbHeaders(secretKey: string, extra?: Record<string, string>): Record<string, string> {
  return {
    apikey: secretKey,
    'Content-Type': 'application/json',
    ...extra,
  };
}

/**
 * Sincroniza (upsert) un contacto + conversación de WhatsApp en Supabase y devuelve su estado `bot_paused`.
 */
export async function syncContactAndConversation(
  cfg: SupabaseBridgeConfig,
  params: {
    channel?: 'whatsapp' | 'instagram' | 'facebook';
    waId: string;
    name: string | null;
    phone: string;
    lastPreview: string;
    lastMessageAtIso?: string;
    incrementUnread?: boolean;
    kalixtoMode?: boolean;
    tagToAdd?: string;
  }
): Promise<SyncedConversationState | null> {
  if (!cfg.supabaseUrl || !cfg.supabaseSecretKey) return null;
  const base = cfg.supabaseUrl.replace(/\/$/, '');
  const h = sbHeaders(cfg.supabaseSecretKey);
  const ch = params.channel ?? 'whatsapp';

  try {
    // 1. Buscar o crear contacto
    const findContactRes = await fetch(
      `${base}/rest/v1/contacts?workspace_id=eq.${cfg.workspaceId}&primary_channel=eq.${ch}&external_id=eq.${encodeURIComponent(params.waId)}&select=id,tags,full_name`,
      { headers: h }
    );
    const existingContacts = (await findContactRes.json()) as Array<{
      id: string;
      tags?: string[];
      full_name?: string;
    }>;

    const defaultTag = ch === 'whatsapp' ? 'WhatsApp' : ch === 'instagram' ? 'Instagram' : 'Facebook';
    let contactId: string;
    if (Array.isArray(existingContacts) && existingContacts.length > 0) {
      contactId = existingContacts[0].id;
      const mergedTags = Array.from(
        new Set([...(existingContacts[0].tags ?? [defaultTag]), ...(params.tagToAdd ? [params.tagToAdd] : [])])
      );
      await fetch(`${base}/rest/v1/contacts?id=eq.${contactId}`, {
        method: 'PATCH',
        headers: h,
        body: JSON.stringify({
          ...(params.name ? { full_name: params.name } : {}),
          tags: mergedTags,
          last_inbound_at: params.lastMessageAtIso ?? new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }),
      });
    } else {
      const createContactRes = await fetch(`${base}/rest/v1/contacts`, {
        method: 'POST',
        headers: sbHeaders(cfg.supabaseSecretKey, { Prefer: 'return=representation' }),
        body: JSON.stringify({
          workspace_id: cfg.workspaceId,
          full_name: params.name || params.phone,
          handle: params.phone,
          primary_channel: ch,
          external_id: params.waId,
          phone: ch === 'whatsapp' ? params.phone : null,
          tags: params.tagToAdd ? [defaultTag, params.tagToAdd] : [defaultTag],
          crm_categories: ['lead'],
          subscribed: true,
          last_inbound_at: params.lastMessageAtIso ?? new Date().toISOString(),
        }),
      });
      const createdArr = (await createContactRes.json()) as Array<{ id: string }>;
      if (!Array.isArray(createdArr) || !createdArr[0]?.id) return null;
      contactId = createdArr[0].id;
    }

    // 2. Buscar o crear conversación
    const findConvRes = await fetch(
      `${base}/rest/v1/conversations?workspace_id=eq.${cfg.workspaceId}&contact_id=eq.${contactId}&channel=eq.${ch}&select=id,bot_paused,unread_count`,
      { headers: h }
    );
    const existingConvs = (await findConvRes.json()) as Array<{
      id: string;
      bot_paused: boolean;
      unread_count: number;
    }>;

    if (Array.isArray(existingConvs) && existingConvs.length > 0) {
      const conv = existingConvs[0];
      const nextUnread = params.incrementUnread ? (conv.unread_count ?? 0) + 1 : conv.unread_count ?? 0;
      await fetch(`${base}/rest/v1/conversations?id=eq.${conv.id}`, {
        method: 'PATCH',
        headers: h,
        body: JSON.stringify({
          last_message_preview: params.lastPreview.slice(0, 180),
          last_message_at: params.lastMessageAtIso ?? new Date().toISOString(),
          unread_count: nextUnread,
          ...(typeof params.kalixtoMode === 'boolean' ? { kalixto_mode: params.kalixtoMode } : {}),
        }),
      });
      return { contactId, conversationId: conv.id, botPaused: Boolean(conv.bot_paused) };
    }

    const createConvRes = await fetch(`${base}/rest/v1/conversations`, {
      method: 'POST',
      headers: sbHeaders(cfg.supabaseSecretKey, { Prefer: 'return=representation' }),
      body: JSON.stringify({
        workspace_id: cfg.workspaceId,
        contact_id: contactId,
        channel: ch,
        status: 'open',
        bot_paused: false,
        unread_count: params.incrementUnread ? 1 : 0,
        last_message_preview: params.lastPreview.slice(0, 180),
        last_message_at: params.lastMessageAtIso ?? new Date().toISOString(),
        kalixto_mode: Boolean(params.kalixtoMode),
      }),
    });
    const createdConvArr = (await createConvRes.json()) as Array<{ id: string; bot_paused: boolean }>;
    if (!Array.isArray(createdConvArr) || !createdConvArr[0]?.id) return null;
    return {
      contactId,
      conversationId: createdConvArr[0].id,
      botPaused: Boolean(createdConvArr[0].bot_paused),
    };
  } catch (err) {
    console.error(JSON.stringify({ event: 'supabase_sync_contact_error', error: String(err) }));
    return null;
  }
}

/**
 * Inserta un mensaje idempotente en public.messages de Supabase (dispara Supabase Realtime al CRM).
 */
export async function syncMessageRowToSupabase(
  cfg: SupabaseBridgeConfig,
  params: {
    conversationId: string;
    senderType: 'contact' | 'bot' | 'agent';
    text: string;
    msgType?: string;
    externalMessageId?: string;
    sentAtIso?: string;
  }
): Promise<string | null> {
  if (!cfg.supabaseUrl || !cfg.supabaseSecretKey) return null;
  const base = cfg.supabaseUrl.replace(/\/$/, '');
  const qs = params.externalMessageId ? '?on_conflict=external_message_id' : '';
  try {
    const res = await fetch(`${base}/rest/v1/messages${qs}`, {
      method: 'POST',
      headers: sbHeaders(cfg.supabaseSecretKey, {
        Prefer: params.externalMessageId
          ? 'resolution=ignore-duplicates,return=representation'
          : 'return=representation',
      }),
      body: JSON.stringify({
        workspace_id: cfg.workspaceId,
        conversation_id: params.conversationId,
        sender_type: params.senderType,
        text: params.text.slice(0, 4000),
        msg_type: params.msgType ?? 'text',
        ...(params.externalMessageId ? { external_message_id: params.externalMessageId } : {}),
        sent_at: params.sentAtIso ?? new Date().toISOString(),
      }),
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{ id: string }>;
    return rows[0]?.id ?? null;
  } catch (err) {
    console.error(JSON.stringify({ event: 'supabase_sync_msg_error', error: String(err) }));
    return null;
  }
}

/**
 * Inserta un lote de mensajes idempotentes en UNA sola llamada HTTP a PostgREST (evita límite de 50 subrequests en Workers).
 */
export async function syncMessagesBatchToSupabase(
  cfg: SupabaseBridgeConfig,
  items: Array<{
    conversationId: string;
    senderType: 'contact' | 'bot' | 'agent';
    text: string;
    msgType?: string;
    externalMessageId: string;
    sentAtIso: string;
  }>
): Promise<number> {
  if (!cfg.supabaseUrl || !cfg.supabaseSecretKey || !items.length) return 0;
  const base = cfg.supabaseUrl.replace(/\/$/, '');
  try {
    const res = await fetch(`${base}/rest/v1/messages?on_conflict=external_message_id`, {
      method: 'POST',
      headers: sbHeaders(cfg.supabaseSecretKey, {
        Prefer: 'resolution=ignore-duplicates,return=representation',
      }),
      body: JSON.stringify(
        items.map((p) => ({
          workspace_id: cfg.workspaceId,
          conversation_id: p.conversationId,
          sender_type: p.senderType,
          text: p.text.slice(0, 4000),
          msg_type: p.msgType ?? 'text',
          external_message_id: p.externalMessageId,
          sent_at: p.sentAtIso,
        }))
      ),
    });
    if (!res.ok) {
      const errTxt = await res.text();
      console.error(JSON.stringify({ event: 'supabase_sync_batch_error', status: res.status, body: errTxt }));
      return 0;
    }
    const rows = (await res.json()) as Array<{ id: string }>;
    return Array.isArray(rows) ? rows.length : 0;
  } catch (err) {
    console.error(JSON.stringify({ event: 'supabase_sync_batch_exception', error: String(err) }));
    return 0;
  }
}

/**
 * Valida un JWT de usuario de Supabase enviado desde el navegador de AIPosts.
 */
export async function verifySupabaseUserJwt(
  cfg: SupabaseBridgeConfig,
  bearerHeader: string | null
): Promise<{ userId: string; email: string } | null> {
  if (!cfg.supabaseUrl || !cfg.supabasePublishableKey || !bearerHeader?.startsWith('Bearer ')) {
    return null;
  }
  const jwt = bearerHeader.slice(7).trim();
  if (!jwt) return null;

  try {
    const res = await fetch(`${cfg.supabaseUrl.replace(/\/$/, '')}/auth/v1/user`, {
      headers: {
        apikey: cfg.supabasePublishableKey,
        Authorization: `Bearer ${jwt}`,
      },
    });
    if (!res.ok) return null;
    const user = (await res.json()) as { id?: string; email?: string };
    if (!user.id) return null;
    return { userId: user.id, email: user.email ?? '' };
  } catch {
    return null;
  }
}

/**
 * Comprueba que el usuario autenticado es miembro del workspace dueño de la conversación y devuelve los datos del contacto.
 */
export async function resolveAuthorizedConversation(
  cfg: SupabaseBridgeConfig,
  userId: string,
  conversationId: string
): Promise<{
  conversationId: string;
  workspaceId: string;
  contactId: string;
  channel: string;
  waId: string;
  phone: string;
} | null> {
  if (!cfg.supabaseUrl || !cfg.supabaseSecretKey) return null;
  const base = cfg.supabaseUrl.replace(/\/$/, '');
  const h = sbHeaders(cfg.supabaseSecretKey);

  const convRes = await fetch(
    `${base}/rest/v1/conversations?id=eq.${encodeURIComponent(conversationId)}&select=id,workspace_id,contact_id,channel`,
    { headers: h }
  );
  const convRows = (await convRes.json()) as Array<{
    id: string;
    workspace_id: string;
    contact_id: string;
    channel: string;
  }>;
  const conv = convRows[0];
  if (!conv) return null;

  const memRes = await fetch(
    `${base}/rest/v1/workspace_members?workspace_id=eq.${conv.workspace_id}&user_id=eq.${userId}&select=role`,
    { headers: h }
  );
  const memRows = (await memRes.json()) as Array<{ role: string }>;
  if (!memRows.length) return null;

  const contactRes = await fetch(
    `${base}/rest/v1/contacts?id=eq.${conv.contact_id}&select=id,external_id,phone,handle`,
    { headers: h }
  );
  const contactRows = (await contactRes.json()) as Array<{
    id: string;
    external_id?: string | null;
    phone?: string | null;
    handle?: string | null;
  }>;
  const contact = contactRows[0];
  if (!contact) return null;

  const rawId = contact.external_id || contact.phone || contact.handle || '';
  const waId = conv.channel === 'whatsapp' ? rawId.replace(/[^\d]/g, '') : rawId.trim();
  if (!waId) return null;

  return {
    conversationId: conv.id,
    workspaceId: conv.workspace_id,
    contactId: contact.id,
    channel: conv.channel,
    waId,
    phone: contact.phone || (conv.channel === 'whatsapp' ? `+${waId}` : waId),
  };
}

/**
 * Verifica pertenencia del usuario autenticado al workspace y obtiene credenciales del canal (ej. Instagram).
 */
export async function resolveWorkspaceChannelForPublish(
  cfg: SupabaseBridgeConfig,
  userId: string,
  workspaceId: string,
  channelType: 'instagram' | 'facebook'
): Promise<{
  authorized: boolean;
  externalId: string | null;
  accessToken: string | null;
  handle: string | null;
}> {
  if (!cfg.supabaseUrl || !cfg.supabaseSecretKey) {
    return { authorized: false, externalId: null, accessToken: null, handle: null };
  }
  const base = cfg.supabaseUrl.replace(/\/$/, '');
  const h = sbHeaders(cfg.supabaseSecretKey);

  const memRes = await fetch(
    `${base}/rest/v1/workspace_members?workspace_id=eq.${encodeURIComponent(workspaceId)}&user_id=eq.${encodeURIComponent(userId)}&select=role`,
    { headers: h }
  );
  const memRows = (await memRes.json().catch(() => [])) as Array<{ role: string }>;
  if (!Array.isArray(memRows) || !memRows.length) {
    return { authorized: false, externalId: null, accessToken: null, handle: null };
  }

  const chRes = await fetch(
    `${base}/rest/v1/connected_channels?workspace_id=eq.${encodeURIComponent(workspaceId)}&type=eq.${channelType}&select=external_account_id,ig_user_id,page_id,encrypted_token,handle`,
    { headers: h }
  );
  const chRows = (await chRes.json().catch(() => [])) as Array<{
    external_account_id?: string | null;
    ig_user_id?: string | null;
    page_id?: string | null;
    encrypted_token?: string | null;
    handle?: string | null;
  }>;
  const ch = chRows[0];
  const externalId =
    channelType === 'instagram'
      ? ch?.ig_user_id || ch?.external_account_id || null
      : ch?.page_id || ch?.external_account_id || null;

  return {
    authorized: true,
    externalId,
    accessToken: ch?.encrypted_token || null,
    handle: ch?.handle || null,
  };
}
