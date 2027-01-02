-- © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
-- Migration 003: Cloudflare D1 + R2 farm document vault and AI tool audit log.

CREATE TABLE IF NOT EXISTS farm_documents (
  id TEXT PRIMARY KEY,
  user_email TEXT NOT NULL,
  r2_key TEXT NOT NULL DEFAULT '',
  doc_type TEXT NOT NULL DEFAULT 'general',
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL DEFAULT 'application/octet-stream',
  extracted_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_farm_documents_user_created
  ON farm_documents (user_email, created_at DESC);

CREATE TABLE IF NOT EXISTS ai_tool_audit_log (
  id TEXT PRIMARY KEY,
  user_email TEXT NOT NULL,
  tool_name TEXT NOT NULL,
  args_json TEXT NOT NULL DEFAULT '{}',
  summary TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ai_tool_audit_user_created
  ON ai_tool_audit_log (user_email, created_at DESC);
