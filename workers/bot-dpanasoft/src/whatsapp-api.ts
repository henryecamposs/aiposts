// Fecha y hora: 2026-12-06 18:54:00-04:00
// Cliente WhatsApp Business Cloud API v22.0 y verificación criptográfica HMAC-SHA256

export interface InteractiveButton {
  id: string;
  title: string;
}

export interface InteractiveListRow {
  id: string;
  title: string;
  description?: string;
}

export async function verifyMetaSignature(
  rawBody: string,
  signatureHeader: string | null,
  appSecret: string
): Promise<boolean> {
  if (!signatureHeader || !signatureHeader.startsWith('sha256=')) {
    return false;
  }
  const providedHex = signatureHeader.slice(7).toLowerCase();
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(appSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, encoder.encode(rawBody));
  const expectedHex = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  if (providedHex.length !== expectedHex.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < expectedHex.length; i++) {
    diff |= expectedHex.charCodeAt(i) ^ providedHex.charCodeAt(i);
  }
  return diff === 0;
}

async function callWhatsAppGraph(
  phoneNumberId: string,
  accessToken: string,
  payload: Record<string, unknown>
): Promise<{ ok: boolean; status: number; body: string }> {
  const res = await fetch(`https://graph.facebook.com/v22.0/${phoneNumberId}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  if (!res.ok) {
    console.error(JSON.stringify({ event: 'wa_api_error', status: res.status, body: text }));
  }
  return { ok: res.ok, status: res.status, body: text };
}

export async function markMessageAsRead(
  phoneNumberId: string,
  accessToken: string,
  messageId: string
): Promise<void> {
  await callWhatsAppGraph(phoneNumberId, accessToken, {
    messaging_product: 'whatsapp',
    status: 'read',
    message_id: messageId,
  });
}

export interface WhatsAppSendResult {
  ok: boolean;
  status: number;
  body: string;
  messageId?: string;
}

function parseWaMessageId(rawBody: string): string | undefined {
  try {
    const parsed = JSON.parse(rawBody) as { messages?: Array<{ id?: string }> };
    return parsed.messages?.[0]?.id;
  } catch {
    return undefined;
  }
}

export async function sendWhatsAppText(
  phoneNumberId: string,
  accessToken: string,
  to: string,
  body: string
): Promise<WhatsAppSendResult> {
  const res = await callWhatsAppGraph(phoneNumberId, accessToken, {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'text',
    text: {
      preview_url: true,
      body: body.slice(0, 4000),
    },
  });
  return {
    ...res,
    messageId: res.ok ? parseWaMessageId(res.body) : undefined,
  };
}

export async function sendWhatsAppTemplate(
  phoneNumberId: string,
  accessToken: string,
  to: string,
  templateName: string,
  languageCode = 'es',
  bodyParams?: string[]
): Promise<WhatsAppSendResult> {
  const components =
    Array.isArray(bodyParams) && bodyParams.length > 0
      ? [
          {
            type: 'body',
            parameters: bodyParams.map((p) => ({
              type: 'text',
              text: String(p ?? '').slice(0, 1024),
            })),
          },
        ]
      : undefined;

  const res = await callWhatsAppGraph(phoneNumberId, accessToken, {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'template',
    template: {
      name: templateName.trim(),
      language: { code: languageCode.trim() || 'es' },
      ...(components ? { components } : {}),
    },
  });
  return {
    ...res,
    messageId: res.ok ? parseWaMessageId(res.body) : undefined,
  };
}

export async function sendWhatsAppButtons(
  phoneNumberId: string,
  accessToken: string,
  to: string,
  bodyText: string,
  buttons: InteractiveButton[],
  footerText?: string
): Promise<void> {
  await callWhatsAppGraph(phoneNumberId, accessToken, {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'interactive',
    interactive: {
      type: 'button',
      body: { text: bodyText.slice(0, 1024) },
      ...(footerText ? { footer: { text: footerText.slice(0, 60) } } : {}),
      action: {
        buttons: buttons.slice(0, 3).map((b) => ({
          type: 'reply',
          reply: { id: b.id, title: b.title.slice(0, 20) },
        })),
      },
    },
  });
}

export async function sendWhatsAppList(
  phoneNumberId: string,
  accessToken: string,
  to: string,
  headerText: string,
  bodyText: string,
  buttonLabel: string,
  sectionTitle: string,
  rows: InteractiveListRow[]
): Promise<void> {
  await callWhatsAppGraph(phoneNumberId, accessToken, {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'interactive',
    interactive: {
      type: 'list',
      header: { type: 'text', text: headerText.slice(0, 60) },
      body: { text: bodyText.slice(0, 1024) },
      footer: { text: 'dPana Soft, C.A. • dpana.com.ve' },
      action: {
        button: buttonLabel.slice(0, 20),
        sections: [
          {
            title: sectionTitle.slice(0, 24),
            rows: rows.slice(0, 10).map((r) => ({
              id: r.id,
              title: r.title.slice(0, 24),
              ...(r.description ? { description: r.description.slice(0, 72) } : {}),
            })),
          },
        ],
      },
    },
  });
}

export async function sendWhatsAppDocument(
  phoneNumberId: string,
  accessToken: string,
  to: string,
  filename: string,
  markdownContent: string,
  caption: string
): Promise<boolean> {
  const form = new FormData();
  form.append('messaging_product', 'whatsapp');
  form.append('type', 'text/markdown');
  form.append('file', new Blob([markdownContent], { type: 'text/markdown; charset=utf-8' }), filename);

  const uploadRes = await fetch(`https://graph.facebook.com/v22.0/${phoneNumberId}/media`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
    body: form,
  });

  if (!uploadRes.ok) {
    const errText = await uploadRes.text();
    console.error(JSON.stringify({ event: 'wa_media_upload_error', status: uploadRes.status, body: errText }));
    return false;
  }

  const uploadJson = (await uploadRes.json()) as { id?: string };
  if (!uploadJson.id) {
    return false;
  }

  const sendRes = await callWhatsAppGraph(phoneNumberId, accessToken, {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'document',
    document: {
      id: uploadJson.id,
      filename,
      caption: caption.slice(0, 1024),
    },
  });
  return sendRes.ok;
}

export async function sendWhatsAppMedia(
  phoneNumberId: string,
  accessToken: string,
  to: string,
  kind: 'image' | 'audio' | 'document',
  mediaUrl: string,
  captionOrFilename?: string
): Promise<boolean> {
  const payload: Record<string, unknown> = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: kind,
  };
  if (kind === 'image') {
    payload.image = {
      link: mediaUrl,
      ...(captionOrFilename?.trim() ? { caption: captionOrFilename.trim().slice(0, 1024) } : {}),
    };
  } else if (kind === 'audio') {
    payload.audio = { link: mediaUrl };
  } else {
    payload.document = {
      link: mediaUrl,
      ...(captionOrFilename?.trim() ? { filename: captionOrFilename.trim().slice(0, 200) } : {}),
    };
  }
  const res = await callWhatsAppGraph(phoneNumberId, accessToken, payload);
  return res.ok;
}
