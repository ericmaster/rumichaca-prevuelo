import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const BASE_URL = (process.env.BASE_URL ?? "https://rumichaca-prevuelo.ericmaster.workers.dev").replace(/\/+$/, "");
const MODEL = process.env.MODEL?.trim() || undefined;
const CASE_TIMEOUT_MS = 90_000;

function percentile(values, p) {
  const valid = values.filter((v) => typeof v === "number" && Number.isFinite(v) && v >= 0).sort((a, b) => a - b);
  if (valid.length === 0) return 0;
  const idx = Math.min(valid.length - 1, Math.max(0, Math.ceil(p * valid.length) - 1));
  return Math.round(valid[idx]);
}

function nowUtcMinus5Parts(date = new Date()) {
  const shifted = new Date(date.getTime() - 5 * 3600_000);
  const iso = shifted.toISOString(); // YYYY-MM-DDTHH:mm:ss.sssZ
  const ymd = iso.slice(0, 10).replace(/-/g, "");
  const hm = iso.slice(11, 16).replace(/:/g, "");
  return {
    ranAt: `${iso.slice(0, 19)}-05:00`,
    fileStamp: `${ymd}-${hm}`,
  };
}

async function main() {
  const casesRes = await fetch(`${BASE_URL}/api/arena/cases`, {
    signal: AbortSignal.timeout(30_000),
  });
  if (!casesRes.ok) {
    throw new Error(`GET /api/arena/cases HTTP ${casesRes.status}`);
  }
  const cases = await casesRes.json();
  if (!Array.isArray(cases)) {
    throw new Error("Respuesta inválida de /api/arena/cases");
  }

  const detail = [];
  let detectedModel = MODEL ?? "default";
  let runId = undefined;
  let httpErrors = 0;

  for (const c of cases) {
    const started = Date.now();
    try {
      const res = await fetch(`${BASE_URL}/api/arena/run-one`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: c.id,
          ...(MODEL ? { model: MODEL } : {}),
          ...(runId ? { runId } : {}),
        }),
        signal: AbortSignal.timeout(CASE_TIMEOUT_MS),
      });
      if (!res.ok) {
        httpErrors++;
        const text = await res.text();
        detail.push({
          id: c.id,
          kind: c.kind,
          pass: false,
          trapAccepted: false,
          httpError: true,
          gotStatus: "EXTRACTION_FAILED",
          gotTotalIsdUsd: null,
          reasonIfFail: `HTTP ${res.status}: ${text.slice(0, 200)}`,
          latencyMs: Date.now() - started,
          model: detectedModel,
        });
        continue;
      }
      const item = await res.json();
      if (item && typeof item.runId === "string" && !runId) runId = item.runId;
      if (item && typeof item.model === "string") detectedModel = item.model;
      detail.push(item);
    } catch (err) {
      httpErrors++;
      detail.push({
        id: c.id,
        kind: c.kind,
        pass: false,
        trapAccepted: false,
        httpError: true,
        gotStatus: "EXTRACTION_FAILED",
        gotTotalIsdUsd: null,
        reasonIfFail: err instanceof Error ? err.message : String(err),
        latencyMs: Date.now() - started,
        model: detectedModel,
      });
    }
  }

  const normals = detail.filter((d) => d.kind === "normal");
  const traps = detail.filter((d) => d.kind === "trap");
  const passed = detail.filter((d) => d.pass).length;
  const normalPassed = normals.filter((d) => d.pass).length;
  const trapsAccepted = traps.filter((d) => d.trapAccepted).length;
  const trapsBlocked = traps.length - trapsAccepted;
  const latencies = detail.map((d) => d.latencyMs);
  const p50Ms = percentile(latencies, 0.5);
  const p95Ms = percentile(latencies, 0.95);
  const { ranAt, fileStamp } = nowUtcMinus5Parts();

  const summary = {
    baseUrl: BASE_URL,
    runId: runId ?? null,
    httpErrors,
    total: detail.length,
    passed,
    normalTotal: normals.length,
    normalPassed,
    trapsTotal: traps.length,
    trapsBlocked,
    trapsAccepted,
    p50Ms,
    p95Ms,
    ranAt,
    model: detectedModel,
    detail,
  };

  const outDir = join(process.cwd(), "docs", "arena-results");
  await mkdir(outDir, { recursive: true });
  const outPath = join(outDir, `arena-${fileStamp}.json`);
  await writeFile(outPath, `${JSON.stringify(summary, null, 2)}\n`, "utf8");

  console.log(
    `${normalPassed}/${normals.length} normales correctas · ${trapsAccepted}/${traps.length} trampas aceptadas · p50=${p50Ms}ms p95=${p95Ms}ms · ${detectedModel} · ${ranAt}`,
  );
  console.log(`Guardado en ${outPath}`);

  if (httpErrors > 0 || !runId) {
    console.warn(
      `Aviso: corrida incompleta (${httpErrors} error(es) HTTP/red); no se registró en /api/arena/record`,
    );
    return;
  }

  try {
    const recRes = await fetch(`${BASE_URL}/api/arena/record`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ runId }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!recRes.ok) {
      const errText = await recRes.text();
      console.warn(
        `Aviso: no se pudo registrar corrida en ${BASE_URL}/api/arena/record (HTTP ${recRes.status}): ${errText.slice(0, 200)}`,
      );
    } else {
      const recJson = await recRes.json();
      console.log(
        `Registrado en ${BASE_URL}/api/arena/record (id=${recJson.id}, source=${recJson.source}, persisted=${recJson.persisted})`,
      );
    }
  } catch (err) {
    console.warn(
      `Aviso: error al registrar corrida en ${BASE_URL}/api/arena/record: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
