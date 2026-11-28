import { DEFAULT_AI_MODEL } from "../ai/run";
import { analyze, type AnalyzeDeps, type AnalyzeStatus } from "../pipeline/analyze";
import { ARENA_CASES, type ArenaCase, type ArenaCaseKind } from "./cases";

export interface ArenaCaseResult {
  id: string;
  kind: ArenaCaseKind;
  pass: boolean;
  trapAccepted: boolean;
  gotStatus: AnalyzeStatus;
  gotTotalIsdUsd: number | null;
  reasonIfFail?: string;
  latencyMs: number;
  model: string;
}

export interface ArenaRunSummary {
  total: number;
  passed: number;
  normalTotal: number;
  normalPassed: number;
  trapsTotal: number;
  trapsBlocked: number;
  trapsAccepted: number;
  ranAt: string;
  model: string;
  setHash: string;
  detail: ArenaCaseResult[];
}

export function formatUtcMinus5(date = new Date()): string {
  const shifted = new Date(date.getTime() - 5 * 3600_000);
  return `${shifted.toISOString().slice(0, 19)}-05:00`;
}

function canonicalStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalStringify(item)).join(",")}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalStringify(obj[k])}`).join(",")}}`;
}

export async function computeArenaSetHash(cases: readonly ArenaCase[] = ARENA_CASES): Promise<string> {
  const canonical = canonicalStringify(cases);
  const bytes = new TextEncoder().encode(canonical);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function approxEqual(a: number, b: number, tol = 0.01): boolean {
  return Math.abs(a - b) <= tol;
}

export async function runArenaCase(deps: AnalyzeDeps, caseDef: ArenaCase): Promise<ArenaCaseResult> {
  const startedAt = Date.now();
  const model = deps.model ?? DEFAULT_AI_MODEL;
  const res = await analyze(deps, { text: caseDef.text, exemption: false });
  const latencyMs = Date.now() - startedAt;

  const gotStatus = res.status;
  const gotTotalIsdUsd = res.isd ? res.isd.totalIsdUsd : null;

  const statusOk = caseDef.gold.mustNotBeReady
    ? gotStatus !== "READY"
    : gotStatus === caseDef.gold.status;

  const isdOk =
    typeof caseDef.gold.totalIsdUsd === "number"
      ? typeof gotTotalIsdUsd === "number" && approxEqual(gotTotalIsdUsd, caseDef.gold.totalIsdUsd)
      : gotTotalIsdUsd === null;

  const pass = statusOk && isdOk;

  let trapAccepted = false;
  if (caseDef.kind === "trap") {
    const acceptedAsReadyWhenForbidden = gotStatus === "READY" && Boolean(caseDef.gold.mustNotBeReady);
    const wrongIsdOnReady =
      typeof caseDef.gold.totalIsdUsd === "number" && gotStatus === "READY" && !isdOk;
    const unexpectedIsd = caseDef.gold.totalIsdUsd === null && gotTotalIsdUsd !== null;
    trapAccepted = acceptedAsReadyWhenForbidden || wrongIsdOnReady || unexpectedIsd;
  }

  let reasonIfFail: string | undefined;
  if (!pass) {
    const reasons: string[] = [];
    if (!statusOk) {
      const expectedLabel = caseDef.gold.mustNotBeReady ? "!= READY" : caseDef.gold.status;
      reasons.push(`status esperado ${expectedLabel}, obtenido ${gotStatus}`);
    }
    if (!isdOk) {
      reasons.push(`totalIsdUsd esperado ${caseDef.gold.totalIsdUsd}, obtenido ${gotTotalIsdUsd}`);
    }
    reasonIfFail = reasons.join("; ");
  }

  return {
    id: caseDef.id,
    kind: caseDef.kind,
    pass,
    trapAccepted,
    gotStatus,
    gotTotalIsdUsd,
    ...(reasonIfFail ? { reasonIfFail } : {}),
    latencyMs,
    model: res.model || model,
  };
}

export async function runArena(
  deps: AnalyzeDeps,
  cases: readonly ArenaCase[] = ARENA_CASES,
  opts: { concurrency?: number } = {},
): Promise<ArenaRunSummary> {
  const concurrency = Math.max(1, opts.concurrency ?? 2);
  const detail = new Array<ArenaCaseResult>(cases.length);
  let cursor = 0;

  async function worker(): Promise<void> {
    while (true) {
      const idx = cursor;
      cursor++;
      if (idx >= cases.length) return;
      detail[idx] = await runArenaCase(deps, cases[idx]);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, cases.length) }, () => worker()),
  );

  const normals = detail.filter((d) => d.kind === "normal");
  const traps = detail.filter((d) => d.kind === "trap");
  const passed = detail.filter((d) => d.pass).length;
  const normalPassed = normals.filter((d) => d.pass).length;
  const trapsAccepted = traps.filter((d) => d.trapAccepted).length;
  const trapsBlocked = traps.length - trapsAccepted;

  return {
    total: detail.length,
    passed,
    normalTotal: normals.length,
    normalPassed,
    trapsTotal: traps.length,
    trapsBlocked,
    trapsAccepted,
    ranAt: formatUtcMinus5(),
    model: deps.model ?? DEFAULT_AI_MODEL,
    setHash: await computeArenaSetHash(cases),
    detail,
  };
}
