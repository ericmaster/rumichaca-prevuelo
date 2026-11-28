import { Hono } from "hono";
import { z } from "zod";
import { getBelo, getTrm, type BeloPair, type Stamped } from "./adapters/prices";
import { extractInvoice } from "./ai/extract";
import { ALLOWED_AI_MODELS, DEFAULT_AI_MODEL, type AiBinding, type AllowedAiModel } from "./ai/run";
import { SPIKE_CASES, type SpikeCaseId } from "./ai/spike-cases";
import { ARENA_CASES, getArenaCase } from "./arena/cases";
import { runArenaCase } from "./arena/run";
import { DEMO_CASES, getDemoCase } from "./fixtures/cases";
import { analyze, type AnalyzePrices } from "./pipeline/analyze";

export type Bindings = {
  AI: AiBinding;
};

const app = new Hono<{ Bindings: Bindings }>();

const SPIKE_RATE_LIMIT = 20;
const ANALYZE_RATE_LIMIT = 30;
const ARENA_RATE_LIMIT = 40;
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

export function resetSpikeRateLimit(): void {
  spikeLimiter.reset();
}

export function resetAnalyzeRateLimit(): void {
  analyzeLimiter.reset();
}

export function resetArenaRateLimit(): void {
  arenaLimiter.reset();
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
  })
  .strip();

const ArenaRunOneBodySchema = z
  .object({
    id: z.string().trim().min(1),
    model: z.string().trim().min(1).optional(),
  })
  .strip();

app.get("/health", (c) => c.json({ ok: true, name: "rumichaca-prevuelo", ts: new Date().toISOString() }));
app.get("/api/health", (c) => c.json({ ok: true }));

// Spike H0: precios en vivo (Belo + TRM). 60 s de caché; etiqueta stale si hay 429/timeout (<=5 min).
app.get("/api/prices", async (c) => {
  const [belo, trm] = await Promise.all([getBelo(), getTrm()]);
  return c.json({ belo, trm });
});

app.get("/", (c) =>
  c.html(
    `<!doctype html><meta charset="utf-8"><title>Rumichaca</title>
<body style="font-family:system-ui;max-width:42rem;margin:3rem auto;padding:0 1rem">
<h1>Rumichaca</h1><p>Pre-vuelo de pago COL↔ECU. <b>Placeholder</b> (H0). Datos simulados; la app nunca mueve dinero.</p>
<ul><li><a href="/health">/health</a></li><li><a href="/api/prices">/api/prices</a></li><li><a href="/jurado">/jurado</a></li></ul></body>`,
  ),
);
app.get("/jurado", (c) =>
  c.html(
    `<!doctype html><meta charset="utf-8"><title>Rumichaca · jurado</title>
<body style="font-family:system-ui;max-width:42rem;margin:3rem auto;padding:0 1rem">
<h1>/jurado</h1><p>Esqueleto. Aquí irán: titular N/N · 0/M, arena, contadores, rúbrica y real vs simulado. <b>NO MEDIDO</b> todavía.</p></body>`,
  ),
);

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
  // Respeta ?demo=1 ignorando el flag por ahora (sin fixtures de IA todavía).
  void c.req.query("demo");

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
    return c.json(result);
  } catch {
    return c.json({ ok: false, error: "Error interno al analizar la factura" }, 500);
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

export default app;
