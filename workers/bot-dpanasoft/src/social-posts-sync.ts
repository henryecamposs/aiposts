// Fecha y hora: 2026-12-08 21:09:02-04:00
// Sincronización de Publicaciones Facebook/Instagram + Métricas (Me gusta, Compartidos, Comentarios, Guardados) y Respuesta en Post/DM

import {
  syncContactAndConversation,
  syncMessageRowToSupabase,
  syncMessagesBatchToSupabase,
  type SupabaseBridgeConfig,
} from './supabase-sync';

export interface DiscoveredFacebookPage {
  id: string;
  name: string;
  accessToken: string;
  igUserId?: string;
}

export interface FacebookSyncPageReport {
  id: string;
  name: string;
  postsCount: number;
  commentsCount: number;
  error?: string;
}

export async function discoverFacebookPages(
  sysToken: string,
  fallbackPageId?: string,
  fallbackPageToken?: string
): Promise<DiscoveredFacebookPage[]> {
  const pagesMap = new Map<string, DiscoveredFacebookPage>();

  if (sysToken) {
    try {
      const res = await fetch(
        `https://graph.facebook.com/v22.0/me/accounts?fields=id,name,access_token,instagram_business_account{id,username}&limit=50&access_token=${encodeURIComponent(sysToken)}`
      );
      if (res.ok) {
        const json = (await res.json()) as {
          data?: Array<{
            id?: string;
            name?: string;
            access_token?: string;
            instagram_business_account?: { id?: string; username?: string };
          }>;
        };
        for (const p of json.data ?? []) {
          const id = String(p.id ?? '').trim();
          if (!id) continue;
          pagesMap.set(id, {
            id,
            name: String(p.name || `Página ${id}`).trim(),
            accessToken: String(p.access_token || sysToken).trim(),
            igUserId: p.instagram_business_account?.id
              ? String(p.instagram_business_account.id).trim()
              : undefined,
          });
        }
      }
    } catch {
      // Continuar con fallbackPageId
    }
  }

  if (fallbackPageId && !pagesMap.has(fallbackPageId)) {
    let resolvedName = `Página ${fallbackPageId}`;
    let resolvedToken = fallbackPageToken || sysToken;
    if (sysToken) {
      try {
        const pageRes = await fetch(
          `https://graph.facebook.com/v22.0/${encodeURIComponent(fallbackPageId)}?fields=id,name,access_token&access_token=${encodeURIComponent(sysToken)}`
        );
        if (pageRes.ok) {
          const pJson = (await pageRes.json()) as {
            id?: string;
            name?: string;
            access_token?: string;
          };
          if (pJson.name) resolvedName = pJson.name;
          if (pJson.access_token) resolvedToken = pJson.access_token;
        }
      } catch {
        // Mantener valores fallback
      }
    }
    if (resolvedToken) {
      pagesMap.set(fallbackPageId, {
        id: fallbackPageId,
        name: resolvedName,
        accessToken: resolvedToken,
      });
    }
  }

  return Array.from(pagesMap.values());
}

function sbHeaders(secretKey: string, extra?: Record<string, string>): Record<string, string> {
  return {
    apikey: secretKey,
    'Content-Type': 'application/json',
    ...extra,
  };
}

interface UpsertSocialPostPayload {
  workspace_id: string;
  platform: 'instagram' | 'facebook';
  external_post_id: string;
  permalink?: string | null;
  caption: string;
  media_type: string;
  media_url?: string | null;
  thumbnail_url?: string | null;
  likes_count: number;
  comments_count: number;
  shares_count: number;
  saves_count: number;
  reach_count: number;
  published_at: string;
  last_comment_at?: string | null;
  synced_at: string;
}

interface UpsertSocialCommentPayload {
  workspace_id: string;
  social_post_id: string;
  external_comment_id: string;
  author_external_id?: string | null;
  author_username: string;
  is_own_reply: boolean;
  text: string;
  commented_at: string;
}

async function fetchIgInsights(
  mediaId: string,
  accessToken: string
): Promise<{ saves: number; shares: number; reach: number }> {
  try {
    const res = await fetch(
      `https://graph.facebook.com/v22.0/${encodeURIComponent(mediaId)}/insights?metric=saved,shares,reach&access_token=${encodeURIComponent(accessToken)}`
    );
    if (!res.ok) return { saves: 0, shares: 0, reach: 0 };
    const json = (await res.json()) as {
      data?: Array<{ name?: string; values?: Array<{ value?: number }> }>;
    };
    let saves = 0;
    let shares = 0;
    let reach = 0;
    for (const m of json.data ?? []) {
      const val = Number(m.values?.[0]?.value ?? 0);
      if (m.name === 'saved') saves = val;
      if (m.name === 'shares') shares = val;
      if (m.name === 'reach') reach = val;
    }
    return { saves, shares, reach };
  } catch {
    return { saves: 0, shares: 0, reach: 0 };
  }
}

export async function syncWorkspaceSocialPosts(params: {
  sbCfg: SupabaseBridgeConfig;
  pageId: string;
  igUserId: string;
  pageAccessToken: string;
  sysToken: string;
}): Promise<{
  instagram: number;
  facebook: number;
  postIdByExternal: Record<string, string>;
  facebookPages: FacebookSyncPageReport[];
}> {
  if (!params.sbCfg.supabaseUrl || !params.sbCfg.supabaseSecretKey) {
    return { instagram: 0, facebook: 0, postIdByExternal: {}, facebookPages: [] };
  }
  const base = params.sbCfg.supabaseUrl.replace(/\/$/, '');
  const nowIso = new Date().toISOString();
  const postPayloads: UpsertSocialPostPayload[] = [];
  const rawCommentsByExternalPost: Record<
    string,
    Array<Omit<UpsertSocialCommentPayload, 'social_post_id'>>
  > = {};
  const fbCommentThreadsToMirror: Array<{
    pageId: string;
    pageName: string;
    extPostId: string;
    commentId: string;
    authorId?: string;
    authorName: string;
    messages: Array<{
      senderType: 'contact' | 'agent';
      text: string;
      externalMessageId: string;
      sentAtIso: string;
    }>;
  }> = [];

  let igCount = 0;
  let fbCount = 0;
  const facebookPages: FacebookSyncPageReport[] = [];

  // 1. Sincronizar publicaciones y comentarios de Instagram
  if (params.igUserId && params.sysToken) {
    const igUrl =
      `https://graph.facebook.com/v22.0/${encodeURIComponent(params.igUserId)}/media` +
      `?fields=id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count,comments.limit(30){id,text,username,timestamp,from,replies.limit(15){id,text,username,timestamp,from}}` +
      `&limit=20&access_token=${encodeURIComponent(params.sysToken)}`;
    const igRes = await fetch(igUrl).catch(() => null);
    if (igRes?.ok) {
      const igJson = (await igRes.json()) as {
        data?: Array<{
          id?: string;
          caption?: string;
          media_type?: string;
          media_url?: string;
          thumbnail_url?: string;
          permalink?: string;
          timestamp?: string;
          like_count?: number;
          comments_count?: number;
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

      const mediaRows = igJson.data ?? [];
      for (const m of mediaRows) {
        const extId = String(m.id ?? '').trim();
        if (!extId) continue;
        igCount += 1;

        const insights = await fetchIgInsights(extId, params.sysToken);
        const flatComments: Array<Omit<UpsertSocialCommentPayload, 'social_post_id'>> = [];
        let lastCommentIso: string | null = null;

        for (const c of m.comments?.data ?? []) {
          const cid = String(c.id ?? '').trim();
          const ctext = String(c.text ?? '').trim();
          const cuser = String(c.username || c.from?.username || 'instagram').trim();
          const ctime = c.timestamp ? new Date(c.timestamp).toISOString() : nowIso;
          if (!cid || !ctext) continue;
          if (!lastCommentIso || ctime > lastCommentIso) lastCommentIso = ctime;
          flatComments.push({
            workspace_id: params.sbCfg.workspaceId,
            external_comment_id: cid,
            author_external_id: c.from?.id ? String(c.from.id) : null,
            author_username: cuser,
            is_own_reply: c.from?.id === params.igUserId || cuser.toLowerCase() === 'dpanasoftve',
            text: ctext,
            commented_at: ctime,
          });
          for (const r of c.replies?.data ?? []) {
            const rid = String(r.id ?? '').trim();
            const rtext = String(r.text ?? '').trim();
            const ruser = String(r.username || r.from?.username || 'dpanasoftve').trim();
            const rtime = r.timestamp ? new Date(r.timestamp).toISOString() : ctime;
            if (!rid || !rtext) continue;
            if (!lastCommentIso || rtime > lastCommentIso) lastCommentIso = rtime;
            flatComments.push({
              workspace_id: params.sbCfg.workspaceId,
              external_comment_id: rid,
              author_external_id: r.from?.id ? String(r.from.id) : null,
              author_username: ruser,
              is_own_reply: r.from?.id === params.igUserId || ruser.toLowerCase() === 'dpanasoftve',
              text: rtext,
              commented_at: rtime,
            });
          }
        }

        rawCommentsByExternalPost[`instagram:${extId}`] = flatComments;
        postPayloads.push({
          workspace_id: params.sbCfg.workspaceId,
          platform: 'instagram',
          external_post_id: extId,
          permalink: m.permalink ?? null,
          caption: String(m.caption ?? ''),
          media_type: String(m.media_type ?? 'IMAGE'),
          media_url: m.media_url ?? m.thumbnail_url ?? null,
          thumbnail_url: m.thumbnail_url ?? m.media_url ?? null,
          likes_count: Number(m.like_count ?? 0),
          comments_count: Number(m.comments_count ?? flatComments.length),
          shares_count: insights.shares,
          saves_count: insights.saves,
          reach_count: insights.reach,
          published_at: m.timestamp ? new Date(m.timestamp).toISOString() : nowIso,
          last_comment_at: lastCommentIso,
          synced_at: nowIso,
        });
      }
    }
  }

  // 2. Descubrir y sincronizar publicaciones de TODAS las páginas de Facebook conectadas
  const discoveredPages = await discoverFacebookPages(
    params.sysToken,
    params.pageId,
    params.pageAccessToken
  );

  for (const page of discoveredPages) {
    let pagePostsCount = 0;
    let pageCommentsCount = 0;
    let pageError: string | undefined;

    const fullFields =
      'id,message,created_time,permalink_url,full_picture,shares,reactions.summary(true),comments.limit(25){id,message,created_time,from,comments.limit(10){id,message,created_time,from}}';
    const basicFields =
      'id,message,created_time,permalink_url,full_picture,comments.limit(25){id,message,created_time,from}';

    let fbRes = await fetch(
      `https://graph.facebook.com/v22.0/${encodeURIComponent(page.id)}/posts?fields=${encodeURIComponent(fullFields)}&limit=20&access_token=${encodeURIComponent(page.accessToken)}`
    ).catch(() => null);

    if (fbRes && !fbRes.ok) {
      // Respaldo con campos básicos si la app no tiene alguno de los subcampos avanzados
      const fallbackRes = await fetch(
        `https://graph.facebook.com/v22.0/${encodeURIComponent(page.id)}/posts?fields=${encodeURIComponent(basicFields)}&limit=20&access_token=${encodeURIComponent(page.accessToken)}`
      ).catch(() => null);
      if (fallbackRes?.ok) {
        fbRes = fallbackRes;
      } else {
        const errTxt = await (fallbackRes ?? fbRes).text().catch(() => '');
        pageError = `HTTP ${(fallbackRes ?? fbRes).status}: ${errTxt.slice(0, 260)}`;
      }
    } else if (!fbRes) {
      pageError = 'Error de red consultando Graph API para la página';
    }

    if (fbRes?.ok) {
      const fbJson = (await fbRes.json()) as {
        data?: Array<{
          id?: string;
          message?: string;
          created_time?: string;
          permalink_url?: string;
          full_picture?: string;
          shares?: { count?: number };
          reactions?: { summary?: { total_count?: number } };
          comments?: {
            data?: Array<{
              id?: string;
              message?: string;
              created_time?: string;
              from?: { id?: string; name?: string };
              comments?: {
                data?: Array<{
                  id?: string;
                  message?: string;
                  created_time?: string;
                  from?: { id?: string; name?: string };
                }>;
              };
            }>;
          };
        }>;
      };

      for (const p of fbJson.data ?? []) {
        const extId = String(p.id ?? '').trim();
        if (!extId) continue;
        fbCount += 1;
        pagePostsCount += 1;

        const flatComments: Array<Omit<UpsertSocialCommentPayload, 'social_post_id'>> = [];
        let lastCommentIso: string | null = null;
        for (const c of p.comments?.data ?? []) {
          const cid = String(c.id ?? '').trim();
          const ctext = String(c.message ?? '').trim();
          const cname = String(c.from?.name || 'Usuario Facebook').trim();
          const ctime = c.created_time ? new Date(c.created_time).toISOString() : nowIso;
          if (!cid || !ctext) continue;
          const isOwnRoot = c.from?.id === page.id;
          if (!lastCommentIso || ctime > lastCommentIso) lastCommentIso = ctime;
          pageCommentsCount += 1;
          flatComments.push({
            workspace_id: params.sbCfg.workspaceId,
            external_comment_id: cid,
            author_external_id: c.from?.id ? String(c.from.id) : null,
            author_username: cname,
            is_own_reply: isOwnRoot,
            text: ctext,
            commented_at: ctime,
          });

          const threadMsgs: Array<{
            senderType: 'contact' | 'agent';
            text: string;
            externalMessageId: string;
            sentAtIso: string;
          }> = [
            {
              senderType: isOwnRoot ? 'agent' : 'contact',
              text: ctext,
              externalMessageId: `meta:fb_comment:${cid}`,
              sentAtIso: ctime,
            },
          ];

          for (const r of c.comments?.data ?? []) {
            const rid = String(r.id ?? '').trim();
            const rtext = String(r.message ?? '').trim();
            const rname = String(r.from?.name || page.name).trim();
            const rtime = r.created_time ? new Date(r.created_time).toISOString() : ctime;
            if (!rid || !rtext) continue;
            const isOwnReply = r.from?.id === page.id;
            if (!lastCommentIso || rtime > lastCommentIso) lastCommentIso = rtime;
            pageCommentsCount += 1;
            flatComments.push({
              workspace_id: params.sbCfg.workspaceId,
              external_comment_id: rid,
              author_external_id: r.from?.id ? String(r.from.id) : null,
              author_username: rname,
              is_own_reply: isOwnReply,
              text: rtext,
              commented_at: rtime,
            });
            threadMsgs.push({
              senderType: isOwnReply ? 'agent' : 'contact',
              text: rtext,
              externalMessageId: `meta:fb_reply:${rid}`,
              sentAtIso: rtime,
            });
          }

          if (!isOwnRoot) {
            threadMsgs.sort((a, b) => a.sentAtIso.localeCompare(b.sentAtIso));
            fbCommentThreadsToMirror.push({
              pageId: page.id,
              pageName: page.name,
              extPostId: extId,
              commentId: cid,
              authorId: c.from?.id ? String(c.from.id) : undefined,
              authorName: cname,
              messages: threadMsgs,
            });
          }
        }

        rawCommentsByExternalPost[`facebook:${extId}`] = flatComments;
        postPayloads.push({
          workspace_id: params.sbCfg.workspaceId,
          platform: 'facebook',
          external_post_id: extId,
          permalink: p.permalink_url ?? null,
          caption: String(p.message ?? ''),
          media_type: p.full_picture ? 'IMAGE' : 'STATUS',
          media_url: p.full_picture ?? null,
          thumbnail_url: p.full_picture ?? null,
          likes_count: Number(p.reactions?.summary?.total_count ?? 0),
          comments_count: flatComments.length,
          shares_count: Number(p.shares?.count ?? 0),
          saves_count: 0,
          reach_count: 0,
          published_at: p.created_time ? new Date(p.created_time).toISOString() : nowIso,
          last_comment_at: lastCommentIso,
          synced_at: nowIso,
        });
      }
    }

    facebookPages.push({
      id: page.id,
      name: page.name,
      postsCount: pagePostsCount,
      commentsCount: pageCommentsCount,
      ...(pageError ? { error: pageError } : {}),
    });
  }

  const postIdByExternal: Record<string, string> = {};
  if (postPayloads.length > 0) {
    const upsertRes = await fetch(
      `${base}/rest/v1/social_posts?on_conflict=workspace_id,platform,external_post_id`,
      {
        method: 'POST',
        headers: sbHeaders(params.sbCfg.supabaseSecretKey, {
          Prefer: 'resolution=merge-duplicates,return=representation',
        }),
        body: JSON.stringify(postPayloads),
      }
    );
    if (upsertRes.ok) {
      const savedPosts = (await upsertRes.json()) as Array<{
        id: string;
        platform: string;
        external_post_id: string;
      }>;
      const commentBatch: UpsertSocialCommentPayload[] = [];
      for (const sp of savedPosts) {
        postIdByExternal[sp.external_post_id] = sp.id;
        const key = `${sp.platform}:${sp.external_post_id}`;
        for (const c of rawCommentsByExternalPost[key] ?? []) {
          commentBatch.push({ ...c, social_post_id: sp.id });
        }
      }
      if (commentBatch.length > 0) {
        await fetch(
          `${base}/rest/v1/social_post_comments?on_conflict=workspace_id,external_comment_id`,
          {
            method: 'POST',
            headers: sbHeaders(params.sbCfg.supabaseSecretKey, {
              Prefer: 'resolution=merge-duplicates,return=minimal',
            }),
            body: JSON.stringify(commentBatch),
          }
        );
      }
    }
  }

  // Espejar comentarios de publicaciones de Facebook en Mensajes (Inbox) para responder por Messenger o en el post
  for (const thread of fbCommentThreadsToMirror) {
    const latest = thread.messages[thread.messages.length - 1];
    if (!latest) continue;
    const waId = thread.authorId
      ? thread.authorId
      : thread.authorName !== 'Usuario Facebook'
        ? `fb_handle:${thread.authorName.toLowerCase()}`
        : `fb_comment:${thread.commentId}`;
    const mappedPostId = postIdByExternal[thread.extPostId];
    const convState = await syncContactAndConversation(params.sbCfg, {
      channel: 'facebook',
      waId,
      name: thread.authorName,
      phone: thread.pageName,
      lastPreview: `💬 ${latest.text}`,
      lastMessageAtIso: latest.sentAtIso,
      incrementUnread: false,
      tagToAdd: 'Facebook',
      threadKey: `post:${thread.extPostId}`,
      threadKind: 'post_comment',
      sourcePostId: mappedPostId ?? null,
    });
    if (!convState) continue;
    await syncMessagesBatchToSupabase(
      params.sbCfg,
      thread.messages.map((m) => ({
        conversationId: convState.conversationId,
        senderType: m.senderType,
        text: m.text,
        msgType: 'text',
        sourceType: 'post_comment',
        sourcePostId: mappedPostId,
        sourceExternalPostId: thread.extPostId,
        sourceExternalCommentId: thread.commentId,
        externalMessageId: m.externalMessageId,
        sentAtIso: m.sentAtIso,
      }))
    );
  }

  return { instagram: igCount, facebook: fbCount, postIdByExternal, facebookPages };
}

export async function replyToSocialPostComment(params: {
  sbCfg: SupabaseBridgeConfig;
  socialPostId: string;
  externalPostId?: string;
  commentId: string;
  platform: 'instagram' | 'facebook';
  pageId: string;
  pageAccessToken: string;
  sysToken: string;
  target: 'comment' | 'dm';
  text: string;
  mentionUsername?: string;
  authorExternalId?: string;
}): Promise<{ externalId?: string; postedText: string }> {
  const cleanUser = (params.mentionUsername ?? '').replace(/^@/, '').trim();
  const baseText = params.text.trim();
  const postedText =
    params.target === 'comment' && cleanUser && !baseText.startsWith(`@${cleanUser}`)
      ? `@${cleanUser} ${baseText}`
      : baseText;

  let externalId: string | undefined;

  if (params.target === 'comment') {
    const endpoint =
      params.platform === 'instagram'
        ? `https://graph.facebook.com/v22.0/${encodeURIComponent(params.commentId)}/replies?access_token=${encodeURIComponent(params.sysToken || params.pageAccessToken)}`
        : `https://graph.facebook.com/v22.0/${encodeURIComponent(params.commentId)}/comments?access_token=${encodeURIComponent(params.pageAccessToken)}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: postedText }),
    });
    if (!res.ok) {
      const errTxt = await res.text();
      throw new Error(`Error respondiendo comentario (${res.status}): ${errTxt}`);
    }
    const json = (await res.json().catch(() => ({}))) as { id?: string };
    externalId = json.id;

    // Guardar en social_post_comments
    if (params.sbCfg.supabaseUrl && params.sbCfg.supabaseSecretKey && externalId) {
      const base = params.sbCfg.supabaseUrl.replace(/\/$/, '');
      await fetch(
        `${base}/rest/v1/social_post_comments?on_conflict=workspace_id,external_comment_id`,
        {
          method: 'POST',
          headers: sbHeaders(params.sbCfg.supabaseSecretKey, {
            Prefer: 'resolution=merge-duplicates,return=minimal',
          }),
          body: JSON.stringify([
            {
              workspace_id: params.sbCfg.workspaceId,
              social_post_id: params.socialPostId,
              external_comment_id: externalId,
              author_username: params.platform === 'instagram' ? 'dpanasoftve' : 'DPana Soft',
              is_own_reply: true,
              text: postedText,
              commented_at: new Date().toISOString(),
            },
          ]),
        }
      );
    }
  } else {
    // DM / Private Reply desde comentario
    const dmRes = await fetch(
      `https://graph.facebook.com/v22.0/${encodeURIComponent(params.pageId)}/messages?access_token=${encodeURIComponent(params.pageAccessToken)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipient: { comment_id: params.commentId },
          message: { text: postedText.slice(0, 2000) },
        }),
      }
    );
    if (!dmRes.ok) {
      // Respaldo: intentar enviar por recipient.id si disponemos de authorExternalId
      if (params.authorExternalId) {
        const directRes = await fetch(
          `https://graph.facebook.com/v22.0/${encodeURIComponent(params.pageId)}/messages?access_token=${encodeURIComponent(params.pageAccessToken)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              recipient: { id: params.authorExternalId },
              messaging_type: 'RESPONSE',
              message: { text: postedText.slice(0, 2000) },
            }),
          }
        );
        if (!directRes.ok) {
          const errTxt = await directRes.text();
          if (errTxt.includes('2534048') || errTxt.includes('instagram_manage_messages')) {
            throw new Error(
              'Meta rechazó el envío al DM (permiso instagram_manage_messages en Acceso Estándar: agrega al usuario como Instagram Tester en Meta Developers o completa App Review para Acceso Avanzado).'
            );
          }
          throw new Error(`Error enviando DM al usuario (${directRes.status}): ${errTxt}`);
        }
        const dJson = (await directRes.json().catch(() => ({}))) as { message_id?: string };
        externalId = dJson.message_id;
      } else {
        const errTxt = await dmRes.text();
        throw new Error(`Error enviando DM privado (${dmRes.status}): ${errTxt}`);
      }
    } else {
      const dmJson = (await dmRes.json().catch(() => ({}))) as { message_id?: string };
      externalId = dmJson.message_id;
    }
  }

  // Espejar en la conversación unificada del usuario en Inbox
  if (cleanUser) {
    const handle = params.platform === 'instagram' ? `@${cleanUser}` : cleanUser;
    const convState = await syncContactAndConversation(params.sbCfg, {
      channel: params.platform,
      waId: params.authorExternalId || `handle:${handle.toLowerCase()}`,
      name: handle,
      phone: handle,
      lastPreview: postedText,
      lastMessageAtIso: new Date().toISOString(),
      incrementUnread: false,
      tagToAdd: params.platform === 'instagram' ? 'Instagram' : 'Facebook',
      threadKey:
        params.target === 'comment'
          ? params.externalPostId
            ? `post:${params.externalPostId}`
            : `post_id:${params.socialPostId}`
          : 'dm',
      threadKind: params.target === 'comment' ? 'post_comment' : 'dm',
      sourcePostId: params.target === 'comment' ? params.socialPostId : null,
    });
    if (convState) {
      await syncMessageRowToSupabase(params.sbCfg, {
        conversationId: convState.conversationId,
        senderType: 'agent',
        text: postedText,
        msgType: 'text',
        externalMessageId: externalId ? `meta:${params.platform}:reply:${externalId}` : undefined,
        sentAtIso: new Date().toISOString(),
        sourceType: params.target === 'comment' ? 'post_comment' : 'dm',
        sourcePostId: params.socialPostId,
        sourceExternalCommentId: params.commentId,
        replyTarget: params.target,
      });
    }
  }

  return { externalId, postedText };
}
