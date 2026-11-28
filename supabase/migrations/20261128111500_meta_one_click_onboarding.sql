-- Fecha y hora: 2026-11-28 11:15:00-04:00
-- Migración AIPosts: Conexión 1-Clic Meta Multi-Tenant, Proveedores Seleccionables (Cloud API / BYO / Baileys QR) y Enlaces Mágicos

BEGIN;

-- 1. Extensión de connected_channels para soporte Multi-Tenant Meta Tech Provider + Proveedores Seleccionables
ALTER TABLE public.connected_channels
  ADD COLUMN IF NOT EXISTS connection_provider TEXT NOT NULL DEFAULT 'mock_demo'
    CHECK (connection_provider IN (
      'instagram_login_direct',
      'facebook_login_business',
      'instagram_byo_token',
      'facebook_byo_token',
      'whatsapp_cloud_official',
      'whatsapp_byo_api',
      'whatsapp_baileys_qr',
      'mock_demo'
    )),
  ADD COLUMN IF NOT EXISTS risk_level TEXT NOT NULL DEFAULT 'safe'
    CHECK (risk_level IN ('safe', 'high_risk')),
  ADD COLUMN IF NOT EXISTS risk_consent_accepted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS meta_business_id TEXT,
  ADD COLUMN IF NOT EXISTS waba_id TEXT,
  ADD COLUMN IF NOT EXISTS phone_number_id TEXT,
  ADD COLUMN IF NOT EXISTS ig_user_id TEXT,
  ADD COLUMN IF NOT EXISTS page_id TEXT,
  ADD COLUMN IF NOT EXISTS token_iv TEXT,
  ADD COLUMN IF NOT EXISTS token_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS scopes TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS coexistence_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS webhook_subscribed BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS last_human_activity_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_error_friendly TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_connected_channels_external_unique
  ON public.connected_channels (type, external_account_id)
  WHERE external_account_id IS NOT NULL AND external_account_id <> '' AND status = 'connected';

-- Vista pública segura (jamás expone encrypted_token ni token_iv al frontend)
CREATE OR REPLACE VIEW public.connected_channels_public AS
SELECT
  id,
  workspace_id,
  type,
  account_name,
  handle,
  external_account_id,
  connection_provider,
  risk_level,
  risk_consent_accepted_at,
  meta_business_id,
  waba_id,
  phone_number_id,
  ig_user_id,
  page_id,
  token_expires_at,
  scopes,
  coexistence_enabled,
  webhook_subscribed,
  status,
  auto_publish_enabled,
  bot_automation_enabled,
  last_human_activity_at,
  last_error_friendly,
  updated_at
FROM public.connected_channels;

-- 2. Enlaces Mágicos de Conexión 1-Clic (Onboarding Asistido por WhatsApp / QR)
CREATE TABLE IF NOT EXISTS public.channel_onboarding_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  allowed_channels TEXT[] NOT NULL DEFAULT ARRAY['instagram', 'whatsapp', 'facebook'],
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'expired', 'revoked')),
  connected_count INT NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  created_by UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_onboarding_links_workspace ON public.channel_onboarding_links(workspace_id, status);

ALTER TABLE public.channel_onboarding_links ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "onboarding_links_admin_select" ON public.channel_onboarding_links;
CREATE POLICY "onboarding_links_admin_select" ON public.channel_onboarding_links
  FOR SELECT USING (public.is_workspace_member(workspace_id, ARRAY['owner', 'admin']));

DROP POLICY IF EXISTS "onboarding_links_admin_write" ON public.channel_onboarding_links;
CREATE POLICY "onboarding_links_admin_write" ON public.channel_onboarding_links
  FOR ALL USING (public.is_workspace_member(workspace_id, ARRAY['owner', 'admin']));

-- 3. Registro Idempotente de Eventos Webhook de Meta / Baileys
CREATE TABLE IF NOT EXISTS public.meta_webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meta_event_id TEXT NOT NULL UNIQUE,
  workspace_id UUID REFERENCES public.workspaces(id) ON DELETE SET NULL,
  channel_type TEXT NOT NULL CHECK (channel_type IN ('instagram', 'facebook', 'whatsapp')),
  external_account_id TEXT NOT NULL,
  event_kind TEXT NOT NULL,
  payload_json JSONB NOT NULL,
  processed_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'processed', 'ignored', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_meta_webhook_events_workspace ON public.meta_webhook_events(workspace_id, created_at DESC);

ALTER TABLE public.meta_webhook_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "meta_webhook_events_admin_read" ON public.meta_webhook_events;
CREATE POLICY "meta_webhook_events_admin_read" ON public.meta_webhook_events
  FOR SELECT USING (workspace_id IS NOT NULL AND public.is_workspace_member(workspace_id, ARRAY['owner', 'admin']));

-- 4. Registro de Solicitudes de Eliminación de Datos (Cumplimiento Meta Data Deletion Callback)
CREATE TABLE IF NOT EXISTS public.meta_data_deletion_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  confirmation_code TEXT NOT NULL UNIQUE,
  meta_user_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed')),
  requested_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.meta_data_deletion_requests ENABLE ROW LEVEL SECURITY;

COMMIT;

NOTIFY pgrst, 'reload schema';
