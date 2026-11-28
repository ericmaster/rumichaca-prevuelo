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
] as const;

export function formatNumberEs(n: number, decimals = 2): string {
  const fixed = Math.abs(n).toFixed(decimals);
  const [intPart, decPart] = fixed.split(".");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const sign = n < 0 && Number(fixed) > 0 ? "-" : "";
  return decimals > 0 ? `${sign}${grouped},${decPart}` : `${sign}${grouped}`;
}

export function formatUsd(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return `USD\u00A0${formatNumberEs(n, 2)}`;
}

export function formatCop(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return `COP\u00A0${formatNumberEs(Math.round(n), 0)}`;
}

export function formatPct(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  const rounded = Math.round(n * 100) / 100;
  const str = Number.isInteger(rounded) ? String(rounded) : String(rounded).replace(".", ",");
  return `${str}\u00A0%`;
}

export function formatHs(hs: string | null | undefined): string {
  if (!hs) return "—";
  const digits = hs.replace(/[\s.]/g, "");
  if (/^\d{10}$/.test(digits)) {
    return `${digits.slice(0, 4)}.${digits.slice(4, 6)}.${digits.slice(6, 8)}.${digits.slice(8, 10)}`;
  }
  return hs;
}

export function formatSec(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) return "No medido";
  return `${(ms / 1000).toFixed(1).replace(".", ",")}\u00A0s`;
}

export function formatMs(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) return "No medido";
  return `${formatNumberEs(Math.round(ms), 0)}\u00A0ms`;
}

export function formatDateTimeEs(msOrIso: number | string | null | undefined): string {
  if (msOrIso === null || msOrIso === undefined) return "—";
  const ms = typeof msOrIso === "number" ? msOrIso : Date.parse(msOrIso);
  if (!Number.isFinite(ms)) return String(msOrIso);
  const shifted = new Date(ms - 5 * 3600_000);
  const day = shifted.getUTCDate();
  const month = MONTHS_ES[shifted.getUTCMonth()] ?? "";
  const year = shifted.getUTCFullYear();
  const hh = String(shifted.getUTCHours()).padStart(2, "0");
  const mm = String(shifted.getUTCMinutes()).padStart(2, "0");
  return `${day} ${month} ${year}, ${hh}:${mm}`;
}

export function formatDateOnlyEs(isoDate: string | null | undefined): string {
  if (!isoDate) return "—";
  const m = isoDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) {
    const year = m[1];
    const monthIdx = Number(m[2]) - 1;
    const day = Number(m[3]);
    const month = MONTHS_ES[monthIdx] ?? m[2];
    return `${day} ${month} ${year}`;
  }
  return formatDateTimeEs(isoDate);
}

export const formatUtc5Date = formatDateTimeEs;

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

export const BELO_STALE_SHORT_MAX_SEC = 5 * 60;
export const BELO_OUTDATED_SEC = 24 * 3600;

export function formatBeloAgeShort(ageSec: number): string {
  const safeSec = Math.max(0, Math.round(ageSec));
  const totalMin = Math.max(1, Math.round(safeSec / 60));
  if (totalMin < 60) {
    return `hace ${totalMin} min`;
  }
  const hours = Math.max(1, Math.round(safeSec / 3600));
  return `hace ${hours} h`;
}

export function formatBeloFallbackLabel(ageSec: number): string {
  const rel = formatBeloAgeShort(ageSec);
  const base = `Última cotización conocida · ${rel}`;
  return ageSec > BELO_OUTDATED_SEC ? `${base} · desactualizada` : base;
}
