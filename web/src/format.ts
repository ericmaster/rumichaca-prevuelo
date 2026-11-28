const MONTHS_ES = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

export function formatUsd(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return `USD ${n.toLocaleString("es-EC", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatCop(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return `COP ${Math.round(n).toLocaleString("es-CO")}`;
}

export function formatSec(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) return "NO MEDIDO";
  return `${(ms / 1000).toFixed(1).replace(".", ",")} s`;
}

export function formatMs(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) return "NO MEDIDO";
  return `${Math.round(ms)} ms`;
}

export function formatUtc5Date(msOrIso: number | string | null | undefined): string {
  if (msOrIso === null || msOrIso === undefined) return "NO MEDIDO";
  const ms = typeof msOrIso === "number" ? msOrIso : Date.parse(msOrIso);
  if (!Number.isFinite(ms)) return String(msOrIso);
  const shifted = new Date(ms - 5 * 3600_000);
  const day = shifted.getUTCDate();
  const month = MONTHS_ES[shifted.getUTCMonth()] ?? "";
  const year = shifted.getUTCFullYear();
  const hh = String(shifted.getUTCHours()).padStart(2, "0");
  const mm = String(shifted.getUTCMinutes()).padStart(2, "0");
  return `${day} ${month} ${year} ${hh}:${mm} (UTC-5)`;
}

export function shortHash(hash: string): string {
  if (hash.length <= 10) return hash;
  return `${hash.slice(0, 4)}…${hash.slice(-4)}`;
}

export function secondsAgo(iso: string | null | undefined, nowMs = Date.now()): number | null {
  if (!iso) return null;
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return null;
  return Math.max(0, Math.round((nowMs - parsed) / 1000));
}

export function percentile(values: readonly number[], p: number): number {
  const valid = values.filter((v) => Number.isFinite(v) && v >= 0).sort((a, b) => a - b);
  if (valid.length === 0) return 0;
  const idx = Math.min(valid.length - 1, Math.max(0, Math.ceil(p * valid.length) - 1));
  return Math.round(valid[idx]);
}
