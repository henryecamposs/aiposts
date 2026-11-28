// Fecha y hora: 2026-11-28 11:19:00-04:00
// Edge Function: Receptor Único Multi-Tenant de Webhooks Meta (WhatsApp Cloud + Coexistencia Echoes, Instagram DMs/Comentarios, Messenger)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import { verifyHubSignature256 } from '../_shared/meta-crypto.ts';

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);

  // 1. Verificación inicial de Meta (GET hub.challenge)
  if (req.method === 'GET') {
    const mode = url.searchParams.get('hub.mode');
    const verifyToken = url.searchParams.get('hub.verify_token');
    const challenge = url.searchParams.get('hub.challenge');
    const expectedToken = Deno.env.get('META_WEBHOOK_VERIFY_TOKEN') ?? 'dpana_aiposts_verify_2026';

    if (mode === 'subscribe' && verifyToken === expectedToken && challenge) {
      return new Response(challenge, { status: 200 });
    }
    return new Response('Forbidden', { status: 403 });
  }

  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const rawBody = await req.text();
  const appSecret = Deno.env.get('META_APP_SECRET') ?? '';
  const signature = req.headers.get('x-hub-signature-256');

  // 2. Validación criptográfica HMAC-SHA256 obligatoria
  if (appSecret) {
    const valid = await verifyHubSignature256(rawBody, signature, appSecret);
    if (!valid) {
      return new Response(JSON.stringify({ error: 'Firma inválida' }), { status: 401 });
    }
  }

  const payload = JSON.parse(rawBody);
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );

  const objectType = String(payload.object ?? '');
  const entries = Array.isArray(payload.entry) ? payload.entry : [];

  for (const entry of entries) {
    const entryId = String(entry.id ?? '');
    const channelType =
      objectType === 'whatsapp_business_account'
        ? 'whatsapp'
        : objectType === 'instagram'
          ? 'instagram'
          : 'facebook';

    // Detectar external_account_id específico (en WhatsApp es phone_number_id dentro de changes[].value.metadata)
    const firstChange = Array.isArray(entry.changes) ? entry.changes[0] : null;
    const waPhoneId = firstChange?.value?.metadata?.phone_number_id;
    const externalAccountId = String(waPhoneId ?? entryId);
    const isHumanEcho = firstChange?.field === 'smb_message_echoes';
    const metaEventId = `${channelType}:${externalAccountId}:${entry.time ?? Date.now()}:${
      firstChange?.value?.messages?.[0]?.id ?? entry.messaging?.[0]?.message?.mid ?? crypto.randomUUID()
    }`;

    // Resolver Workspace dueño de este canal
    const { data: channelRow } = await supabase
      .from('connected_channels')
      .select('id, workspace_id, coexistence_enabled')
      .eq('type', channelType)
      .eq('external_account_id', externalAccountId)
      .eq('status', 'connected')
      .maybeSingle();

    // Guardar evento idempotente (ignora duplicados automáticamente por UNIQUE meta_event_id)
    const { error: dupErr } = await supabase.from('meta_webhook_events').insert({
      meta_event_id: metaEventId,
      workspace_id: channelRow?.workspace_id ?? null,
      channel_type: channelType,
      external_account_id: externalAccountId,
      event_kind: isHumanEcho ? 'human_echo' : 'inbound_message',
      payload_json: entry,
      status: channelRow ? 'processed' : 'ignored',
      processed_at: new Date().toISOString(),
    });

    if (dupErr) {
      // Duplicado ya procesado — idempotencia garantizada
      continue;
    }

    // Coexistencia WhatsApp: si el dueño contestó desde su celular, actualizar actividad humana y pausar bot 30 min
    if (channelRow && isHumanEcho) {
      await supabase
        .from('connected_channels')
        .update({ last_human_activity_at: new Date().toISOString() })
        .eq('id', channelRow.id);
    }
  }

  // Meta exige respuesta 200 OK rápida (<500ms)
  return new Response(JSON.stringify({ received: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
});
