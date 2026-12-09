-- Fecha y hora: 2026-12-08 21:09:02-04:00
-- Migración SDD v2.4: Módulo Publicaciones FB/IG + Mensajería Unificada (Comentarios/DM) + Adjuntos Ricos + IA Dual por Canal

BEGIN;

-- 1. Publicaciones reales de Facebook e Instagram con métricas en vivo
CREATE TABLE IF NOT EXISTS public.social_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  platform TEXT NOT NULL CHECK (platform IN ('instagram', 'facebook')),
  external_post_id TEXT NOT NULL,
  permalink TEXT,
  caption TEXT NOT NULL DEFAULT '',
  media_type TEXT NOT NULL DEFAULT 'IMAGE',
  media_url TEXT,
  thumbnail_url TEXT,
  likes_count INT NOT NULL DEFAULT 0,
  comments_count INT NOT NULL DEFAULT 0,
  shares_count INT NOT NULL DEFAULT 0,
  saves_count INT NOT NULL DEFAULT 0,
  reach_count INT NOT NULL DEFAULT 0,
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_comment_at TIMESTAMPTZ,
  synced_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, platform, external_post_id)
);

CREATE INDEX IF NOT EXISTS idx_social_posts_workspace_platform_pub
  ON public.social_posts (workspace_id, platform, published_at DESC);

-- 2. Comentarios y respuestas en publicaciones (historial completo en modal de publicación)
CREATE TABLE IF NOT EXISTS public.social_post_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  social_post_id UUID NOT NULL REFERENCES public.social_posts(id) ON DELETE CASCADE,
  parent_comment_id UUID REFERENCES public.social_post_comments(id) ON DELETE CASCADE,
  external_comment_id TEXT NOT NULL,
  author_external_id TEXT,
  author_username TEXT NOT NULL,
  is_own_reply BOOLEAN NOT NULL DEFAULT false,
  text TEXT NOT NULL,
  commented_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, external_comment_id)
);

CREATE INDEX IF NOT EXISTS idx_social_post_comments_post_time
  ON public.social_post_comments (social_post_id, commented_at ASC);

-- 3. Extensiones a messages para distinguir origen (DM vs comentario de post) y adjuntos ricos
ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS source_type TEXT NOT NULL DEFAULT 'dm' CHECK (source_type IN ('dm', 'post_comment')),
  ADD COLUMN IF NOT EXISTS source_post_id UUID REFERENCES public.social_posts(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS source_external_post_id TEXT,
  ADD COLUMN IF NOT EXISTS source_external_comment_id TEXT,
  ADD COLUMN IF NOT EXISTS attachment_name TEXT,
  ADD COLUMN IF NOT EXISTS attachment_mime TEXT,
  ADD COLUMN IF NOT EXISTS reply_target TEXT CHECK (reply_target IN ('dm', 'comment'));

CREATE INDEX IF NOT EXISTS idx_messages_source_post_id
  ON public.messages (source_post_id)
  WHERE source_post_id IS NOT NULL;

-- 4. Configuración de IA Dual y System Prompts por Canal + Plantillas por Tenant
CREATE TABLE IF NOT EXISTS public.workspace_ai_settings (
  workspace_id UUID PRIMARY KEY REFERENCES public.workspaces(id) ON DELETE CASCADE,
  provider_mode TEXT NOT NULL DEFAULT 'aipos_api' CHECK (provider_mode IN ('aipos_api', 'gemini', 'openai')),
  auto_reply_enabled BOOLEAN NOT NULL DEFAULT true,
  model_name TEXT NOT NULL DEFAULT 'aipos-text',
  encrypted_api_key TEXT,
  business_template TEXT NOT NULL DEFAULT 'generic',
  generic_system_prompt TEXT NOT NULL DEFAULT 'Eres el asistente oficial de atención al cliente de nuestro negocio. Responde siempre de forma cordial, clara, breve y orientada a ayudar al cliente o concretar su solicitud.',
  channel_prompts JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Vista segura sin exponer encrypted_api_key en claro al frontend
CREATE OR REPLACE VIEW public.workspace_ai_settings_public
WITH (security_invoker = true) AS
SELECT
  workspace_id,
  provider_mode,
  auto_reply_enabled,
  model_name,
  (encrypted_api_key IS NOT NULL AND encrypted_api_key <> '') AS has_custom_api_key,
  CASE
    WHEN encrypted_api_key IS NOT NULL AND length(encrypted_api_key) >= 4
      THEN '••••' || right(encrypted_api_key, 4)
    ELSE NULL
  END AS masked_api_key,
  business_template,
  generic_system_prompt,
  channel_prompts,
  updated_at
FROM public.workspace_ai_settings;

-- 5. RLS multi-tenant sobre nuevas tablas
ALTER TABLE public.social_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_post_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_ai_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "social_posts_member_all" ON public.social_posts;
CREATE POLICY "social_posts_member_all" ON public.social_posts
  FOR ALL TO authenticated
  USING (public.is_workspace_member(workspace_id))
  WITH CHECK (public.is_workspace_member(workspace_id));

DROP POLICY IF EXISTS "social_post_comments_member_all" ON public.social_post_comments;
CREATE POLICY "social_post_comments_member_all" ON public.social_post_comments
  FOR ALL TO authenticated
  USING (public.is_workspace_member(workspace_id))
  WITH CHECK (public.is_workspace_member(workspace_id));

DROP POLICY IF EXISTS "workspace_ai_settings_member_select" ON public.workspace_ai_settings;
CREATE POLICY "workspace_ai_settings_member_select" ON public.workspace_ai_settings
  FOR SELECT TO authenticated
  USING (public.is_workspace_member(workspace_id, ARRAY['owner','admin','agent','editor']));

DROP POLICY IF EXISTS "workspace_ai_settings_admin_write" ON public.workspace_ai_settings;
CREATE POLICY "workspace_ai_settings_admin_write" ON public.workspace_ai_settings
  FOR ALL TO authenticated
  USING (public.is_workspace_member(workspace_id, ARRAY['owner','admin']))
  WITH CHECK (public.is_workspace_member(workspace_id, ARRAY['owner','admin']));

GRANT SELECT ON public.workspace_ai_settings_public TO authenticated;

-- 6. Habilitar Realtime para social_posts y social_post_comments
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'social_posts'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.social_posts;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'social_post_comments'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.social_post_comments;
  END IF;
END $$;

-- 7. Seed inicial para dPana Soft, C.A. si existe el workspace
INSERT INTO public.workspace_ai_settings (
  workspace_id,
  provider_mode,
  auto_reply_enabled,
  model_name,
  business_template,
  generic_system_prompt,
  channel_prompts
)
SELECT
  w.id,
  'aipos_api',
  true,
  'aipos-text',
  'saas_tech',
  'Eres Kalixto, el asistente oficial de dPana Soft, C.A. (dpana.com.ve). Responde de forma cordial, breve y precisa sobre nuestras plataformas (AIPOS Suite, AIPOS Express, EsMasBarato.com, qPones, YaEstaa.com) y servicios a medida. Si el cliente solicita asesor humano, indícale nuestro WhatsApp oficial +58 416-6278467.',
  '{}'::jsonb
FROM public.workspaces w
WHERE w.id = '11111111-1111-4111-8111-111111111111'
ON CONFLICT (workspace_id) DO NOTHING;

COMMIT;

NOTIFY pgrst, 'reload schema';
