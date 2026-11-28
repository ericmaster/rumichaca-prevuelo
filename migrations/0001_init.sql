CREATE TABLE IF NOT EXISTS decisions (
  id TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  input_hash TEXT NOT NULL,
  route TEXT NOT NULL,
  isd_usd REAL,
  status TEXT NOT NULL,
  prev_hash TEXT NOT NULL,
  hash TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_decisions_created_at ON decisions (created_at);

CREATE TABLE IF NOT EXISTS arena_runs (
  id TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  model TEXT NOT NULL,
  set_hash TEXT NOT NULL,
  normal_ok INTEGER NOT NULL,
  normal_total INTEGER NOT NULL,
  traps_accepted INTEGER NOT NULL,
  traps_total INTEGER NOT NULL,
  p50_ms INTEGER NOT NULL,
  p95_ms INTEGER NOT NULL,
  avg_cost_usd REAL,
  source TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_arena_runs_created_at ON arena_runs (created_at);

CREATE TABLE IF NOT EXISTS analyses (
  id TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  input_hash TEXT NOT NULL,
  status TEXT NOT NULL,
  latency_ms INTEGER NOT NULL,
  lines INTEGER NOT NULL,
  lines_sourced INTEGER NOT NULL,
  lines_blocked INTEGER NOT NULL,
  mode TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_analyses_created_at ON analyses (created_at);
