export interface InvoiceLine {
  description: string;
  quantity?: number;
  valueUsd: number;
  hsDeclared?: string | null;
}

export interface Invoice {
  invoiceNumber: string;
  date: string;
  currency: string;
  supplierName: string;
  supplierTaxId?: string | null;
  buyerName: string;
  buyerTaxId?: string | null;
  lines: InvoiceLine[];
  totalUsd: number;
}

export type ValidationIssueCode =
  | "TOTAL_MISMATCH"
  | "CURRENCY_NOT_USD"
  | "HS_BAD_FORMAT"
  | "NO_LINES"
  | "NO_AMOUNT"
  | "TOO_MANY_LINES"
  | "MISSING_SUPPLIER_TAXID"
  | "MISSING_BUYER_TAXID"
  | "NEGATIVE_VALUE";

export interface ValidationIssue {
  code: ValidationIssueCode;
  severity: "BLOCK" | "WARN";
  message: string;
  lineIndex?: number;
}

export interface ValidationResult {
  issues: ValidationIssue[];
  blocked: boolean;
}

export interface IsdAnnexRow {
  orden: number;
  hs: string;
  isd: number;
}

export interface IsdAnnex {
  meta: {
    acuerdo: string;
    firmado: string;
    registroOficial: string;
    publicado: string;
    fuente: string;
    reglas: string;
  };
  rows: IsdAnnexRow[];
}

export type IsdLookupResult =
  | { status: "LISTED"; hs: string; ratePct: 0 | 2.5; orden: number; source: string }
  | { status: "NOT_LISTED"; hs: string; ratePct: 5; source: string }
  | { status: "MANUAL"; hs: string; reason: string; source: string }
  | { status: "INVALID"; reason: string };

export type HsSource = "DECLARED" | "PROPOSED" | "PROPOSED_CONFIRMED" | "NONE";

export type LineStatus = "LISTADA" | "NO_LISTADA" | "PROPUESTA" | "SIN_FUENTE" | "CONFLICTO";

export interface ResolveLineContext {
  index?: number;
  hsProposed?: string | null;
  confirmed?: boolean;
  conflict?: boolean;
  conflictReason?: string;
  hsSource?: HsSource;
  hsCode?: string | null;
}

export interface ResolvedLine {
  index: number;
  description: string;
  valueUsd: number;
  hs: string | null;
  hsSource: HsSource;
  status: LineStatus;
  ratePct: number | null;
  orden: number | null;
  source: string;
  reason?: string;
}

export interface ComputeIsdOptions {
  exemption?: boolean;
  exemptionUsd?: number;
}

export interface IsdLineCalculation {
  index: number;
  status: LineStatus;
  ratePct: number | null;
  isdUsd: number | null;
  source: string;
  reason?: string;
}

export interface IsdComputation {
  perLine: IsdLineCalculation[];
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

export type RouteId = "wire" | "fintech" | "belo";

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
  eligibleForRecommendation: boolean;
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
}

export type ComparedRouteQuote = RouteQuote & {
  isdUsd: number | null;
  totalUsd: number | null;
  blockedReason?: string;
};

export interface BeloQuoteInput {
  bidUsdtColt?: number | null;
  refRateCopPerUsd?: number | null;
  refRateLabel?: string;
  refRateAsOf?: string | null;
  asOf?: string | null;
  beloSource?: string;
  refRateSource?: string;
}

export interface CompareRoutesOptions {
  corresponsalUsd?: number;
  belo?: BeloQuoteInput;
}

export type MotivoEnvio = "importacion" | "anticipo" | "otro";

export type ExpedienteSide = "EC" | "CO" | "-";

export type ExpedienteState = "OK" | "WARN" | "MISSING";

export interface ExpedienteItem {
  id: string;
  label: string;
  side: ExpedienteSide;
  state: ExpedienteState;
  detail: string;
  source: string;
}

export interface ExpedienteInput {
  invoice: Invoice;
  isd: IsdComputation;
  routeId?: RouteId | null;
  motivo?: MotivoEnvio | null;
  daiNumber?: string | null;
  cambioDeclarationAcknowledged?: boolean;
  priceAsOf?: string | null;
  extraIssues?: ReadonlyArray<{
    code: string;
    severity: "BLOCK" | "WARN";
    message: string;
  }>;
}

export interface ExpedienteResult {
  items: ExpedienteItem[];
  missing: string[];
  ready: boolean;
}

export interface DemoCase {
  id: string;
  name: string;
  description: string;
  invoice: Invoice;
  text: string;
}
