-- Fecha y hora: 2026-12-07 18:44:00-04:00
-- Tabla de sesiones administrativas para comandos protegidos por PIN maestro en botDpanaSoft

CREATE TABLE IF NOT EXISTS admin_sessions (
  wa_id TEXT PRIMARY KEY,
  pending_command TEXT,
  authorized_until TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
