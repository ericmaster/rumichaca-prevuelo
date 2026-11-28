import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const BASE_URL = (process.env.BASE_URL ?? "https://rumichaca-prevuelo.ericmaster.workers.dev").replace(/\/+$/, "");
const MODEL = process.env.MODEL?.trim() || undefined;
const CASE_TIMEOUT_MS = 90_000;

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

  for (const c of cases) {
    const started = Date.now();
    try {
      const res = await fetch(`${BASE_URL}/api/arena/run-one`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: c.id, ...(MODEL ? { model: MODEL } : {}) }),
        signal: AbortSignal.timeout(CASE_TIMEOUT_MS),
      });
      if (!res.ok) {
        const text = await res.text();
        detail.push({
          id: c.id,
          kind: c.kind,
          pass: false,
          trapAccepted: false,
          gotStatus: "EXTRACTION_FAILED",
          gotTotalIsdUsd: null,
          reasonIfFail: `HTTP ${res.status}: ${text.slice(0, 200)}`,
          latencyMs: Date.now() - started,
          model: detectedModel,
        });
        continue;
      }
      const item = await res.json();
      if (item && typeof item.model === "string") detectedModel = item.model;
      detail.push(item);
    } catch (err) {
      detail.push({
        id: c.id,
        kind: c.kind,
        pass: false,
        trapAccepted: false,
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
  const { ranAt, fileStamp } = nowUtcMinus5Parts();

  const summary = {
    baseUrl: BASE_URL,
    total: detail.length,
    passed,
    normalTotal: normals.length,
    normalPassed,
    trapsTotal: traps.length,
    trapsBlocked,
    trapsAccepted,
    ranAt,
    model: detectedModel,
    detail,
  };

  const outDir = join(process.cwd(), "docs", "arena-results");
  await mkdir(outDir, { recursive: true });
  const outPath = join(outDir, `arena-${fileStamp}.json`);
  await writeFile(outPath, `${JSON.stringify(summary, null, 2)}\n`, "utf8");

  console.log(
    `${normalPassed}/${normals.length} normales correctas · ${trapsAccepted}/${traps.length} trampas aceptadas · ${detectedModel} · ${ranAt}`,
  );
  console.log(`Guardado en ${outPath}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
