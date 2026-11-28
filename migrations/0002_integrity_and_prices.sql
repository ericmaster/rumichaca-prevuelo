CREATE TABLE IF NOT EXISTS arena_results (
  run_id TEXT NOT NULL,
  case_id TEXT NOT NULL,
  ok INTEGER NOT NULL,
  trap_accepted INTEGER NOT NULL DEFAULT 0,
  kind TEXT NOT NULL,
  model TEXT NOT NULL,
  set_hash TEXT NOT NULL,
  ms INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (run_id, case_id)
);

CREATE INDEX IF NOT EXISTS idx_arena_results_run_id ON arena_results (run_id);

CREATE TABLE IF NOT EXISTS analysis_snapshots (
  input_hash TEXT PRIMARY KEY,
  status TEXT NOT NULL,
  isd_usd REAL,
  expediente_ready INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS price_snapshots (
  source TEXT PRIMARY KEY,
  payload_json TEXT NOT NULL,
  fetched_at INTEGER NOT NULL,
  status INTEGER NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_decisions_prev_hash_unique ON decisions (prev_hash);
