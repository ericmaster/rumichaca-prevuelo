import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";

function percentile(values, p) {
  const valid = values
    .filter((v) => typeof v === "number" && Number.isFinite(v) && v >= 0)
    .sort((a, b) => a - b);
  if (valid.length === 0) return 0;
  const idx = Math.min(valid.length - 1, Math.max(0, Math.ceil(p * valid.length) - 1));
  return Math.round(valid[idx]);
}

async function resolveArenaFile() {
  if (process.env.ARENA_FILE?.trim()) {
    return resolve(process.cwd(), process.env.ARENA_FILE.trim());
  }
  const dir = join(process.cwd(), "docs", "arena-results");
  const files = (await readdir(dir)).filter((f) => f.endsWith(".json")).sort();
  if (files.length === 0) {
    throw new Error(`No hay archivos *.json en ${dir}`);
  }
  return join(dir, files[files.length - 1]);
}

async function main() {
  const rawUrl = process.argv[2] ?? process.env.BASE_URL ?? "https://rumichaca-prevuelo.ericmaster.workers.dev";
  const baseUrl = rawUrl.replace(/\/+$/, "");
  const filePath = await resolveArenaFile();
  const raw = await readFile(filePath, "utf8");
  const data = JSON.parse(raw);

  const latencies = Array.isArray(data.detail)
    ? data.detail.map((d) => Number(d?.latencyMs)).filter((n) => Number.isFinite(n) && n >= 0)
    : [];
  const p50Ms = typeof data.p50Ms === "number" ? Math.round(data.p50Ms) : percentile(latencies, 0.5);
  const p95Ms = typeof data.p95Ms === "number" ? Math.round(data.p95Ms) : percentile(latencies, 0.95);
  const parsedAt = typeof data.ranAt === "string" ? Date.parse(data.ranAt) : NaN;
  const createdAt = Number.isFinite(parsedAt) ? parsedAt : Date.now();

  const payload = {
    model: data.model,
    ...(typeof data.setHash === "string" && /^[0-9a-f]{64}$/i.test(data.setHash)
      ? { setHash: data.setHash }
      : {}),
    normalOk: Number(data.normalPassed),
    normalTotal: Number(data.normalTotal),
    trapsAccepted: Number(data.trapsAccepted),
    trapsTotal: Number(data.trapsTotal),
    p50Ms,
    p95Ms,
    avgCostUsd: typeof data.avgCostUsd === "number" ? data.avgCostUsd : null,
    source: "seed",
    createdAt,
  };

  const res = await fetch(`${baseUrl}/api/arena/record`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(30_000),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`POST ${baseUrl}/api/arena/record HTTP ${res.status}: ${body.slice(0, 300)}`);
  }

  const out = await res.json();
  console.log(
    `Sembrado desde ${filePath} -> ${baseUrl} (id=${out.id}, persisted=${out.persisted}, p50=${p50Ms}ms, p95=${p95Ms}ms)`,
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
