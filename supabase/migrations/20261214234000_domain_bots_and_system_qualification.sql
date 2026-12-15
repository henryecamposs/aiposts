-- Fecha y hora: 2026-12-14 23:40:00-04:00 (America/Caracas)
-- Migración SDD: Motor Multi-Dominio de Bots (domain_bot_routes), Calificación por Sistema en Conversaciones y Soporte de Canal web_widget

BEGIN;

-- 1. Ampliar CHECK constraints de canales para incluir 'web_widget'
ALTER TABLE public.contacts DROP CONSTRAINT IF EXISTS contacts_primary_channel_check;
ALTER TABLE public.contacts
  ADD CONSTRAINT contacts_primary_channel_check
  CHECK (primary_channel IN ('instagram', 'facebook', 'whatsapp', 'tiktok', 'web_widget'));

ALTER TABLE public.conversations DROP CONSTRAINT IF EXISTS conversations_channel_check;
ALTER TABLE public.conversations
  ADD CONSTRAINT conversations_channel_check
  CHECK (channel IN ('instagram', 'facebook', 'whatsapp', 'tiktok', 'web_widget'));

-- 2. Columnas de Calificación por Sistema / Origen en conversations
ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS source_system TEXT NOT NULL DEFAULT 'unclassified',
  ADD COLUMN IF NOT EXISTS source_domain TEXT,
  ADD COLUMN IF NOT EXISTS source_confidence TEXT NOT NULL DEFAULT 'default'
    CHECK (source_confidence IN ('manual', 'domain', 'outbound', 'keyword', 'default')),
  ADD COLUMN IF NOT EXISTS system_locked BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS last_inbound_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_conversations_ws_source_system
  ON public.conversations (workspace_id, source_system, last_message_at DESC);

-- 3. Tabla de Rutas de Bots por Dominio / Sistema
CREATE TABLE IF NOT EXISTS public.domain_bot_routes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  system_key TEXT NOT NULL,
  display_name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  domain_patterns TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  detection_keywords TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  flow_id UUID REFERENCES public.automation_flows(id) ON DELETE SET NULL,
  system_prompt TEXT NOT NULL DEFAULT '',
  rag_filter_keywords TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  badge_tone TEXT NOT NULL DEFAULT 'lila'
    CHECK (badge_tone IN ('lime', 'lila', 'amber', 'emerald', 'sky', 'rose')),
  meta_template_name TEXT,
  meta_template_lang TEXT NOT NULL DEFAULT 'es',
  daily_outbound_limit INT NOT NULL DEFAULT 200 CHECK (daily_outbound_limit >= 1 AND daily_outbound_limit <= 100000),
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, system_key)
);

CREATE INDEX IF NOT EXISTS idx_domain_bot_routes_ws_active
  ON public.domain_bot_routes (workspace_id, is_active);

ALTER TABLE public.domain_bot_routes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "domain_bot_routes_member_all" ON public.domain_bot_routes;
CREATE POLICY "domain_bot_routes_member_all" ON public.domain_bot_routes
  FOR ALL
  USING (
    workspace_id IN (
      SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    workspace_id IN (
      SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()
    )
  );

-- 4. Seed inicial de los 5 Bots Multi-Dominio en automation_flows + domain_bot_routes para dPana Soft
-- UUIDs determinísticos para idempotencia segura
INSERT INTO public.automation_flows (
  id, workspace_id, name, description, channels, trigger_type, trigger_keywords, status, graph_json
)
VALUES
  (
    '51000000-0000-4000-8000-000000000001',
    '11111111-1111-4111-8111-111111111111',
    'Bot EsMasBarato / enCatia',
    'Atención comercial, activación de comercios, ofertas Cashea y fidelización qPones para *.esmasbarato.com y enCatia.',
    ARRAY['whatsapp', 'web_widget', 'instagram', 'facebook'],
    'dm_keyword',
    ARRAY['esmasbarato', 'encatia', 'catia', 'cashea', 'qpones', 'directorio', 'vitrina', 'oferta', 'comercio'],
    'active',
    '{
      "nodes": [
        {
          "id": "tr-esmasbarato",
          "type": "trigger",
          "title": "Origen EsMasBarato / enCatia",
          "body": "Se dispara desde *.esmasbarato.com, envíos de enCatia o consultas de directorio/ofertas.",
          "triggerConfig": {
            "triggerType": "dm_keyword",
            "matchMode": "any",
            "keywords": ["esmasbarato", "encatia", "catia", "cashea", "qpones", "vitrina", "oferta"]
          }
        },
        {
          "id": "ai-esmasbarato",
          "type": "ai_reply",
          "title": "Asesor IA EsMasBarato & enCatia",
          "body": "Responde con RAG de EsMasBarato.com, enCatia y qPones.",
          "aiConfig": {
            "useChannelAiConfig": true,
            "systemInstruction": "Eres el asesor oficial de EsMasBarato.com y enCatia (ecosistema dPana Soft). Ayudas a comercios venezolanos a activar su vitrina gratuita/verificada, publicar ofertas hoy, activar qPones QR y captar clientes locales con Cashea. Responde breve, cercano, con enfoque comercial en Venezuela. Si quieren activar o hablar con ventas, indica el WhatsApp comercial +58 416-6278467."
          }
        }
      ],
      "edges": [
        { "id": "e-esmasbarato-1", "source": "tr-esmasbarato", "target": "ai-esmasbarato" }
      ]
    }'::jsonb
  ),
  (
    '51000000-0000-4000-8000-000000000002',
    '11111111-1111-4111-8111-111111111111',
    'Bot AIPOS Suite & Express',
    'Especialista en Punto de Venta Fiscal SENIAT Dual, operación offline, tasa BCV automática, nómina LOTTT y demo de 30 días.',
    ARRAY['whatsapp', 'web_widget', 'instagram', 'facebook'],
    'dm_keyword',
    ARRAY['aipos', 'aipossuite', 'seniat', 'fiscal', 'imprenta digital', 'pos', 'erp', 'nomina', 'lottt', 'bcv'],
    'active',
    '{
      "nodes": [
        {
          "id": "tr-aipos",
          "type": "trigger",
          "title": "Origen AIPOS Suite / Express",
          "body": "Se dispara desde aipossuite.com, aipos.dpana.com.ve o consultas sobre POS/ERP SENIAT.",
          "triggerConfig": {
            "triggerType": "dm_keyword",
            "matchMode": "any",
            "keywords": ["aipos", "aipossuite", "seniat", "fiscal", "pos", "erp", "bcv"]
          }
        },
        {
          "id": "ai-aipos",
          "type": "ai_reply",
          "title": "Especialista IA AIPOS Suite",
          "body": "Responde con RAG de AIPOS Suite y AIPOS Express.",
          "aiConfig": {
            "useChannelAiConfig": true,
            "systemInstruction": "Eres el especialista comercial y técnico de AIPOS Suite y AIPOS Express (https://aipossuite.com). Destaca la facturación offline en <3s, tasa BCV automática, cumplimiento SENIAT Dual (Máquina Fiscal Prov. 0071 e Imprenta Digital), planes desde $15/mes con 1 mes de demo gratis y licencia patrimonial $0 al 4to año. Pide rubro y ciudad para agendar demo o remite al +58 416-6278467."
          }
        }
      ],
      "edges": [
        { "id": "e-aipos-1", "source": "tr-aipos", "target": "ai-aipos" }
      ]
    }'::jsonb
  ),
  (
    '51000000-0000-4000-8000-000000000003',
    '11111111-1111-4111-8111-111111111111',
    'Bot dPana Soft Corporativo',
    'Asesor general para dpana.com.ve: desarrollo a medida, apps móviles, Pasarela R4, Agentes Kalixto IA y servicios cloud.',
    ARRAY['whatsapp', 'web_widget', 'instagram', 'facebook'],
    'dm_keyword',
    ARRAY['dpana', 'dpanasoft', 'desarrollo', 'pasarela r4', 'pago movil', 'kalixto', 'app movil', 'cotizar'],
    'active',
    '{
      "nodes": [
        {
          "id": "tr-dpanasoft",
          "type": "trigger",
          "title": "Origen dPana Soft Corporativo",
          "body": "Se dispara desde dpana.com.ve, pay.dpana.com.ve o consultas de software a medida y R4.",
          "triggerConfig": {
            "triggerType": "dm_keyword",
            "matchMode": "any",
            "keywords": ["dpana", "dpanasoft", "r4", "desarrollo", "kalixto", "cotizar"]
          }
        },
        {
          "id": "ai-dpanasoft",
          "type": "ai_reply",
          "title": "Asesor Corporativo Kalixto (dPana Soft)",
          "body": "Responde con el RAG corporativo completo de dPana Soft.",
          "aiConfig": {
            "useChannelAiConfig": true,
            "systemInstruction": "Eres Kalixto, asesor corporativo oficial de dPana Soft, C.A. (https://www.dpana.com.ve). Presentas el portafolio completo: AIPOS Suite, AIPosts, EsMasBarato.com, qPones, YaEstaa.com, Pasarela R4 (desde $350), Agentes IA Kalixto (desde $500) y desarrollo web/móvil a medida. Sé claro, concreto y orienta a cerrar cotización o contacto con +58 416-6278467."
          }
        }
      ],
      "edges": [
        { "id": "e-dpanasoft-1", "source": "tr-dpanasoft", "target": "ai-dpanasoft" }
      ]
    }'::jsonb
  ),
  (
    '51000000-0000-4000-8000-000000000004',
    '11111111-1111-4111-8111-111111111111',
    'Bot YaEstaa Sportbars 3D',
    'Asesor SaaS B2B para yaestaa.com: pantallas 3D de subastas hípicas, remates fijos, POS de barra y cupones QR (+18).',
    ARRAY['whatsapp', 'web_widget', 'instagram', 'facebook'],
    'dm_keyword',
    ARRAY['yaestaa', 'sportbar', 'sportbook', 'subasta', 'hipica', 'remate', 'barra', '3d'],
    'active',
    '{
      "nodes": [
        {
          "id": "tr-yaestaa",
          "type": "trigger",
          "title": "Origen YaEstaa.com",
          "body": "Se dispara desde yaestaa.com o consultas de sportbars y subastas 3D.",
          "triggerConfig": {
            "triggerType": "dm_keyword",
            "matchMode": "any",
            "keywords": ["yaestaa", "sportbar", "subasta", "hipica", "remate"]
          }
        },
        {
          "id": "ai-yaestaa",
          "type": "ai_reply",
          "title": "Asesor IA YaEstaa.com",
          "body": "Responde con RAG de YaEstaa.com.",
          "aiConfig": {
            "useChannelAiConfig": true,
            "systemInstruction": "Eres el asesor B2B oficial de YaEstaa.com (https://yaestaa.com), suite SaaS para sportbars y locales de entretenimiento (+18). Explica el POS gastronómico de barra, pantallas de subastas hípicas 3D en vivo para televisores, remates fijos y cupones QR. Solicita nombre del local y ciudad para agendar demo en vivo o remite al +58 416-6278467."
          }
        }
      ],
      "edges": [
        { "id": "e-yaestaa-1", "source": "tr-yaestaa", "target": "ai-yaestaa" }
      ]
    }'::jsonb
  ),
  (
    '51000000-0000-4000-8000-000000000005',
    '11111111-1111-4111-8111-111111111111',
    'Bot AIPosts CRM & Marketing IA',
    'Asesor de la plataforma AIPosts: CRM omnicanal WhatsApp/IG/FB, publicación directa con IA y bots visuales multi-dominio.',
    ARRAY['whatsapp', 'web_widget', 'instagram', 'facebook'],
    'dm_keyword',
    ARRAY['aiposts', 'crm', 'bots', 'instagram', 'facebook', 'publicaciones', 'marketing ia', 'rag'],
    'active',
    '{
      "nodes": [
        {
          "id": "tr-aiposts",
          "type": "trigger",
          "title": "Origen AIPosts.dpana.com.ve",
          "body": "Se dispara desde aiposts.dpana.com.ve o consultas sobre automatización de redes y CRM.",
          "triggerConfig": {
            "triggerType": "dm_keyword",
            "matchMode": "any",
            "keywords": ["aiposts", "crm", "publicaciones", "marketing ia"]
          }
        },
        {
          "id": "ai-aiposts",
          "type": "ai_reply",
          "title": "Asesor IA AIPosts",
          "body": "Responde con RAG de AIPosts.",
          "aiConfig": {
            "useChannelAiConfig": true,
            "systemInstruction": "Eres el asesor oficial de AIPosts (https://aiposts.dpana.com.ve), la plataforma de marketing IA, CRM omnicanal (WhatsApp, Instagram, Facebook y Web) y bots multi-dominio con RAG de dPana Soft. Ayuda a empresas a entender cómo centralizar sus redes, automatizar comentarios/DMs y conectar bots por sitio web."
          }
        }
      ],
      "edges": [
        { "id": "e-aiposts-1", "source": "tr-aiposts", "target": "ai-aiposts" }
      ]
    }'::jsonb
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  channels = EXCLUDED.channels,
  trigger_keywords = EXCLUDED.trigger_keywords,
  status = 'active',
  graph_json = EXCLUDED.graph_json,
  updated_at = now();

INSERT INTO public.domain_bot_routes (
  workspace_id,
  system_key,
  display_name,
  description,
  domain_patterns,
  detection_keywords,
  flow_id,
  system_prompt,
  rag_filter_keywords,
  badge_tone,
  meta_template_name,
  meta_template_lang,
  daily_outbound_limit,
  is_active,
  is_default
)
VALUES
  (
    '11111111-1111-4111-8111-111111111111',
    'esmasbarato',
    'EsMasBarato / enCatia',
    'Bot especializado para *.esmasbarato.com, enCatia y qPones (captación, verificación de comercios y ofertas Cashea).',
    ARRAY['*.esmasbarato.com', 'esmasbarato.com', 'encatia.esmasbarato.com', 'encatia.dpana.com.ve', 'qpones.esmasbarato.com'],
    ARRAY['esmasbarato', 'es mas barato', 'encatia', 'en catia', 'catia', 'cashea', 'qpones', 'cupondigital', 'directorio', 'vitrina'],
    '51000000-0000-4000-8000-000000000001',
    'Eres el asistente oficial de EsMasBarato.com y enCatia (dPana Soft). Atiendes a comercios y clientes sobre el directorio local, publicación de ofertas hoy, tiendas con Cashea y fidelización QR con qPones. Responde claro, amigable y breve (máximo 4 párrafos). Si un comercio desea activar su perfil o consultar planes, ofrece soporte directo y menciona +58 416-6278467.',
    ARRAY['esmasbarato', 'catia', 'cashea', 'qpones', 'cupones', 'directorio', 'vitrina'],
    'lime',
    NULL,
    'es',
    200,
    true,
    false
  ),
  (
    '11111111-1111-4111-8111-111111111111',
    'aipos',
    'AIPOS Suite & Express',
    'Bot especializado para aipossuite.com y aipos.dpana.com.ve (POS offline, SENIAT Dual, BCV y nómina LOTTT).',
    ARRAY['aipossuite.com', '*.aipossuite.com', 'aipos.dpana.com.ve'],
    ARRAY['aipos', 'aipossuite', 'aipos express', 'seniat', 'imprenta digital', 'maquina fiscal', 'prov 0071', 'nomina', 'lottt', 'punto de venta', 'pos', 'erp'],
    '51000000-0000-4000-8000-000000000002',
    'Eres el especialista oficial de AIPOS Suite y AIPOS Express (https://aipossuite.com). Resuelves dudas sobre facturación fiscal SENIAT Dual (Máquina Fiscal e Imprenta Digital), operación 100% offline, tasa BCV automática, inventario, nómina LOTTT, planes desde $15/mes con 1 mes gratis y licencia patrimonial $0 al 4to año. Pide rubro y ciudad para activar la demo.',
    ARRAY['aipos', 'suite', 'express', 'seniat', 'fiscal', 'erp', 'pos', 'nomina'],
    'sky',
    NULL,
    'es',
    200,
    true,
    false
  ),
  (
    '11111111-1111-4111-8111-111111111111',
    'dpanasoft',
    'dPana Soft Corporativo',
    'Bot corporativo para dpana.com.ve y pay.dpana.com.ve (desarrollo a medida, Pasarela R4 y Agentes Kalixto IA).',
    ARRAY['dpana.com.ve', 'www.dpana.com.ve', 'pay.dpana.com.ve'],
    ARRAY['dpana', 'dpanasoft', 'pasarela r4', 'r4', 'pago movil', 'kalixto', 'desarrollo a medida', 'app movil', 'washwonder', 'abu', 'vlogmaster'],
    '51000000-0000-4000-8000-000000000003',
    'Eres Kalixto, asistente corporativo oficial de dPana Soft, C.A. (https://www.dpana.com.ve). Informas sobre el ecosistema completo de apps (AIPOS, AIPosts, EsMasBarato, qPones, YaEstaa), Pasarela de Pagos R4, Agentes IA y desarrollo de software a medida. Responde con precisión usando los datos RAG y guía hacia demostración o cotización (+58 416-6278467).',
    ARRAY['dpana', 'dpanasoft', 'r4', 'kalixto', 'desarrollo', 'company', 'pricing'],
    'lila',
    NULL,
    'es',
    200,
    true,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111111',
    'yaestaa',
    'YaEstaa Sportbars 3D',
    'Bot B2B especializado para yaestaa.com (sportbars +18, POS de barra, subastas hípicas 3D y remates fijos).',
    ARRAY['yaestaa.com', '*.yaestaa.com'],
    ARRAY['yaestaa', 'ya estaa', 'sportbar', 'sportbars', 'sportbook', 'subastas', 'hipicas', 'remates', 'remate fijo', '3d'],
    '51000000-0000-4000-8000-000000000004',
    'Eres el asesor comercial B2B oficial de YaEstaa.com (https://yaestaa.com). Explicas la suite SaaS para sportbars y locales comerciales (+18): POS gastronómico de barra, pantallas 3D interactivas de subastas hípicas en vivo, remates fijos y cupones QR. Invita a agendar demostración indicando nombre del local y ciudad (+58 416-6278467).',
    ARRAY['yaestaa', 'sportbar', 'subastas', 'hipicas', 'remates', '3d'],
    'amber',
    NULL,
    'es',
    200,
    true,
    false
  ),
  (
    '11111111-1111-4111-8111-111111111111',
    'aiposts',
    'AIPosts CRM & Bots IA',
    'Bot especializado para aiposts.dpana.com.ve (CRM omnicanal WhatsApp/IG/FB, publicaciones IA y bots multi-dominio).',
    ARRAY['aiposts.dpana.com.ve'],
    ARRAY['aiposts', 'crm omnicanal', 'automatizacion redes', 'publicar instagram', 'bot whatsapp', 'flujos bot'],
    '51000000-0000-4000-8000-000000000005',
    'Eres el asesor oficial de AIPosts (https://aiposts.dpana.com.ve). Explicas cómo AIPosts centraliza WhatsApp, Instagram, Facebook y Web en un solo CRM con publicación directa, bots visuales, IA dual (AIPOS API / Gemini / OpenAI) y RAG entrenable por sistema.',
    ARRAY['aiposts', 'crm', 'bots', 'redes', 'rag', 'publicaciones'],
    'emerald',
    NULL,
    'es',
    200,
    true,
    false
  )
ON CONFLICT (workspace_id, system_key) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  description = EXCLUDED.description,
  domain_patterns = EXCLUDED.domain_patterns,
  detection_keywords = EXCLUDED.detection_keywords,
  flow_id = EXCLUDED.flow_id,
  system_prompt = EXCLUDED.system_prompt,
  rag_filter_keywords = EXCLUDED.rag_filter_keywords,
  badge_tone = EXCLUDED.badge_tone,
  is_active = EXCLUDED.is_active,
  is_default = EXCLUDED.is_default,
  updated_at = now();

NOTIFY pgrst, 'reload schema';

COMMIT;
