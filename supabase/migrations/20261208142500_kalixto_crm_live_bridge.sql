-- Fecha y hora: 2026-12-08 14:25:00-04:00
-- Migración SDD v2.3: Puente Bidireccional Live Kalixto (Cloudflare Worker + D1) <-> Supabase CRM & Realtime

BEGIN;

-- 1. Extensiones CRM en contacts para vinculación determinística con WhatsApp/Instagram/Facebook y categorías CRM
ALTER TABLE public.contacts
  ADD COLUMN IF NOT EXISTS external_id TEXT,
  ADD COLUMN IF NOT EXISTS crm_categories TEXT[] NOT NULL DEFAULT ARRAY['lead']::TEXT[],
  ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS blocked_reason TEXT,
  ADD COLUMN IF NOT EXISTS observations JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS purchased_products JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

CREATE UNIQUE INDEX IF NOT EXISTS idx_contacts_workspace_channel_external
  ON public.contacts (workspace_id, primary_channel, external_id)
  WHERE external_id IS NOT NULL AND external_id <> '';

-- 2. Extensiones CRM en conversations para asignar agente, departamento, vista previa, estado Kalixto y sync externo
ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS external_thread_id TEXT,
  ADD COLUMN IF NOT EXISTS assigned_agent_id TEXT,
  ADD COLUMN IF NOT EXISTS assigned_department TEXT,
  ADD COLUMN IF NOT EXISTS last_message_preview TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS kalixto_mode BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS last_human_reply_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS idx_conversations_workspace_contact_channel
  ON public.conversations (workspace_id, contact_id, channel);

-- 3. Idempotencia de mensajes sincronizados desde WhatsApp Cloud API / D1
ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS external_message_id TEXT,
  ADD COLUMN IF NOT EXISTS msg_type TEXT NOT NULL DEFAULT 'text';

CREATE UNIQUE INDEX IF NOT EXISTS idx_messages_external_id
  ON public.messages (external_message_id)
  WHERE external_message_id IS NOT NULL AND external_message_id <> '';

-- 4. Políticas RLS adicionales para que usuarios autenticados puedan crear su propia empresa (Workspace)
--    y que cualquier miembro autenticado del workspace opere sobre canales, contactos, chats, flujos y tienda.
DROP POLICY IF EXISTS "workspaces_insert_authenticated" ON public.workspaces;
CREATE POLICY "workspaces_insert_authenticated" ON public.workspaces
  FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS "workspace_members_insert_owner" ON public.workspace_members;
CREATE POLICY "workspace_members_insert_owner" ON public.workspace_members
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = workspace_id AND w.owner_id = auth.uid()
    )
  );

-- Garantizar SELECT en connected_channels_public respetando seguridad del invocador
ALTER VIEW public.connected_channels_public SET (security_invoker = true);

-- 5. Habilitar Supabase Realtime para Bandeja Omnicanal en Vivo
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'conversations'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'contacts'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.contacts;
  END IF;
END $$;

COMMIT;

NOTIFY pgrst, 'reload schema';
