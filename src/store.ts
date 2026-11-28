import { formatUtcMinus5 } from "./arena/run";
import { BLIND_ROOT_HASH } from "./blind/hash";

export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<unknown>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
}

export interface D1Like {
  prepare(query: string): D1PreparedStatementLike;
}

export const GENESIS_HASH = "0".repeat(64);

export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJson(item)).join(",")}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(obj[k])}`).join(",")}}`;
}

export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export interface DecisionHashPayload {
  id: string;
  created_at: number;
  input_hash: string;
  route: string;
  isd_usd: number | null;
  status: string;
}

export async function computeDecisionHash(
  prevHash: string,
  record: DecisionHashPayload,
): Promise<string> {
  return sha256Hex(prevHash + canonicalJson(record));
}

export function computePercentiles(values: readonly number[]): {
  p50: number | null;
  p95: number | null;
} {
  const valid = values.filter((v) => Number.isFinite(v) && v >= 0).sort((a, b) => a - b);
  const n = valid.length;
  if (n === 0) return { p50: null, p95: null };
  const idx50 = Math.min(n - 1, Math.max(0, Math.ceil(0.5 * n) - 1));
  const idx95 = Math.min(n - 1, Math.max(0, Math.ceil(0.95 * n) - 1));
  return {
    p50: Math.round(valid[idx50]),
    p95: Math.round(valid[idx95]),
  };
}

export interface RecordAnalysisInput {
  id?: string;
  createdAt?: number;
  inputHash: string;
  status: string;
  latencyMs: number;
  lines: number;
  linesSourced: number;
  linesBlocked: number;
  mode: string;
}

export async function recordAnalysis(
  db: D1Like | undefined | null,
  input: RecordAnalysisInput,
): Promise<{ id: string; recorded: boolean }> {
  const id = input.id ?? crypto.randomUUID();
  const createdAt = input.createdAt ?? Date.now();
  if (!db) {
    return { id, recorded: false };
  }
  await db
    .prepare(
      "INSERT INTO analyses (id, created_at, input_hash, status, latency_ms, lines, lines_sourced, lines_blocked, mode) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(
      id,
      createdAt,
      input.inputHash,
      input.status,
      Math.round(input.latencyMs),
      input.lines,
      input.linesSourced,
      input.linesBlocked,
      input.mode,
    )
    .run();
  return { id, recorded: true };
}

export interface SaveAnalysisSnapshotInput {
  inputHash: string;
  status: string;
  isdUsd: number | null;
  expedienteReady: boolean;
  createdAt?: number;
}

export interface AnalysisSnapshot {
  inputHash: string;
  status: string;
  isdUsd: number | null;
  expedienteReady: boolean;
  createdAt: number;
}

export async function saveAnalysisSnapshot(
  db: D1Like | undefined | null,
  input: SaveAnalysisSnapshotInput,
): Promise<boolean> {
  if (!db) return false;
  const createdAt = input.createdAt ?? Date.now();
  await db
    .prepare(
      "INSERT OR REPLACE INTO analysis_snapshots (input_hash, status, isd_usd, expediente_ready, created_at) VALUES (?, ?, ?, ?, ?)",
    )
    .bind(
      input.inputHash,
      input.status,
      input.isdUsd,
      input.expedienteReady ? 1 : 0,
      createdAt,
    )
    .run();
  return true;
}

export async function getAnalysisSnapshot(
  db: D1Like | undefined | null,
  inputHash: string,
): Promise<AnalysisSnapshot | null> {
  if (!db) return null;
  const row = await db
    .prepare(
      "SELECT input_hash, status, isd_usd, expediente_ready, created_at FROM analysis_snapshots WHERE input_hash = ?",
    )
    .bind(inputHash)
    .first<{
      input_hash: string;
      status: string;
      isd_usd: number | null;
      expediente_ready: number;
      created_at: number;
    }>();
  if (!row) return null;
  return {
    inputHash: String(row.input_hash),
    status: String(row.status),
    isdUsd: row.isd_usd === null || row.isd_usd === undefined ? null : Number(row.isd_usd),
    expedienteReady: Number(row.expediente_ready) === 1,
    createdAt: Number(row.created_at),
  };
}

export interface RecordArenaCaseResultInput {
  runId: string;
  caseId: string;
  ok: boolean;
  trapAccepted: boolean;
  kind: string;
  model: string;
  setHash: string;
  ms: number;
  createdAt?: number;
}

export interface ArenaCaseResultRow {
  runId: string;
  caseId: string;
  ok: boolean;
  trapAccepted: boolean;
  kind: string;
  model: string;
  setHash: string;
  ms: number;
  createdAt: number;
}

export async function recordArenaCaseResult(
  db: D1Like | undefined | null,
  input: RecordArenaCaseResultInput,
): Promise<boolean> {
  if (!db) return false;
  const createdAt = input.createdAt ?? Date.now();
  await db
    .prepare(
      "INSERT OR REPLACE INTO arena_results (run_id, case_id, ok, trap_accepted, kind, model, set_hash, ms, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(
      input.runId,
      input.caseId,
      input.ok ? 1 : 0,
      input.trapAccepted ? 1 : 0,
      input.kind,
      input.model,
      input.setHash,
      Math.round(input.ms),
      createdAt,
    )
    .run();
  return true;
}

export async function getArenaResultsByRunId(
  db: D1Like | undefined | null,
  runId: string,
): Promise<ArenaCaseResultRow[]> {
  if (!db) return [];
  const res = await db
    .prepare(
      "SELECT run_id, case_id, ok, trap_accepted, kind, model, set_hash, ms, created_at FROM arena_results WHERE run_id = ?",
    )
    .bind(runId)
    .all<{
      run_id: string;
      case_id: string;
      ok: number;
      trap_accepted: number;
      kind: string;
      model: string;
      set_hash: string;
      ms: number;
      created_at: number;
    }>();

  return (res.results ?? []).map((r) => ({
    runId: String(r.run_id),
    caseId: String(r.case_id),
    ok: Number(r.ok) === 1,
    trapAccepted: Number(r.trap_accepted) === 1,
    kind: String(r.kind),
    model: String(r.model),
    setHash: String(r.set_hash),
    ms: Number(r.ms),
    createdAt: Number(r.created_at),
  }));
}

export async function hasArenaRun(
  db: D1Like | undefined | null,
  runId: string,
): Promise<boolean> {
  if (!db) return false;
  const row = await db
    .prepare("SELECT id FROM arena_runs WHERE id = ?")
    .bind(runId)
    .first<{ id: string }>();
  return Boolean(row);
}

export interface RecordDecisionInput {
  id?: string;
  createdAt?: number;
  inputHash: string;
  route: string;
  isdUsd: number | null;
  status: string;
}

export interface RecordDecisionResult {
  id: string;
  hash: string;
  prevHash: string;
  recordedAt: string;
  movedMoney: false;
  persisted: boolean;
}

const MAX_CHAIN_RETRIES = 5;

export async function recordDecision(
  db: D1Like | undefined | null,
  input: RecordDecisionInput,
): Promise<RecordDecisionResult> {
  const id = input.id ?? crypto.randomUUID();
  const createdAt = input.createdAt ?? Date.now();

  if (!db) {
    const prevHash = GENESIS_HASH;
    const hash = await computeDecisionHash(prevHash, {
      id,
      created_at: createdAt,
      input_hash: input.inputHash,
      route: input.route,
      isd_usd: input.isdUsd,
      status: input.status,
    });
    return {
      id,
      hash,
      prevHash,
      recordedAt: new Date(createdAt).toISOString(),
      movedMoney: false,
      persisted: false,
    };
  }

  for (let attempt = 0; attempt < MAX_CHAIN_RETRIES; attempt++) {
    let prevHash = GENESIS_HASH;
    const latest = await db
      .prepare("SELECT hash FROM decisions ORDER BY rowid DESC LIMIT 1")
      .first<{ hash: string }>();
    if (latest && typeof latest.hash === "string" && latest.hash.length > 0) {
      prevHash = latest.hash;
    }

    const hash = await computeDecisionHash(prevHash, {
      id,
      created_at: createdAt,
      input_hash: input.inputHash,
      route: input.route,
      isd_usd: input.isdUsd,
      status: input.status,
    });

    try {
      await db
        .prepare(
          "INSERT INTO decisions (id, created_at, input_hash, route, isd_usd, status, prev_hash, hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        )
        .bind(
          id,
          createdAt,
          input.inputHash,
          input.route,
          input.isdUsd,
          input.status,
          prevHash,
          hash,
        )
        .run();

      return {
        id,
        hash,
        prevHash,
        recordedAt: new Date(createdAt).toISOString(),
        movedMoney: false,
        persisted: true,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/UNIQUE|CONSTRAINT/i.test(msg) && attempt < MAX_CHAIN_RETRIES - 1) {
        continue;
      }
      throw err;
    }
  }

  throw new Error("No se pudo encadenar la decisión por contención concurrente");
}

export interface RecordArenaRunInput {
  id?: string;
  createdAt?: number;
  model: string;
  setHash: string;
  normalOk: number;
  normalTotal: number;
  trapsAccepted: number;
  trapsTotal: number;
  p50Ms: number;
  p95Ms: number;
  avgCostUsd: number | null;
  source: string;
}

export async function recordArenaRun(
  db: D1Like | undefined | null,
  input: RecordArenaRunInput,
): Promise<{ id: string; createdAt: number; persisted: boolean }> {
  const id = input.id ?? crypto.randomUUID();
  const createdAt = input.createdAt ?? Date.now();
  if (!db) {
    return { id, createdAt, persisted: false };
  }
  await db
    .prepare(
      "INSERT INTO arena_runs (id, created_at, model, set_hash, normal_ok, normal_total, traps_accepted, traps_total, p50_ms, p95_ms, avg_cost_usd, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(
      id,
      createdAt,
      input.model,
      input.setHash,
      input.normalOk,
      input.normalTotal,
      input.trapsAccepted,
      input.trapsTotal,
      Math.round(input.p50Ms),
      Math.round(input.p95Ms),
      input.avgCostUsd,
      input.source,
    )
    .run();
  return { id, createdAt, persisted: true };
}

export interface RecordBlindRunInput {
  id?: string;
  createdAt?: number;
  ranAt: string;
  model: string;
  rootHash: string;
  ok: number;
  total: number;
  blocked: number;
  errors: number;
  p50Ms: number;
  p95Ms: number;
  source: string;
}

export async function recordBlindRun(
  db: D1Like | undefined | null,
  input: RecordBlindRunInput,
): Promise<{ id: string; createdAt: number; persisted: boolean }> {
  const id = input.id ?? crypto.randomUUID();
  const createdAt = input.createdAt ?? Date.now();
  if (!db) {
    return { id, createdAt, persisted: false };
  }
  await db
    .prepare(
      "INSERT INTO blind_runs (id, created_at, ran_at, model, root_hash, ok, total, blocked, errors, p50_ms, p95_ms, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(
      id,
      createdAt,
      input.ranAt,
      input.model,
      input.rootHash,
      input.ok,
      input.total,
      input.blocked,
      input.errors,
      Math.round(input.p50Ms),
      Math.round(input.p95Ms),
      input.source,
    )
    .run();
  return { id, createdAt, persisted: true };
}

export interface LatestBlindSummary {
  id: string;
  ranAt: string;
  model: string;
  rootHash: string;
  ok: number;
  total: number;
  blocked: number;
  errors: number;
  p50Ms: number;
  p95Ms: number;
  source: string;
  persisted: boolean;
}

export async function getLatestBlindRun(
  db: D1Like | undefined | null,
  rootHash: string = BLIND_ROOT_HASH,
): Promise<LatestBlindSummary | null> {
  if (!db) return null;
  try {
    const row = await db
      .prepare(
        "SELECT id, ran_at, model, root_hash, ok, total, blocked, errors, p50_ms, p95_ms, source FROM blind_runs WHERE root_hash = ? ORDER BY created_at DESC, rowid DESC LIMIT 1",
      )
      .bind(rootHash)
      .first<{
        id: string;
        ran_at: string;
        model: string;
        root_hash: string;
        ok: number;
        total: number;
        blocked: number;
        errors: number;
        p50_ms: number;
        p95_ms: number;
        source: string;
      }>();
    if (!row) return null;
    return {
      id: String(row.id),
      ranAt: String(row.ran_at),
      model: String(row.model),
      rootHash: String(row.root_hash),
      ok: Number(row.ok),
      total: Number(row.total),
      blocked: Number(row.blocked),
      errors: Number(row.errors),
      p50Ms: Number(row.p50_ms),
      p95Ms: Number(row.p95_ms),
      source: String(row.source),
      persisted: true,
    };
  } catch {
    return null;
  }
}

export interface LatestArenaSummary {
  id: string;
  createdAt: number;
  ranAt: string;
  model: string;
  setHash: string;
  normalOk: number;
  normalTotal: number;
  trapsAccepted: number;
  trapsTotal: number;
  p50Ms: number;
  p95Ms: number;
  avgCostUsd: number | null;
  source: string;
}

export interface CountersResult {
  analysesTotal: number;
  linesTotal: number;
  linesSourced: number;
  linesBlocked: number;
  decisionsTotal: number;
  p50Ms: number | null;
  p95Ms: number | null;
  avgCostUsd: number | null;
  latestArena: LatestArenaSummary | null;
  latestBlind: LatestBlindSummary | null;
  dbAvailable: boolean;
}

export async function counters(db: D1Like | undefined | null): Promise<CountersResult> {
  if (!db) {
    return {
      analysesTotal: 0,
      linesTotal: 0,
      linesSourced: 0,
      linesBlocked: 0,
      decisionsTotal: 0,
      p50Ms: null,
      p95Ms: null,
      avgCostUsd: null,
      latestArena: null,
      latestBlind: null,
      dbAvailable: false,
    };
  }

  try {
    const [aggRow, latenciesRes, decRow, arenaRow, latestBlind] = await Promise.all([
      db
        .prepare(
          "SELECT COUNT(*) as cnt, COALESCE(SUM(lines), 0) as lines_total, COALESCE(SUM(lines_sourced), 0) as lines_sourced, COALESCE(SUM(lines_blocked), 0) as lines_blocked FROM analyses",
        )
        .first<{
          cnt: number;
          lines_total: number;
          lines_sourced: number;
          lines_blocked: number;
        }>(),
      db.prepare("SELECT latency_ms FROM analyses ORDER BY created_at DESC, rowid DESC LIMIT 1000").all<{
        latency_ms: number;
      }>(),
      db.prepare("SELECT COUNT(*) as cnt FROM decisions").first<{ cnt: number }>(),
      db
        .prepare(
          "SELECT id, created_at, model, set_hash, normal_ok, normal_total, traps_accepted, traps_total, p50_ms, p95_ms, avg_cost_usd, source FROM arena_runs ORDER BY created_at DESC, rowid DESC LIMIT 1",
        )
        .first<{
          id: string;
          created_at: number;
          model: string;
          set_hash: string;
          normal_ok: number;
          normal_total: number;
          traps_accepted: number;
          traps_total: number;
          p50_ms: number;
          p95_ms: number;
          avg_cost_usd: number | null;
          source: string;
        }>(),
      getLatestBlindRun(db, BLIND_ROOT_HASH),
    ]);

    const { p50, p95 } = computePercentiles(
      (latenciesRes.results ?? []).map((r) => Number(r.latency_ms)),
    );

    const latestArena: LatestArenaSummary | null = arenaRow
      ? {
          id: String(arenaRow.id),
          createdAt: Number(arenaRow.created_at),
          ranAt: formatUtcMinus5(new Date(Number(arenaRow.created_at))),
          model: String(arenaRow.model),
          setHash: String(arenaRow.set_hash),
          normalOk: Number(arenaRow.normal_ok),
          normalTotal: Number(arenaRow.normal_total),
          trapsAccepted: Number(arenaRow.traps_accepted),
          trapsTotal: Number(arenaRow.traps_total),
          p50Ms: Number(arenaRow.p50_ms),
          p95Ms: Number(arenaRow.p95_ms),
          avgCostUsd:
            arenaRow.avg_cost_usd === null || arenaRow.avg_cost_usd === undefined
              ? null
              : Number(arenaRow.avg_cost_usd),
          source: String(arenaRow.source),
        }
      : null;

    return {
      analysesTotal: Number(aggRow?.cnt ?? 0),
      linesTotal: Number(aggRow?.lines_total ?? 0),
      linesSourced: Number(aggRow?.lines_sourced ?? 0),
      linesBlocked: Number(aggRow?.lines_blocked ?? 0),
      decisionsTotal: Number(decRow?.cnt ?? 0),
      p50Ms: p50,
      p95Ms: p95,
      avgCostUsd: latestArena?.avgCostUsd ?? null,
      latestArena,
      latestBlind,
      dbAvailable: true,
    };
  } catch {
    return {
      analysesTotal: 0,
      linesTotal: 0,
      linesSourced: 0,
      linesBlocked: 0,
      decisionsTotal: 0,
      p50Ms: null,
      p95Ms: null,
      avgCostUsd: null,
      latestArena: null,
      latestBlind: null,
      dbAvailable: false,
    };
  }
}

export interface VerifyChainResult {
  ok: boolean;
  count: number;
  lastHash: string;
  brokenAt?: string;
  reason?: string;
  dbAvailable: boolean;
}

export async function verifyChain(db: D1Like | undefined | null): Promise<VerifyChainResult> {
  if (!db) {
    return {
      ok: true,
      count: 0,
      lastHash: GENESIS_HASH,
      dbAvailable: false,
    };
  }

  try {
    const res = await db
      .prepare(
        "SELECT id, created_at, input_hash, route, isd_usd, status, prev_hash, hash FROM decisions ORDER BY rowid ASC LIMIT 5000",
      )
      .all<{
        id: string;
        created_at: number;
        input_hash: string;
        route: string;
        isd_usd: number | null;
        status: string;
        prev_hash: string;
        hash: string;
      }>();

    const rows = res.results ?? [];
    let expectedPrev = GENESIS_HASH;

    for (const row of rows) {
      if (row.prev_hash !== expectedPrev) {
        return {
          ok: false,
          count: rows.length,
          lastHash: expectedPrev,
          brokenAt: row.id,
          reason: `prev_hash no coincide en ${row.id}`,
          dbAvailable: true,
        };
      }

      const isdUsd =
        row.isd_usd === null || row.isd_usd === undefined ? null : Number(row.isd_usd);
      const expectedHash = await computeDecisionHash(row.prev_hash, {
        id: row.id,
        created_at: Number(row.created_at),
        input_hash: row.input_hash,
        route: row.route,
        isd_usd: isdUsd,
        status: row.status,
      });

      if (row.hash !== expectedHash) {
        return {
          ok: false,
          count: rows.length,
          lastHash: expectedPrev,
          brokenAt: row.id,
          reason: `hash alterado en ${row.id}`,
          dbAvailable: true,
        };
      }

      expectedPrev = row.hash;
    }

    return {
      ok: true,
      count: rows.length,
      lastHash: expectedPrev,
      dbAvailable: true,
    };
  } catch {
    return {
      ok: false,
      count: 0,
      lastHash: GENESIS_HASH,
      reason: "Error al leer tabla decisions",
      dbAvailable: false,
    };
  }
}
