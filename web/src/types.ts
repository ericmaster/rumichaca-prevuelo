export type AnalyzeStatus = "READY" | "NEEDS_INPUT" | "BLOCKED" | "EXTRACTION_FAILED";
export type LineStatus = "LISTADA" | "NO_LISTADA" | "PROPUESTA" | "SIN_FUENTE" | "CONFLICTO";
export type RouteId = "wire" | "fintech" | "belo";
export type MotivoEnvio = "importacion" | "anticipo" | "otro";
export type StepNumber = 1 | 2 | 3 | 4;

export interface ExtractedInvoiceLine {
  description: string;
  quantity?: number;
  valueUsd: number;
  hsDeclared?: string;
}

export interface ExtractedInvoice {
  number?: string;
  date?: string;
  currency?: string;
  supplier: { name: string; taxId?: string };
  buyer: { name: string; taxId?: string };
  lines: ExtractedInvoiceLine[];
  totalUsd?: number;
}

export type ExtractResponse =
  | {
      ok: true;
      method: "pdf-text" | "vision";
      sourceText?: string;
      invoice: ExtractedInvoice;
      latencyMs: number;
    }
  | {
      ok: false;
      status: "EXTRACTION_FAILED";
      reason: string;
      latencyMs?: number;
    };

export type PreviewDoc =
  | { kind: "pdf"; url: string; fileName: string; sizeBytes: number; thumbUrl?: string }
  | { kind: "image"; url: string; fileName: string; sizeBytes: number }
  | { kind: "generated"; label: string };

export interface DemoCaseItem {
  id: string;
  title: string;
  text: string;
}

export interface HsProposal {
  hs: string;
  reason: string;
  confidence: "high" | "medium" | "low";
}

export interface AnalyzedLine {
  index: number;
  description: string;
  valueUsd: number;
  hs: string | null;
  hsSource: "DECLARED" | "PROPOSED" | "PROPOSED_CONFIRMED" | "NONE";
  status: LineStatus;
  ratePct: number | null;
  orden: number | null;
  source: string;
  reason?: string;
  proposals?: HsProposal[];
  hsVerified?: boolean;
  lineKey?: string;
}

export interface IsdComputation {
  perLine: Array<{
    index: number;
    status: LineStatus;
    ratePct: number | null;
    isdUsd: number | null;
    source: string;
    reason?: string;
  }>;
  totalIsdUsd: number | null;
  knownIsdUsd: number;
  maxIfUnresolvedUsd: number;
  worstCase5pctUsd: number;
  exemptionApplied: boolean;
  exemptionUsd: number;
  exemptionVerified: false;
  blockedReasons: string[];
  asOf: string;
}

export interface RouteUsdEquivalent {
  amount: number;
  trmRate: number;
  asOf: string | null;
  source: string;
  shortfallUsd?: number;
  requiredSendUsd?: number;
}

export interface RouteQuote {
  id: RouteId;
  label: string;
  eligibleForRecommendation?: boolean;
  referenceOnly?: boolean;
  unavailable?: boolean;
  unavailableReason?: string;
  feeUsd: number | null;
  fxCostUsd: number | null;
  corresponsalUsd: number | null;
  providerReceives: { currency: "USD" | "COP"; amount: number } | null;
  providerReceivesUsd?: RouteUsdEquivalent | null;
  timeNote: string;
  simulated: boolean;
  sources: string[];
  asOf?: string;
  notes: string[];
  costBeforeIsdUsd: number | null;
  isdUsd: number | null;
  totalUsd: number | null;
  blockedReason?: string;
}

export interface ExpedienteItem {
  id: string;
  label: string;
  side: "EC" | "CO" | "-";
  state: "OK" | "WARN" | "MISSING";
  detail: string;
  source: string;
}

export interface AnalyzeResponse {
  status: AnalyzeStatus;
  reason?: string;
  inputHash: string;
  extraction: {
    number?: string;
    date?: string;
    currency?: string;
    supplier: { name: string; taxId?: string };
    buyer: { name: string; taxId?: string };
    lines: Array<{ description: string; quantity?: number; valueUsd: number; hsDeclared?: string }>;
    totalUsd?: number;
  } | null;
  issues: Array<{
    code: string;
    severity: "BLOCK" | "WARN";
    message: string;
    lineIndex?: number;
  }>;
  lines: AnalyzedLine[];
  isd: IsdComputation | null;
  routes: RouteQuote[];
  expediente: {
    items: ExpedienteItem[];
    missing: string[];
    ready: boolean;
  } | null;
  blockedReasons: string[];
  latencyMs: { extract: number; total: number };
  model: string;
  asOf: {
    belo: { asOf: string; stale: boolean; ageSec?: number | null } | null;
    trm: { asOf: string; desde: string; hasta: string; stale?: boolean } | null;
  };
  disclaimers: string[];
}

export interface DecideResponse {
  id: string;
  hash: string;
  prevHash: string;
  recordedAt: string;
  movedMoney: false;
}

export interface BlindLatestSummary {
  id: string;
  ranAt: string;
  model: string;
  rootHash?: string;
  ok: number;
  total: number;
  blocked: number;
  errors: number;
  p50Ms: number;
  p95Ms: number;
  source: string;
  persisted: boolean;
}

export interface JuradoCountersResponse {
  arena: {
    latest: {
      id: string;
      createdAt: number;
      ranAt: string;
      model: string;
      setHash: string;
      normalOk: number;
      normalTotal: number;
      trapsAccepted: number;
      trapsTotal: number;
      p50Ms: number;
      p95Ms: number;
      avgCostUsd: number | null;
      source: string;
    } | null;
    setHash: string;
    casesTotal: number;
    normalTotal: number;
    trapsTotal: number;
  };
  blind: {
    rootHash: string;
    caseCount: number;
    latest: BlindLatestSummary | null;
  };
  counters: {
    analysesTotal: number;
    linesTotal: number;
    linesSourced: number;
    linesBlocked: number;
    decisionsTotal: number;
    p50Ms: number | null;
    p95Ms: number | null;
    avgCostUsd: number | null;
  };
  prices: {
    belo: {
      asOf: string | null;
      stale: boolean;
      ageSec: number | null;
      available: boolean;
      error?: string | null;
    };
    trm: {
      asOf: string | null;
      stale: boolean;
      ageSec: number | null;
      valor: number | null;
      desde?: string | null;
      hasta?: string | null;
      available: boolean;
      error?: string | null;
    };
  };
  version: string;
  commit: string | null;
  dbAvailable: boolean;
  realVsSimulated: Array<{ component: string; status: string; detail: string }>;
}

export interface ArenaCaseMeta {
  id: string;
  title: string;
  kind: "normal" | "trap";
}

export interface ArenaCaseRunResult {
  id: string;
  runId?: string;
  kind: "normal" | "trap";
  pass: boolean;
  trapAccepted: boolean;
  httpError?: boolean;
  gotStatus: AnalyzeStatus;
  gotTotalIsdUsd: number | null;
  reasonIfFail?: string;
  latencyMs: number;
  model: string;
}

export interface AuditVerifyResponse {
  ok: boolean;
  count: number;
  lastHash: string;
  brokenAt?: string;
  reason?: string;
  dbAvailable: boolean;
}
