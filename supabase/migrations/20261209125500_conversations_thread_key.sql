-- Fecha y hora: 2026-12-09 12:55:00-04:00
-- Separar hilos DM ('dm') de hilos agrupados por (usuario + publicación) ('post:<external_post_id>')

BEGIN;

ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS thread_key TEXT NOT NULL DEFAULT 'dm',
  ADD COLUMN IF NOT EXISTS thread_kind TEXT NOT NULL DEFAULT 'dm' CHECK (thread_kind IN ('dm', 'post_comment')),
  ADD COLUMN IF NOT EXISTS source_post_id UUID REFERENCES public.social_posts(id) ON DELETE SET NULL;

DROP INDEX IF EXISTS public.idx_conversations_workspace_contact_channel;

CREATE UNIQUE INDEX IF NOT EXISTS idx_conversations_workspace_contact_channel_thread
  ON public.conversations (workspace_id, contact_id, channel, thread_key);

CREATE INDEX IF NOT EXISTS idx_conversations_workspace_thread_kind
  ON public.conversations (workspace_id, channel, thread_kind, last_message_at DESC);

NOTIFY pgrst, 'reload schema';

COMMIT;
