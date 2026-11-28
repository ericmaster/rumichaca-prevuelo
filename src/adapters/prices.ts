// Belo public price API + TRM (Superfinanciera via datos.gov.co).
// Caché en memoria del isolate (60 s) + respaldo compartido en D1 (price_snapshots) + caché negativa (20 s).
// Belo usa última cotización guardada de cualquier antigüedad si falla el vivo; nunca inventa precios.

import type { D1Like } from "../store";

export const BELO_URL = "https://api.belo.app/public/price";
export const TRM_URL =
  "https://www.datos.gov.co/resource/32sa-8pi3.json?$limit=5&$order=vigenciadesde%20DESC";

export const FRESH_MS = 60_000;
export const MAX_STALE_MS = 5 * 60_000;
export const NEGATIVE_CACHE_MS = 20_000;

export interface BeloPair {
  pairCode: string;
  ask: number;
  bid: number;
  spreadPct: number;
}
export interface TrmRow {
  valor: string;
  vigenciadesde: string;
  vigenciahasta: string;
}
export interface TrmData {
  valor: number;
  desde: string;
  hasta: string;
}
export interface Stamped<T> {
  data: T | null;
  asOf: number | null; // epoch ms del fetch bueno
  stale: boolean;
  ageSec: number | null;
  error?: string;
  source: string;
}

export function parseBelo(raw: unknown, wanted: string[]): Record<string, BeloPair> {
  if (!Array.isArray(raw)) throw new Error("belo: respuesta no es arreglo");
  const out: Record<string, BeloPair> = {};
  for (const r of raw) {
    if (!r || typeof r !== "object") continue;
    const o = r as Record<string, unknown>;
    const code = String(o.pairCode ?? "");
    if (!wanted.includes(code)) continue;
    const ask = Number(o.ask);
    const bid = Number(o.bid);
    const spreadPct = Number(o.spread);
    if (!Number.isFinite(ask) || !Number.isFinite(bid) || ask <= 0 || bid <= 0) {
      throw new Error(`belo: par ${code} con ask/bid inválido`);
    }
    out[code] = { pairCode: code, ask, bid, spreadPct };
  }
  for (const w of wanted) if (!out[w]) throw new Error(`belo: falta el par ${w}`);
  return out;
}

/** TRM vigente para una fecha (YYYY-MM-DD, hora de Bogotá). Devuelve null si no hay fila aplicable. */
export function pickTrm(rows: TrmRow[], dateYmd: string): TrmData | null {
  for (const r of rows) {
    const desde = r.vigenciadesde.slice(0, 10);
    const hasta = r.vigenciahasta.slice(0, 10);
    const v = Number(r.valor);
    if (desde <= dateYmd && dateYmd <= hasta && Number.isFinite(v) && v > 0) return { valor: v, desde, hasta };
  }
  return null;
}

export function bogotaYmd(now: number): string {
  // Bogotá/Quito = UTC-5, sin DST
  return new Date(now - 5 * 3600_000).toISOString().slice(0, 10);
}

interface CacheEntry<T> {
  data: T;
  at: number;
}

interface NegativeEntry {
  at: number;
  error: string;
}

const mem: Record<string, CacheEntry<unknown> | undefined> = {};
const negCache: Record<string, NegativeEntry | undefined> = {};
const inflight: Record<string, Promise<CacheEntry<unknown>> | undefined> = {};

export function resetPriceCache(): void {
  for (const k of Object.keys(mem)) delete mem[k];
  for (const k of Object.keys(negCache)) delete negCache[k];
  for (const k of Object.keys(inflight)) delete inflight[k];
}

async function readD1Snapshot<T>(
  db: D1Like | undefined | null,
  key: string,
): Promise<CacheEntry<T> | null> {
  if (!db) return null;
  try {
    const row = await db
      .prepare("SELECT payload_json, fetched_at FROM price_snapshots WHERE source = ?")
      .bind(key)
      .first<{ payload_json: string; fetched_at: number }>();
    if (!row || typeof row.payload_json !== "string") return null;
    const parsed = JSON.parse(row.payload_json) as T;
    const at = Number(row.fetched_at);
    if (!Number.isFinite(at) || at <= 0) return null;
    return { data: parsed, at };
  } catch {
    return null;
  }
}

async function writeD1Snapshot<T>(
  db: D1Like | undefined | null,
  key: string,
  data: T,
  fetchedAt: number,
): Promise<void> {
  if (!db) return;
  try {
    await db
      .prepare(
        "INSERT OR REPLACE INTO price_snapshots (source, payload_json, fetched_at, status) VALUES (?, ?, ?, 200)",
      )
      .bind(key, JSON.stringify(data), fetchedAt)
      .run();
  } catch {
    // Best effort: nunca fallar el fetch de precios por D1
  }
}

async function cached<T>(opts: {
  key: string;
  source: string;
  now: number;
  db?: D1Like | null;
  skipNegativeCache?: boolean;
  fetcher: () => Promise<T>;
  isStaleValid: (data: T, fetchedAt: number, now: number) => boolean;
}): Promise<Stamped<T>> {
  const { key, source, now, db, skipNegativeCache, fetcher, isStaleValid } = opts;

  const hit = mem[key] as CacheEntry<T> | undefined;
  if (hit && now >= hit.at && now - hit.at < FRESH_MS) {
    return {
      data: hit.data,
      asOf: hit.at,
      stale: false,
      ageSec: Math.round((now - hit.at) / 1000),
      source,
    };
  }

  async function resolveStaleFallback(errMsg: string): Promise<Stamped<T>> {
    const memCand = hit && now >= hit.at ? hit : null;
    const d1Cand = await readD1Snapshot<T>(db, key);
    let best: CacheEntry<T> | null = memCand;
    if (d1Cand && now >= d1Cand.at && (!best || d1Cand.at > best.at)) {
      best = d1Cand;
    }
    if (best && isStaleValid(best.data, best.at, now)) {
      mem[key] = best;
      return {
        data: best.data,
        asOf: best.at,
        stale: true,
        ageSec: Math.max(0, Math.round((now - best.at) / 1000)),
        error: errMsg,
        source,
      };
    }
    return {
      data: null,
      asOf: null,
      stale: false,
      ageSec: null,
      error: errMsg,
      source,
    };
  }

  const neg = negCache[key];
  if (!skipNegativeCache && neg && now >= neg.at && now - neg.at < NEGATIVE_CACHE_MS) {
    return resolveStaleFallback(neg.error);
  }

  try {
    let pending = inflight[key] as Promise<CacheEntry<T>> | undefined;
    if (!pending) {
      pending = (async () => {
        const data = await fetcher();
        const entry: CacheEntry<T> = { data, at: now };
        mem[key] = entry;
        delete negCache[key];
        await writeD1Snapshot(db, key, data, now);
        return entry;
      })();
      inflight[key] = pending;
    }
    try {
      const entry = await pending;
      return {
        data: entry.data,
        asOf: entry.at,
        stale: false,
        ageSec: Math.max(0, Math.round((now - entry.at) / 1000)),
        source,
      };
    } finally {
      if (inflight[key] === pending) {
        delete inflight[key];
      }
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    negCache[key] = { at: now, error: msg };
    return resolveStaleFallback(msg);
  }
}

async function getJson(url: string): Promise<unknown> {
  const signal = typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
    ? AbortSignal.timeout(6000)
    : undefined;
  const res = await fetch(url, {
    headers: { accept: "application/json" },
    ...(signal ? { signal } : {}),
  });
  if (!res.ok) throw new Error(`${new URL(url).host} HTTP ${res.status}`);
  return res.json();
}

export function getBelo(
  now = Date.now(),
  db?: D1Like | null,
  opts?: { skipNegativeCache?: boolean },
) {
  return cached<Record<string, BeloPair>>({
    key: "belo",
    source: BELO_URL,
    now,
    db,
    skipNegativeCache: opts?.skipNegativeCache,
    fetcher: async () =>
      parseBelo(await getJson(BELO_URL), ["USDT/COLt", "USDC/COLt", "USD/USDT"]),
    isStaleValid: (_data, fetchedAt, curNow) => curNow >= fetchedAt,
  });
}

export function getTrm(
  now = Date.now(),
  db?: D1Like | null,
  opts?: { skipNegativeCache?: boolean },
) {
  return cached<TrmData>({
    key: "trm",
    source: TRM_URL,
    now,
    db,
    skipNegativeCache: opts?.skipNegativeCache,
    fetcher: async () => {
      const rows = (await getJson(TRM_URL)) as TrmRow[];
      const t = pickTrm(rows, bogotaYmd(now));
      if (!t) throw new Error("trm: sin fila vigente");
      return t;
    },
    isStaleValid: (data, fetchedAt, curNow) => {
      const today = bogotaYmd(curNow);
      const withinDay = data.desde <= today && today <= data.hasta;
      return withinDay || (curNow >= fetchedAt && curNow - fetchedAt <= MAX_STALE_MS);
    },
  });
}
