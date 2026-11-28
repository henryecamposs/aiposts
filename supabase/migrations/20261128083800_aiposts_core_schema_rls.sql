-- Fecha y hora: 2026-11-28 08:38:00-04:00
-- Migración inicial AIPosts: Esquema Multi-Workspace + RLS + Buckets Storage (Supabase Fase 1 / Linveo PG17 Fase 2)

BEGIN;

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Workspaces (Cuentas / Negocios aislados)
CREATE TABLE IF NOT EXISTS public.workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT 'Negocio',
  timezone TEXT NOT NULL DEFAULT 'America/Caracas',
  brand_kit JSONB NOT NULL DEFAULT '{}'::jsonb,
  owner_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Miembros y Roles RBAC por Workspace
CREATE TABLE IF NOT EXISTS public.workspace_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'agent', 'editor')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, user_id)
);

-- Función auxiliar RLS
CREATE OR REPLACE FUNCTION public.is_workspace_member(ws_id UUID, allowed_roles TEXT[] DEFAULT ARRAY['owner','admin','agent','editor'])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.workspace_members wm
    WHERE wm.workspace_id = ws_id
      AND wm.user_id = auth.uid()
      AND wm.role = ANY(allowed_roles)
  );
$$;

-- 3. Redes Conectadas (Instagram, Facebook, WhatsApp, TikTok)
CREATE TABLE IF NOT EXISTS public.connected_channels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('instagram', 'facebook', 'whatsapp', 'tiktok')),
  account_name TEXT NOT NULL,
  handle TEXT NOT NULL,
  external_account_id TEXT,
  encrypted_token TEXT,
  status TEXT NOT NULL DEFAULT 'connected',
  auto_publish_enabled BOOLEAN NOT NULL DEFAULT true,
  bot_automation_enabled BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Respuestas Automáticas (Flujos)
CREATE TABLE IF NOT EXISTS public.automation_flows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  channels TEXT[] NOT NULL DEFAULT ARRAY['instagram'],
  trigger_type TEXT NOT NULL DEFAULT 'comment_keyword',
  trigger_keywords TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('active', 'paused', 'draft')),
  graph_json JSONB NOT NULL DEFAULT '{"nodes":[],"edges":[]}'::jsonb,
  stats JSONB NOT NULL DEFAULT '{"runs":0,"replies":0,"conversionPercent":0}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Clientes (Contactos)
CREATE TABLE IF NOT EXISTS public.contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  handle TEXT NOT NULL,
  primary_channel TEXT NOT NULL CHECK (primary_channel IN ('instagram', 'facebook', 'whatsapp', 'tiktok')),
  phone TEXT,
  email TEXT,
  city TEXT,
  tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  subscribed BOOLEAN NOT NULL DEFAULT true,
  last_inbound_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Conversaciones y Mensajes
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  contact_id UUID NOT NULL REFERENCES public.contacts(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK (channel IN ('instagram', 'facebook', 'whatsapp', 'tiktok')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  bot_paused BOOLEAN NOT NULL DEFAULT false,
  unread_count INT NOT NULL DEFAULT 0,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_type TEXT NOT NULL CHECK (sender_type IN ('contact', 'bot', 'agent')),
  text TEXT NOT NULL,
  media_url TEXT,
  quick_replies JSONB,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Cola de Publicaciones Programadas e Historial
CREATE TABLE IF NOT EXISTS public.publish_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  bucket TEXT NOT NULL CHECK (bucket IN ('urgent', 'immediate', 'scheduled', 'repository', 'history')),
  priority_tier TEXT NOT NULL CHECK (priority_tier IN ('urgent_1m', 'immediate_5m', 'scheduled_5h')),
  title TEXT NOT NULL,
  caption TEXT NOT NULL,
  hashtags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  kind TEXT NOT NULL CHECK (kind IN ('post', 'video', 'carousel')),
  format TEXT NOT NULL CHECK (format IN ('1:1', '4:5', '9:16')),
  media_url TEXT,
  cover_second INT DEFAULT 0,
  channels TEXT[] NOT NULL DEFAULT ARRAY['instagram'],
  status TEXT NOT NULL DEFAULT 'ready',
  scheduled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_at TIMESTAMPTZ
);

-- Habilitar RLS en todas las tablas
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.connected_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_flows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.publish_queue ENABLE ROW LEVEL SECURITY;

-- Políticas RLS aisladas por workspace_id
CREATE POLICY "ws_select_member" ON public.workspaces FOR SELECT USING (public.is_workspace_member(id));
CREATE POLICY "wm_select_self" ON public.workspace_members FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "ch_member_all" ON public.connected_channels FOR ALL USING (public.is_workspace_member(workspace_id, ARRAY['owner','admin']));
CREATE POLICY "flows_member_all" ON public.automation_flows FOR ALL USING (public.is_workspace_member(workspace_id, ARRAY['owner','admin','editor']));
CREATE POLICY "contacts_member_all" ON public.contacts FOR ALL USING (public.is_workspace_member(workspace_id));
CREATE POLICY "conv_member_all" ON public.conversations FOR ALL USING (public.is_workspace_member(workspace_id));
CREATE POLICY "msg_member_all" ON public.messages FOR ALL USING (public.is_workspace_member(workspace_id));
CREATE POLICY "queue_member_all" ON public.publish_queue FOR ALL USING (public.is_workspace_member(workspace_id, ARRAY['owner','admin','editor']));

COMMIT;

NOTIFY pgrst, 'reload schema';
