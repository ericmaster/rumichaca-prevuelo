import tariffsJson from "../../data/tariffs.json";
import { formatUsd } from "./format";
import type {
  BeloQuoteInput,
  ComparedRouteQuote,
  CompareRoutesOptions,
  RouteId,
  RouteQuote,
} from "./types";

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

const ROUTE_TIE_ORDER: Record<RouteId, number> = {
  wire: 0,
  fintech: 1,
  belo: 2,
};

export function isEligibleBusinessRoute(
  route: Pick<
    RouteQuote,
    "id" | "unavailable" | "referenceOnly" | "simulated" | "sources" | "asOf" | "costBeforeIsdUsd"
  >,
): boolean {
  return (
    !route.unavailable &&
    !route.referenceOnly &&
    !route.simulated &&
    route.id !== "belo" &&
    route.costBeforeIsdUsd !== null &&
    Array.isArray(route.sources) &&
    route.sources.length > 0 &&
    Boolean(route.asOf)
  );
}

export function routeWire(amountUsd: number, opts: { corresponsalUsd?: number } = {}): RouteQuote {
  const brackets = tariffsJson.wirePichincha.brackets;
  const bracket =
    brackets.find((b) => b.maxUsd === null || amountUsd <= b.maxUsd) ??
    brackets[brackets.length - 1];
  const corresponsalUsd = round2(opts.corresponsalUsd ?? 0);
  const feeUsd = round2(bracket.feeUsd);
  const costBeforeIsdUsd = round2(feeUsd + corresponsalUsd);

  const notes = [
    corresponsalUsd === 0
      ? "corresponsal: no incluido, el banco lo cobra aparte"
      : `corresponsal estimado incluido: ${formatUsd(corresponsalUsd)}`,
    "conversión a COP en el banco del proveedor: no medida",
  ];

  return {
    id: "wire",
    label: tariffsJson.wirePichincha.label,
    eligibleForRecommendation: true,
    feeUsd,
    fxCostUsd: 0,
    corresponsalUsd,
    providerReceives: { currency: "USD", amount: round2(amountUsd) },
    timeNote: tariffsJson.wirePichincha.timeNote,
    simulated: false,
    sources: [tariffsJson.wirePichincha.source],
    asOf: tariffsJson.wirePichincha.asOf,
    notes,
    costBeforeIsdUsd,
  };
}

export function routeFintechSim(amountUsd: number): RouteQuote {
  const feeUsd = round2(
    tariffsJson.fintechSim.fixedUsd + amountUsd * (tariffsJson.fintechSim.pct / 100),
  );

  return {
    id: "fintech",
    label: tariffsJson.fintechSim.label,
    eligibleForRecommendation: false,
    feeUsd,
    fxCostUsd: 0,
    corresponsalUsd: 0,
    providerReceives: { currency: "USD", amount: round2(amountUsd) },
    timeNote: tariffsJson.fintechSim.timeNote,
    simulated: tariffsJson.fintechSim.simulated,
    sources: [tariffsJson.fintechSim.source],
    asOf: tariffsJson.asOf,
    notes: ["Precio ilustrativo · no comparable (ruta SIMULADA; no corresponde a un proveedor real)"],
    costBeforeIsdUsd: feeUsd,
  };
}

export function routeBelo(amountUsd: number, opts?: BeloQuoteInput): RouteQuote {
  const beloSrc = opts?.beloSource ?? "https://api.belo.app/public/price";
  const bid = opts?.bidUsdtColt;
  const ref = opts?.refRateCopPerUsd;
  const beloLabel = "Belo / COLt (cotización de referencia)";
  const fixedRefNote = "Cotización de referencia · pago a S.A.S. no confirmado";

  if (
    typeof bid !== "number" ||
    !Number.isFinite(bid) ||
    bid <= 0 ||
    typeof ref !== "number" ||
    !Number.isFinite(ref) ||
    ref <= 0
  ) {
    return {
      id: "belo",
      label: beloLabel,
      eligibleForRecommendation: false,
      referenceOnly: true,
      unavailable: true,
      unavailableReason: "SIN FUENTE: falta bid USDT/COLt de Belo o tasa de referencia COP/USD",
      feeUsd: null,
      fxCostUsd: null,
      corresponsalUsd: null,
      providerReceives: null,
      timeNote: "sin dato público",
      simulated: false,
      sources: [beloSrc],
      notes: [fixedRefNote, "sin cotización disponible"],
      costBeforeIsdUsd: null,
    };
  }

  if (bid > ref) {
    return {
      id: "belo",
      label: beloLabel,
      eligibleForRecommendation: false,
      referenceOnly: true,
      unavailable: true,
      unavailableReason: "SIN FUENTE: inconsistencia de fuentes (bid Belo supera la TRM diaria)",
      feeUsd: null,
      fxCostUsd: null,
      corresponsalUsd: null,
      providerReceives: null,
      timeNote: "sin dato público",
      simulated: false,
      sources: [beloSrc],
      notes: [fixedRefNote, "inconsistencia de fuentes (bid > TRM): no se cotiza"],
      costBeforeIsdUsd: null,
    };
  }

  const fxCostUsd = round2(amountUsd * (1 - bid / ref));
  const providerCop = round2(amountUsd * bid);
  const refSrc = opts?.refRateSource ?? opts?.refRateLabel ?? "TRM (datos.gov.co 32sa-8pi3)";
  const asOf = opts?.asOf ?? undefined;
  const trmAsOf = opts?.refRateAsOf ?? opts?.asOf ?? null;
  const providerUsdAmount = round2(providerCop / ref);
  const shortfallUsd = providerUsdAmount < amountUsd ? round2(amountUsd - providerUsdAmount) : 0;
  const requiredSendUsd =
    shortfallUsd > 0 ? round2(amountUsd * (ref / bid)) : round2(amountUsd);
  const providerReceivesUsd = trmAsOf
    ? {
        amount: providerUsdAmount,
        trmRate: ref,
        asOf: trmAsOf,
        source: refSrc,
        ...(shortfallUsd > 0 ? { shortfallUsd, requiredSendUsd } : {}),
      }
    : null;

  return {
    id: "belo",
    label: beloLabel,
    eligibleForRecommendation: false,
    referenceOnly: true,
    feeUsd: 0,
    fxCostUsd,
    corresponsalUsd: 0,
    providerReceives: { currency: "COP", amount: providerCop },
    providerReceivesUsd,
    timeNote: "sin dato público",
    simulated: false,
    sources: [
      asOf ? `${beloSrc} (asOf: ${asOf})` : beloSrc,
      asOf ? `${refSrc} (asOf: ${asOf})` : refSrc,
    ],
    asOf,
    notes: [
      fixedRefNote,
      "envío local de Belo va a cuentas personales (corporativas solo en EE. UU.); COLt para usuarios de Ecuador no confirmado",
      "supone 1 USD ≈ 1 USDT · estimado: comisión/red no publicada",
      "cripto no autorizado como medio de pago en Ecuador (BCE)",
    ],
    costBeforeIsdUsd: fxCostUsd,
  };
}

function routeRankBucket(r: ComparedRouteQuote): number {
  if (r.unavailable || r.costBeforeIsdUsd === null) return 2;
  if (!r.eligibleForRecommendation || !isEligibleBusinessRoute(r)) return 1;
  return 0;
}

export function compareRoutes(
  amountUsd: number,
  isdUsd: number | null,
  opts: CompareRoutesOptions = {},
): ComparedRouteQuote[] {
  const routes: RouteQuote[] = [
    routeWire(amountUsd, { corresponsalUsd: opts.corresponsalUsd }),
    routeFintechSim(amountUsd),
    routeBelo(amountUsd, opts.belo),
  ];

  const compared: ComparedRouteQuote[] = routes.map((route) => {
    if (route.unavailable || route.costBeforeIsdUsd === null) {
      return {
        ...route,
        isdUsd,
        totalUsd: null,
        blockedReason: route.unavailableReason ?? "sin cotización",
      };
    }

    if (isdUsd === null) {
      return {
        ...route,
        isdUsd: null,
        totalUsd: null,
        blockedReason: "SIN FUENTE: ISD sin calcular",
      };
    }

    return {
      ...route,
      isdUsd,
      totalUsd: round2(route.costBeforeIsdUsd + isdUsd),
    };
  });

  compared.sort((a, b) => {
    const bucketDiff = routeRankBucket(a) - routeRankBucket(b);
    if (bucketDiff !== 0) return bucketDiff;
    const costA = a.totalUsd ?? a.costBeforeIsdUsd;
    const costB = b.totalUsd ?? b.costBeforeIsdUsd;
    if (costA !== null && costB !== null && costA !== costB) {
      return costA - costB;
    }
    return ROUTE_TIE_ORDER[a.id] - ROUTE_TIE_ORDER[b.id];
  });

  return compared;
}
