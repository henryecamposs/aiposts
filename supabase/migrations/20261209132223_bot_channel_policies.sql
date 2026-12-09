-- Fecha y hora: 2026-12-09 13:22:23-04:00
-- Migración SDD: Políticas de ejecución de bots por canal (worker_only | aiposts_only | both) en connected_channels

BEGIN;

ALTER TABLE public.connected_channels
  ADD COLUMN IF NOT EXISTS bot_execution_mode TEXT NOT NULL DEFAULT 'both'
    CHECK (bot_execution_mode IN ('worker_only', 'aiposts_only', 'both')),
  ADD COLUMN IF NOT EXISTS bot_consent_updated_at TIMESTAMPTZ;

NOTIFY pgrst, 'reload schema';

COMMIT;
