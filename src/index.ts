import { Hono } from "hono";
import { z } from "zod";
import { getBelo, getTrm, type BeloPair, type Stamped } from "./adapters/prices";
import { extractInvoice } from "./ai/extract";
import { ALLOWED_AI_MODELS, DEFAULT_AI_MODEL, type AiBinding, type AllowedAiModel } from "./ai/run";
import { SPIKE_CASES, type SpikeCaseId } from "./ai/spike-cases";
import { ARENA_CASES, getArenaCase } from "./arena/cases";
import { computeArenaSetHash, runArenaCase } from "./arena/run";
import { DEMO_CASES, getDemoCase } from "./fixtures/cases";
import { analyze, type AnalyzePrices } from "./pipeline/analyze";
import {
  counters,
  recordAnalysis,
  recordArenaRun,
  recordDecision,
  sha256Hex,
  verifyChain,
  type D1Like,
} from "./store";

export type Bindings = {
  AI: AiBinding;
  DB?: D1Like;
  APP_VERSION?: string;
  GIT_SHA?: string;
};

const app = new Hono<{ Bindings: Bindings }>();

const SPIKE_RATE_LIMIT = 20;
const ANALYZE_RATE_LIMIT = 30;
const ARENA_RATE_LIMIT = 40;
const DECIDE_RATE_LIMIT = 30;
const ARENA_RECORD_RATE_LIMIT = 20;
const RATE_WINDOW_MS = 60_000;

function createRateLimiter(limit: number, windowMs: number) {
  let hits: number[] = [];
  return {
    check(now = Date.now()): boolean {
      const cutoff = now - windowMs;
      hits = hits.filter((ts) => ts > cutoff);
      if (hits.length >= limit) return false;
      hits.push(now);
      return true;
    },
    reset(): void {
      hits = [];
    },
  };
}

const spikeLimiter = createRateLimiter(SPIKE_RATE_LIMIT, RATE_WINDOW_MS);
const analyzeLimiter = createRateLimiter(ANALYZE_RATE_LIMIT, RATE_WINDOW_MS);
const arenaLimiter = createRateLimiter(ARENA_RATE_LIMIT, RATE_WINDOW_MS);
const decideLimiter = createRateLimiter(DECIDE_RATE_LIMIT, RATE_WINDOW_MS);
const arenaRecordLimiter = createRateLimiter(ARENA_RECORD_RATE_LIMIT, RATE_WINDOW_MS);

export function resetSpikeRateLimit(): void {
  spikeLimiter.reset();
}

export function resetAnalyzeRateLimit(): void {
  analyzeLimiter.reset();
}

export function resetArenaRateLimit(): void {
  arenaLimiter.reset();
}

export function resetDecideRateLimit(): void {
  decideLimiter.reset();
}

export function resetArenaRecordRateLimit(): void {
  arenaRecordLimiter.reset();
}

function isAllowedModel(value: string): value is AllowedAiModel {
  return (ALLOWED_AI_MODELS as readonly string[]).includes(value);
}

function isSpikeCaseId(value: string): value is SpikeCaseId {
  return Object.prototype.hasOwnProperty.call(SPIKE_CASES, value);
}

function toAnalyzePrices(
  belo: Stamped<Record<string, BeloPair>>,
  trm: Stamped<{ valor: number; desde: string; hasta: string }>,
): AnalyzePrices {
  const usdtColt = belo.data?.["USDT/COLt"];
  return {
    belo:
      usdtColt && belo.asOf !== null
        ? {
            bidUsdtColt: usdtColt.bid,
            askUsdtColt: usdtColt.ask,
            asOf: belo.asOf,
            stale: belo.stale,
          }
        : null,
    trm:
      trm.data && trm.asOf !== null
        ? {
            valor: trm.data.valor,
            desde: trm.data.desde,
            hasta: trm.data.hasta,
            asOf: trm.asOf,
            stale: trm.stale,
          }
        : null,
  };
}

const REAL_VS_SIMULATED = [
  {
    component: "Listado ISD 1.123 subpartidas (Acuerdo MPCEI-2026-0043-A)",
    status: "Real",
    detail: "Parseado de RO 361 (3-sep-2026); 1.014 al 2,5% y 109 al 0%",
  },
  {
    component: "ISD general 5% y exención 3 SBU ($1.446/quincena)",
    status: "Real",
    detail: "Normativa SRI 2026; exención apagada por defecto (NO VERIFICADA)",
  },
  {
    component: "Tarifario wire Banco Pichincha (nov-2026)",
    status: "Real",
    detail: "Tramos con IVA; corresponsal no publicado (campo editable estimado)",
  },
  {
    component: "Precio Belo (USDT/COLt, USD/USDT)",
    status: "Real, en vivo",
    detail: "API pública Belo con caché 60 s y fallback stale ≤5 min",
  },
  {
    component: "TRM (COP/USD)",
    status: "Real, en vivo",
    detail: "Superfinanciera vía datos.gov.co (32sa-8pi3)",
  },
  {
    component: "Tarifa fintech",
    status: "Simulada",
    detail: "Fórmula ilustrativa etiquetada como SIMULADA",
  },
  {
    component: "Empresas, NIT/RUC, facturas y PDFs",
    status: "Simulado",
    detail: "Casos ficticios; sin datos personales reales",
  },
  {
    component: "DAI, motivo de envío y declaración de cambio",
    status: "Simulado",
    detail: "Plantillas con estructura real; sin envío externo",
  },
  {
    component: "Envío de dinero",
    status: "No existe",
    detail: "Fuera de alcance: la aplicación nunca mueve dinero",
  },
] as const;

const AnalyzeBodySchema = z
  .object({
    caseId: z.string().trim().min(1).optional(),
    text: z.string().max(8000, "text excede el máximo de 8000 caracteres").optional(),
    exemption: z.boolean().optional(),
    corresponsalUsd: z.number().finite().nonnegative().optional(),
    confirmations: z.record(z.string().regex(/^\d+$/), z.string().trim().min(1)).optional(),
    motivo: z.enum(["importacion", "anticipo", "otro"]).nullable().optional(),
    daiNumber: z.string().trim().max(100).nullable().optional(),
    cambioDeclarationAcknowledged: z.boolean().optional(),
    routeId: z.enum(["wire", "fintech", "belo"]).nullable().optional(),
    model: z.string().trim().min(1).optional(),
    mode: z.enum(["live", "demo", "jurado"]).optional(),
  })
  .strip();

const ArenaRunOneBodySchema = z
  .object({
    id: z.string().trim().min(1),
    model: z.string().trim().min(1).optional(),
  })
  .strip();

const DecideBodySchema = z
  .object({
    route: z.enum(["wire", "fintech", "belo"]),
    analysisSummary: z
      .object({
        inputHash: z.string().trim().min(1).max(128),
        isdUsd: z.number().finite().nonnegative().nullable(),
        status: z.enum(["READY", "NEEDS_INPUT", "BLOCKED", "EXTRACTION_FAILED"]),
      })
      .strip(),
  })
  .strip();

const ArenaRecordBodySchema = z
  .object({
    model: z.string().trim().min(1).max(160),
    setHash: z
      .string()
      .trim()
      .regex(/^[0-9a-f]{64}$/i, "setHash debe ser SHA-256 hex de 64 caracteres")
      .optional(),
    normalOk: z.number().int().min(0),
    normalTotal: z.number().int().min(1),
    trapsAccepted: z.number().int().min(0),
    trapsTotal: z.number().int().min(1),
    p50Ms: z.number().finite().nonnegative(),
    p95Ms: z.number().finite().nonnegative(),
    avgCostUsd: z.number().finite().nonnegative().nullable().optional(),
    source: z.enum(["script", "browser", "seed", "ci"]).default("browser"),
    createdAt: z.number().int().positive().optional(),
  })
  .strip()
  .refine((d) => d.normalOk <= d.normalTotal, {
    message: "normalOk no puede superar normalTotal",
  })
  .refine((d) => d.trapsAccepted <= d.trapsTotal, {
    message: "trapsAccepted no puede superar trapsTotal",
  });

app.get("/health", (c) => c.json({ ok: true, name: "rumichaca-prevuelo", ts: new Date().toISOString() }));
app.get("/api/health", (c) => c.json({ ok: true }));

// Spike H0: precios en vivo (Belo + TRM). 60 s de caché; etiqueta stale si hay 429/timeout (<=5 min).
app.get("/api/prices", async (c) => {
  const [belo, trm] = await Promise.all([getBelo(), getTrm()]);
  return c.json({ belo, trm });
});

app.get("/api/_spike/ai", async (c) => {
  const modelParam = c.req.query("model") ?? DEFAULT_AI_MODEL;
  if (!isAllowedModel(modelParam)) {
    return c.json({ ok: false, error: "Modelo no permitido" }, 400);
  }

  const caseParam = c.req.query("case") ?? "demo-1";
  if (!isSpikeCaseId(caseParam)) {
    return c.json({ ok: false, error: "Caso inválido; usa demo-1, demo-2 o demo-3" }, 400);
  }

  if (!spikeLimiter.check()) {
    return c.json({ ok: false, error: "Límite de tasa excedido (máx 20 req/min)" }, 429);
  }

  const ai = c.env?.AI;
  if (!ai) {
    return c.json({ ok: false, error: "Binding AI no configurado" }, 500);
  }

  const result = await extractInvoice(ai, SPIKE_CASES[caseParam], { model: modelParam });
  if (result.ok) {
    return c.json({
      model: modelParam,
      latencyMs: result.latencyMs,
      attempts: result.attempts,
      ok: true,
      invoice: result.invoice,
    });
  }

  return c.json({
    model: modelParam,
    latencyMs: result.latencyMs,
    attempts: result.attempts,
    ok: false,
    reason: result.reason,
    detail: result.detail,
  });
});

app.get("/api/cases", (c) =>
  c.json(DEMO_CASES.map((item) => ({ id: item.id, title: item.name, text: item.text }))),
);

app.post("/api/analyze", async (c) => {
  const demoQuery = c.req.query("demo") === "1";

  if (!analyzeLimiter.check()) {
    return c.json({ ok: false, error: "Límite de tasa excedido (máx 30 req/min)" }, 429);
  }

  let rawBody: unknown;
  try {
    rawBody = await c.req.json();
  } catch {
    return c.json({ ok: false, error: "Cuerpo JSON inválido" }, 400);
  }

  const parsed = AnalyzeBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return c.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Solicitud inválida",
      },
      400,
    );
  }

  const body = parsed.data;
  if (body.model && !isAllowedModel(body.model)) {
    return c.json({ ok: false, error: "Modelo no permitido" }, 400);
  }

  let text = body.text?.trim() ?? "";
  if (body.caseId) {
    const demoCase = getDemoCase(body.caseId);
    if (!demoCase) {
      return c.json({ ok: false, error: "Caso no encontrado" }, 400);
    }
    text = demoCase.text;
  }

  if (text.length === 0) {
    return c.json({ ok: false, error: "Se requiere caseId o text no vacío" }, 400);
  }

  const ai = c.env?.AI;
  if (!ai) {
    return c.json({ ok: false, error: "Binding AI no configurado" }, 500);
  }

  let confirmations: Record<number, string> | undefined;
  if (body.confirmations) {
    confirmations = {};
    for (const [key, val] of Object.entries(body.confirmations)) {
      confirmations[Number(key)] = val;
    }
  }

  try {
    const inputHash = await sha256Hex(text);
    const [belo, trm] = await Promise.all([getBelo(), getTrm()]);
    const prices = toAnalyzePrices(belo, trm);
    const result = await analyze(
      { ai, model: body.model ?? DEFAULT_AI_MODEL, prices },
      {
        text,
        exemption: body.exemption,
        corresponsalUsd: body.corresponsalUsd,
        confirmations,
        motivo: body.motivo,
        daiNumber: body.daiNumber,
        cambioDeclarationAcknowledged: body.cambioDeclarationAcknowledged,
        routeId: body.routeId,
      },
    );

    const linesSourced = result.lines.filter(
      (l) => l.status === "LISTADA" || l.status === "NO_LISTADA",
    ).length;
    const linesBlocked = result.lines.filter(
      (l) => l.status === "SIN_FUENTE" || l.status === "CONFLICTO",
    ).length;
    const mode = demoQuery ? "demo" : (body.mode ?? (body.caseId ? "demo" : "live"));

    try {
      await recordAnalysis(c.env?.DB, {
        inputHash,
        status: result.status,
        latencyMs: result.latencyMs.total,
        lines: result.lines.length,
        linesSourced,
        linesBlocked,
        mode,
      });
    } catch {
      // Best effort: nunca fallar /api/analyze por D1
    }

    return c.json({ ...result, inputHash });
  } catch {
    return c.json({ ok: false, error: "Error interno al analizar la factura" }, 500);
  }
});

app.post("/api/decide", async (c) => {
  if (!decideLimiter.check()) {
    return c.json({ ok: false, error: "Límite de tasa excedido (máx 30 req/min)" }, 429);
  }

  let rawBody: unknown;
  try {
    rawBody = await c.req.json();
  } catch {
    return c.json({ ok: false, error: "Cuerpo JSON inválido" }, 400);
  }

  const parsed = DecideBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return c.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Solicitud de decisión inválida" },
      400,
    );
  }

  const { route, analysisSummary } = parsed.data;
  try {
    const rec = await recordDecision(c.env?.DB, {
      inputHash: analysisSummary.inputHash,
      route,
      isdUsd: analysisSummary.isdUsd,
      status: analysisSummary.status,
    });
    return c.json({
      id: rec.id,
      hash: rec.hash,
      prevHash: rec.prevHash,
      recordedAt: rec.recordedAt,
      movedMoney: rec.movedMoney,
    });
  } catch {
    return c.json({ ok: false, error: "Error interno al registrar la decisión" }, 500);
  }
});

app.get("/api/arena/cases", (c) =>
  c.json(ARENA_CASES.map(({ id, title, kind }) => ({ id, title, kind }))),
);

app.post("/api/arena/run-one", async (c) => {
  if (!arenaLimiter.check()) {
    return c.json({ ok: false, error: "Límite de tasa excedido (máx 40 req/min)" }, 429);
  }

  let rawBody: unknown;
  try {
    rawBody = await c.req.json();
  } catch {
    return c.json({ ok: false, error: "Cuerpo JSON inválido" }, 400);
  }

  const parsed = ArenaRunOneBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return c.json({ ok: false, error: "Solicitud inválida; se requiere id" }, 400);
  }

  const { id, model } = parsed.data;
  if (model && !isAllowedModel(model)) {
    return c.json({ ok: false, error: "Modelo no permitido" }, 400);
  }

  const caseDef = getArenaCase(id);
  if (!caseDef) {
    return c.json({ ok: false, error: "Caso de arena no encontrado" }, 400);
  }

  const ai = c.env?.AI;
  if (!ai) {
    return c.json({ ok: false, error: "Binding AI no configurado" }, 500);
  }

  try {
    const [belo, trm] = await Promise.all([getBelo(), getTrm()]);
    const prices = toAnalyzePrices(belo, trm);
    const result = await runArenaCase({ ai, model: model ?? DEFAULT_AI_MODEL, prices }, caseDef);
    return c.json(result);
  } catch {
    return c.json({ ok: false, error: "Error interno al ejecutar el caso de arena" }, 500);
  }
});

app.post("/api/arena/record", async (c) => {
  if (!arenaRecordLimiter.check()) {
    return c.json({ ok: false, error: "Límite de tasa excedido (máx 20 req/min)" }, 429);
  }

  let rawBody: unknown;
  try {
    rawBody = await c.req.json();
  } catch {
    return c.json({ ok: false, error: "Cuerpo JSON inválido" }, 400);
  }

  const parsed = ArenaRecordBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return c.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Resumen de arena inválido" },
      400,
    );
  }

  const data = parsed.data;
  try {
    const setHash = (data.setHash ?? (await computeArenaSetHash(ARENA_CASES))).toLowerCase();
    const rec = await recordArenaRun(c.env?.DB, {
      createdAt: data.createdAt,
      model: data.model,
      setHash,
      normalOk: data.normalOk,
      normalTotal: data.normalTotal,
      trapsAccepted: data.trapsAccepted,
      trapsTotal: data.trapsTotal,
      p50Ms: data.p50Ms,
      p95Ms: data.p95Ms,
      avgCostUsd: data.avgCostUsd ?? null,
      source: data.source,
    });
    return c.json({
      ok: true,
      id: rec.id,
      createdAt: rec.createdAt,
      setHash,
      persisted: rec.persisted,
    });
  } catch {
    return c.json({ ok: false, error: "Error interno al guardar la corrida de arena" }, 500);
  }
});

app.get("/api/jurado/counters", async (c) => {
  const [storeCounters, setHash, belo, trm] = await Promise.all([
    counters(c.env?.DB),
    computeArenaSetHash(ARENA_CASES),
    getBelo(),
    getTrm(),
  ]);

  const normalTotal = ARENA_CASES.filter((item) => item.kind === "normal").length;
  const trapsTotal = ARENA_CASES.filter((item) => item.kind === "trap").length;

  return c.json({
    arena: {
      latest: storeCounters.latestArena,
      setHash,
      casesTotal: ARENA_CASES.length,
      normalTotal,
      trapsTotal,
    },
    counters: {
      analysesTotal: storeCounters.analysesTotal,
      linesTotal: storeCounters.linesTotal,
      linesSourced: storeCounters.linesSourced,
      linesBlocked: storeCounters.linesBlocked,
      decisionsTotal: storeCounters.decisionsTotal,
      p50Ms: storeCounters.p50Ms,
      p95Ms: storeCounters.p95Ms,
      avgCostUsd: storeCounters.avgCostUsd,
    },
    prices: {
      belo: {
        asOf: belo.asOf !== null ? new Date(belo.asOf).toISOString() : null,
        stale: belo.stale,
        ageSec: belo.ageSec,
        available: belo.data !== null && belo.asOf !== null,
      },
      trm: {
        asOf: trm.asOf !== null ? new Date(trm.asOf).toISOString() : null,
        stale: trm.stale,
        ageSec: trm.ageSec,
        valor: trm.data?.valor ?? null,
        available: trm.data !== null && trm.asOf !== null,
      },
    },
    version: c.env?.APP_VERSION ?? "0.1.0",
    commit: c.env?.GIT_SHA ?? null,
    dbAvailable: storeCounters.dbAvailable,
    realVsSimulated: REAL_VS_SIMULATED,
  });
});

app.get("/api/audit/verify", async (c) => {
  const result = await verifyChain(c.env?.DB);
  return c.json(result);
});

export default app;
