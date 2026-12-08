// Fecha y hora: 2026-12-08 16:07:00-04:00
// Publicación directa en Instagram Business Graph API (v22.0) desde AIPosts CRM

export interface InstagramPublishInput {
  igUserId: string;
  accessToken: string;
  imageUrl: string;
  caption: string;
}

export interface InstagramPublishResult {
  id: string;
  permalink?: string;
  username?: string;
}

async function graphPost(
  path: string,
  params: Record<string, string>
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  const body = new URLSearchParams(params);
  const res = await fetch(`https://graph.facebook.com/v22.0/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: res.ok, status: res.status, data };
}

async function waitForContainerReady(
  containerId: string,
  accessToken: string
): Promise<void> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await fetch(
      `https://graph.facebook.com/v22.0/${encodeURIComponent(containerId)}?fields=status_code,status&access_token=${encodeURIComponent(accessToken)}`
    );
    if (res.ok) {
      const json = (await res.json()) as { status_code?: string; status?: string };
      if (json.status_code === 'FINISHED') return;
      if (json.status_code === 'ERROR' || json.status_code === 'EXPIRED') {
        throw new Error(`Instagram rechazó el procesamiento de la imagen (${json.status ?? json.status_code}).`);
      }
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
}

export async function publishPhotoToInstagram(
  input: InstagramPublishInput
): Promise<InstagramPublishResult> {
  // 1. Crear media container
  const createRes = await graphPost(`${encodeURIComponent(input.igUserId)}/media`, {
    image_url: input.imageUrl,
    caption: input.caption.slice(0, 2200),
    access_token: input.accessToken,
  });

  const containerId = String(createRes.data.id ?? '');
  if (!createRes.ok || !containerId) {
    const errObj = createRes.data.error as { message?: string } | undefined;
    throw new Error(
      errObj?.message ?? `Error creando contenedor en Instagram (${createRes.status}).`
    );
  }

  // 2. Esperar procesamiento de imagen en servidores de Meta
  await waitForContainerReady(containerId, input.accessToken);

  // 3. Publicar container
  const publishRes = await graphPost(`${encodeURIComponent(input.igUserId)}/media_publish`, {
    creation_id: containerId,
    access_token: input.accessToken,
  });

  const mediaId = String(publishRes.data.id ?? '');
  if (!publishRes.ok || !mediaId) {
    const errObj = publishRes.data.error as { message?: string } | undefined;
    throw new Error(
      errObj?.message ?? `Error publicando en Instagram (${publishRes.status}).`
    );
  }

  // 4. Obtener permalink público del post
  let permalink: string | undefined;
  let username: string | undefined;
  try {
    const infoRes = await fetch(
      `https://graph.facebook.com/v22.0/${encodeURIComponent(mediaId)}?fields=id,permalink,username&access_token=${encodeURIComponent(input.accessToken)}`
    );
    if (infoRes.ok) {
      const info = (await infoRes.json()) as { permalink?: string; username?: string };
      permalink = info.permalink;
      username = info.username;
    }
  } catch {
    // permalink opcional si falla lectura posterior
  }

  return { id: mediaId, permalink, username };
}
