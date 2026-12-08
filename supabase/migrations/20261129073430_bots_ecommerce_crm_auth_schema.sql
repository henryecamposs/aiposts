-- Fecha y hora: 2026-11-29 07:34:30-04:00
-- Migración SDD v2.1: Bots Engine (ManyChat Pro), Tienda Local/API (stock por sucursal, valoración, posición),
-- CRM Analítico de Clientes, Widget Web Embebible, Suscripciones y Conectividad Persistente Cifrada Instagram/Meta

BEGIN;

-- 1. Suscripciones de Workspace (planes, límites y estado de cuenta en Supabase)
CREATE TABLE IF NOT EXISTS public.workspace_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  plan_tier TEXT NOT NULL DEFAULT 'pro' CHECK (plan_tier IN ('starter', 'pro', 'agency')),
  plan_label TEXT NOT NULL DEFAULT 'Plan Comercial Pro',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('trialing', 'active', 'past_due', 'canceled')),
  billing_cycle TEXT NOT NULL DEFAULT 'monthly' CHECK (billing_cycle IN ('monthly', 'annual')),
  monthly_price_usd NUMERIC(10, 2) NOT NULL DEFAULT 79.00,
  limits_json JSONB NOT NULL DEFAULT '{"maxBots":50,"maxChannels":10,"maxProducts":2000,"aiMessagesPerMonth":25000}'::jsonb,
  current_period_start TIMESTAMPTZ NOT NULL DEFAULT now(),
  current_period_end TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '30 days'),
  payment_provider TEXT DEFAULT 'stripe',
  external_subscription_id TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id)
);

-- 2. Variables Pre-guardadas y Arrays del Sistema para Bots
CREATE TABLE IF NOT EXISTS public.bot_variables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  label TEXT NOT NULL,
  scope TEXT NOT NULL DEFAULT 'global_presaved' CHECK (scope IN ('global_presaved', 'contact_field', 'system_array')),
  value_type TEXT NOT NULL DEFAULT 'text' CHECK (value_type IN ('text', 'number', 'json', 'url', 'array')),
  default_value TEXT NOT NULL DEFAULT '',
  description TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, key)
);

-- 3. Sucursales Pre-guardadas de la Tienda
CREATE TABLE IF NOT EXISTS public.store_branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  address TEXT NOT NULL,
  hours TEXT NOT NULL,
  phone TEXT NOT NULL,
  maps_url TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Catálogo de Productos de la Tienda (Manual o Importado por API + Stock por Sucursal + Valoración + Posición)
CREATE TABLE IF NOT EXISTS public.store_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  sku TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price_usd NUMERIC(12, 2) NOT NULL DEFAULT 0,
  stock INT NOT NULL DEFAULT 0,
  branch_stock JSONB NOT NULL DEFAULT '{}'::jsonb,
  category TEXT NOT NULL DEFAULT 'General',
  image_url TEXT NOT NULL DEFAULT '',
  rating NUMERIC(2, 1) NOT NULL DEFAULT 4.9 CHECK (rating >= 1.0 AND rating <= 5.0),
  position INT NOT NULL DEFAULT 1,
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'api_import')),
  external_api_id TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Métodos de Pago Configurables por Negocio
CREATE TABLE IF NOT EXISTS public.store_payment_methods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('pago_movil', 'zelle', 'transferencia', 'efectivo', 'link_pago')),
  label TEXT NOT NULL,
  instructions TEXT NOT NULL,
  requires_reference BOOLEAN NOT NULL DEFAULT true,
  external_pay_url TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Pedidos y Carritos Confirmados desde Bots / Widget
CREATE TABLE IF NOT EXISTS public.store_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code TEXT NOT NULL,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES public.contacts(id) ON DELETE SET NULL,
  contact_name TEXT NOT NULL,
  contact_handle TEXT NOT NULL,
  channel TEXT NOT NULL,
  items_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_usd NUMERIC(12, 2) NOT NULL DEFAULT 0,
  delivery_type TEXT NOT NULL DEFAULT 'branch_pickup' CHECK (delivery_type IN ('delivery', 'branch_pickup')),
  branch_id TEXT,
  branch_name TEXT,
  delivery_address TEXT,
  payment_method_label TEXT NOT NULL,
  payment_reference TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'preparing', 'shipped', 'delivered', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Configuración del Botón / Widget Web Embebible
CREATE TABLE IF NOT EXISTS public.web_widgets (
  id TEXT PRIMARY KEY,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'hybrid_chat_and_channels' CHECK (mode IN ('hybrid_chat_and_channels', 'chat_only', 'channels_only')),
  assigned_bot_id TEXT NOT NULL,
  position TEXT NOT NULL DEFAULT 'bottom-right' CHECK (position IN ('bottom-right', 'bottom-left')),
  accent_color_hex TEXT NOT NULL DEFAULT '#7C3AED',
  launcher_label TEXT NOT NULL DEFAULT '¿Te ayudamos?',
  welcome_title TEXT NOT NULL DEFAULT 'Atención en línea 24/7',
  welcome_message TEXT NOT NULL DEFAULT 'Escríbenos o compra directo desde este chat.',
  whatsapp_number TEXT,
  whatsapp_prefill TEXT,
  instagram_handle TEXT,
  facebook_page_slug TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Sesiones Activas de Bots (Memoria de Conversación IA + Carrito + Variables por Sesión)
CREATE TABLE IF NOT EXISTS public.bot_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_key TEXT NOT NULL UNIQUE,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  active_bot_id TEXT NOT NULL,
  channel TEXT NOT NULL,
  waiting_node_id TEXT,
  selected_branch_id TEXT,
  variables_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  cart_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  conversation_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  bot_paused BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Bitácora Auditable de Ejecución de Nodos
CREATE TABLE IF NOT EXISTS public.bot_execution_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  bot_id TEXT NOT NULL,
  session_key TEXT NOT NULL,
  node_id TEXT NOT NULL,
  node_type TEXT NOT NULL,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  executed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. Extensiones Seguras para Conectividad OAuth Persistente (Instagram, Facebook, WhatsApp)
ALTER TABLE public.connected_channels
  ADD COLUMN IF NOT EXISTS oauth_provider TEXT,
  ADD COLUMN IF NOT EXISTS token_scopes TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS token_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS token_status TEXT NOT NULL DEFAULT 'valid' CHECK (token_status IN ('valid', 'expiring_soon', 'expired')),
  ADD COLUMN IF NOT EXISTS last_refreshed_at TIMESTAMPTZ;

-- Actualizar vista pública segura (jamás expone encrypted_token al navegador)
DROP VIEW IF EXISTS public.connected_channels_public;
CREATE OR REPLACE VIEW public.connected_channels_public AS
SELECT
  id,
  workspace_id,
  type,
  account_name,
  handle,
  external_account_id,
  meta_business_id,
  waba_id,
  phone_number_id,
  ig_user_id,
  page_id,
  status,
  auto_publish_enabled,
  bot_automation_enabled,
  connection_provider,
  risk_level,
  coexistence_enabled,
  webhook_subscribed,
  token_expires_at,
  token_status,
  last_refreshed_at,
  updated_at
FROM public.connected_channels;

-- 11. Extensiones CRM Analítico en Clientes (Categorías, Bloqueo, Observaciones, Array de Productos Comprados)
ALTER TABLE public.contacts
  ADD COLUMN IF NOT EXISTS crm_categories TEXT[] NOT NULL DEFAULT ARRAY['lead']::TEXT[],
  ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS blocked_reason TEXT,
  ADD COLUMN IF NOT EXISTS observations_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS purchased_products_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS custom_variables JSONB NOT NULL DEFAULT '{}'::jsonb;

-- 12. Extensiones de Asignación de Agente Humano en Conversaciones
ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS assigned_agent_id TEXT,
  ADD COLUMN IF NOT EXISTS assigned_agent_name TEXT,
  ADD COLUMN IF NOT EXISTS assigned_department TEXT,
  ADD COLUMN IF NOT EXISTS handoff_reason TEXT,
  ADD COLUMN IF NOT EXISTS handoff_at TIMESTAMPTZ;

-- 13. Extensiones en Flujos de Bots (Categoría y Publicación Específica Objetivo)
ALTER TABLE public.automation_flows
  ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'ventas',
  ADD COLUMN IF NOT EXISTS bot_channels TEXT[] NOT NULL DEFAULT ARRAY['instagram','whatsapp']::TEXT[],
  ADD COLUMN IF NOT EXISTS target_post_id TEXT,
  ADD COLUMN IF NOT EXISTS target_post_label TEXT;

-- Habilitar RLS en todas las tablas nuevas
ALTER TABLE public.workspace_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bot_variables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.web_widgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bot_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bot_execution_logs ENABLE ROW LEVEL SECURITY;

-- Políticas RLS por workspace_id
CREATE POLICY "subs_member_select" ON public.workspace_subscriptions
  FOR SELECT USING (public.is_workspace_member(workspace_id));
CREATE POLICY "subs_owner_manage" ON public.workspace_subscriptions
  FOR ALL USING (public.is_workspace_member(workspace_id, ARRAY['owner','admin']));

CREATE POLICY "bvars_member_all" ON public.bot_variables
  FOR ALL USING (public.is_workspace_member(workspace_id, ARRAY['owner','admin','editor']));

CREATE POLICY "branches_member_all" ON public.store_branches
  FOR ALL USING (public.is_workspace_member(workspace_id, ARRAY['owner','admin','editor']));

CREATE POLICY "products_member_all" ON public.store_products
  FOR ALL USING (public.is_workspace_member(workspace_id, ARRAY['owner','admin','editor']));

CREATE POLICY "paymethods_member_all" ON public.store_payment_methods
  FOR ALL USING (public.is_workspace_member(workspace_id, ARRAY['owner','admin']));

CREATE POLICY "orders_member_all" ON public.store_orders
  FOR ALL USING (public.is_workspace_member(workspace_id));

CREATE POLICY "widgets_member_all" ON public.web_widgets
  FOR ALL USING (public.is_workspace_member(workspace_id, ARRAY['owner','admin','editor']));

CREATE POLICY "bsessions_member_all" ON public.bot_sessions
  FOR ALL USING (public.is_workspace_member(workspace_id));

CREATE POLICY "blogs_member_select" ON public.bot_execution_logs
  FOR SELECT USING (public.is_workspace_member(workspace_id));

COMMIT;

NOTIFY pgrst, 'reload schema';
