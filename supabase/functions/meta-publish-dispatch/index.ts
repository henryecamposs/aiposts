// Fecha y hora: 2026-11-28 11:19:30-04:00
// Edge Function: Publicación oficial en Instagram (flujo 3 pasos Contenedor Reels/Posts) y Facebook Page

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import { CORS_HEADERS, decryptAccessToken } from '../_shared/meta-crypto.ts';

interface PublishRequest {
  workspaceId: string;
  channelType: 'instagram' | 'facebook';
  mediaType: 'image' | 'video';
  mediaUrl: string;
  caption: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });

  try {
    const body = (await req.json()) as PublishRequest;
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );
    const masterKey = Deno.env.get('META_TOKEN_ENCRYPTION_KEY') ?? '0'.repeat(64);
    const graphVersion = Deno.env.get('META_GRAPH_VERSION') ?? 'v24.0';

    const { data: channel, error } = await supabase
      .from('connected_channels')
      .select('id, external_account_id, encrypted_token, token_iv, connection_provider')
      .eq('workspace_id', body.workspaceId)
      .eq('type', body.channelType)
      .eq('status', 'connected')
      .maybeSingle();

    if (error || !channel || !channel.encrypted_token || !channel.token_iv) {
      return new Response(
        JSON.stringify({ error: 'Conecta primero tu cuenta en Tus Redes antes de publicar.' }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      );
    }

    const token = await decryptAccessToken(channel.encrypted_token, channel.token_iv, masterKey);

    if (body.channelType === 'instagram') {
      const apiBase =
        channel.connection_provider === 'instagram_login_direct'
          ? `https://graph.instagram.com/${graphVersion}`
          : `https://graph.facebook.com/${graphVersion}`;

      // Paso 1: Crear Contenedor (REELS o IMAGE)
      const params = new URLSearchParams({
        caption: body.caption,
        access_token: token,
      });
      if (body.mediaType === 'video') {
        params.set('media_type', 'REELS');
        params.set('video_url', body.mediaUrl);
      } else {
        params.set('image_url', body.mediaUrl);
      }

      const containerRes = await fetch(`${apiBase}/${channel.external_account_id}/media`, {
        method: 'POST',
        body: params,
      });
      const containerJson = await containerRes.json();
      if (!containerRes.ok || !containerJson.id) {
        return new Response(JSON.stringify({ error: 'No se pudo preparar el archivo en Instagram.', detail: containerJson }), {
          status: 400,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        });
      }

      // Paso 2: Polling breve de transcodificación para Reels
      const containerId = String(containerJson.id);
      if (body.mediaType === 'video') {
        for (let attempt = 0; attempt < 10; attempt += 1) {
          const checkRes = await fetch(
            `${apiBase}/${containerId}?fields=status_code&access_token=${encodeURIComponent(token)}`
          );
          const checkJson = await checkRes.json();
          if (checkJson.status_code === 'FINISHED') break;
          if (checkJson.status_code === 'ERROR') {
            return new Response(JSON.stringify({ error: 'Instagram rechazó el formato del video.' }), {
              status: 400,
              headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
            });
          }
          await new Promise((r) => setTimeout(r, 2500));
        }
      }

      // Paso 3: Publicar Contenedor
      const pubParams = new URLSearchParams({
        creation_id: containerId,
        access_token: token,
      });
      const pubRes = await fetch(`${apiBase}/${channel.external_account_id}/media_publish`, {
        method: 'POST',
        body: pubParams,
      });
      const pubJson = await pubRes.json();
      return new Response(JSON.stringify({ ok: pubRes.ok, externalPostId: pubJson.id ?? null }), {
        status: pubRes.ok ? 200 : 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    // Facebook Page Publish
    const fbEndpoint =
      body.mediaType === 'video'
        ? `https://graph.facebook.com/${graphVersion}/${channel.external_account_id}/videos`
        : `https://graph.facebook.com/${graphVersion}/${channel.external_account_id}/photos`;
    const fbParams = new URLSearchParams({
      access_token: token,
      ...(body.mediaType === 'video'
        ? { file_url: body.mediaUrl, description: body.caption }
        : { url: body.mediaUrl, caption: body.caption }),
    });
    const fbRes = await fetch(fbEndpoint, { method: 'POST', body: fbParams });
    const fbJson = await fbRes.json();
    return new Response(JSON.stringify({ ok: fbRes.ok, externalPostId: fbJson.id ?? null }), {
      status: fbRes.ok ? 200 : 400,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[meta-publish-dispatch]', err);
    return new Response(JSON.stringify({ error: 'Error inesperado al publicar.' }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }
});
