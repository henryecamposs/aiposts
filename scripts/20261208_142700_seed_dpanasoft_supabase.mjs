// Fecha y hora: 2026-12-08 14:27:00-04:00
// Seed idempotente de producción para dPana Soft, C.A. en Supabase (Auth + Workspace + Canales WA/IG/FB + Apps Estrella + Kalixto)

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://vflwtjqgrlphequdhpwu.supabase.co';
const SECRET_KEY = process.env.SUPABASE_SECRET_KEY;
const SEED_PASSWORD = process.env.SEED_ADMIN_PASSWORD;
const WS_ID = '11111111-1111-4111-8111-111111111111';

if (!SECRET_KEY || !SEED_PASSWORD) {
  throw new Error('Define SUPABASE_SECRET_KEY y SEED_ADMIN_PASSWORD en el entorno antes de ejecutar este seed.');
}

const headers = {
  apikey: SECRET_KEY,
  'Content-Type': 'application/json',
  Prefer: 'resolution=merge-duplicates,return=representation',
};

async function ensureUser(email, password, fullName) {
  const listRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users?per_page=100`, {
    headers: { apikey: SECRET_KEY },
  });
  const listData = await listRes.json();
  const existing = (listData.users || []).find((u) => u.email?.toLowerCase() === email.toLowerCase());
  if (existing) {
    console.log(`[OK] Usuario existente: ${email} (${existing.id})`);
    return existing.id;
  }

  const createRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: 'POST',
    headers: { apikey: SECRET_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    }),
  });
  const created = await createRes.json();
  if (!createRes.ok || !created.id) {
    throw new Error(`No se pudo crear usuario ${email}: ${JSON.stringify(created)}`);
  }
  console.log(`[OK] Usuario creado: ${email} (${created.id})`);
  return created.id;
}

async function upsert(table, rows, onConflict) {
  const qs = onConflict ? `?on_conflict=${encodeURIComponent(onConflict)}` : '';
  const allKeys = Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
  const normalized = rows.map((r) => {
    const out = {};
    for (const k of allKeys) out[k] = k in r ? r[k] : null;
    return out;
  });
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}${qs}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(normalized),
  });
  const txt = await res.text();
  if (!res.ok) {
    throw new Error(`Error upsert ${table}: ${res.status} ${txt}`);
  }
  console.log(`[OK] ${table}: ${Array.isArray(rows) ? rows.length : 1} registro(s) sincronizados.`);
}

async function main() {
  const dpanaUserId = await ensureUser('dpanasoftve@gmail.com', SEED_PASSWORD, 'dPana Soft Admin');
  const henryUserId = await ensureUser('henryecamposs@gmail.com', SEED_PASSWORD, 'Henry Campos');

  await upsert(
    'workspaces',
    [
      {
        id: WS_ID,
        name: 'dPana Soft, C.A.',
        slug: 'dpana-soft',
        category: 'Empresa de Software e IA',
        timezone: 'America/Caracas',
        owner_id: henryUserId,
        brand_kit: {
          primaryHex: '#7C3AED',
          voiceTone: 'Profesional, cercano y comercial en Venezuela',
          defaultHashtags: ['#dPanaSoft', '#AIPOS', '#EsMasBarato', '#qPones', '#Venezuela'],
        },
      },
    ],
    'id'
  );

  await upsert(
    'workspace_members',
    [
      { workspace_id: WS_ID, user_id: henryUserId, role: 'owner' },
      { workspace_id: WS_ID, user_id: dpanaUserId, role: 'owner' },
    ],
    'workspace_id,user_id'
  );

  await upsert(
    'workspace_subscriptions',
    [
      {
        workspace_id: WS_ID,
        plan_tier: 'agency',
        plan_label: 'Plan Agencia · Producción Oficial',
        status: 'active',
        billing_cycle: 'annual',
        monthly_price_usd: 149.0,
        limits_json: {
          maxBots: 100,
          maxChannels: 25,
          maxProducts: 5000,
          aiMessagesPerMonth: 100000,
        },
      },
    ],
    'workspace_id'
  );

  await upsert(
    'connected_channels',
    [
      {
        id: '22222222-2222-4222-8222-222222222201',
        workspace_id: WS_ID,
        type: 'whatsapp',
        account_name: 'dPana Soft — Bot Kalixto',
        handle: '+58 414-7462136',
        external_account_id: '1462088330325846',
        meta_business_id: '1139919858871957',
        waba_id: '1730846735065438',
        phone_number_id: '1462088330325846',
        connection_provider: 'whatsapp_cloud_official',
        risk_level: 'safe',
        coexistence_enabled: false,
        webhook_subscribed: true,
        status: 'connected',
        token_status: 'valid',
        auto_publish_enabled: true,
        bot_automation_enabled: true,
        scopes: ['whatsapp_business_messaging', 'whatsapp_business_management', 'business_management'],
      },
      {
        id: '22222222-2222-4222-8222-222222222202',
        workspace_id: WS_ID,
        type: 'instagram',
        account_name: 'dPana Soft | Software, POS e IA',
        handle: '@dpanasoftve',
        external_account_id: 'dpanasoftve',
        meta_business_id: '1139919858871957',
        ig_user_id: 'dpanasoftve',
        connection_provider: 'instagram_login_direct',
        risk_level: 'safe',
        coexistence_enabled: false,
        webhook_subscribed: true,
        status: 'connected',
        token_status: 'valid',
        auto_publish_enabled: true,
        bot_automation_enabled: true,
        scopes: ['instagram_basic', 'instagram_manage_messages', 'instagram_content_publish'],
      },
      {
        id: '22222222-2222-4222-8222-222222222203',
        workspace_id: WS_ID,
        type: 'facebook',
        account_name: 'DPana Soft',
        handle: 'fb.com/dpanasoft',
        external_account_id: '1435390822995576',
        meta_business_id: '1139919858871957',
        page_id: '1435390822995576',
        connection_provider: 'facebook_login_business',
        risk_level: 'safe',
        coexistence_enabled: false,
        webhook_subscribed: true,
        status: 'connected',
        token_status: 'valid',
        auto_publish_enabled: true,
        bot_automation_enabled: true,
        scopes: ['pages_show_list', 'pages_messaging', 'pages_manage_posts'],
      },
    ],
    'id'
  );

  await upsert(
    'store_branches',
    [
      {
        id: '33333333-3333-4333-8333-333333333301',
        workspace_id: WS_ID,
        name: 'Sede Principal Caracas',
        city: 'Caracas',
        address: 'Calle el Refugio, Caracas 1030, Venezuela',
        hours: 'Lun-Vie 8:30 AM - 6:00 PM | Bot Kalixto 24/7',
        phone: '+58 416-6278467',
        maps_url: 'https://www.dpana.com.ve',
        active: true,
      },
    ],
    'id'
  );

  await upsert(
    'store_payment_methods',
    [
      {
        id: '44444444-4444-4444-8444-444444444401',
        workspace_id: WS_ID,
        kind: 'pago_movil',
        label: 'Pago Móvil R4 (Conciliación Automática)',
        instructions: 'Validación instantánea vía Pasarela R4 en Bolívares a tasa BCV oficial.',
        requires_reference: true,
        external_pay_url: 'https://pay.dpana.com.ve',
        active: true,
      },
      {
        id: '44444444-4444-4444-8444-444444444402',
        workspace_id: WS_ID,
        kind: 'zelle',
        label: 'Zelle / Divisas USD',
        instructions: 'Solicita los datos con un asesor de ventas al +58 416-6278467.',
        requires_reference: true,
        active: true,
      },
    ],
    'id'
  );

  await upsert(
    'store_products',
    [
      {
        id: '55555555-5555-4555-8555-555555555501',
        workspace_id: WS_ID,
        sku: 'DPANA-AIPOS',
        name: 'AIPOS Suite',
        description:
          'ERP, Punto de Venta Fiscal SENIAT Dual (0071 + Imprenta Digital), Contabilidad, Nómina LOTTT, tasa BCV, offline <3s. Año 4 = $0.',
        price_usd: 15.0,
        stock: 999,
        category: 'Apps Estrella',
        image_url: 'https://www.dpana.com.ve/showcase/promos/aipos-suite-promo.png',
        rating: 5.0,
        position: 1,
        source: 'manual',
        active: true,
      },
      {
        id: '55555555-5555-4555-8555-555555555502',
        workspace_id: WS_ID,
        sku: 'DPANA-EXPRESS',
        name: 'AIPOS Express',
        description:
          'Punto de venta ágil en línea listo para facturar en minutos con 1 mes demo gratis en https://aipossuite.com/aipos-express.',
        price_usd: 15.0,
        stock: 999,
        category: 'Apps Estrella',
        image_url: 'https://www.dpana.com.ve/showcase/promos/aipos-suite-promo.png',
        rating: 4.9,
        position: 2,
        source: 'manual',
        active: true,
      },
      {
        id: '55555555-5555-4555-8555-555555555503',
        workspace_id: WS_ID,
        sku: 'DPANA-ESMASBARATO',
        name: 'EsMasBarato.com',
        description:
          'Directorio comercial, ofertas hoy y comercios afiliados a Cashea en Venezuela (enCaracas · enCatia) — https://esmasbarato.com.',
        price_usd: 29.0,
        stock: 999,
        category: 'Apps Estrella',
        image_url: 'https://www.dpana.com.ve/showcase/promos/dpana-pay-promo.png',
        rating: 4.9,
        position: 3,
        source: 'manual',
        active: true,
      },
      {
        id: '55555555-5555-4555-8555-555555555504',
        workspace_id: WS_ID,
        sku: 'DPANA-QPONES',
        name: 'qPones (CuponDigital)',
        description:
          'Billetera de fidelización, cupones y sellos digitales QR para comercios sin cartón ni papeles — https://qpones.esmasbarato.com.',
        price_usd: 29.0,
        stock: 999,
        category: 'Apps Estrella',
        image_url: 'https://www.dpana.com.ve/showcase/promos/aiposts-promo.png',
        rating: 5.0,
        position: 4,
        source: 'manual',
        active: true,
      },
      {
        id: '55555555-5555-4555-8555-555555555505',
        workspace_id: WS_ID,
        sku: 'DPANA-YAESTAA',
        name: 'YaEstaa.com',
        description:
          'Suite SaaS B2B para Sportbars & entretenimiento deportivo (+18): POS gastronómico, subastas 3D en vivo y cupones QR — https://yaestaa.com.',
        price_usd: 99.0,
        stock: 999,
        category: 'Apps Estrella',
        image_url: 'https://www.dpana.com.ve/showcase/promos/yastaa-sportbook-promo.png',
        rating: 4.9,
        position: 5,
        source: 'manual',
        active: true,
      },
    ],
    'id'
  );

  await upsert(
    'automation_flows',
    [
      {
        id: '66666666-6666-4666-8666-666666666601',
        workspace_id: WS_ID,
        name: 'Kalixto — Agente IA Proyectos Estrella (Producción)',
        description:
          'Bot oficial conectado al Cloudflare Worker botdpanasoft (+58 414-7462136). Atiende 24/7 con Menú interactivo, Kalixto IA (aipos-api) y calificación de leads.',
        channels: ['whatsapp', 'instagram', 'facebook'],
        bot_channels: ['whatsapp', 'instagram', 'facebook'],
        category: 'ventas',
        trigger_type: 'dm_keyword',
        trigger_keywords: ['hola', 'menu', 'kalixto', 'aipos', 'qpones', 'esmasbarato', 'yaestaa'],
        status: 'active',
        graph_json: {
          nodes: [
            {
              id: 'n1',
              type: 'trigger',
              label: 'Mensaje entrante WhatsApp (+58 414-7462136)',
              position: { x: 80, y: 120 },
              data: { summary: 'Webhook Cloudflare botdpanasoft.dpana.workers.dev' },
            },
            {
              id: 'n2',
              type: 'message',
              label: 'Menú Principal — Kalixto',
              position: { x: 380, y: 120 },
              data: {
                summary: '4 opciones: Apps Estrella, Hablar con Kalixto, Servicios, Asesor (+58 416-6278467)',
              },
            },
            {
              id: 'n3',
              type: 'ai_reply',
              label: 'Kalixto IA (aipos-api)',
              position: { x: 680, y: 120 },
              data: { summary: 'Contexto estricto 5 apps estrella + salida con "menu"' },
            },
          ],
          edges: [
            { id: 'e1-2', source: 'n1', target: 'n2' },
            { id: 'e2-3', source: 'n2', target: 'n3' },
          ],
        },
        stats: { runs: 82, replies: 41, conversionPercent: 28 },
      },
    ],
    'id'
  );

  await upsert(
    'bot_variables',
    [
      {
        workspace_id: WS_ID,
        key: 'sales_whatsapp',
        label: 'WhatsApp Ventas Humano',
        scope: 'global_presaved',
        value_type: 'text',
        default_value: '+58 416-6278467',
        description: 'Teléfono oficial de asesores humanos de dPana Soft',
      },
      {
        workspace_id: WS_ID,
        key: 'bot_worker_url',
        label: 'URL Cloudflare Worker Kalixto',
        scope: 'global_presaved',
        value_type: 'url',
        default_value: 'https://botdpanasoft.dpana.workers.dev',
        description: 'Endpoint Edge de recepción y envío WhatsApp Cloud API',
      },
    ],
    'workspace_id,key'
  );

  console.log('\n[COMPLETADO] Empresa dPana Soft, usuarios y canales reales provisionados en Supabase.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
