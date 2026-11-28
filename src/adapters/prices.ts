// Belo public price API + TRM (Superfinanciera via datos.gov.co). Cache en memoria del isolate (60 s).
// Nota: la Cache API no funciona en *.workers.dev, por eso memoria. Falla cerrado: nunca número viejo sin etiqueta.

export const BELO_URL = "https://api.belo.app/public/price";
export const TRM_URL =
  "https://www.datos.gov.co/resource/32sa-8pi3.json?$limit=5&$order=vigenciadesde%20DESC";

export const FRESH_MS = 60_000;
export const MAX_STALE_MS = 5 * 60_000;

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
export function pickTrm(rows: TrmRow[], dateYmd: string): { valor: number; desde: string; hasta: string } | null {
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
const mem: Record<string, CacheEntry<unknown> | undefined> = {};

async function cached<T>(
  key: string,
  source: string,
  now: number,
  fetcher: () => Promise<T>,
): Promise<Stamped<T>> {
  const hit = mem[key] as CacheEntry<T> | undefined;
  if (hit && now - hit.at < FRESH_MS) {
    return { data: hit.data, asOf: hit.at, stale: false, ageSec: Math.round((now - hit.at) / 1000), source };
  }
  try {
    const data = await fetcher();
    mem[key] = { data, at: now };
    return { data, asOf: now, stale: false, ageSec: 0, source };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (hit && now - hit.at <= MAX_STALE_MS) {
      return { data: hit.data, asOf: hit.at, stale: true, ageSec: Math.round((now - hit.at) / 1000), error: msg, source };
    }
    return { data: null, asOf: null, stale: false, ageSec: null, error: msg, source };
  }
}

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`${new URL(url).host} HTTP ${res.status}`);
  return res.json();
}

export function getBelo(now = Date.now()) {
  return cached("belo", BELO_URL, now, async () =>
    parseBelo(await getJson(BELO_URL), ["USDT/COLt", "USDC/COLt", "USD/USDT"]),
  );
}

export function getTrm(now = Date.now()) {
  return cached("trm", TRM_URL, now, async () => {
    const rows = (await getJson(TRM_URL)) as TrmRow[];
    const t = pickTrm(rows, bogotaYmd(now));
    if (!t) throw new Error("trm: sin fila vigente");
    return t;
  });
}
