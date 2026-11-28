import { Hono, type Context } from "hono";
import { z } from "zod";
import { getBelo, getTrm, type BeloPair, type Stamped, type TrmData } from "./adapters/prices";
import {
  DEFAULT_VISION_MODEL,
  extractInvoice,
  extractInvoiceFromImage,
  extractTextWithToMarkdown,
} from "./ai/extract";
import { ALLOWED_AI_MODELS, DEFAULT_AI_MODEL, type AiBinding, type AllowedAiModel } from "./ai/run";
import { SPIKE_CASES, type SpikeCaseId } from "./ai/spike-cases";
import { ARENA_CASES, getArenaCase } from "./arena/cases";
import { computeArenaSetHash, runArenaCase } from "./arena/run";
import { BLIND_CASE_COUNT, BLIND_ROOT_HASH } from "./blind/hash";
import { parseRange } from "./core/range";
import { DEMO_CASES, getDemoCase } from "./fixtures/cases";
import { analyze, analyzeExtracted, type AnalyzePrices } from "./pipeline/analyze";
import {
  canonicalJson,
  computePercentiles,
  counters,
  getAnalysisSnapshot,
  getArenaResultsByRunId,
  hasArenaRun,
  recordAnalysis,
  recordArenaCaseResult,
  recordArenaRun,
  recordBlindRun,
  recordDecision,
  saveAnalysisSnapshot,
  sha256Hex,
  verifyChain,
  type D1Like,
} from "./store";

export type Bindings = {
  AI: AiBinding;
  ASSETS: Fetcher;
  DB?: D1Like;
  APP_VERSION?: string;
  GIT_SHA?: string;
  SPIKE_SECRET?: string;
};

const app = new Hono<{ Bindings: Bindings }>();

const SPIKE_RATE_LIMIT = 20;
const ANALYZE_RATE_LIMIT = 30;
const ARENA_RATE_LIMIT = 40;
const DECIDE_RATE_LIMIT = 30;
const ARENA_RECORD_RATE_LIMIT = 20;
const BLIND_RECORD_RATE_LIMIT = 20;
const READ_RATE_LIMIT = 60;
const RATE_WINDOW_MS = 60_000;

function getClientIp(c: Context): string {
  const cfIp = c.req.header("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  const xff = c.req.header("x-forwarded-for")?.split(",")[0]?.trim();
  if (xff) return xff;
  return "local";
}

function createIpRateLimiter(limit: number, windowMs: number, maxKeys = 1000) {
  const byIp = new Map<string, number[]>();
  return {
    check(ip: string, now = Date.now()): boolean {
      const cutoff = now - windowMs;
      if (byIp.size > maxKeys) {
        for (const [k, tsList] of byIp) {
          const fresh = tsList.filter((ts) => ts > cutoff);
          if (fresh.length === 0) byIp.delete(k);
          else byIp.set(k, fresh);
        }
        if (byIp.size > maxKeys) byIp.clear();
      }
      const existing = byIp.get(ip) ?? [];
      const fresh = existing.filter((ts) => ts > cutoff);
      if (fresh.length >= limit) {
        byIp.set(ip, fresh);
        return false;
      }
      fresh.push(now);
      byIp.set(ip, fresh);
      return true;
    },
    reset(): void {
      byIp.clear();
    },
  };
}

const spikeLimiter = createIpRateLimiter(SPIKE_RATE_LIMIT, RATE_WINDOW_MS);
const extractLimiter = createIpRateLimiter(ANALYZE_RATE_LIMIT, RATE_WINDOW_MS);
const analyzeLimiter = createIpRateLimiter(ANALYZE_RATE_LIMIT, RATE_WINDOW_MS);
const arenaLimiter = createIpRateLimiter(ARENA_RATE_LIMIT, RATE_WINDOW_MS);
const decideLimiter = createIpRateLimiter(DECIDE_RATE_LIMIT, RATE_WINDOW_MS);
const arenaRecordLimiter = createIpRateLimiter(ARENA_RECORD_RATE_LIMIT, RATE_WINDOW_MS);
const blindRecordLimiter = createIpRateLimiter(BLIND_RECORD_RATE_LIMIT, RATE_WINDOW_MS);
const readLimiter = createIpRateLimiter(READ_RATE_LIMIT, RATE_WINDOW_MS);

export function resetSpikeRateLimit(): void {
  spikeLimiter.reset();
}

export function resetExtractRateLimit(): void {
  extractLimiter.reset();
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

export function resetBlindRecordRateLimit(): void {
  blindRecordLimiter.reset();
}

export function resetReadRateLimit(): void {
  readLimiter.reset();
}

app.use("*", async (c, next) => {
  await next();
  c.header("X-Frame-Options", "DENY");
  c.header("X-Content-Type-Options", "nosniff");
  c.header("Referrer-Policy", "no-referrer");
  c.header("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
});

app.use("/api/*", async (c, next) => {
  if (c.req.method === "POST") {
    const ct = (c.req.header("content-type") ?? "").toLowerCase();
    if (c.req.path === "/api/extract") {
      if (!ct.includes("multipart/form-data")) {
        return c.json(
          {
            ok: false,
            status: "EXTRACTION_FAILED",
            reason: "Content-Type debe ser multipart/form-data",
          },
          415,
        );
      }
    } else if (!ct.includes("application/json")) {
      return c.json({ ok: false, error: "Content-Type debe ser application/json" }, 415);
    }
  }
  await next();
});

function isAllowedModel(value: string): value is AllowedAiModel {
  return (ALLOWED_AI_MODELS as readonly string[]).includes(value);
}

function isSpikeCaseId(value: string): value is SpikeCaseId {
  return Object.prototype.hasOwnProperty.call(SPIKE_CASES, value);
}

function toAnalyzePrices(
  belo: Stamped<Record<string, BeloPair>>,
  trm: Stamped<TrmData>,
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
            ...(belo.ageSec !== null ? { ageSec: belo.ageSec } : {}),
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
    detail: "Parseado de RO 361 (3-sep-2026); 1.014 al 2,5 % y 109 al 0 %",
  },
  {
    component: "ISD general 5 % y exención 3 SBU ($1.446/quincena)",
    status: "Real (norma) · no verificada con contador",
    detail:
      "Normativa SRI 2026; calculado sin exención (caso conservador). La exención de $1.446/quincena (también en Banca Móvil) puede reducirlo; confirmar con banco o contador.",
  },
  {
    component: "Tarifario wire Banco Pichincha (nov-2026)",
    status: "Real (tarifario citado)",
    detail:
      "Tramos con IVA según tarifario citado, no verificado de forma independiente; corresponsal no publicado (estimado)",
  },
  {
    component: "Belo / COLt (cotización de referencia)",
    status: "Real, en vivo (referencia)",
    detail:
      "API pública Belo (caché 60 s, respaldo en D1 con etiqueta si supera 5 min); solo cotización de referencia: envío local a cuentas personales (pago a S.A.S. no confirmado) y COLt para Ecuador no confirmado",
  },
  {
    component: "TRM (COP/USD)",
    status: "Real, diaria",
    detail: "Superfinanciera vía datos.gov.co (32sa-8pi3); tasa oficial diaria por vigencia",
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

const MAX_EXTRACT_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTRACT_MIMES = new Set(["application/pdf", "image/jpeg", "image/png"]);

const optShortStr = z.preprocess((val) => {
  if (val === null || val === undefined) return undefined;
  if (typeof val === "string") {
    const t = val.trim();
    return t.length === 0 ? undefined : t;
  }
  return val;
}, z.string().trim().min(1).max(200).optional());

const StructuredInvoiceLineSchema = z
  .object({
    description: z.string().trim().min(1).max(200),
    quantity: z.number().finite().nonnegative().optional(),
    valueUsd: z.number().finite().nonnegative(),
    hsDeclared: optShortStr,
  })
  .strip();

const StructuredPartySchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    taxId: optShortStr,
  })
  .strip();

const StructuredInvoiceSchema = z
  .object({
    number: optShortStr,
    date: optShortStr,
    currency: optShortStr,
    supplier: StructuredPartySchema,
    buyer: StructuredPartySchema,
    lines: z.array(StructuredInvoiceLineSchema).min(1).max(50),
    totalUsd: z.number().finite().nonnegative().optional(),
  })
  .strip();

const AnalyzeBodySchema = z
  .object({
    caseId: z.string().trim().min(1).max(64).optional(),
    text: z.string().max(8000, "text excede el máximo de 8000 caracteres").optional(),
    invoice: StructuredInvoiceSchema.optional(),
    sourceText: z.string().max(12000, "sourceText excede el máximo permitido").optional(),
    userEdited: z.boolean().optional(),
    exemption: z.boolean().optional(),
    corresponsalUsd: z.number().finite().nonnegative().optional(),
    confirmations: z
      .record(z.string().trim().min(1).max(120), z.string().trim().min(1).max(30))
      .refine((rec) => Object.keys(rec).length <= 12, "Máximo 12 confirmaciones por factura")
      .optional(),
    motivo: z.enum(["importacion", "anticipo", "otro"]).nullable().optional(),
    daiNumber: z.string().trim().max(100).nullable().optional(),
    cambioDeclarationAcknowledged: z.boolean().optional(),
    routeId: z.enum(["wire", "fintech", "belo"]).nullable().optional(),
    refreshPrices: z.boolean().optional(),
    model: z.string().trim().min(1).max(120).optional(),
    mode: z.enum(["live", "demo", "jurado"]).optional(),
  })
  .strip();

const ArenaRunOneBodySchema = z
  .object({
    id: z.string().trim().min(1).max(64),
    model: z.string().trim().min(1).max(120).optional(),
    runId: z
      .string()
      .trim()
      .regex(/^[0-9a-f-]{8,64}$/i, "runId inválido")
      .optional(),
  })
  .strip();

const DecideBodySchema = z
  .object({
    route: z.enum(["wire", "fintech", "belo"]),
    analysisSummary: z
      .object({
        inputHash: z.string().trim().min(1).max(128),
        isdUsd: z.number().finite().nonnegative().nullable().optional(),
        status: z.enum(["READY", "NEEDS_INPUT", "BLOCKED", "EXTRACTION_FAILED"]).optional(),
      })
      .strip(),
  })
  .strip();

const ArenaRecordBodySchema = z
  .object({
    runId: z
      .string()
      .trim()
      .regex(/^[0-9a-f-]{8,64}$/i, "runId inválido"),
  })
  .strip();

const BlindRecordBodySchema = z
  .object({
    rootHash: z
      .string()
      .trim()
      .regex(/^[0-9a-f]{64}$/i, "rootHash inválido"),
    ok: z.number().int().min(0),
    total: z.number().int().min(1),
    blocked: z.number().int().min(0),
    errors: z.number().int().min(0).default(0),
    p50Ms: z.number().finite().min(0).optional(),
    p95Ms: z.number().finite().min(0).optional(),
    p50: z.number().finite().min(0).optional(),
    p95: z.number().finite().min(0).optional(),
    model: z.string().trim().min(1).max(120),
    ranAt: z.string().trim().min(1).max(64),
    source: z.string().trim().optional(),
  })
  .strip();

app.get("/health", (c) => c.json({ ok: true, name: "rumichaca-prevuelo", ts: new Date().toISOString() }));
app.get("/api/health", (c) => c.json({ ok: true }));
app.get("/deck", (c) => c.redirect("/deck/", 302));

app.on(["GET", "HEAD"], "/video/:file{.+\\.mp4}", async (c) => {
  const assets = c.env?.ASSETS;
  if (!assets) {
    return c.text("ASSETS binding no configurado", 500);
  }

  const res = await assets.fetch(new Request(new URL(c.req.path, c.req.url)));
  if (!res.ok) {
    return res;
  }

  const buf = await res.arrayBuffer();
  const size = buf.byteLength;
  const isHead = c.req.method === "HEAD";

  const headers = new Headers({
    "Content-Type": "video/mp4",
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=3600",
  });
  const etag = res.headers.get("etag");
  if (etag) {
    headers.set("ETag", etag);
  }

  const parsed = parseRange(c.req.header("range"), size);
  if (parsed === "invalid") {
    headers.set("Content-Range", `bytes */${size}`);
    return new Response(null, { status: 416, headers });
  }

  if (parsed === null) {
    headers.set("Content-Length", String(size));
    return new Response(isHead ? null : buf, { status: 200, headers });
  }

  const slice = buf.slice(parsed.start, parsed.end + 1);
  headers.set("Content-Range", `bytes ${parsed.start}-${parsed.end}/${size}`);
  headers.set("Content-Length", String(slice.byteLength));
  return new Response(isHead ? null : slice, { status: 206, headers });
});

app.get("/api/prices", async (c) => {
  if (!readLimiter.check(getClientIp(c))) {
    return c.json({ ok: false, error: "Límite de tasa excedido (máx 60 req/min)" }, 429);
  }
  const [belo, trm] = await Promise.all([
    getBelo(Date.now(), c.env?.DB),
    getTrm(Date.now(), c.env?.DB),
  ]);
  return c.json({ belo, trm });
});

app.get("/api/_spike/ai", async (c) => {
  const expectedSecret = c.env?.SPIKE_SECRET?.trim();
  if (!expectedSecret) {
    return c.json({ ok: false, error: "No encontrado" }, 404);
  }
  const providedSecret = c.req.query("secret") ?? "";
  if (providedSecret !== expectedSecret) {
    return c.json({ ok: false, error: "Acceso denegado" }, 403);
  }

  const modelParam = c.req.query("model") ?? DEFAULT_AI_MODEL;
  if (!isAllowedModel(modelParam)) {
    return c.json({ ok: false, error: "Modelo no permitido" }, 400);
  }

  const caseParam = c.req.query("case") ?? "demo-1";
  if (!isSpikeCaseId(caseParam)) {
    return c.json({ ok: false, error: "Caso inválido; usa demo-1, demo-2 o demo-3" }, 400);
  }

  if (!spikeLimiter.check(getClientIp(c))) {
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
  });
});

app.get("/api/cases", (c) =>
  c.json(DEMO_CASES.map((item) => ({ id: item.id, title: item.name, text: item.text }))),
);

function mapExtractFailReason(reason: string): string {
  if (reason === "AI_ERROR") return "No se pudo leer la factura: error o timeout del modelo de IA.";
  if (reason === "NOT_JSON") return "No se pudo leer la factura: la IA no devolvió datos estructurados válidos.";
  return "No se pudo leer la factura: campos incompletos o documento ilegible.";
}

app.post("/api/extract", async (c) => {
  if (!extractLimiter.check(getClientIp(c))) {
    return c.json(
      {
        ok: false,
        status: "EXTRACTION_FAILED",
        reason: "Límite de tasa excedido (máx 30 req/min)",
      },
      429,
    );
  }

  const contentLengthHeader = c.req.header("content-length");
  if (contentLengthHeader) {
    const declaredLen = Number(contentLengthHeader);
    if (Number.isFinite(declaredLen) && declaredLen > MAX_EXTRACT_BYTES + 512 * 1024) {
      return c.json(
        {
          ok: false,
          status: "EXTRACTION_FAILED",
          reason: "El archivo supera el límite máximo de 5 MB.",
        },
        413,
      );
    }
  }

  let formData: FormData;
  try {
    formData = await c.req.formData();
  } catch {
    return c.json(
      {
        ok: false,
        status: "EXTRACTION_FAILED",
        reason: "Solicitud multipart inválida.",
      },
      400,
    );
  }

  const fileEntry = formData.get("file");
  if (!fileEntry || typeof fileEntry === "string") {
    return c.json(
      {
        ok: false,
        status: "EXTRACTION_FAILED",
        reason: "Adjunta un archivo PDF, JPG o PNG en el campo 'file'.",
      },
      400,
    );
  }

  const fileBlob = fileEntry as File;
  const fileName = typeof fileBlob.name === "string" && fileBlob.name.trim() ? fileBlob.name.trim() : "factura";
  const lowerName = fileName.toLowerCase();
  let mimeType = (fileBlob.type ?? "").toLowerCase().split(";")[0].trim();
  if (!mimeType) {
    if (lowerName.endsWith(".pdf")) mimeType = "application/pdf";
    else if (lowerName.endsWith(".jpg") || lowerName.endsWith(".jpeg")) mimeType = "image/jpeg";
    else if (lowerName.endsWith(".png")) mimeType = "image/png";
  }

  if (!ALLOWED_EXTRACT_MIMES.has(mimeType)) {
    return c.json(
      {
        ok: false,
        status: "EXTRACTION_FAILED",
        reason: "Formato no permitido. Sube un archivo PDF, JPG o PNG.",
      },
      415,
    );
  }

  if (fileBlob.size === 0) {
    return c.json(
      {
        ok: false,
        status: "EXTRACTION_FAILED",
        reason: "El archivo está vacío.",
      },
      400,
    );
  }

  if (fileBlob.size > MAX_EXTRACT_BYTES) {
    return c.json(
      {
        ok: false,
        status: "EXTRACTION_FAILED",
        reason: "El archivo supera el límite máximo de 5 MB.",
      },
      413,
    );
  }

  const ai = c.env?.AI;
  if (!ai) {
    return c.json(
      {
        ok: false,
        status: "EXTRACTION_FAILED",
        reason: "Binding AI no configurado.",
      },
      500,
    );
  }

  const modelParam = formData.get("model");
  const requestedModel = typeof modelParam === "string" && modelParam.trim() ? modelParam.trim() : undefined;
  if (requestedModel && !isAllowedModel(requestedModel)) {
    return c.json(
      {
        ok: false,
        status: "EXTRACTION_FAILED",
        reason: "Modelo no permitido.",
      },
      400,
    );
  }

  const startedAt = Date.now();

  if (mimeType === "application/pdf") {
    const mdRes = await extractTextWithToMarkdown(ai, fileName, fileBlob);
    if (!mdRes.ok) {
      return c.json({
        ok: false,
        status: "EXTRACTION_FAILED",
        reason: mdRes.reason,
        latencyMs: Date.now() - startedAt,
      });
    }

    const extractRes = await extractInvoice(ai, mdRes.text, {
      model: requestedModel ?? DEFAULT_AI_MODEL,
    });
    const latencyMs = Date.now() - startedAt;
    if (!extractRes.ok) {
      return c.json({
        ok: false,
        status: "EXTRACTION_FAILED",
        reason: mapExtractFailReason(extractRes.reason),
        latencyMs,
      });
    }

    return c.json({
      ok: true,
      method: "pdf-text",
      sourceText: mdRes.text,
      invoice: extractRes.invoice,
      latencyMs,
    });
  }

  const bytes = await fileBlob.arrayBuffer();
  const visionRes = await extractInvoiceFromImage(
    ai,
    bytes,
    mimeType as "image/jpeg" | "image/png",
    { model: requestedModel ?? DEFAULT_VISION_MODEL },
  );
  const latencyMs = Date.now() - startedAt;
  if (!visionRes.ok) {
    return c.json({
      ok: false,
      status: "EXTRACTION_FAILED",
      reason: mapExtractFailReason(visionRes.reason),
      latencyMs,
    });
  }

  return c.json({
    ok: true,
    method: "vision",
    invoice: visionRes.invoice,
    latencyMs,
  });
});

app.post("/api/analyze", async (c) => {
  const demoQuery = c.req.query("demo") === "1";

  if (!analyzeLimiter.check(getClientIp(c))) {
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

  const hasStructured = Boolean(body.invoice && !body.caseId);
  if (!hasStructured && text.length === 0) {
    return c.json({ ok: false, error: "Se requiere caseId, text o invoice" }, 400);
  }

  const ai = c.env?.AI;
  if (!ai) {
    return c.json({ ok: false, error: "Binding AI no configurado" }, 500);
  }

  const confirmations: Record<string, string> | undefined = body.confirmations
    ? { ...body.confirmations }
    : undefined;

  try {
    const inputHash = await sha256Hex(
      canonicalJson(
        hasStructured && body.invoice
          ? {
              invoice: body.invoice,
              sourceText: body.sourceText ?? null,
              userEdited: Boolean(body.userEdited),
              exemption: Boolean(body.exemption),
              confirmations: confirmations ?? null,
              motivo: body.motivo ?? null,
              corresponsalUsd: body.corresponsalUsd ?? 0,
            }
          : {
              text,
              exemption: Boolean(body.exemption),
              confirmations: confirmations ?? null,
              motivo: body.motivo ?? null,
              corresponsalUsd: body.corresponsalUsd ?? 0,
            },
      ),
    );
    const [belo, trm] = await Promise.all([
      getBelo(Date.now(), c.env?.DB, { skipNegativeCache: Boolean(body.refreshPrices) }),
      getTrm(Date.now(), c.env?.DB, { skipNegativeCache: Boolean(body.refreshPrices) }),
    ]);
    const prices = toAnalyzePrices(belo, trm);
    const result =
      hasStructured && body.invoice
        ? await analyzeExtracted(
            { ai, model: body.model ?? DEFAULT_AI_MODEL, prices },
            body.invoice,
            {
              sourceText: body.sourceText,
              userEdited: body.userEdited ?? false,
              exemption: body.exemption,
              corresponsalUsd: body.corresponsalUsd,
              confirmations,
              motivo: body.motivo,
              daiNumber: body.daiNumber,
              cambioDeclarationAcknowledged: body.cambioDeclarationAcknowledged,
              routeId: body.routeId,
            },
          )
        : await analyze(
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
      await Promise.all([
        recordAnalysis(c.env?.DB, {
          inputHash,
          status: result.status,
          latencyMs: result.latencyMs.total,
          lines: result.lines.length,
          linesSourced,
          linesBlocked,
          mode,
        }),
        saveAnalysisSnapshot(c.env?.DB, {
          inputHash,
          status: result.status,
          isdUsd: result.isd?.totalIsdUsd ?? null,
          expedienteReady: Boolean(result.expediente?.ready),
        }),
      ]);
    } catch {
      // Best effort: nunca fallar /api/analyze por D1
    }

    return c.json({ ...result, inputHash });
  } catch {
    return c.json({ ok: false, error: "Error interno al analizar la factura" }, 500);
  }
});

app.post("/api/decide", async (c) => {
  if (!decideLimiter.check(getClientIp(c))) {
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

  const db = c.env?.DB;
  if (!db) {
    return c.json({ ok: false, error: "Base de datos no disponible para validar la decisión" }, 503);
  }

  const { route, analysisSummary } = parsed.data;
  try {
    const snap = await getAnalysisSnapshot(db, analysisSummary.inputHash);
    if (!snap) {
      return c.json(
        { ok: false, error: "No existe un análisis registrado para este inputHash" },
        400,
      );
    }
    if (snap.status !== "READY") {
      return c.json(
        { ok: false, error: "Solo se puede decidir sobre un análisis en estado READY" },
        400,
      );
    }
    if (!snap.expedienteReady) {
      return c.json(
        { ok: false, error: "El expediente tiene ítems críticos faltantes" },
        400,
      );
    }

    const rec = await recordDecision(db, {
      inputHash: snap.inputHash,
      route,
      isdUsd: snap.isdUsd,
      status: snap.status,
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
  if (!arenaLimiter.check(getClientIp(c))) {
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
    return c.json({ ok: false, error: "Solicitud inválida; se requiere id válido" }, 400);
  }

  const { id, model } = parsed.data;
  const runId = parsed.data.runId ?? crypto.randomUUID();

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
    const [belo, trm, setHash] = await Promise.all([
      getBelo(Date.now(), c.env?.DB),
      getTrm(Date.now(), c.env?.DB),
      computeArenaSetHash(ARENA_CASES),
    ]);
    const prices = toAnalyzePrices(belo, trm);
    const result = await runArenaCase({ ai, model: model ?? DEFAULT_AI_MODEL, prices }, caseDef);

    try {
      await recordArenaCaseResult(c.env?.DB, {
        runId,
        caseId: caseDef.id,
        ok: result.pass,
        trapAccepted: result.trapAccepted,
        kind: caseDef.kind,
        model: result.model,
        setHash,
        ms: result.latencyMs,
      });
    } catch {
      // Best effort si DB no está disponible en tests aislados
    }

    return c.json({ ...result, runId });
  } catch {
    return c.json({ ok: false, error: "Error interno al ejecutar el caso de arena" }, 500);
  }
});

app.post("/api/arena/record", async (c) => {
  if (!arenaRecordLimiter.check(getClientIp(c))) {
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
      { ok: false, error: parsed.error.issues[0]?.message ?? "Se requiere runId válido" },
      400,
    );
  }

  const db = c.env?.DB;
  if (!db) {
    return c.json({ ok: false, error: "Base de datos no disponible para registrar arena" }, 503);
  }

  const { runId } = parsed.data;
  try {
    if (await hasArenaRun(db, runId)) {
      return c.json({ ok: false, error: "Esta corrida de arena ya fue registrada" }, 409);
    }

    const [rows, currentSetHash] = await Promise.all([
      getArenaResultsByRunId(db, runId),
      computeArenaSetHash(ARENA_CASES),
    ]);

    const matchingRows = rows.filter((r) => r.setHash === currentSetHash);
    const byCaseId = new Map(matchingRows.map((r) => [r.caseId, r]));

    if (byCaseId.size !== ARENA_CASES.length || !ARENA_CASES.every((cDef) => byCaseId.has(cDef.id))) {
      return c.json(
        {
          ok: false,
          error: `Corrida incompleta o de otro set: se requieren los ${ARENA_CASES.length} casos del set actual`,
        },
        400,
      );
    }

    const models = new Set(matchingRows.map((r) => r.model));
    if (models.size !== 1) {
      return c.json({ ok: false, error: "Los casos de la corrida usan modelos distintos" }, 400);
    }

    const model = [...models][0];
    const normalRows = matchingRows.filter((r) => r.kind === "normal");
    const trapRows = matchingRows.filter((r) => r.kind === "trap");
    const normalOk = normalRows.filter((r) => r.ok).length;
    const normalTotal = normalRows.length;
    const trapsAccepted = trapRows.filter((r) => r.trapAccepted).length;
    const trapsTotal = trapRows.length;
    const { p50, p95 } = computePercentiles(matchingRows.map((r) => r.ms));
    const createdAt = Date.now();
    const source = "server";

    const rec = await recordArenaRun(db, {
      id: runId,
      createdAt,
      model,
      setHash: currentSetHash,
      normalOk,
      normalTotal,
      trapsAccepted,
      trapsTotal,
      p50Ms: p50 ?? 0,
      p95Ms: p95 ?? 0,
      avgCostUsd: null,
      source,
    });

    return c.json({
      ok: true,
      id: rec.id,
      createdAt: rec.createdAt,
      setHash: currentSetHash,
      model,
      source,
      normalOk,
      normalTotal,
      trapsAccepted,
      trapsTotal,
      p50Ms: p50 ?? 0,
      p95Ms: p95 ?? 0,
      persisted: rec.persisted,
    });
  } catch {
    return c.json({ ok: false, error: "Error interno al guardar la corrida de arena" }, 500);
  }
});

app.post("/api/blind/record", async (c) => {
  if (!blindRecordLimiter.check(getClientIp(c))) {
    return c.json({ ok: false, error: "Límite de tasa excedido (máx 20 req/min)" }, 429);
  }

  let rawBody: unknown;
  try {
    rawBody = await c.req.json();
  } catch {
    return c.json({ ok: false, error: "Cuerpo JSON inválido" }, 400);
  }

  const parsed = BlindRecordBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return c.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Resumen de set ciego inválido" },
      400,
    );
  }

  const data = parsed.data;
  const p50Ms = data.p50Ms ?? data.p50;
  const p95Ms = data.p95Ms ?? data.p95;
  if (p50Ms === undefined || p95Ms === undefined) {
    return c.json({ ok: false, error: "Se requieren p50Ms y p95Ms" }, 400);
  }

  const normalizedRootHash = data.rootHash.toLowerCase();
  if (normalizedRootHash !== BLIND_ROOT_HASH) {
    return c.json(
      { ok: false, error: "rootHash no coincide con el hash publicado del set ciego" },
      400,
    );
  }

  if (data.total !== BLIND_CASE_COUNT) {
    return c.json(
      { ok: false, error: `total inválido: el set ciego tiene exactamente ${BLIND_CASE_COUNT} facturas` },
      400,
    );
  }

  if (data.ok > data.total) {
    return c.json({ ok: false, error: "Conteo imposible: ok supera total" }, 400);
  }
  if (data.blocked > data.total) {
    return c.json({ ok: false, error: "Conteo imposible: blocked supera total" }, 400);
  }
  if (data.errors > data.total) {
    return c.json({ ok: false, error: "Conteo imposible: errors supera total" }, 400);
  }
  if (data.ok + data.errors > data.total) {
    return c.json({ ok: false, error: "Conteo imposible: ok + errors supera total" }, 400);
  }
  if (p95Ms < p50Ms) {
    return c.json({ ok: false, error: "Latencias inválidas: p95Ms no puede ser menor que p50Ms" }, 400);
  }
  if (!Number.isFinite(Date.parse(data.ranAt))) {
    return c.json({ ok: false, error: "ranAt inválido; se requiere fecha ISO" }, 400);
  }

  const source = data.source === "script" ? "script" : "server";
  const p50Rounded = Math.round(p50Ms);
  const p95Rounded = Math.round(p95Ms);

  try {
    const rec = await recordBlindRun(c.env?.DB, {
      ranAt: data.ranAt,
      model: data.model,
      rootHash: BLIND_ROOT_HASH,
      ok: data.ok,
      total: data.total,
      blocked: data.blocked,
      errors: data.errors,
      p50Ms: p50Rounded,
      p95Ms: p95Rounded,
      source,
    });

    return c.json({
      ok: true,
      id: rec.id,
      ranAt: data.ranAt,
      model: data.model,
      rootHash: BLIND_ROOT_HASH,
      okCount: data.ok,
      total: data.total,
      blocked: data.blocked,
      errors: data.errors,
      p50Ms: p50Rounded,
      p95Ms: p95Rounded,
      source,
      persisted: rec.persisted,
    });
  } catch {
    return c.json({ ok: false, error: "Error interno al guardar el resumen del set ciego" }, 500);
  }
});

app.get("/api/jurado/counters", async (c) => {
  if (!readLimiter.check(getClientIp(c))) {
    return c.json({ ok: false, error: "Límite de tasa excedido (máx 60 req/min)" }, 429);
  }

  const [storeCounters, setHash, belo, trm] = await Promise.all([
    counters(c.env?.DB),
    computeArenaSetHash(ARENA_CASES),
    getBelo(Date.now(), c.env?.DB),
    getTrm(Date.now(), c.env?.DB),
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
    blind: {
      rootHash: BLIND_ROOT_HASH,
      caseCount: BLIND_CASE_COUNT,
      latest: storeCounters.latestBlind,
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
        error: belo.error ?? null,
      },
      trm: {
        asOf: trm.asOf !== null ? new Date(trm.asOf).toISOString() : null,
        stale: trm.stale,
        ageSec: trm.ageSec,
        valor: trm.data?.valor ?? null,
        desde: trm.data?.desde ?? null,
        hasta: trm.data?.hasta ?? null,
        available: trm.data !== null && trm.asOf !== null,
        error: trm.error ?? null,
      },
    },
    version: c.env?.APP_VERSION ?? "0.1.0",
    commit: c.env?.GIT_SHA ?? null,
    dbAvailable: storeCounters.dbAvailable,
    realVsSimulated: REAL_VS_SIMULATED,
  });
});

app.get("/api/audit/verify", async (c) => {
  if (!readLimiter.check(getClientIp(c))) {
    return c.json({ ok: false, error: "Límite de tasa excedido (máx 60 req/min)" }, 429);
  }
  const result = await verifyChain(c.env?.DB);
  return c.json(result);
});

export default app;
