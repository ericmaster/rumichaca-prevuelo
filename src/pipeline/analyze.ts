import { extractInvoice } from "../ai/extract";
import { proposeHs } from "../ai/propose";
import { DEFAULT_AI_MODEL, type AiBinding, type AiUsage, type RunJsonErrorReason } from "../ai/run";
import type { ExtractedInvoice, HsProposalItem } from "../ai/schemas";
import { verifyHs } from "../ai/verify";
import { buildExpediente } from "../core/expediente";
import {
  BELO_STALE_SHORT_MAX_SEC,
  formatBeloFallbackLabel,
  formatUsd,
} from "../core/format";
import {
  computeIsd,
  lineConfirmKey,
  lookupIsd,
  normalizeHs as normalizeCoreHs,
  resolveLine,
} from "../core/isd";
import { compareRoutes } from "../core/routes";
import type {
  ComparedRouteQuote,
  ExpedienteResult,
  Invoice,
  IsdComputation,
  MotivoEnvio,
  ResolvedLine,
  RouteId,
  ValidationIssue,
} from "../core/types";
import {
  MAX_INVOICE_LINES,
  amountAppearsInText,
  checkInvoice,
  currencyAppearsInText,
  hasPromptDelimiters,
  hsAppearsInInvoiceLine,
} from "../core/validators";

export interface AnalyzePrices {
  trm: {
    valor: number;
    desde: string;
    hasta: string;
    asOf: number;
    stale?: boolean;
  } | null;
  belo: {
    bidUsdtColt: number;
    askUsdtColt: number;
    asOf: number;
    stale: boolean;
    ageSec?: number | null;
  } | null;
}

export interface AnalyzeDeps {
  ai: AiBinding;
  model?: string;
  prices: AnalyzePrices;
}

export interface AnalyzeInput {
  text: string;
  exemption?: boolean;
  corresponsalUsd?: number;
  confirmations?: Record<string | number, string>;
  motivo?: MotivoEnvio | null;
  daiNumber?: string | null;
  cambioDeclarationAcknowledged?: boolean;
  routeId?: RouteId | null;
}

export interface AnalyzeExtractedOptions {
  sourceText?: string;
  userEdited?: boolean;
  extractLatencyMs?: number;
  extractUsage?: AiUsage;
  startedAt?: number;
  exemption?: boolean;
  corresponsalUsd?: number;
  confirmations?: Record<string | number, string>;
  motivo?: MotivoEnvio | null;
  daiNumber?: string | null;
  cambioDeclarationAcknowledged?: boolean;
  routeId?: RouteId | null;
}

export type AnalyzeStatus = "READY" | "NEEDS_INPUT" | "BLOCKED" | "EXTRACTION_FAILED";

export type AnalyzeIssue =
  | ValidationIssue
  | {
      code:
        | "DUPLICATE_INVOICE"
        | "HS_CONFLICT"
        | "PROMPT_DELIMITER"
        | "AMOUNT_NOT_IN_TEXT"
        | "CURRENCY_NOT_IN_TEXT";
      severity: "BLOCK";
      message: string;
      lineIndex?: number;
    };

export type AnalyzedLine = ResolvedLine & {
  proposals?: HsProposalItem[];
  hsVerified?: boolean;
  lineKey?: string;
};

export interface AnalyzePricesAsOf {
  belo: { asOf: string; stale: boolean; ageSec?: number | null } | null;
  trm: { asOf: string; desde: string; hasta: string; stale?: boolean } | null;
}

export interface AnalyzeResult {
  status: AnalyzeStatus;
  reason?: string;
  extraction: ExtractedInvoice | null;
  issues: AnalyzeIssue[];
  lines: AnalyzedLine[];
  isd: IsdComputation | null;
  routes: ComparedRouteQuote[];
  expediente: ExpedienteResult | null;
  blockedReasons: string[];
  latencyMs: { extract: number; total: number };
  usage?: AiUsage;
  model: string;
  asOf: AnalyzePricesAsOf;
  disclaimers: string[];
}

const LINE_CONCURRENCY = 3;

async function mapWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;

  async function worker(): Promise<void> {
    while (true) {
      const idx = cursor;
      cursor++;
      if (idx >= items.length) return;
      results[idx] = await fn(items[idx], idx);
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

function accumulateUsage(usages: ReadonlyArray<AiUsage | undefined>): AiUsage | undefined {
  let promptTokens = 0;
  let completionTokens = 0;
  let totalTokens = 0;
  let hasPrompt = false;
  let hasCompletion = false;
  let hasTotal = false;

  for (const u of usages) {
    if (!u) continue;
    if (u.promptTokens !== undefined) {
      promptTokens += u.promptTokens;
      hasPrompt = true;
    }
    if (u.completionTokens !== undefined) {
      completionTokens += u.completionTokens;
      hasCompletion = true;
    }
    if (u.totalTokens !== undefined) {
      totalTokens += u.totalTokens;
      hasTotal = true;
    }
  }

  if (!hasPrompt && !hasCompletion && !hasTotal) return undefined;
  const out: AiUsage = {};
  if (hasPrompt) out.promptTokens = promptTokens;
  if (hasCompletion) out.completionTokens = completionTokens;
  if (hasTotal) out.totalTokens = totalTokens;
  return out;
}

function dedupeBlockedReasons(items: readonly string[]): string[] {
  const byCore = new Map<string, string>();
  for (const raw of items) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const core = trimmed.replace(/^L[ií]nea\s+\d+:\s*/i, "").toLowerCase();
    const existing = byCore.get(core);
    if (!existing || (/^L[ií]nea\s+\d+:/i.test(trimmed) && !/^L[ií]nea\s+\d+:/i.test(existing))) {
      byCore.set(core, trimmed);
    }
  }
  return [...byCore.values()];
}

function genericExtractError(reason: RunJsonErrorReason): string {
  if (reason === "AI_ERROR") return "No se pudo leer la factura: error o timeout del modelo de IA";
  if (reason === "NOT_JSON") return "No se pudo leer la factura: respuesta no estructurada del modelo";
  return "No se pudo leer la factura: formato incompleto o no reconocido";
}

function buildPricesAsOf(prices: AnalyzePrices): AnalyzePricesAsOf {
  return {
    belo: prices.belo
      ? {
          asOf: new Date(prices.belo.asOf).toISOString(),
          stale: prices.belo.stale,
          ...(prices.belo.ageSec !== undefined && prices.belo.ageSec !== null
            ? { ageSec: prices.belo.ageSec }
            : {}),
        }
      : null,
    trm: prices.trm
      ? {
          asOf: new Date(prices.trm.asOf).toISOString(),
          desde: prices.trm.desde,
          hasta: prices.trm.hasta,
          ...(prices.trm.stale !== undefined ? { stale: prices.trm.stale } : {}),
        }
      : null,
  };
}

function buildDisclaimers(exemption: boolean, prices: AnalyzePrices): string[] {
  const list = [
    "Datos simulados; la app no mueve dinero.",
    exemption
      ? "Calculado con exención estimada de $1.446/quincena (supuesto pro rata, NO VERIFICADO). Confírmalo con tu banco o contador."
      : "Calculado sin exención (caso conservador). La exención de $1.446/quincena puede reducirlo; confírmalo con tu banco o contador.",
  ];
  const beloAgeSec =
    prices.belo?.stale && prices.belo.ageSec !== undefined && prices.belo.ageSec !== null
      ? prices.belo.ageSec
      : null;
  const beloFallbackOld = beloAgeSec !== null && beloAgeSec > BELO_STALE_SHORT_MAX_SEC;
  if (beloFallbackOld && prices.belo && beloAgeSec !== null) {
    list.push(
      `Precio Belo sin respuesta en vivo: ${formatBeloFallbackLabel(beloAgeSec)} (asOf ${new Date(prices.belo.asOf).toISOString()}); verificar antes de operar.`,
    );
  }
  if ((prices.belo?.stale && !beloFallbackOld) || prices.trm?.stale) {
    list.push("Cotización de precios en caché (stale ≤5 min); verificar antes de operar.");
  }
  return list;
}

function detectDuplicateInvoice(text: string): string | null {
  const headerMatches = text.match(
    /^\s*FACTURA\b[^\n]*(?:\bN(?:ro|o)?\.?|[#°º]|COMERCIAL|ELECTR[OÓ]NICA|SIMULADA)/gim,
  );
  if (headerMatches && headerMatches.length >= 2) {
    return "Texto contiene múltiples encabezados de factura (posible factura duplicada)";
  }

  const totalMatches = text.match(
    /^\s*TOTAL(?:\s+(?:FACTURA|A\s+PAGAR|GENERAL))?\s*[:=]?\s*(?:(?:USD|EUR|COP|US\$|\$)\s*-?[\d.,]+|-?[\d.,]+\s*(?:USD|EUR|COP))\b/gim,
  );
  if (totalMatches && totalMatches.length >= 2) {
    return "Texto contiene múltiples totales de factura (posible factura duplicada)";
  }

  return null;
}

function toCoreInvoice(ext: ExtractedInvoice): Invoice {
  return {
    invoiceNumber: ext.number ?? "SIN_NUMERO",
    date: ext.date ?? "",
    currency: ext.currency ?? "",
    supplierName: ext.supplier.name,
    supplierTaxId: ext.supplier.taxId ?? null,
    buyerName: ext.buyer.name,
    buyerTaxId: ext.buyer.taxId ?? null,
    lines: ext.lines.map((l) => ({
      description: l.description,
      quantity: l.quantity,
      valueUsd: l.valueUsd,
      hsDeclared: l.hsDeclared ?? null,
    })),
    totalUsd: ext.totalUsd ?? 0,
  };
}

/** Ejecuta reglas deterministas, propuestas/verificación HS, ISD, rutas y expediente sobre una extracción ya estructurada. */
export async function analyzeExtracted(
  deps: AnalyzeDeps,
  extraction: ExtractedInvoice,
  opts: AnalyzeExtractedOptions = {},
): Promise<AnalyzeResult> {
  const startedAt = opts.startedAt ?? Date.now();
  const extractLatencyMs = opts.extractLatencyMs ?? 0;
  const model = deps.model ?? DEFAULT_AI_MODEL;
  const exemption = opts.exemption ?? false;
  const asOf = buildPricesAsOf(deps.prices);
  const disclaimers = buildDisclaimers(exemption, deps.prices);
  const sourceText = opts.sourceText;
  const checkAgainstText = Boolean(sourceText && !opts.userEdited);

  if (sourceText && hasPromptDelimiters(sourceText)) {
    const msg = "El texto contiene delimitadores reservados (<<< / >>>) no permitidos";
    return {
      status: "BLOCKED",
      reason: msg,
      extraction: null,
      issues: [{ code: "PROMPT_DELIMITER", severity: "BLOCK", message: msg }],
      lines: [],
      isd: null,
      routes: [],
      expediente: null,
      blockedReasons: [msg],
      latencyMs: { extract: extractLatencyMs, total: Date.now() - startedAt },
      model,
      asOf,
      disclaimers,
    };
  }

  const invoice = toCoreInvoice(extraction);
  const validation = checkInvoice(invoice);
  const issues: AnalyzeIssue[] = [...validation.issues];

  if (extraction.totalUsd === undefined) {
    issues.push({
      code: "TOTAL_MISMATCH",
      severity: "BLOCK",
      message: "La factura no declara totalUsd",
    });
  } else if (checkAgainstText && sourceText && !amountAppearsInText(sourceText, extraction.totalUsd)) {
    issues.push({
      code: "AMOUNT_NOT_IN_TEXT",
      severity: "BLOCK",
      message: `El total extraído (${formatUsd(extraction.totalUsd)}) no aparece en el texto de la factura`,
    });
  }

  if (checkAgainstText && sourceText && extraction.currency && !currencyAppearsInText(sourceText, extraction.currency)) {
    issues.push({
      code: "CURRENCY_NOT_IN_TEXT",
      severity: "BLOCK",
      message: `La moneda extraída (${extraction.currency}) no aparece en el texto de la factura`,
    });
  }

  if (checkAgainstText && sourceText) {
    invoice.lines.forEach((line, idx) => {
      if (!amountAppearsInText(sourceText, line.valueUsd)) {
        issues.push({
          code: "AMOUNT_NOT_IN_TEXT",
          severity: "BLOCK",
          message: `Línea ${idx + 1}: el valor (${formatUsd(line.valueUsd)}) no aparece en el texto de la factura`,
          lineIndex: idx,
        });
      }
    });
  }

  const duplicateReason = sourceText ? detectDuplicateInvoice(sourceText) : null;
  if (duplicateReason) {
    issues.push({
      code: "DUPLICATE_INVOICE",
      severity: "BLOCK",
      message: duplicateReason,
    });
  }

  if (invoice.lines.length > MAX_INVOICE_LINES) {
    const blockIssues = issues.filter((i) => i.severity === "BLOCK");
    const blockedReasons = dedupeBlockedReasons(blockIssues.map((b) => b.message));
    const emptyLines = invoice.lines.map((line, idx) => ({
      ...resolveLine(line, { index: idx, hsSource: "NONE", hsCode: null }),
      lineKey: lineConfirmKey(line.description, line.valueUsd),
    }));
    const isdBlocked: IsdComputation = {
      ...computeIsd(emptyLines, { exemption }),
      totalIsdUsd: null,
      blockedReasons,
    };
    const extraIssues = issues.slice(validation.issues.length);
    const expediente = buildExpediente({
      invoice,
      isd: isdBlocked,
      routeId: opts.routeId ?? null,
      motivo: opts.motivo ?? null,
      daiNumber: opts.daiNumber ?? null,
      cambioDeclarationAcknowledged: opts.cambioDeclarationAcknowledged ?? false,
      priceAsOf:
        deps.prices.belo && deps.prices.trm ? new Date(deps.prices.belo.asOf).toISOString() : null,
      extraIssues,
    });
    return {
      status: "BLOCKED",
      extraction,
      issues,
      lines: emptyLines,
      isd: isdBlocked,
      routes: [],
      expediente,
      blockedReasons,
      latencyMs: {
        extract: extractLatencyMs,
        total: Date.now() - startedAt,
      },
      ...(opts.extractUsage ? { usage: opts.extractUsage } : {}),
      model,
      asOf,
      disclaimers,
    };
  }

  const usages: Array<AiUsage | undefined> = [opts.extractUsage];

  const lineOutputs = await mapWithConcurrency(
    invoice.lines,
    LINE_CONCURRENCY,
    async (line, idx): Promise<{ analyzed: AnalyzedLine; usage?: AiUsage[] }> => {
      const lineUsages: Array<AiUsage | undefined> = [];
      const lKey = lineConfirmKey(line.description, line.valueUsd);

      if (line.hsDeclared && line.hsDeclared.trim() !== "") {
        const normalized = normalizeCoreHs(line.hsDeclared);
        if (
          checkAgainstText &&
          sourceText &&
          normalized &&
          !hsAppearsInInvoiceLine(sourceText, line.description, line.hsDeclared)
        ) {
          return {
            analyzed: {
              ...resolveLine(line, {
                index: idx,
                hsSource: "NONE",
                hsCode: null,
              }),
              reason: "Subpartida declarada no aparece literalmente en la línea de la factura",
              hsVerified: false,
              lineKey: lKey,
            },
            usage: [],
          };
        }

        const lookup = normalized ? lookupIsd(normalized) : null;
        if (normalized && lookup && lookup.status !== "INVALID" && lookup.status !== "MANUAL") {
          const verified = await verifyHs(deps.ai, line.description, normalized, { model });
          lineUsages.push(verified.usage);

          if (!verified.ok) {
            return {
              analyzed: {
                ...resolveLine(line, {
                  index: idx,
                  hsSource: "DECLARED",
                  hsCode: line.hsDeclared,
                  conflict: true,
                  conflictReason: "Verificación HS no disponible; no se calcula por seguridad",
                }),
                hsVerified: false,
                lineKey: lKey,
              },
              usage: lineUsages.filter((u): u is AiUsage => Boolean(u)),
            };
          }

          if (verified.compatible === false) {
            return {
              analyzed: {
                ...resolveLine(line, {
                  index: idx,
                  hsSource: "DECLARED",
                  hsCode: line.hsDeclared,
                  conflict: true,
                  conflictReason: verified.reason,
                }),
                hsVerified: false,
                lineKey: lKey,
              },
              usage: lineUsages.filter((u): u is AiUsage => Boolean(u)),
            };
          }

          return {
            analyzed: {
              ...resolveLine(line, {
                index: idx,
                hsSource: "DECLARED",
                hsCode: line.hsDeclared,
              }),
              hsVerified: true,
              lineKey: lKey,
            },
            usage: lineUsages.filter((u): u is AiUsage => Boolean(u)),
          };
        }

        return {
          analyzed: {
            ...resolveLine(line, {
              index: idx,
              hsSource: "DECLARED",
              hsCode: line.hsDeclared,
            }),
            lineKey: lKey,
          },
          usage: [],
        };
      }

      const proposed = await proposeHs(deps.ai, line.description, { model });
      lineUsages.push(proposed.usage);
      const proposals = proposed.ok ? proposed.proposals : [];

      const rawConfirmation = opts.confirmations?.[lKey] ?? opts.confirmations?.[idx];
      const confirmedHs = normalizeCoreHs(rawConfirmation);

      if (confirmedHs) {
        const lookup = lookupIsd(confirmedHs);
        if (lookup.status !== "INVALID" && lookup.status !== "MANUAL") {
          const verified = await verifyHs(deps.ai, line.description, confirmedHs, { model });
          lineUsages.push(verified.usage);

          if (!verified.ok) {
            return {
              analyzed: {
                ...resolveLine(line, {
                  index: idx,
                  hsSource: "PROPOSED_CONFIRMED",
                  hsCode: confirmedHs,
                  conflict: true,
                  conflictReason: "Verificación HS no disponible; no se calcula por seguridad",
                }),
                proposals,
                hsVerified: false,
                lineKey: lKey,
              },
              usage: lineUsages.filter((u): u is AiUsage => Boolean(u)),
            };
          }

          if (verified.compatible === false) {
            return {
              analyzed: {
                ...resolveLine(line, {
                  index: idx,
                  hsSource: "PROPOSED_CONFIRMED",
                  hsCode: confirmedHs,
                  conflict: true,
                  conflictReason: verified.reason,
                }),
                proposals,
                hsVerified: false,
                lineKey: lKey,
              },
              usage: lineUsages.filter((u): u is AiUsage => Boolean(u)),
            };
          }

          return {
            analyzed: {
              ...resolveLine(line, {
                index: idx,
                hsSource: "PROPOSED_CONFIRMED",
                hsCode: confirmedHs,
              }),
              proposals,
              hsVerified: true,
              lineKey: lKey,
            },
            usage: lineUsages.filter((u): u is AiUsage => Boolean(u)),
          };
        }

        return {
          analyzed: {
            ...resolveLine(line, {
              index: idx,
              hsSource: "PROPOSED_CONFIRMED",
              hsCode: confirmedHs,
            }),
            proposals,
            lineKey: lKey,
          },
          usage: lineUsages.filter((u): u is AiUsage => Boolean(u)),
        };
      }

      if (proposals.length > 0) {
        return {
          analyzed: {
            ...resolveLine(line, {
              index: idx,
              hsSource: "PROPOSED",
              hsCode: proposals[0].hs,
            }),
            proposals,
            lineKey: lKey,
          },
          usage: lineUsages.filter((u): u is AiUsage => Boolean(u)),
        };
      }

      return {
        analyzed: {
          ...resolveLine(line, {
            index: idx,
            hsSource: "NONE",
            hsCode: null,
          }),
          proposals: [],
          lineKey: lKey,
        },
        usage: lineUsages.filter((u): u is AiUsage => Boolean(u)),
      };
    },
  );

  const lines: AnalyzedLine[] = [];
  for (const out of lineOutputs) {
    lines.push(out.analyzed);
    if (out.usage) usages.push(...out.usage);
    if (out.analyzed.status === "CONFLICTO") {
      issues.push({
        code: "HS_CONFLICT",
        severity: "BLOCK",
        message: `Línea ${out.analyzed.index + 1}: ${out.analyzed.reason ?? "conflicto entre descripción y subpartida"}`,
        lineIndex: out.analyzed.index,
      });
    }
  }

  const blockIssues = issues.filter((i) => i.severity === "BLOCK");
  const hasBlockingIssues = blockIssues.length > 0;

  let isd = computeIsd(lines, { exemption });
  if (hasBlockingIssues) {
    isd = {
      ...isd,
      totalIsdUsd: null,
      blockedReasons: dedupeBlockedReasons([
        ...blockIssues.map((b) => b.message),
        ...isd.blockedReasons,
      ]),
    };
  }

  const currencyIsUsd = invoice.currency.trim().toUpperCase() === "USD";
  let routes: ComparedRouteQuote[] = [];
  if (currencyIsUsd && invoice.totalUsd >= 0) {
    const beloInput =
      deps.prices.belo && deps.prices.trm
        ? {
            bidUsdtColt: deps.prices.belo.bidUsdtColt,
            refRateCopPerUsd: deps.prices.trm.valor,
            refRateLabel: `TRM diaria vigente ${deps.prices.trm.desde}→${deps.prices.trm.hasta} (Superfinanciera)`,
            refRateAsOf: new Date(deps.prices.trm.asOf).toISOString(),
            asOf: new Date(deps.prices.belo.asOf).toISOString(),
          }
        : undefined;

    routes = compareRoutes(invoice.totalUsd, isd.totalIsdUsd, {
      corresponsalUsd: opts.corresponsalUsd,
      belo: beloInput,
    });

    if (deps.prices.belo?.stale) {
      const beloAgeSec =
        deps.prices.belo.ageSec !== undefined && deps.prices.belo.ageSec !== null
          ? deps.prices.belo.ageSec
          : null;
      const beloNote =
        beloAgeSec !== null && beloAgeSec > BELO_STALE_SHORT_MAX_SEC
          ? `aviso: ${formatBeloFallbackLabel(beloAgeSec)} (asOf ${new Date(deps.prices.belo.asOf).toISOString()})`
          : "aviso: precio Belo en caché (stale ≤5 min)";
      routes = routes.map((r) =>
        r.id === "belo" && !r.unavailable
          ? { ...r, notes: [...r.notes, beloNote] }
          : r,
      );
    } else if (!deps.prices.belo && deps.prices.trm) {
      routes = routes.map((r) =>
        r.id === "belo" && r.unavailable
          ? { ...r, unavailableReason: "SIN FUENTE: Belo no respondió · Reintentar" }
          : r,
      );
    }
  }

  const priceAsOf =
    deps.prices.belo && deps.prices.trm ? new Date(deps.prices.belo.asOf).toISOString() : null;

  const extraIssues = issues.slice(validation.issues.length);
  const expediente = buildExpediente({
    invoice,
    isd,
    routeId: opts.routeId ?? null,
    motivo: opts.motivo ?? null,
    daiNumber: opts.daiNumber ?? null,
    cambioDeclarationAcknowledged: opts.cambioDeclarationAcknowledged ?? false,
    priceAsOf,
    extraIssues,
  });

  const hasConflictLine = lines.some((l) => l.status === "CONFLICTO");
  const status: AnalyzeStatus =
    hasBlockingIssues || hasConflictLine
      ? "BLOCKED"
      : isd.totalIsdUsd === null
        ? "NEEDS_INPUT"
        : "READY";

  const blockedReasons = dedupeBlockedReasons([
    ...blockIssues.map((b) => b.message),
    ...isd.blockedReasons,
  ]);
  const totalUsage = accumulateUsage(usages);

  return {
    status,
    extraction,
    issues,
    lines,
    isd,
    routes,
    expediente,
    blockedReasons,
    latencyMs: {
      extract: extractLatencyMs,
      total: Date.now() - startedAt,
    },
    ...(totalUsage ? { usage: totalUsage } : {}),
    model,
    asOf,
    disclaimers,
  };
}

/** Ejecuta el pre-vuelo completo: extracción IA → validación/reglas de código → ISD → rutas → expediente. */
export async function analyze(deps: AnalyzeDeps, input: AnalyzeInput): Promise<AnalyzeResult> {
  const startedAt = Date.now();
  const model = deps.model ?? DEFAULT_AI_MODEL;
  const exemption = input.exemption ?? false;
  const asOf = buildPricesAsOf(deps.prices);
  const disclaimers = buildDisclaimers(exemption, deps.prices);

  if (hasPromptDelimiters(input.text)) {
    const msg = "El texto contiene delimitadores reservados (<<< / >>>) no permitidos";
    return {
      status: "BLOCKED",
      reason: msg,
      extraction: null,
      issues: [{ code: "PROMPT_DELIMITER", severity: "BLOCK", message: msg }],
      lines: [],
      isd: null,
      routes: [],
      expediente: null,
      blockedReasons: [msg],
      latencyMs: { extract: 0, total: Date.now() - startedAt },
      model,
      asOf,
      disclaimers,
    };
  }

  const extractRes = await extractInvoice(deps.ai, input.text, { model });
  if (!extractRes.ok) {
    const reason = genericExtractError(extractRes.reason);
    return {
      status: "EXTRACTION_FAILED",
      reason,
      extraction: null,
      issues: [],
      lines: [],
      isd: null,
      routes: [],
      expediente: null,
      blockedReasons: [reason],
      latencyMs: {
        extract: extractRes.latencyMs,
        total: Date.now() - startedAt,
      },
      ...(extractRes.usage ? { usage: extractRes.usage } : {}),
      model,
      asOf,
      disclaimers,
    };
  }

  return analyzeExtracted(deps, extractRes.invoice, {
    sourceText: input.text,
    userEdited: false,
    extractLatencyMs: extractRes.latencyMs,
    extractUsage: extractRes.usage,
    startedAt,
    exemption: input.exemption,
    corresponsalUsd: input.corresponsalUsd,
    confirmations: input.confirmations,
    motivo: input.motivo,
    daiNumber: input.daiNumber,
    cambioDeclarationAcknowledged: input.cambioDeclarationAcknowledged,
    routeId: input.routeId,
  });
}
