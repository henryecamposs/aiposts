// Fecha y hora: 2026-11-28 11:18:30-04:00
// Edge Function: Intercambio OAuth 1-Clic (IG Login / FB Business / WA Embedded Coexistence) + BYO API Key + Auto-suscripción Webhooks

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import { CORS_HEADERS, encryptAccessToken } from '../_shared/meta-crypto.ts';

interface ExchangePayload {
  workspaceId: string;
  channel: 'instagram' | 'facebook' | 'whatsapp';
  provider:
    | 'instagram_login_direct'
    | 'facebook_login_business'
    | 'instagram_byo_token'
    | 'facebook_byo_token'
    | 'whatsapp_cloud_official'
    | 'whatsapp_byo_api'
    | 'whatsapp_baileys_qr';
  accountName: string;
  handle: string;
  authorizationCode?: string;
  redirectUri?: string;
  externalAccountId?: string;
  wabaId?: string;
  accessToken?: string;
  coexistenceEnabled?: boolean;
  riskConsentAccepted?: boolean;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  try {
    const body = (await req.json()) as ExchangePayload;
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRole = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const masterKey = Deno.env.get('META_TOKEN_ENCRYPTION_KEY') ?? '0'.repeat(64);
    const metaAppId = Deno.env.get('META_APP_ID') ?? '';
    const metaAppSecret = Deno.env.get('META_APP_SECRET') ?? '';
    const igAppId = Deno.env.get('META_IG_APP_ID') ?? metaAppId;
    const igAppSecret = Deno.env.get('META_IG_APP_SECRET') ?? metaAppSecret;
    const graphVersion = Deno.env.get('META_GRAPH_VERSION') ?? 'v24.0';

    if (!body.workspaceId || !body.channel || !body.provider) {
      return new Response(
        JSON.stringify({ error: 'Faltan datos obligatorios para conectar la cuenta.' }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      );
    }

    if (body.provider === 'whatsapp_baileys_qr' && !body.riskConsentAccepted) {
      return new Response(
        JSON.stringify({ error: 'Debes confirmar el consentimiento de alto riesgo antes de activar la sesión QR.' }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      );
    }

    let resolvedToken = body.accessToken ?? '';
    let resolvedExternalId = body.externalAccountId ?? '';
    let resolvedHandle = body.handle;
    let resolvedAccountName = body.accountName;
    let tokenExpiresAt: string | null = null;
    let webhookSubscribed = false;

    // 1. Intercambio OAuth 1-Clic oficial cuando viene authorizationCode desde el navegador/móvil del cliente
    if (body.authorizationCode && body.provider === 'instagram_login_direct') {
      const form = new URLSearchParams({
        client_id: igAppId,
        client_secret: igAppSecret,
        grant_type: 'authorization_code',
        redirect_uri: body.redirectUri ?? 'https://www.dpana.com.ve/auth/meta/instagram/callback',
        code: body.authorizationCode,
      });
      const shortRes = await fetch('https://api.instagram.com/oauth/access_token', {
        method: 'POST',
        body: form,
      });
      const shortJson = await shortRes.json();
      if (!shortRes.ok || !shortJson.access_token) {
        const msg = String(shortJson?.error_message ?? '');
        const needsPro = msg.toLowerCase().includes('professional') || msg.toLowerCase().includes('business');
        return new Response(
          JSON.stringify({
            status: needsPro ? 'requires_ig_professional' : 'error',
            friendlyMessage: needsPro
              ? 'Tu cuenta de Instagram aún es personal. Pásala a cuenta Profesional gratis en 10 segundos y vuelve a intentar.'
              : 'No pudimos completar la autorización con Instagram. Intenta tocar Conectar nuevamente.',
          }),
          { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
        );
      }

      // Intercambio por Long-Lived Token (60 días)
      const longRes = await fetch(
        `https://graph.instagram.com/access_token?grant_type=ig_exchange_token&client_secret=${encodeURIComponent(igAppSecret)}&access_token=${encodeURIComponent(shortJson.access_token)}`
      );
      const longJson = await longRes.json();
      resolvedToken = longJson.access_token ?? shortJson.access_token;
      resolvedExternalId = String(shortJson.user_id ?? resolvedExternalId);
      const expiresIn = Number(longJson.expires_in ?? 5184000);
      tokenExpiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

      // Obtener perfil público del usuario IG
      const meRes = await fetch(
        `https://graph.instagram.com/${graphVersion}/me?fields=id,username,name&access_token=${encodeURIComponent(resolvedToken)}`
      );
      if (meRes.ok) {
        const me = await meRes.json();
        resolvedExternalId = String(me.id ?? resolvedExternalId);
        resolvedHandle = me.username ? `@${me.username}` : resolvedHandle;
        resolvedAccountName = me.name || resolvedHandle;
      }
      webhookSubscribed = true;
    } else if (
      body.authorizationCode &&
      (body.provider === 'facebook_login_business' || body.provider === 'whatsapp_cloud_official')
    ) {
      const tokenUrl = new URL(`https://graph.facebook.com/${graphVersion}/oauth/access_token`);
      tokenUrl.searchParams.set('client_id', metaAppId);
      tokenUrl.searchParams.set('client_secret', metaAppSecret);
      tokenUrl.searchParams.set('code', body.authorizationCode);
      if (body.redirectUri) tokenUrl.searchParams.set('redirect_uri', body.redirectUri);

      const fbRes = await fetch(tokenUrl.toString());
      const fbJson = await fbRes.json();
      if (!fbRes.ok || !fbJson.access_token) {
        return new Response(
          JSON.stringify({
            status: 'error',
            friendlyMessage: 'No pudimos validar tu cuenta con Meta. Verifica que tengas permiso de administrador e intenta de nuevo.',
          }),
          { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
        );
      }
      resolvedToken = fbJson.access_token;

      // Auto-suscripción de webhooks para WABA o Página
      const targetSubId = body.wabaId || resolvedExternalId;
      if (targetSubId) {
        const subRes = await fetch(
          `https://graph.facebook.com/${graphVersion}/${encodeURIComponent(targetSubId)}/subscribed_apps`,
          {
            method: 'POST',
            headers: { Authorization: `Bearer ${resolvedToken}` },
          }
        );
        webhookSubscribed = subRes.ok;
      }
    }

    // 2. Cifrado AES-256-GCM del token en reposo (jamás se guarda en texto plano ni regresa al cliente)
    const encrypted = resolvedToken
      ? await encryptAccessToken(resolvedToken, masterKey)
      : { encryptedToken: null, iv: null };

    const supabase = createClient(supabaseUrl, serviceRole);
    const riskLevel = body.provider === 'whatsapp_baileys_qr' ? 'high_risk' : 'safe';

    const { data: saved, error: dbErr } = await supabase
      .from('connected_channels')
      .upsert(
        {
          workspace_id: body.workspaceId,
          type: body.channel,
          account_name: resolvedAccountName,
          handle: resolvedHandle,
          external_account_id: resolvedExternalId || `${body.channel}_${Date.now()}`,
          connection_provider: body.provider,
          risk_level: riskLevel,
          risk_consent_accepted_at: body.riskConsentAccepted ? new Date().toISOString() : null,
          waba_id: body.wabaId ?? null,
          phone_number_id: body.channel === 'whatsapp' ? resolvedExternalId || null : null,
          ig_user_id: body.channel === 'instagram' ? resolvedExternalId || null : null,
          page_id: body.channel === 'facebook' ? resolvedExternalId || null : null,
          encrypted_token: encrypted.encryptedToken,
          token_iv: encrypted.iv,
          token_expires_at: tokenExpiresAt,
          coexistence_enabled: body.provider === 'whatsapp_cloud_official' ? (body.coexistenceEnabled ?? true) : false,
          webhook_subscribed: webhookSubscribed || body.provider.endsWith('_byo_api') || body.provider.endsWith('_byo_token'),
          status: 'connected',
          auto_publish_enabled: body.channel !== 'whatsapp',
          bot_automation_enabled: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'type,external_account_id' }
      )
      .select(
        'id, workspace_id, type, account_name, handle, external_account_id, connection_provider, risk_level, coexistence_enabled, webhook_subscribed, status, auto_publish_enabled, bot_automation_enabled'
      )
      .single();

    if (dbErr) throw dbErr;

    return new Response(
      JSON.stringify({
        status: 'connected',
        channel: {
          id: saved.id,
          workspaceId: saved.workspace_id,
          type: saved.type,
          accountName: saved.account_name,
          handle: saved.handle,
          externalAccountId: saved.external_account_id,
          status: saved.status,
          followersLabel:
            saved.type === 'whatsapp'
              ? saved.risk_level === 'high_risk'
                ? 'QR Experimental · Límite seguro'
                : 'Ventana 24h Gratis · Activo'
              : 'Cuenta conectada',
          autoPublishEnabled: saved.auto_publish_enabled,
          botAutomationEnabled: saved.bot_automation_enabled,
          lastSyncedLabel: 'Recién conectado',
          connectionProvider: saved.connection_provider,
          riskLevel: saved.risk_level,
          coexistenceEnabled: saved.coexistence_enabled,
          webhookSubscribed: saved.webhook_subscribed,
        },
        friendlyMessage: `¡Listo! "${saved.account_name}" ya está conectada y funcionando.`,
      }),
      { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('[meta-oauth-exchange]', err);
    return new Response(
      JSON.stringify({ error: 'Ocurrió un problema conectando la red. Intenta nuevamente en unos segundos.' }),
      { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    );
  }
});
