import tariffsJson from "../../data/tariffs.json";
import type {
  BeloQuoteInput,
  ComparedRouteQuote,
  CompareRoutesOptions,
  RouteQuote,
} from "./types";

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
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
      : `corresponsal estimado incluido: USD ${corresponsalUsd.toFixed(2)}`,
    "conversión a COP en el banco del proveedor: no medida",
  ];

  return {
    id: "wire",
    label: tariffsJson.wirePichincha.label,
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
    feeUsd,
    fxCostUsd: 0,
    corresponsalUsd: 0,
    providerReceives: { currency: "USD", amount: round2(amountUsd) },
    timeNote: tariffsJson.fintechSim.timeNote,
    simulated: tariffsJson.fintechSim.simulated,
    sources: [tariffsJson.fintechSim.source],
    asOf: tariffsJson.asOf,
    notes: ["ruta SIMULADA ilustrativa; no corresponde a un proveedor real"],
    costBeforeIsdUsd: feeUsd,
  };
}

export function routeBelo(amountUsd: number, opts?: BeloQuoteInput): RouteQuote {
  const beloSrc = opts?.beloSource ?? "https://api.belo.app/public/price";
  const bid = opts?.bidUsdtColt;
  const ref = opts?.refRateCopPerUsd;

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
      label: "Belo (USDT → COLt / COP)",
      unavailable: true,
      unavailableReason: "SIN FUENTE: falta bid USDT/COLt de Belo o tasa de referencia COP/USD",
      feeUsd: null,
      fxCostUsd: null,
      corresponsalUsd: null,
      providerReceives: null,
      timeNote: "sin dato público",
      simulated: false,
      sources: [beloSrc],
      notes: ["sin cotización disponible"],
      costBeforeIsdUsd: null,
    };
  }

  if (bid > ref) {
    return {
      id: "belo",
      label: "Belo (USDT → COLt / COP)",
      unavailable: true,
      unavailableReason: "SIN FUENTE: inconsistencia de fuentes (bid Belo supera la TRM diaria)",
      feeUsd: null,
      fxCostUsd: null,
      corresponsalUsd: null,
      providerReceives: null,
      timeNote: "sin dato público",
      simulated: false,
      sources: [beloSrc],
      notes: ["inconsistencia de fuentes (bid > TRM): no se cotiza"],
      costBeforeIsdUsd: null,
    };
  }

  const fxCostUsd = round2(amountUsd * (1 - bid / ref));
  const providerCop = round2(amountUsd * bid);
  const refSrc = opts?.refRateSource ?? opts?.refRateLabel ?? "TRM (datos.gov.co 32sa-8pi3)";
  const asOf = opts?.asOf ?? undefined;

  return {
    id: "belo",
    label: "Belo (USDT → COLt / COP)",
    feeUsd: 0,
    fxCostUsd,
    corresponsalUsd: 0,
    providerReceives: { currency: "COP", amount: providerCop },
    timeNote: "sin dato público",
    simulated: false,
    sources: [
      asOf ? `${beloSrc} (asOf: ${asOf})` : beloSrc,
      asOf ? `${refSrc} (asOf: ${asOf})` : refSrc,
    ],
    asOf,
    notes: [
      "supone 1 USD ≈ 1 USDT · estimado: comisión/red no publicada",
      "cripto no autorizado como medio de pago en Ecuador (BCE); referencia para recepción en COP por el proveedor",
    ],
    costBeforeIsdUsd: fxCostUsd,
  };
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
    if (a.costBeforeIsdUsd === null && b.costBeforeIsdUsd === null) return 0;
    if (a.costBeforeIsdUsd === null) return 1;
    if (b.costBeforeIsdUsd === null) return -1;
    return a.costBeforeIsdUsd - b.costBeforeIsdUsd;
  });

  return compared;
}
