-- Fecha y hora: 2026-11-28 09:08:00-04:00
-- Creación de buckets de Storage de AIPosts (equivalentes 1:1 a Garage S3 en Linveo VPS)

BEGIN;

INSERT INTO storage.buckets (id, name, public)
VALUES
  ('aiposts-media', 'aiposts-media', true),
  ('aiposts-reels', 'aiposts-reels', true),
  ('aiposts-inbox', 'aiposts-inbox', false)
ON CONFLICT (id) DO NOTHING;

COMMIT;
