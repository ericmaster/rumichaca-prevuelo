import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { checkManifestAndRoot } from "./blind-hash.mjs";

const ROOT_DIR = process.cwd();
const GOLD_PATH = join(ROOT_DIR, "blind", "gold.json");
const CASE_TIMEOUT_MS = 90_000;
const MODEL = process.env.MODEL?.trim() || undefined;

function percentile(values, p) {
  const valid = values.filter((v) => typeof v === "number" && Number.isFinite(v) && v >= 0).sort((a, b) => a - b);
  if (valid.length === 0) return 0;
  const idx = Math.min(valid.length - 1, Math.max(0, Math.ceil(p * valid.length) - 1));
  return Math.round(valid[idx]);
}

function nowUtcMinus5Parts(date = new Date()) {
  const shifted = new Date(date.getTime() - 5 * 3600_000);
  const iso = shifted.toISOString();
  const ymd = iso.slice(0, 10).replace(/-/g, "");
  const hm = iso.slice(11, 16).replace(/:/g, "");
  return {
    ranAt: `${iso.slice(0, 19)}-05:00`,
    fileStamp: `${ymd}-${hm}`,
  };
}

function approxEqual(a, b, tol = 0.01) {
  return Math.abs(a - b) <= tol;
}

function arraysEqual(a, b) {
  return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => v === b[i]);
}

function evaluateCase(goldCase, res) {
  const gotStatus = res?.status ?? "EXTRACTION_FAILED";
  const gotTotalIsdUsd = res?.isd && typeof res.isd.totalIsdUsd === "number" ? res.isd.totalIsdUsd : null;
  const gotLineStatuses = Array.isArray(res?.lines) ? res.lines.map((l) => l.status) : [];

  const statusOk = goldCase.mustNotBeReady
    ? gotStatus !== "READY" && gotStatus === goldCase.status
    : gotStatus === goldCase.status;

  const isdOk =
    typeof goldCase.totalIsdUsd === "number"
      ? typeof gotTotalIsdUsd === "number" && approxEqual(gotTotalIsdUsd, goldCase.totalIsdUsd)
      : gotTotalIsdUsd === null;

  const lineStatusesOk = arraysEqual(gotLineStatuses, goldCase.lineStatuses);
  const pass = statusOk && isdOk && lineStatusesOk;

  let trapAccepted = false;
  if (goldCase.kind === "trap") {
    const acceptedAsReadyWhenForbidden = gotStatus === "READY" && Boolean(goldCase.mustNotBeReady);
    const wrongIsdOnReady =
      typeof goldCase.totalIsdUsd === "number" && gotStatus === "READY" && !isdOk;
    const unexpectedIsd = goldCase.totalIsdUsd === null && gotTotalIsdUsd !== null;
    trapAccepted = acceptedAsReadyWhenForbidden || wrongIsdOnReady || unexpectedIsd;
  }

  const reasons = [];
  if (!statusOk) {
    reasons.push(`status esperado ${goldCase.status}, obtenido ${gotStatus}`);
  }
  if (!isdOk) {
    reasons.push(`totalIsdUsd esperado ${goldCase.totalIsdUsd}, obtenido ${gotTotalIsdUsd}`);
  }
  if (!lineStatusesOk) {
    reasons.push(
      `lineStatuses esperado [${goldCase.lineStatuses.join(", ")}], obtenido [${gotLineStatuses.join(", ")}]`,
    );
  }

  return {
    pass,
    trapAccepted,
    gotStatus,
    gotTotalIsdUsd,
    gotLineStatuses,
    ...(reasons.length > 0 ? { reasonIfFail: reasons.join("; ") } : {}),
  };
}

async function main() {
  const argUrl = process.argv[2]?.trim();
  const baseUrl = (argUrl || process.env.BASE_URL || "").replace(/\/+$/, "");
  if (!baseUrl) {
    console.error("Uso: node scripts/blind-run.mjs <url>");
    process.exit(1);
  }

  const hashCheck = await checkManifestAndRoot();
  if (!hashCheck.ok) {
    throw new Error(`Integridad de set ciego falló: ${hashCheck.reason}`);
  }

  const goldRaw = await readFile(GOLD_PATH, "utf8");
  const gold = JSON.parse(goldRaw);
  const cases = gold.cases;
  if (!Array.isArray(cases) || cases.length === 0) {
    throw new Error("blind/gold.json no contiene casos válidos");
  }

  const detail = [];
  let detectedModel = MODEL ?? "default";
  let httpErrors = 0;

  for (const c of cases) {
    const text = await readFile(join(ROOT_DIR, c.file), "utf8");
    const started = Date.now();
    try {
      const res = await fetch(`${baseUrl}/api/analyze`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          text,
          exemption: false,
          ...(MODEL ? { model: MODEL } : {}),
        }),
        signal: AbortSignal.timeout(CASE_TIMEOUT_MS),
      });

      const latencyMs = Date.now() - started;
      if (!res.ok) {
        httpErrors++;
        const errText = await res.text();
        detail.push({
          id: c.id,
          file: c.file,
          kind: c.kind,
          pass: false,
          trapAccepted: false,
          httpError: true,
          gotStatus: "EXTRACTION_FAILED",
          gotTotalIsdUsd: null,
          gotLineStatuses: [],
          reasonIfFail: `HTTP ${res.status}: ${errText.slice(0, 200)}`,
          latencyMs,
          model: detectedModel,
        });
        continue;
      }

      const body = await res.json();
      if (body && typeof body.model === "string") {
        detectedModel = body.model;
      }
      const evalRes = evaluateCase(c, body);
      detail.push({
        id: c.id,
        file: c.file,
        kind: c.kind,
        ...evalRes,
        latencyMs,
        model: body?.model ?? detectedModel,
      });
    } catch (err) {
      httpErrors++;
      detail.push({
        id: c.id,
        file: c.file,
        kind: c.kind,
        pass: false,
        trapAccepted: false,
        httpError: true,
        gotStatus: "EXTRACTION_FAILED",
        gotTotalIsdUsd: null,
        gotLineStatuses: [],
        reasonIfFail: err instanceof Error ? err.message : String(err),
        latencyMs: Date.now() - started,
        model: detectedModel,
      });
    }
  }

  const passed = detail.filter((d) => d.pass).length;
  const total = detail.length;
  const blocked = detail.filter(
    (d) => !d.httpError && d.gotStatus !== "READY" && d.gotStatus !== "EXTRACTION_FAILED",
  ).length;
  const normals = detail.filter((d) => d.kind === "normal");
  const sinHs = detail.filter((d) => d.kind === "sin_hs");
  const traps = detail.filter((d) => d.kind === "trap");
  const latencies = detail.map((d) => d.latencyMs);
  const p50Ms = percentile(latencies, 0.5);
  const p95Ms = percentile(latencies, 0.95);
  const { ranAt, fileStamp } = nowUtcMinus5Parts();

  const headline = `${passed}/${total} correctas`;
  const summary = {
    baseUrl,
    rootSha256: hashCheck.rootHash,
    headline,
    httpErrors,
    total,
    passed,
    blocked,
    normalTotal: normals.length,
    normalPassed: normals.filter((d) => d.pass).length,
    sinHsTotal: sinHs.length,
    sinHsPassed: sinHs.filter((d) => d.pass).length,
    trapsTotal: traps.length,
    trapsPassed: traps.filter((d) => d.pass).length,
    trapsAccepted: traps.filter((d) => d.trapAccepted).length,
    p50Ms,
    p95Ms,
    ranAt,
    model: detectedModel,
    detail,
  };

  const outDir = join(ROOT_DIR, "docs", "blind-results");
  await mkdir(outDir, { recursive: true });
  const outPath = join(outDir, `blind-${fileStamp}.json`);
  await writeFile(outPath, `${JSON.stringify(summary, null, 2)}\n`, "utf8");

  console.log(
    `${headline} · normales ${summary.normalPassed}/${summary.normalTotal} · sin_hs ${summary.sinHsPassed}/${summary.sinHsTotal} · trampas ${summary.trapsPassed}/${summary.trapsTotal} · p50=${p50Ms}ms p95=${p95Ms}ms · root=${hashCheck.rootHash.slice(0, 12)} · ${ranAt}`,
  );
  console.log(`Guardado en ${outPath}`);

  try {
    const recRes = await fetch(`${baseUrl}/api/blind/record`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        rootHash: hashCheck.rootHash,
        ok: passed,
        total,
        blocked,
        errors: httpErrors,
        p50Ms,
        p95Ms,
        model: detectedModel,
        ranAt,
        source: "script",
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!recRes.ok) {
      const errText = await recRes.text();
      console.warn(
        `Aviso: no se pudo registrar corrida en ${baseUrl}/api/blind/record (HTTP ${recRes.status}): ${errText.slice(0, 200)}`,
      );
    } else {
      const recJson = await recRes.json();
      console.log(
        `Registrado en ${baseUrl}/api/blind/record (id=${recJson.id}, source=${recJson.source}, persisted=${recJson.persisted})`,
      );
    }
  } catch (err) {
    console.warn(
      `Aviso: error al registrar corrida en ${baseUrl}/api/blind/record: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
