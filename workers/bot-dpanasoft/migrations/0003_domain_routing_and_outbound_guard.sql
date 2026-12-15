-- Fecha y hora: 2026-12-14 23:40:00-04:00 (America/Caracas)
-- Migración D1: Trazabilidad de sistema/dominio en conversaciones y control diario anti-ban de envíos salientes

ALTER TABLE conversations ADD COLUMN source_system TEXT DEFAULT 'unclassified';
ALTER TABLE conversations ADD COLUMN source_domain TEXT;
ALTER TABLE conversations ADD COLUMN last_inbound_at TEXT;

CREATE TABLE IF NOT EXISTS outbound_dispatch_log (
  id TEXT PRIMARY KEY,
  source_system TEXT NOT NULL,
  source_domain TEXT,
  recipient_wa_id TEXT NOT NULL,
  dispatch_mode TEXT NOT NULL,
  template_name TEXT,
  status TEXT NOT NULL,
  error_code TEXT,
  idempotency_key TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_outbound_dispatch_day
  ON outbound_dispatch_log(source_system, status, created_at);

CREATE INDEX IF NOT EXISTS idx_outbound_dispatch_idempotency
  ON outbound_dispatch_log(idempotency_key);
