-- Restore-code backups. The row key is the SHA-256 of the code, so the code itself is never stored.
CREATE TABLE IF NOT EXISTS backups (
  code_hash TEXT PRIMARY KEY,
  snapshot TEXT NOT NULL, -- JSON: the ledger snapshot as the app sent it
  updated_at TEXT NOT NULL,
  device TEXT NOT NULL
);

-- Typed meals, so the same words give the same answer. Keys are "v1|" text hashes; see worker/cache.ts.
CREATE TABLE IF NOT EXISTS analysis_cache (
  key TEXT PRIMARY KEY,
  response TEXT NOT NULL, -- JSON: title, caveat and items, as the API returns them
  created_at TEXT NOT NULL
);
