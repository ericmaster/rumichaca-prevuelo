CREATE TABLE IF NOT EXISTS blind_runs (
  id TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  ran_at TEXT NOT NULL,
  model TEXT NOT NULL,
  root_hash TEXT NOT NULL,
  ok INTEGER NOT NULL,
  total INTEGER NOT NULL,
  blocked INTEGER NOT NULL,
  errors INTEGER NOT NULL,
  p50_ms INTEGER NOT NULL,
  p95_ms INTEGER NOT NULL,
  source TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_blind_runs_created_at ON blind_runs (created_at);
CREATE INDEX IF NOT EXISTS idx_blind_runs_root_hash_created_at ON blind_runs (root_hash, created_at);
