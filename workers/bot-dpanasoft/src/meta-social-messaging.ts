// Fecha y hora: 2026-12-08 16:40:00-04:00
// Mensajería Omnicanal Meta Graph API (Facebook Messenger + Instagram Direct) <-> Supabase CRM

import {
  syncContactAndConversation,
  syncMessagesBatchToSupabase,
  type SupabaseBridgeConfig,
} from './supabase-sync';

export async function fetchPageAccessToken(
  pageId: string,
  systemUserToken: string
): Promise<string> {
  const res = await fetch(
    `https://graph.facebook.com/v22.0/${encodeURIComponent(pageId)}?fields=access_token&access_token=${encodeURIComponent(systemUserToken)}`
  );
  if (!res.ok) return systemUserToken;
  const json = (await res.json().catch(() => ({}))) as { access_token?: string };
  return json.access_token || systemUserToken;
}

export async function sendMetaSocialMessage(params: {
  pageId: string;
  pageAccessToken: string;
  recipientId: string;
  text: string;
  msgType?: string;
  mediaUrl?: string;
}): Promise<{ messageId?: string }> {
  let messageBody: Record<string, unknown> = { text: params.text.slice(0, 2000) };
  if (
    params.mediaUrl &&
    (params.msgType === 'image' || params.msgType === 'audio' || params.msgType === 'document')
  ) {
    const attachmentType = params.msgType === 'document' ? 'file' : params.msgType;
    messageBody = {
      attachment: {
        type: attachmentType,
        payload: { url: params.mediaUrl, is_reusable: true },
      },
    };
  }

  const res = await fetch(
    `https://graph.facebook.com/v22.0/${encodeURIComponent(params.pageId)}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.pageAccessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        recipient: { id: params.recipientId },
        messaging_type: 'RESPONSE',
        message: messageBody,
      }),
    }
  );
  const data = (await res.json().catch(() => ({}))) as {
    message_id?: string;
    error?: { message?: string };
  };
  if (!res.ok) {
    throw new Error(
      data.error?.message ?? `Error enviando mensaje por Meta Graph API (${res.status}).`
    );
  }
  return { messageId: data.message_id };
}

interface GraphConversationNode {
  id: string;
  updated_time?: string;
  snippet?: string;
  participants?: {
    data?: Array<{ id?: string; name?: string; username?: string }>;
  };
  messages?: {
    data?: Array<{
      id: string;
      message?: string;
      from?: { id?: string; name?: string; username?: string };
      created_time?: string;
    }>;
  };
}

export async function sendInstagramCommentReply(params: {
  commentId: string;
  pageId: string;
  pageAccessToken: string;
  sysToken?: string;
  text: string;
  allowPublicFallback?: boolean;
  preferPublicReply?: boolean;
}): Promise<{ mode: 'private_reply' | 'public_reply'; externalId?: string }> {
  const tryPublicReply = async (): Promise<{ ok: boolean; externalId?: string; status?: number; errText?: string }> => {
    const commentToken = params.sysToken || params.pageAccessToken;
    const pubRes = await fetch(
      `https://graph.facebook.com/v22.0/${encodeURIComponent(params.commentId)}/replies?access_token=${encodeURIComponent(commentToken)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: params.text }),
      }
    );
    if (pubRes.ok) {
      const pubData = (await pubRes.json().catch(() => ({}))) as { id?: string };
      return { ok: true, externalId: pubData.id };
    }
    const errText = await pubRes.text().catch(() => '');
    return { ok: false, status: pubRes.status, errText };
  };

  if (params.preferPublicReply) {
    const pub = await tryPublicReply();
    if (pub.ok) {
      return { mode: 'public_reply', externalId: pub.externalId };
    }
  }

  // Intentar Private Reply DM al autor del comentario (ventana de 7 días en Instagram Graph API)
  const dmRes = await fetch(
    `https://graph.facebook.com/v22.0/${encodeURIComponent(params.pageId)}/messages?access_token=${encodeURIComponent(params.pageAccessToken)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipient: { comment_id: params.commentId },
        message: { text: params.text },
      }),
    }
  );
  if (dmRes.ok) {
    const dmData = (await dmRes.json().catch(() => ({}))) as { message_id?: string };
    return { mode: 'private_reply', externalId: dmData.message_id };
  }

  if (!params.allowPublicFallback) {
    const errText = await dmRes.text().catch(() => '');
    if (errText.includes('2534048') || errText.includes('instagram_manage_messages')) {
      throw new Error(
        'Meta rechazó el envío al DM (permiso instagram_manage_messages en Acceso Estándar: agrega al usuario como Instagram Tester en Meta Developers o completa App Review para Acceso Avanzado). No se publicó en el post.'
      );
    }
    throw new Error(`No se pudo enviar al DM (${dmRes.status}): ${errText}`);
  }

  // Respaldo (solo si allowPublicFallback=true): responder públicamente debajo del comentario de Instagram
  const pubFallback = await tryPublicReply();
  if (!pubFallback.ok) {
    throw new Error(`Instagram Comment Reply error ${pubFallback.status}: ${pubFallback.errText ?? ''}`);
  }
  return { mode: 'public_reply', externalId: pubFallback.externalId };
}

export async function syncInstagramComments(params: {
  igUserId: string;
  accessToken: string;
  sbCfg: SupabaseBridgeConfig;
  postIdByExternal?: Record<string, string>;
}): Promise<{ syncedConversations: number; syncedMessages: number }> {
  const url =
    `https://graph.facebook.com/v22.0/${encodeURIComponent(params.igUserId)}/media` +
    `?fields=id,caption,permalink,comments.limit(20){id,text,username,timestamp,from,replies.limit(10){id,text,username,timestamp,from}}` +
    `&limit=10&access_token=${encodeURIComponent(params.accessToken)}`;

  const res = await fetch(url);
  if (!res.ok) return { syncedConversations: 0, syncedMessages: 0 };

  const json = (await res.json()) as {
    data?: Array<{
      id?: string;
      permalink?: string;
      comments?: {
        data?: Array<{
          id?: string;
          text?: string;
          username?: string;
          timestamp?: string;
          from?: { id?: string; username?: string };
          replies?: {
            data?: Array<{
              id?: string;
              text?: string;
              username?: string;
              timestamp?: string;
              from?: { id?: string; username?: string };
            }>;
          };
        }>;
      };
    }>;
  };

  let syncedConversations = 0;
  let syncedMessages = 0;

  for (const media of json.data ?? []) {
    const extPostId = String(media.id ?? '').trim();
    const mappedPostId = extPostId ? params.postIdByExternal?.[extPostId] : undefined;

    for (const comment of media.comments?.data ?? []) {
      const commentId = String(comment.id ?? '').trim();
      const body = String(comment.text ?? '').trim();
      const username = String(comment.username || comment.from?.username || '').trim();
      if (!commentId || !body) continue;
      if (comment.from?.id === params.igUserId || username.toLowerCase() === 'dpanasoftve') continue;

      const commentTime = comment.timestamp
        ? new Date(comment.timestamp).toISOString()
        : new Date().toISOString();

      const threadMessages: Array<{
        senderType: 'contact' | 'agent';
        text: string;
        msgType: string;
        sourceType: 'post_comment';
        sourcePostId?: string;
        sourceExternalPostId?: string;
        sourceExternalCommentId: string;
        externalMessageId: string;
        sentAtIso: string;
      }> = [
        {
          senderType: 'contact',
          text: body,
          msgType: 'text',
          sourceType: 'post_comment',
          sourcePostId: mappedPostId,
          sourceExternalPostId: extPostId || undefined,
          sourceExternalCommentId: commentId,
          externalMessageId: `meta:ig_comment:${commentId}`,
          sentAtIso: commentTime,
        },
      ];

      for (const reply of comment.replies?.data ?? []) {
        const replyId = String(reply.id ?? '').trim();
        const replyBody = String(reply.text ?? '').trim();
        const replyUser = String(reply.username || reply.from?.username || '').trim();
        if (!replyId || !replyBody) continue;
        const isOwn = reply.from?.id === params.igUserId || replyUser.toLowerCase() === 'dpanasoftve';
        threadMessages.push({
          senderType: isOwn ? 'agent' : 'contact',
          text: replyBody,
          msgType: 'text',
          sourceType: 'post_comment',
          sourcePostId: mappedPostId,
          sourceExternalPostId: extPostId || undefined,
          sourceExternalCommentId: commentId,
          externalMessageId: `meta:ig_reply:${replyId}`,
          sentAtIso: reply.timestamp ? new Date(reply.timestamp).toISOString() : commentTime,
        });
      }

      threadMessages.sort((a, b) => a.sentAtIso.localeCompare(b.sentAtIso));
      const latest = threadMessages[threadMessages.length - 1];
      const displayName = username ? `@${username}` : `Instagram ${commentId.slice(-6)}`;
      const consolidatedWaId = comment.from?.id
        ? String(comment.from.id)
        : username
          ? `handle:@${username.toLowerCase()}`
          : `ig_comment:${commentId}`;

      const state = await syncContactAndConversation(params.sbCfg, {
        channel: 'instagram',
        waId: consolidatedWaId,
        name: displayName,
        phone: displayName,
        lastPreview: `💬 ${latest.text}`,
        lastMessageAtIso: latest.sentAtIso,
        incrementUnread: false,
        tagToAdd: 'Instagram',
        threadKey: extPostId ? `post:${extPostId}` : `post_cmt:${commentId}`,
        threadKind: 'post_comment',
        sourcePostId: mappedPostId ?? null,
      });
      if (!state) continue;

      syncedConversations += 1;
      syncedMessages += await syncMessagesBatchToSupabase(
        params.sbCfg,
        threadMessages.map((msg) => ({
          conversationId: state.conversationId,
          ...msg,
        }))
      );
    }
  }

  return { syncedConversations, syncedMessages };
}

export async function syncPageMessageRequests(params: {
  pageId: string;
  igUserId?: string;
  pageAccessToken: string;
  sbCfg: SupabaseBridgeConfig;
  platform: 'messenger' | 'instagram';
}): Promise<{ syncedConversations: number; syncedMessages: number }> {
  const channel: 'facebook' | 'instagram' = params.platform === 'instagram' ? 'instagram' : 'facebook';
  const url =
    `https://graph.facebook.com/v22.0/${encodeURIComponent(params.pageId)}/conversations` +
    `?platform=${params.platform}&folder=other` +
    `&fields=id,updated_time,snippet,participants,messages.limit(15){id,message,from,created_time}` +
    `&limit=15&access_token=${encodeURIComponent(params.pageAccessToken)}`;

  const res = await fetch(url);
  if (!res.ok) return { syncedConversations: 0, syncedMessages: 0 };

  const json = (await res.json().catch(() => ({}))) as {
    data?: Array<{
      id?: string;
      updated_time?: string;
      snippet?: string;
      participants?: { data?: Array<{ id?: string; name?: string; username?: string }> };
      messages?: {
        data?: Array<{
          id?: string;
          message?: string;
          from?: { id?: string };
          created_time?: string;
        }>;
      };
    }>;
  };

  let syncedConversations = 0;
  let syncedMessages = 0;

  for (const conv of json.data ?? []) {
    const participants = conv.participants?.data ?? [];
    const peer =
      participants.find((p) => p.id && p.id !== params.pageId && p.id !== params.igUserId) ??
      participants[0];
    if (!peer?.id) continue;

    const rawMsgs = (conv.messages?.data ?? []).slice().reverse();
    const lastMsg = rawMsgs[rawMsgs.length - 1];
    const displayName = peer.name || (peer.username ? `@${peer.username}` : `Cliente ${channel}`);
    const handle = peer.username ? `@${peer.username}` : peer.id;

    const state = await syncContactAndConversation(params.sbCfg, {
      channel,
      waId: peer.id,
      name: displayName,
      phone: handle,
      lastPreview: lastMsg?.message || conv.snippet || `Solicitud ${channel}`,
      lastMessageAtIso: lastMsg?.created_time || conv.updated_time || new Date().toISOString(),
      incrementUnread: false,
      tagToAdd: channel === 'instagram' ? 'Instagram' : 'Facebook',
      threadKey: 'dm',
      threadKind: 'dm',
    });
    if (!state) continue;
    syncedConversations += 1;

    const batch = rawMsgs
      .filter((m) => !!m.id)
      .map((m) => {
        const fromId = m.from?.id ?? '';
        const isOwn = fromId === params.pageId || (!!params.igUserId && fromId === params.igUserId);
        return {
          conversationId: state.conversationId,
          senderType: (isOwn ? 'agent' : 'contact') as 'agent' | 'contact',
          text: m.message || '[Archivo multimedia]',
          msgType: 'text',
          externalMessageId: `meta:${channel}:${m.id}`,
          sentAtIso: m.created_time || new Date().toISOString(),
        };
      });
    if (batch.length) {
      syncedMessages += await syncMessagesBatchToSupabase(params.sbCfg, batch);
    }
  }

  return { syncedConversations, syncedMessages };
}

export async function syncPageSocialInbox(params: {
  pageId: string;
  igUserId?: string;
  pageAccessToken: string;
  sbCfg: SupabaseBridgeConfig;
  platform: 'messenger' | 'instagram';
}): Promise<{ syncedConversations: number; syncedMessages: number }> {
  const channel: 'facebook' | 'instagram' =
    params.platform === 'instagram' ? 'instagram' : 'facebook';

  const url =
    `https://graph.facebook.com/v22.0/${encodeURIComponent(params.pageId)}/conversations` +
    `?platform=${params.platform}` +
    `&fields=id,updated_time,snippet,participants,messages.limit(15){id,message,from,created_time}` +
    `&limit=15&access_token=${encodeURIComponent(params.pageAccessToken)}`;

  const res = await fetch(url);
  if (!res.ok) {
    return { syncedConversations: 0, syncedMessages: 0 };
  }
  const json = (await res.json().catch(() => ({}))) as { data?: GraphConversationNode[] };
  const convs = json.data ?? [];

  let syncedConversations = 0;
  let syncedMessages = 0;

  for (const conv of convs) {
    const participants = conv.participants?.data ?? [];
    const client =
      participants.find(
        (p) => p.id && p.id !== params.pageId && p.id !== params.igUserId
      ) ?? participants[0];
    if (!client?.id) continue;

    const rawMsgs = (conv.messages?.data ?? []).slice().reverse();
    const lastMsg = rawMsgs[rawMsgs.length - 1];
    const displayName =
      client.name || (client.username ? `@${client.username}` : `Cliente ${channel}`);
    const handle = client.username ? `@${client.username}` : client.id;

    const sbState = await syncContactAndConversation(params.sbCfg, {
      channel,
      waId: client.id,
      name: displayName,
      phone: handle,
      lastPreview: lastMsg?.message || conv.snippet || `Chat ${channel}`,
      lastMessageAtIso: lastMsg?.created_time || conv.updated_time || new Date().toISOString(),
      incrementUnread: false,
      tagToAdd: channel === 'instagram' ? 'Instagram' : 'Facebook',
      threadKey: 'dm',
      threadKind: 'dm',
    });

    if (!sbState) continue;
    syncedConversations++;

    const batch = rawMsgs
      .filter((m) => Boolean(m.id))
      .map((m) => {
        const fromId = m.from?.id ?? '';
        const isOutgoing = fromId === params.pageId || (params.igUserId && fromId === params.igUserId);
        return {
          conversationId: sbState.conversationId,
          senderType: (isOutgoing ? 'agent' : 'contact') as 'agent' | 'contact',
          text: m.message || '[Archivo multimedia]',
          msgType: 'text',
          externalMessageId: `meta:${channel}:${m.id}`,
          sentAtIso: m.created_time || new Date().toISOString(),
        };
      });

    if (batch.length) {
      syncedMessages += await syncMessagesBatchToSupabase(params.sbCfg, batch);
    }
  }

  return { syncedConversations, syncedMessages };
}
