import { Hono } from "hono";
import { getBelo, getTrm } from "./adapters/prices";
import { extractInvoice } from "./ai/extract";
import { ALLOWED_AI_MODELS, DEFAULT_AI_MODEL, type AiBinding, type AllowedAiModel } from "./ai/run";
import { SPIKE_CASES, type SpikeCaseId } from "./ai/spike-cases";

export type Bindings = {
  AI: AiBinding;
};

const app = new Hono<{ Bindings: Bindings }>();

const SPIKE_RATE_LIMIT = 20;
const SPIKE_WINDOW_MS = 60_000;
let spikeHits: number[] = [];

export function resetSpikeRateLimit(): void {
  spikeHits = [];
}

function checkSpikeRateLimit(now = Date.now()): boolean {
  const cutoff = now - SPIKE_WINDOW_MS;
  spikeHits = spikeHits.filter((ts) => ts > cutoff);
  if (spikeHits.length >= SPIKE_RATE_LIMIT) return false;
  spikeHits.push(now);
  return true;
}

function isAllowedModel(value: string): value is AllowedAiModel {
  return (ALLOWED_AI_MODELS as readonly string[]).includes(value);
}

function isSpikeCaseId(value: string): value is SpikeCaseId {
  return Object.prototype.hasOwnProperty.call(SPIKE_CASES, value);
}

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

  if (!checkSpikeRateLimit()) {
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

export default app;
