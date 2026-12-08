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
}): Promise<{ messageId?: string }> {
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
        message: { text: params.text.slice(0, 2000) },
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
