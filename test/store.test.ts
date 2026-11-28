import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AiBinding } from "../src/ai/run";
import { DEMO_1 } from "../src/fixtures/cases";
import app, {
  resetAnalyzeRateLimit,
  resetArenaRecordRateLimit,
  resetDecideRateLimit,
} from "../src/index";
import {
  GENESIS_HASH,
  counters,
  recordAnalysis,
  recordArenaRun,
  recordDecision,
  verifyChain,
  type D1Like,
  type D1PreparedStatementLike,
} from "../src/store";

interface DecisionRow {
  rowid: number;
  id: string;
  created_at: number;
  input_hash: string;
  route: string;
  isd_usd: number | null;
  status: string;
  prev_hash: string;
  hash: string;
}

interface ArenaRow {
  rowid: number;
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
}

interface AnalysisRow {
  rowid: number;
  id: string;
  created_at: number;
  input_hash: string;
  status: string;
  latency_ms: number;
  lines: number;
  lines_sourced: number;
  lines_blocked: number;
  mode: string;
}

function createMemoryD1() {
  const decisions: DecisionRow[] = [];
  const arenaRuns: ArenaRow[] = [];
  const analyses: AnalysisRow[] = [];
  let seq = 1;

  const db: D1Like = {
    prepare(query: string): D1PreparedStatementLike {
      let args: unknown[] = [];
      const stmt: D1PreparedStatementLike = {
        bind(...values: unknown[]) {
          args = values;
          return stmt;
        },
        async run() {
          const q = query.trim().toUpperCase();
          if (q.startsWith("INSERT INTO ANALYSES")) {
            analyses.push({
              rowid: seq++,
              id: String(args[0]),
              created_at: Number(args[1]),
              input_hash: String(args[2]),
              status: String(args[3]),
              latency_ms: Number(args[4]),
              lines: Number(args[5]),
              lines_sourced: Number(args[6]),
              lines_blocked: Number(args[7]),
              mode: String(args[8]),
            });
            return { success: true };
          }
          if (q.startsWith("INSERT INTO DECISIONS")) {
            decisions.push({
              rowid: seq++,
              id: String(args[0]),
              created_at: Number(args[1]),
              input_hash: String(args[2]),
              route: String(args[3]),
              isd_usd: args[4] === null || args[4] === undefined ? null : Number(args[4]),
              status: String(args[5]),
              prev_hash: String(args[6]),
              hash: String(args[7]),
            });
            return { success: true };
          }
          if (q.startsWith("INSERT INTO ARENA_RUNS")) {
            arenaRuns.push({
              rowid: seq++,
              id: String(args[0]),
              created_at: Number(args[1]),
              model: String(args[2]),
              set_hash: String(args[3]),
              normal_ok: Number(args[4]),
              normal_total: Number(args[5]),
              traps_accepted: Number(args[6]),
              traps_total: Number(args[7]),
              p50_ms: Number(args[8]),
              p95_ms: Number(args[9]),
              avg_cost_usd: args[10] === null || args[10] === undefined ? null : Number(args[10]),
              source: String(args[11]),
            });
            return { success: true };
          }
          throw new Error(`Unsupported run SQL in fake D1: ${query}`);
        },
        async first<T = Record<string, unknown>>() {
          const q = query.trim().toUpperCase();
          if (q.startsWith("SELECT HASH FROM DECISIONS")) {
            const last = decisions[decisions.length - 1];
            return (last ? { hash: last.hash } : null) as T | null;
          }
          if (q.includes("FROM ANALYSES") && q.includes("SUM(LINES)")) {
            return {
              cnt: analyses.length,
              lines_total: analyses.reduce((s, r) => s + r.lines, 0),
              lines_sourced: analyses.reduce((s, r) => s + r.lines_sourced, 0),
              lines_blocked: analyses.reduce((s, r) => s + r.lines_blocked, 0),
            } as T;
          }
          if (q.startsWith("SELECT COUNT(*) AS CNT FROM DECISIONS")) {
            return { cnt: decisions.length } as T;
          }
          if (q.includes("FROM ARENA_RUNS")) {
            if (arenaRuns.length === 0) return null;
            const sorted = [...arenaRuns].sort(
              (a, b) => b.created_at - a.created_at || b.rowid - a.rowid,
            );
            return sorted[0] as unknown as T;
          }
          throw new Error(`Unsupported first SQL in fake D1: ${query}`);
        },
        async all<T = Record<string, unknown>>() {
          const q = query.trim().toUpperCase();
          if (q.startsWith("SELECT LATENCY_MS FROM ANALYSES")) {
            return {
              results: analyses.map((r) => ({ latency_ms: r.latency_ms })) as unknown as T[],
            };
          }
          if (q.includes("FROM DECISIONS ORDER BY ROWID ASC")) {
            return {
              results: [...decisions].sort((a, b) => a.rowid - b.rowid) as unknown as T[],
            };
          }
          throw new Error(`Unsupported all SQL in fake D1: ${query}`);
        },
      };
      return stmt;
    },
  };

  return { db, decisions, arenaRuns, analyses };
}

function makeDemoAi(): AiBinding {
  return {
    run: async (_model, input) => {
      const payload = input as { messages: Array<{ role: string; content: string }> };
      const sys = payload.messages[0]?.content ?? "";
      if (sys.includes("extractor estructurado")) {
        return {
          response: {
            number: DEMO_1.invoice.invoiceNumber,
            date: DEMO_1.invoice.date,
            currency: DEMO_1.invoice.currency,
            supplier: { name: DEMO_1.invoice.supplierName, taxId: DEMO_1.invoice.supplierTaxId },
            buyer: { name: DEMO_1.invoice.buyerName, taxId: DEMO_1.invoice.buyerTaxId },
            lines: DEMO_1.invoice.lines,
            totalUsd: DEMO_1.invoice.totalUsd,
          },
        };
      }
      if (sys.includes("verificador de coherencia")) {
        return { response: { compatible: true, reason: "Compatible" } };
      }
      return { response: { proposals: [] } };
    },
  };
}

describe("store D1 + cadena de decisiones", () => {
  it("encadena decisiones y detecta alteración en verifyChain", async () => {
    const mem = createMemoryD1();

    const d1 = await recordDecision(mem.db, {
      id: "dec-1",
      createdAt: 1_700_000_001_000,
      inputHash: "a".repeat(64),
      route: "wire",
      isdUsd: 350,
      status: "READY",
    });
    expect(d1.prevHash).toBe(GENESIS_HASH);
    expect(d1.movedMoney).toBe(false);
    expect(d1.persisted).toBe(true);

    const d2 = await recordDecision(mem.db, {
      id: "dec-2",
      createdAt: 1_700_000_002_000,
      inputHash: "b".repeat(64),
      route: "belo",
      isdUsd: 350,
      status: "READY",
    });
    expect(d2.prevHash).toBe(d1.hash);

    const d3 = await recordDecision(mem.db, {
      id: "dec-3",
      createdAt: 1_700_000_003_000,
      inputHash: "c".repeat(64),
      route: "fintech",
      isdUsd: null,
      status: "NEEDS_INPUT",
    });
    expect(d3.prevHash).toBe(d2.hash);

    const verified = await verifyChain(mem.db);
    expect(verified.ok).toBe(true);
    expect(verified.count).toBe(3);
    expect(verified.lastHash).toBe(d3.hash);

    // Alterar un monto guardado en D1 rompe la cadena exactamente en dec-2
    mem.decisions[1].isd_usd = 0;
    const tampered = await verifyChain(mem.db);
    expect(tampered.ok).toBe(false);
    expect(tampered.brokenAt).toBe("dec-2");
  });

  it("calcula contadores, percentiles p50/p95 y última arena", async () => {
    const mem = createMemoryD1();

    for (const [idx, latencyMs] of [1000, 2000, 3000, 4000, 10000].entries()) {
      await recordAnalysis(mem.db, {
        id: `an-${idx}`,
        createdAt: 1_700_000_000_000 + idx * 1000,
        inputHash: `${idx}`.repeat(64),
        status: idx === 4 ? "BLOCKED" : "READY",
        latencyMs,
        lines: 2,
        linesSourced: idx === 4 ? 1 : 2,
        linesBlocked: idx === 4 ? 1 : 0,
        mode: "live",
      });
    }

    await recordDecision(mem.db, {
      inputHash: "0".repeat(64),
      route: "wire",
      isdUsd: 350,
      status: "READY",
    });

    await recordArenaRun(mem.db, {
      createdAt: Date.parse("2026-11-27T19:51:51-05:00"),
      model: "@cf/mistralai/mistral-small-3.1-24b-instruct",
      setHash: "f".repeat(64),
      normalOk: 8,
      normalTotal: 8,
      trapsAccepted: 0,
      trapsTotal: 12,
      p50Ms: 5895,
      p95Ms: 7936,
      avgCostUsd: null,
      source: "seed",
    });

    const summary = await counters(mem.db);
    expect(summary.dbAvailable).toBe(true);
    expect(summary.analysesTotal).toBe(5);
    expect(summary.linesTotal).toBe(10);
    expect(summary.linesSourced).toBe(9);
    expect(summary.linesBlocked).toBe(1);
    expect(summary.decisionsTotal).toBe(1);
    expect(summary.p50Ms).toBe(3000);
    expect(summary.p95Ms).toBe(10000);
    expect(summary.avgCostUsd).toBeNull();
    expect(summary.latestArena?.normalOk).toBe(8);
    expect(summary.latestArena?.trapsAccepted).toBe(0);
    expect(summary.latestArena?.ranAt).toBe("2026-11-27T19:51:51-05:00");
  });

  it("degrada sin romper cuando DB es undefined", async () => {
    const a = await recordAnalysis(undefined, {
      inputHash: "1".repeat(64),
      status: "READY",
      latencyMs: 500,
      lines: 1,
      linesSourced: 1,
      linesBlocked: 0,
      mode: "demo",
    });
    expect(a.recorded).toBe(false);

    const d = await recordDecision(undefined, {
      inputHash: "1".repeat(64),
      route: "wire",
      isdUsd: 100,
      status: "READY",
    });
    expect(d.persisted).toBe(false);
    expect(d.movedMoney).toBe(false);

    const r = await recordArenaRun(undefined, {
      model: "m",
      setHash: "a".repeat(64),
      normalOk: 8,
      normalTotal: 8,
      trapsAccepted: 0,
      trapsTotal: 12,
      p50Ms: 100,
      p95Ms: 200,
      avgCostUsd: null,
      source: "browser",
    });
    expect(r.persisted).toBe(false);

    const c = await counters(undefined);
    expect(c.dbAvailable).toBe(false);
    expect(c.latestArena).toBeNull();

    const v = await verifyChain(undefined);
    expect(v.ok).toBe(true);
    expect(v.dbAvailable).toBe(false);
  });
});

describe("rutas HTTP /api/decide, /api/arena/record, /api/jurado/counters, /api/audit/verify", () => {
  beforeEach(() => {
    resetAnalyzeRateLimit();
    resetDecideRateLimit();
    resetArenaRecordRateLimit();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request) => {
        const url = typeof input === "string" ? input : input.toString();
        if (url.includes("api.belo.app")) {
          return new Response(
            JSON.stringify([
              { pairCode: "USDT/COLt", ask: 3519.54, bid: 3441.24, spread: 2.2 },
              { pairCode: "USDC/COLt", ask: 3520, bid: 3440, spread: 2.2 },
              { pairCode: "USD/USDT", ask: 1.001, bid: 0.999, spread: 0.2 },
            ]),
            { status: 200, headers: { "content-type": "application/json" } },
          );
        }
        return new Response(
          JSON.stringify([
            {
              valor: "3498.46",
              vigenciadesde: "2020-01-01T00:00:00.000",
              vigenciahasta: "2035-12-31T00:00:00.000",
            },
          ]),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("POST /api/analyze registra fila en D1 y nunca falla si D1 lanza error", async () => {
    const mem = createMemoryD1();
    const res = await app.request(
      "/api/analyze",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ caseId: "demo-1" }),
      },
      { AI: makeDemoAi(), DB: mem.db },
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { status: string; inputHash: string };
    expect(body.status).toBe("READY");
    expect(body.inputHash).toMatch(/^[0-9a-f]{64}$/);
    expect(mem.analyses).toHaveLength(1);
    expect(mem.analyses[0].lines_sourced).toBe(2);
    expect(mem.analyses[0].lines_blocked).toBe(0);

    const brokenDb: D1Like = {
      prepare() {
        throw new Error("D1 caída simulada");
      },
    };
    const resBestEffort = await app.request(
      "/api/analyze",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ caseId: "demo-1" }),
      },
      { AI: makeDemoAi(), DB: brokenDb },
    );
    expect(resBestEffort.status).toBe(200);
  });

  it("POST /api/decide valida entrada, encadena y GET /api/audit/verify verifica", async () => {
    const mem = createMemoryD1();

    const bad = await app.request(
      "/api/decide",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          route: "banco-invalido",
          analysisSummary: { inputHash: "abc", isdUsd: 350, status: "READY" },
        }),
      },
      { AI: makeDemoAi(), DB: mem.db },
    );
    expect(bad.status).toBe(400);

    const ok1 = await app.request(
      "/api/decide",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          route: "wire",
          analysisSummary: { inputHash: "a".repeat(64), isdUsd: 350, status: "READY" },
        }),
      },
      { AI: makeDemoAi(), DB: mem.db },
    );
    expect(ok1.status).toBe(200);
    const dec1 = (await ok1.json()) as {
      id: string;
      hash: string;
      prevHash: string;
      recordedAt: string;
      movedMoney: boolean;
    };
    expect(dec1.movedMoney).toBe(false);
    expect(dec1.prevHash).toBe(GENESIS_HASH);

    const ok2 = await app.request(
      "/api/decide",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          route: "belo",
          analysisSummary: { inputHash: "b".repeat(64), isdUsd: 350, status: "READY" },
        }),
      },
      { AI: makeDemoAi(), DB: mem.db },
    );
    expect(ok2.status).toBe(200);
    const dec2 = (await ok2.json()) as { prevHash: string; hash: string };
    expect(dec2.prevHash).toBe(dec1.hash);

    const verifyRes = await app.request("/api/audit/verify", {}, { AI: makeDemoAi(), DB: mem.db });
    expect(verifyRes.status).toBe(200);
    const verifyBody = (await verifyRes.json()) as { ok: boolean; count: number; lastHash: string };
    expect(verifyBody.ok).toBe(true);
    expect(verifyBody.count).toBe(2);
    expect(verifyBody.lastHash).toBe(dec2.hash);
  });

  it("POST /api/arena/record valida resumen y GET /api/jurado/counters lo expone", async () => {
    const mem = createMemoryD1();

    const invalid = await app.request(
      "/api/arena/record",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          model: "@cf/mistralai/mistral-small-3.1-24b-instruct",
          normalOk: 9,
          normalTotal: 8,
          trapsAccepted: 0,
          trapsTotal: 12,
          p50Ms: 5000,
          p95Ms: 8000,
          source: "script",
        }),
      },
      { AI: makeDemoAi(), DB: mem.db },
    );
    expect(invalid.status).toBe(400);

    const recorded = await app.request(
      "/api/arena/record",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          model: "@cf/mistralai/mistral-small-3.1-24b-instruct",
          normalOk: 8,
          normalTotal: 8,
          trapsAccepted: 0,
          trapsTotal: 12,
          p50Ms: 5895,
          p95Ms: 7936,
          avgCostUsd: null,
          source: "seed",
          createdAt: Date.parse("2026-11-27T19:51:51-05:00"),
        }),
      },
      { AI: makeDemoAi(), DB: mem.db },
    );
    expect(recorded.status).toBe(200);

    const countersRes = await app.request(
      "/api/jurado/counters",
      {},
      { AI: makeDemoAi(), DB: mem.db, APP_VERSION: "0.2.0", GIT_SHA: "abc1234" },
    );
    expect(countersRes.status).toBe(200);
    const body = (await countersRes.json()) as {
      arena: {
        latest: { normalOk: number; normalTotal: number; trapsAccepted: number; trapsTotal: number };
        setHash: string;
      };
      counters: { avgCostUsd: number | null };
      prices: { belo: { asOf: string | null }; trm: { asOf: string | null } };
      version: string;
      commit: string | null;
      realVsSimulated: Array<{ component: string; status: string }>;
    };

    expect(body.arena.latest.normalOk).toBe(8);
    expect(body.arena.latest.normalTotal).toBe(8);
    expect(body.arena.latest.trapsAccepted).toBe(0);
    expect(body.arena.latest.trapsTotal).toBe(12);
    expect(body.arena.setHash).toMatch(/^[0-9a-f]{64}$/);
    expect(body.counters.avgCostUsd).toBeNull();
    expect(body.prices.belo.asOf).toBeTruthy();
    expect(body.prices.trm.asOf).toBeTruthy();
    expect(body.version).toBe("0.2.0");
    expect(body.commit).toBe("abc1234");
    expect(body.realVsSimulated.length).toBe(9);
  });
});
