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
  sourceSystem?: string;
  sourceDomain?: string | null;
  systemLocked?: boolean;
  lastInboundAt?: string | null;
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
    channel?: 'whatsapp' | 'instagram' | 'facebook' | 'web_widget';
    waId: string;
    name: string | null;
    phone: string;
    lastPreview: string;
    lastMessageAtIso?: string;
    lastInboundAtIso?: string;
    incrementUnread?: boolean;
    kalixtoMode?: boolean;
    tagToAdd?: string;
    threadKey?: string;
    threadKind?: 'dm' | 'post_comment';
    sourcePostId?: string | null;
    sourceSystem?: string;
    sourceDomain?: string | null;
    sourceConfidence?: 'manual' | 'domain' | 'outbound' | 'keyword' | 'default';
    systemLocked?: boolean;
  }
): Promise<SyncedConversationState | null> {
  if (!cfg.supabaseUrl || !cfg.supabaseSecretKey) return null;
  const base = cfg.supabaseUrl.replace(/\/$/, '');
  const h = sbHeaders(cfg.supabaseSecretKey);
  const ch = params.channel ?? 'whatsapp';
  const threadKey = params.threadKey?.trim() || 'dm';
  const threadKind = params.threadKind ?? (threadKey.startsWith('post:') ? 'post_comment' : 'dm');

  try {
    // 1. Buscar o crear contacto (consolidando primero por external_id y luego por handle para Instagram/Facebook)
    const findContactRes = await fetch(
      `${base}/rest/v1/contacts?workspace_id=eq.${cfg.workspaceId}&primary_channel=eq.${ch}&external_id=eq.${encodeURIComponent(params.waId)}&select=id,tags,full_name,external_id`,
      { headers: h }
    );
    let existingContacts = (await findContactRes.json()) as Array<{
      id: string;
      tags?: string[];
      full_name?: string;
      external_id?: string | null;
    }>;

    if ((!Array.isArray(existingContacts) || existingContacts.length === 0) && (ch === 'instagram' || ch === 'facebook') && params.phone.trim()) {
      const normalizedHandle = params.phone.trim();
      const byHandleRes = await fetch(
        `${base}/rest/v1/contacts?workspace_id=eq.${cfg.workspaceId}&primary_channel=eq.${ch}&handle=ilike.${encodeURIComponent(normalizedHandle)}&select=id,tags,full_name,external_id&limit=1`,
        { headers: h }
      );
      const byHandleRows = (await byHandleRes.json().catch(() => [])) as typeof existingContacts;
      if (Array.isArray(byHandleRows) && byHandleRows.length > 0) {
        existingContacts = byHandleRows;
      }
    }

    const defaultTag =
      ch === 'whatsapp'
        ? 'WhatsApp'
        : ch === 'instagram'
          ? 'Instagram'
          : ch === 'facebook'
            ? 'Facebook'
            : 'Web';
    let contactId: string;
    if (Array.isArray(existingContacts) && existingContacts.length > 0) {
      contactId = existingContacts[0].id;
      const mergedTags = Array.from(
        new Set([...(existingContacts[0].tags ?? [defaultTag]), ...(params.tagToAdd ? [params.tagToAdd] : [])])
      );
      const shouldUpgradeExternalId =
        params.waId &&
        !params.waId.startsWith('ig_comment:') &&
        !params.waId.startsWith('handle:') &&
        (!existingContacts[0].external_id ||
          existingContacts[0].external_id.startsWith('ig_comment:') ||
          existingContacts[0].external_id.startsWith('handle:'));
      await fetch(`${base}/rest/v1/contacts?id=eq.${contactId}`, {
        method: 'PATCH',
        headers: h,
        body: JSON.stringify({
          ...(params.name ? { full_name: params.name } : {}),
          ...(shouldUpgradeExternalId ? { external_id: params.waId } : {}),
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

    // 2. Buscar o crear conversación (separada por thread_key: 'dm' vs 'post:<external_post_id>')
    let findConvRes = await fetch(
      `${base}/rest/v1/conversations?workspace_id=eq.${cfg.workspaceId}&contact_id=eq.${contactId}&channel=eq.${ch}&thread_key=eq.${encodeURIComponent(threadKey)}&select=id,bot_paused,unread_count,source_system,source_domain,system_locked,last_inbound_at`,
      { headers: h }
    );
    let hasSystemCols = findConvRes.ok;
    if (!findConvRes.ok) {
      findConvRes = await fetch(
        `${base}/rest/v1/conversations?workspace_id=eq.${cfg.workspaceId}&contact_id=eq.${contactId}&channel=eq.${ch}&thread_key=eq.${encodeURIComponent(threadKey)}&select=id,bot_paused,unread_count`,
        { headers: h }
      );
    }
    const existingConvs = (await findConvRes.json().catch(() => [])) as Array<{
      id: string;
      bot_paused: boolean;
      unread_count: number;
      source_system?: string;
      source_domain?: string | null;
      system_locked?: boolean;
      last_inbound_at?: string | null;
    }>;

    if (Array.isArray(existingConvs) && existingConvs.length > 0) {
      const conv = existingConvs[0];
      const nextUnread = params.incrementUnread ? (conv.unread_count ?? 0) + 1 : conv.unread_count ?? 0;
      const canUpdateSystem = hasSystemCols && (!conv.system_locked || params.systemLocked === true);
      const patchPayload: Record<string, unknown> = {
        last_message_preview: params.lastPreview.slice(0, 180),
        last_message_at: params.lastMessageAtIso ?? new Date().toISOString(),
        unread_count: nextUnread,
        thread_kind: threadKind,
        ...(params.sourcePostId ? { source_post_id: params.sourcePostId } : {}),
        ...(typeof params.kalixtoMode === 'boolean' ? { kalixto_mode: params.kalixtoMode } : {}),
      };
      if (hasSystemCols) {
        if (params.lastInboundAtIso) patchPayload.last_inbound_at = params.lastInboundAtIso;
        if (canUpdateSystem && params.sourceSystem) {
          patchPayload.source_system = params.sourceSystem;
          if (params.sourceDomain !== undefined) patchPayload.source_domain = params.sourceDomain;
          if (params.sourceConfidence) patchPayload.source_confidence = params.sourceConfidence;
          if (typeof params.systemLocked === 'boolean') patchPayload.system_locked = params.systemLocked;
        }
      }
      await fetch(`${base}/rest/v1/conversations?id=eq.${conv.id}`, {
        method: 'PATCH',
        headers: h,
        body: JSON.stringify(patchPayload),
      });
      return {
        contactId,
        conversationId: conv.id,
        botPaused: Boolean(conv.bot_paused),
        sourceSystem:
          canUpdateSystem && params.sourceSystem ? params.sourceSystem : (conv.source_system ?? 'unclassified'),
        sourceDomain:
          canUpdateSystem && params.sourceDomain !== undefined
            ? params.sourceDomain
            : (conv.source_domain ?? null),
        systemLocked:
          typeof params.systemLocked === 'boolean' ? params.systemLocked : Boolean(conv.system_locked),
        lastInboundAt: params.lastInboundAtIso ?? conv.last_inbound_at ?? null,
      };
    }

    const createPayload: Record<string, unknown> = {
      workspace_id: cfg.workspaceId,
      contact_id: contactId,
      channel: ch,
      thread_key: threadKey,
      thread_kind: threadKind,
      ...(params.sourcePostId ? { source_post_id: params.sourcePostId } : {}),
      status: 'open',
      bot_paused: false,
      unread_count: params.incrementUnread ? 1 : 0,
      last_message_preview: params.lastPreview.slice(0, 180),
      last_message_at: params.lastMessageAtIso ?? new Date().toISOString(),
      kalixto_mode: Boolean(params.kalixtoMode),
    };
    if (hasSystemCols) {
      if (params.sourceSystem) createPayload.source_system = params.sourceSystem;
      if (params.sourceDomain) createPayload.source_domain = params.sourceDomain;
      if (params.sourceConfidence) createPayload.source_confidence = params.sourceConfidence;
      if (typeof params.systemLocked === 'boolean') createPayload.system_locked = params.systemLocked;
      if (params.lastInboundAtIso) createPayload.last_inbound_at = params.lastInboundAtIso;
    }

    const createConvRes = await fetch(`${base}/rest/v1/conversations`, {
      method: 'POST',
      headers: sbHeaders(cfg.supabaseSecretKey, { Prefer: 'return=representation' }),
      body: JSON.stringify(createPayload),
    });
    const createdConvArr = (await createConvRes.json().catch(() => [])) as Array<{
      id: string;
      bot_paused: boolean;
      source_system?: string;
      source_domain?: string | null;
      system_locked?: boolean;
      last_inbound_at?: string | null;
    }>;
    if (!Array.isArray(createdConvArr) || !createdConvArr[0]?.id) return null;
    return {
      contactId,
      conversationId: createdConvArr[0].id,
      botPaused: Boolean(createdConvArr[0].bot_paused),
      sourceSystem: createdConvArr[0].source_system ?? params.sourceSystem ?? 'unclassified',
      sourceDomain: createdConvArr[0].source_domain ?? params.sourceDomain ?? null,
      systemLocked: Boolean(createdConvArr[0].system_locked ?? params.systemLocked),
      lastInboundAt: createdConvArr[0].last_inbound_at ?? params.lastInboundAtIso ?? null,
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
    mediaUrl?: string;
    attachmentName?: string;
    attachmentMime?: string;
    sourceType?: 'dm' | 'post_comment';
    sourcePostId?: string;
    sourceExternalPostId?: string;
    sourceExternalCommentId?: string;
    replyTarget?: 'dm' | 'comment';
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
        ...(params.mediaUrl ? { media_url: params.mediaUrl } : {}),
        ...(params.attachmentName ? { attachment_name: params.attachmentName } : {}),
        ...(params.attachmentMime ? { attachment_mime: params.attachmentMime } : {}),
        source_type: params.sourceType ?? 'dm',
        ...(params.sourcePostId ? { source_post_id: params.sourcePostId } : {}),
        ...(params.sourceExternalPostId ? { source_external_post_id: params.sourceExternalPostId } : {}),
        ...(params.sourceExternalCommentId ? { source_external_comment_id: params.sourceExternalCommentId } : {}),
        ...(params.replyTarget ? { reply_target: params.replyTarget } : {}),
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
 * Inserta o fusiona un lote de mensajes idempotentes en UNA sola llamada HTTP a PostgREST.
 */
export async function syncMessagesBatchToSupabase(
  cfg: SupabaseBridgeConfig,
  items: Array<{
    conversationId: string;
    senderType: 'contact' | 'bot' | 'agent';
    text: string;
    msgType?: string;
    mediaUrl?: string;
    attachmentName?: string;
    attachmentMime?: string;
    sourceType?: 'dm' | 'post_comment';
    sourcePostId?: string;
    sourceExternalPostId?: string;
    sourceExternalCommentId?: string;
    replyTarget?: 'dm' | 'comment';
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
        Prefer: 'resolution=merge-duplicates,return=representation',
      }),
      body: JSON.stringify(
        items.map((p) => ({
          workspace_id: cfg.workspaceId,
          conversation_id: p.conversationId,
          sender_type: p.senderType,
          text: p.text.slice(0, 4000),
          msg_type: p.msgType ?? 'text',
          ...(p.mediaUrl ? { media_url: p.mediaUrl } : {}),
          ...(p.attachmentName ? { attachment_name: p.attachmentName } : {}),
          ...(p.attachmentMime ? { attachment_mime: p.attachmentMime } : {}),
          source_type: p.sourceType ?? 'dm',
          ...(p.sourcePostId ? { source_post_id: p.sourcePostId } : {}),
          ...(p.sourceExternalPostId ? { source_external_post_id: p.sourceExternalPostId } : {}),
          ...(p.sourceExternalCommentId ? { source_external_comment_id: p.sourceExternalCommentId } : {}),
          ...(p.replyTarget ? { reply_target: p.replyTarget } : {}),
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
  threadKind: 'dm' | 'post_comment';
  threadKey: string;
  sourcePostId?: string | null;
} | null> {
  if (!cfg.supabaseUrl || !cfg.supabaseSecretKey) return null;
  const base = cfg.supabaseUrl.replace(/\/$/, '');
  const h = sbHeaders(cfg.supabaseSecretKey);

  const convRes = await fetch(
    `${base}/rest/v1/conversations?id=eq.${encodeURIComponent(conversationId)}&select=id,workspace_id,contact_id,channel,thread_kind,thread_key,source_post_id`,
    { headers: h }
  );
  const convRows = (await convRes.json()) as Array<{
    id: string;
    workspace_id: string;
    contact_id: string;
    channel: string;
    thread_kind?: 'dm' | 'post_comment';
    thread_key?: string;
    source_post_id?: string | null;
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
    threadKind: conv.thread_kind === 'post_comment' ? 'post_comment' : 'dm',
    threadKey: conv.thread_key || 'dm',
    sourcePostId: conv.source_post_id ?? null,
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

/**
 * Fusiona conversaciones antiguas de Instagram duplicadas por comentario (`ig_comment:*`)
 * del mismo usuario (`handle` idéntico) dentro de una única conversación por usuario.
 */
export async function mergeDuplicateInstagramConversations(cfg: SupabaseBridgeConfig): Promise<void> {
  if (!cfg.supabaseUrl || !cfg.supabaseSecretKey) return;
  const base = cfg.supabaseUrl.replace(/\/$/, '');
  const h = sbHeaders(cfg.supabaseSecretKey);

  try {
    const contactsRes = await fetch(
      `${base}/rest/v1/contacts?workspace_id=eq.${encodeURIComponent(cfg.workspaceId)}&primary_channel=eq.instagram&select=id,handle,external_id,created_at&order=created_at.asc`,
      { headers: h }
    );
    const contacts = (await contactsRes.json().catch(() => [])) as Array<{
      id: string;
      handle?: string | null;
      external_id?: string | null;
      created_at?: string;
    }>;
    if (!Array.isArray(contacts) || contacts.length < 2) return;

    const groups = new Map<string, typeof contacts>();
    for (const c of contacts) {
      const key = (c.handle ?? '').trim().toLowerCase();
      if (!key) continue;
      const arr = groups.get(key) ?? [];
      arr.push(c);
      groups.set(key, arr);
    }

    for (const [, list] of groups) {
      if (list.length < 2) continue;
      const primary =
        list.find((c) => c.external_id && !c.external_id.startsWith('ig_comment:')) ?? list[0];
      const duplicates = list.filter((c) => c.id !== primary.id);
      if (!duplicates.length) continue;

      const primConvRes = await fetch(
        `${base}/rest/v1/conversations?workspace_id=eq.${encodeURIComponent(cfg.workspaceId)}&contact_id=eq.${primary.id}&channel=eq.instagram&select=id,unread_count`,
        { headers: h }
      );
      const primConvs = (await primConvRes.json().catch(() => [])) as Array<{
        id: string;
        unread_count?: number;
      }>;
      const primConvId = primConvs[0]?.id;
      if (!primConvId) continue;

      for (const dup of duplicates) {
        const dupConvRes = await fetch(
          `${base}/rest/v1/conversations?workspace_id=eq.${encodeURIComponent(cfg.workspaceId)}&contact_id=eq.${dup.id}&channel=eq.instagram&select=id`,
          { headers: h }
        );
        const dupConvs = (await dupConvRes.json().catch(() => [])) as Array<{ id: string }>;
        for (const dc of dupConvs) {
          await fetch(`${base}/rest/v1/messages?conversation_id=eq.${dc.id}`, {
            method: 'PATCH',
            headers: h,
            body: JSON.stringify({ conversation_id: primConvId }),
          });
          await fetch(`${base}/rest/v1/conversations?id=eq.${dc.id}`, {
            method: 'DELETE',
            headers: h,
          });
        }
        await fetch(`${base}/rest/v1/contacts?id=eq.${dup.id}`, {
          method: 'DELETE',
          headers: h,
        });
      }
    }
  } catch (err) {
    console.error(JSON.stringify({ event: 'merge_ig_dup_error', error: String(err) }));
  }
}
