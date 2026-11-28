import isdAnnexJson from "../../data/isd_annex.json";
import tariffsJson from "../../data/tariffs.json";
import type {
  ComputeIsdOptions,
  HsSource,
  InvoiceLine,
  IsdAnnex,
  IsdAnnexRow,
  IsdComputation,
  IsdLineCalculation,
  IsdLookupResult,
  ResolvedLine,
  ResolveLineContext,
} from "./types";

export const ISD_ANNEX: IsdAnnex = isdAnnexJson;

const ANNEX_MAP = new Map<string, IsdAnnexRow>();
for (const row of ISD_ANNEX.rows) {
  ANNEX_MAP.set(row.hs, row);
}

const GENERAL_RATE_PCT = tariffsJson.isd.generalRatePct;
const DEFAULT_EXEMPTION_USD = tariffsJson.isd.exemptionUsd;

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function normalizeHs(s: string | null | undefined): string | null {
  if (s == null) return null;
  const cleaned = s.replace(/[\s.]/g, "");
  return /^\d{10}$/.test(cleaned) ? cleaned : null;
}

export function isValidHsChapter(hs10: string): boolean {
  if (!/^\d{10}$/.test(hs10)) return false;
  const ch = Number(hs10.slice(0, 2));
  return ch >= 1 && ch <= 97 && ch !== 77;
}

export function lineConfirmKey(description: string, valueUsd: number): string {
  const normDesc = description
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .slice(0, 80);
  return `${normDesc}|${valueUsd.toFixed(2)}`;
}

export function lookupIsd(hs: string): IsdLookupResult {
  const normalized = normalizeHs(hs);
  if (!normalized) {
    return {
      status: "INVALID",
      reason: "Subpartida inválida: se requieren exactamente 10 dígitos",
    };
  }

  if (!isValidHsChapter(normalized)) {
    return {
      status: "INVALID",
      reason: `Capítulo HS inválido (${normalized.slice(0, 2)}): válidos 01–97 excepto 77`,
    };
  }

  const row = ANNEX_MAP.get(normalized);
  if (row) {
    return {
      status: "LISTED",
      hs: normalized,
      ratePct: row.isd === 0 ? 0 : 2.5,
      orden: row.orden,
      source: `Acuerdo MPCEI-2026-0043-A, orden ${row.orden}, RO 361 (3-sep-2026)`,
    };
  }

  if (normalized.startsWith("27")) {
    return {
      status: "MANUAL",
      hs: normalized,
      reason: "combustibles (cap. 27): 0\u00A0% según SRI, confirmar",
      source: "SRI: combustibles (cap. 27) — confirmar manualmente",
    };
  }

  return {
    status: "NOT_LISTED",
    hs: normalized,
    ratePct: 5,
    source: "SRI: tarifa general ISD 2026 5\u00A0% (no figura en el listado)",
  };
}

export function resolveLine(line: InvoiceLine, ctx: ResolveLineContext = {}): ResolvedLine {
  const index = ctx.index ?? 0;

  let hsSource: HsSource;
  let candidate: string | null;

  if (ctx.hsSource) {
    hsSource = ctx.hsSource;
    candidate =
      (ctx.hsCode !== undefined
        ? ctx.hsCode
        : ctx.hsSource === "DECLARED"
          ? line.hsDeclared
          : ctx.hsProposed) ?? null;
  } else if (line.hsDeclared && line.hsDeclared.trim() !== "") {
    hsSource = "DECLARED";
    candidate = line.hsDeclared;
  } else if (ctx.hsProposed && ctx.hsProposed.trim() !== "") {
    hsSource = ctx.confirmed ? "PROPOSED_CONFIRMED" : "PROPOSED";
    candidate = ctx.hsProposed;
  } else {
    hsSource = "NONE";
    candidate = null;
  }

  if (ctx.conflict === true) {
    return {
      index,
      description: line.description,
      valueUsd: line.valueUsd,
      hs: normalizeHs(candidate),
      hsSource,
      status: "CONFLICTO",
      ratePct: null,
      orden: null,
      source: "SIN FUENTE: conflicto entre descripción y subpartida",
      reason: ctx.conflictReason ?? "Descripción incompatible con la subpartida",
    };
  }

  if (hsSource === "NONE" || !candidate || candidate.trim() === "") {
    return {
      index,
      description: line.description,
      valueUsd: line.valueUsd,
      hs: null,
      hsSource: hsSource === "NONE" ? "NONE" : hsSource,
      status: "SIN_FUENTE",
      ratePct: null,
      orden: null,
      source: "SIN FUENTE: no calculo",
      reason: "Sin subpartida declarada ni confirmada",
    };
  }

  const lookup = lookupIsd(candidate);

  if (lookup.status === "INVALID") {
    return {
      index,
      description: line.description,
      valueUsd: line.valueUsd,
      hs: null,
      hsSource,
      status: "SIN_FUENTE",
      ratePct: null,
      orden: null,
      source: "SIN FUENTE: no calculo",
      reason: lookup.reason,
    };
  }

  if (lookup.status === "MANUAL") {
    return {
      index,
      description: line.description,
      valueUsd: line.valueUsd,
      hs: lookup.hs,
      hsSource,
      status: "SIN_FUENTE",
      ratePct: null,
      orden: null,
      source: "SIN FUENTE: no calculo",
      reason: lookup.reason,
    };
  }

  if (hsSource === "PROPOSED") {
    return {
      index,
      description: line.description,
      valueUsd: line.valueUsd,
      hs: lookup.hs,
      hsSource,
      status: "PROPUESTA",
      ratePct: null,
      orden: lookup.status === "LISTED" ? lookup.orden : null,
      source: "Propuesta sin confirmar (no entra al total)",
      reason: "Propuesta pendiente de confirmación del usuario",
    };
  }

  if (lookup.status === "LISTED") {
    return {
      index,
      description: line.description,
      valueUsd: line.valueUsd,
      hs: lookup.hs,
      hsSource,
      status: "LISTADA",
      ratePct: lookup.ratePct,
      orden: lookup.orden,
      source: lookup.source,
    };
  }

  return {
    index,
    description: line.description,
    valueUsd: line.valueUsd,
    hs: lookup.hs,
    hsSource,
    status: "NO_LISTADA",
    ratePct: 5,
    orden: null,
    source: lookup.source,
  };
}

export function computeIsd(
  resolvedLines: ResolvedLine[],
  opts: ComputeIsdOptions = {},
): IsdComputation {
  const exemption = opts.exemption ?? false;
  const exemptionUsd = opts.exemptionUsd ?? DEFAULT_EXEMPTION_USD;
  const totalValue = resolvedLines.reduce((sum, l) => sum + l.valueUsd, 0);
  const exemptionApplied = Boolean(exemption && totalValue > 0 && exemptionUsd > 0);
  const factor = exemptionApplied ? 1 - Math.min(exemptionUsd, totalValue) / totalValue : 1;

  const perLine: IsdLineCalculation[] = [];
  const blockedReasons: string[] = [];
  let knownRounded = 0;
  let unresolvedValue = 0;

  for (const l of resolvedLines) {
    const eligible =
      (l.status === "LISTADA" || l.status === "NO_LISTADA") &&
      (l.hsSource === "DECLARED" || l.hsSource === "PROPOSED_CONFIRMED") &&
      l.ratePct !== null;

    if (eligible && l.ratePct !== null) {
      const raw = l.valueUsd * (l.ratePct / 100) * factor;
      const lineIsd = round2(raw);
      knownRounded += lineIsd;
      perLine.push({
        index: l.index,
        status: l.status,
        ratePct: l.ratePct,
        isdUsd: lineIsd,
        source: l.source,
      });
    } else {
      unresolvedValue += l.valueUsd;
      const reason = l.reason ?? `Línea ${l.index + 1}: ${l.status}`;
      blockedReasons.push(reason);
      perLine.push({
        index: l.index,
        status: l.status,
        ratePct: null,
        isdUsd: null,
        source: l.source,
        reason,
      });
    }
  }

  if (resolvedLines.length === 0) {
    blockedReasons.push("Factura sin líneas");
  }

  const knownIsdUsd = round2(knownRounded);
  const totalIsdUsd = resolvedLines.length > 0 && blockedReasons.length === 0 ? knownIsdUsd : null;
  const maxIfUnresolvedUsd = round2(
    knownRounded + unresolvedValue * (GENERAL_RATE_PCT / 100) * factor,
  );
  const worstCase5pctUsd = round2(totalValue * (GENERAL_RATE_PCT / 100));

  return {
    perLine,
    totalIsdUsd,
    knownIsdUsd,
    maxIfUnresolvedUsd,
    worstCase5pctUsd,
    exemptionApplied,
    exemptionUsd,
    exemptionVerified: false,
    blockedReasons,
    asOf: ISD_ANNEX.meta.publicado,
  };
}
