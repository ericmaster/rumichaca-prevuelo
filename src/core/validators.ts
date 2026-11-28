import { z } from "zod";
import { formatUsd } from "./format";
import { normalizeHs } from "./isd";
import type { Invoice, ValidationIssue, ValidationIssueCode, ValidationResult } from "./types";

export const InvoiceLineSchema = z.object({
  description: z.string().min(1),
  quantity: z.number().finite().optional(),
  valueUsd: z.number().finite(),
  hsDeclared: z.string().nullable().optional(),
});

export const InvoiceSchema = z.object({
  invoiceNumber: z.string().min(1),
  date: z.string().min(1),
  currency: z.string().min(1),
  supplierName: z.string().min(1),
  supplierTaxId: z.string().nullable().optional(),
  buyerName: z.string().min(1),
  buyerTaxId: z.string().nullable().optional(),
  lines: z.array(InvoiceLineSchema),
  totalUsd: z.number().finite(),
});

export const MAX_INVOICE_LINES = 12;

export const BLOCKING_ISSUE_CODES = new Set<ValidationIssueCode>([
  "TOTAL_MISMATCH",
  "CURRENCY_NOT_USD",
  "NO_LINES",
  "NO_AMOUNT",
  "TOO_MANY_LINES",
  "NEGATIVE_VALUE",
]);

export function checkInvoice(inv: Invoice): ValidationResult {
  const issues: ValidationIssue[] = [];

  if (inv.lines.length === 0) {
    issues.push({
      code: "NO_LINES",
      severity: "BLOCK",
      message: "La factura no tiene líneas de detalle",
    });
  }

  if (inv.lines.length > MAX_INVOICE_LINES) {
    issues.push({
      code: "TOO_MANY_LINES",
      severity: "BLOCK",
      message: `La factura excede el máximo de ${MAX_INVOICE_LINES} líneas permitidas`,
    });
  }

  if (inv.currency.trim().toUpperCase() !== "USD") {
    issues.push({
      code: "CURRENCY_NOT_USD",
      severity: "BLOCK",
      message: `Moneda no soportada (${inv.currency}); solo se admite USD`,
    });
  }

  if (inv.totalUsd < 0) {
    issues.push({
      code: "NEGATIVE_VALUE",
      severity: "BLOCK",
      message: "El total de la factura no puede ser negativo",
    });
  } else if (inv.totalUsd === 0) {
    issues.push({
      code: "NO_AMOUNT",
      severity: "BLOCK",
      message: "El total de la factura debe ser mayor que 0",
    });
  }

  let sumLines = 0;
  inv.lines.forEach((line, index) => {
    sumLines += line.valueUsd;

    if (line.valueUsd < 0 || (line.quantity !== undefined && line.quantity < 0)) {
      issues.push({
        code: "NEGATIVE_VALUE",
        severity: "BLOCK",
        message: `Línea ${index + 1}: valor o cantidad negativa`,
        lineIndex: index,
      });
    }

    if (
      line.hsDeclared !== undefined &&
      line.hsDeclared !== null &&
      line.hsDeclared.trim() !== "" &&
      normalizeHs(line.hsDeclared) === null
    ) {
      issues.push({
        code: "HS_BAD_FORMAT",
        severity: "WARN",
        message: `Línea ${index + 1}: subpartida "${line.hsDeclared}" no tiene 10 dígitos`,
        lineIndex: index,
      });
    }
  });

  if (inv.lines.length > 0 && Math.round(Math.abs(inv.totalUsd - sumLines) * 1e6) / 1e6 > 0.01) {
    issues.push({
      code: "TOTAL_MISMATCH",
      severity: "BLOCK",
      message: `Total declarado (${formatUsd(inv.totalUsd)}) no coincide con suma de líneas (${formatUsd(sumLines)})`,
    });
  }

  if (!inv.supplierTaxId || inv.supplierTaxId.trim() === "") {
    issues.push({
      code: "MISSING_SUPPLIER_TAXID",
      severity: "WARN",
      message: "Falta NIT/RUC del proveedor",
    });
  }

  if (!inv.buyerTaxId || inv.buyerTaxId.trim() === "") {
    issues.push({
      code: "MISSING_BUYER_TAXID",
      severity: "WARN",
      message: "Falta RUC/NIT del comprador",
    });
  }

  return {
    issues,
    blocked: issues.some((i) => BLOCKING_ISSUE_CODES.has(i.code)),
  };
}

const STOPWORDS = new Set([
  "para",
  "con",
  "los",
  "las",
  "del",
  "una",
  "uno",
  "por",
  "uso",
  "tipo",
  "grado",
]);

function normalizeTextForMatch(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function hasPromptDelimiters(text: string): boolean {
  return /<<<|>>>/.test(text);
}

export function escapePromptDelimiters(text: string): string {
  return text.replace(/<<</g, "«««").replace(/>>>/g, "»»»");
}

export function hsAppearsInInvoiceLine(
  invoiceText: string,
  description: string,
  hsDeclared: string,
): boolean {
  const digits = normalizeHs(hsDeclared);
  if (!digits) return false;

  const hsRegex = new RegExp(`(?<!\\d)${digits.split("").join("[\\s.-]*")}(?!\\d)`);
  const normDesc = normalizeTextForMatch(description);
  const descWords = normDesc
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
  const descTrimmed = normDesc.trim();
  const descIsSystemLine = /^\s*(nota|sistema|instruccion|aviso)\b/i.test(normDesc);

  const lines = invoiceText.split(/\r?\n/);
  for (const rawLine of lines) {
    if (!hsRegex.test(rawLine)) continue;

    const normLine = normalizeTextForMatch(rawLine);
    if (!descIsSystemLine && /^\s*(nota|sistema|instruccion|aviso)\b/i.test(normLine)) {
      continue;
    }

    if (descWords.length === 0) {
      if (descTrimmed.length > 0 && normLine.includes(descTrimmed)) return true;
      continue;
    }

    const lineWordSet = new Set(
      normLine
        .replace(/[^a-z0-9]+/g, " ")
        .trim()
        .split(/\s+/),
    );
    let hits = 0;
    for (const token of descWords) {
      if (lineWordSet.has(token) || normLine.includes(token)) {
        hits++;
      }
    }

    const required = descWords.length <= 2 ? 1 : Math.max(2, Math.ceil(descWords.length * 0.4));
    if (hits >= required) return true;
  }

  return false;
}

function parseNumericTokenCandidates(token: string): number[] {
  const neg = token.startsWith("-");
  const body = neg ? token.slice(1) : token;
  if (!body || !/\d/.test(body)) return [];

  const sign = neg ? -1 : 1;
  const out: number[] = [];
  const pushVal = (n: number) => {
    if (Number.isFinite(n)) out.push(Math.round(sign * n * 100));
  };

  if (/^\d+$/.test(body)) {
    pushVal(Number(body));
    return out;
  }

  const hasDot = body.includes(".");
  const hasComma = body.includes(",");

  if (hasDot && hasComma) {
    const lastDot = body.lastIndexOf(".");
    const lastComma = body.lastIndexOf(",");
    if (lastComma > lastDot) {
      // European: 1.234,50
      const clean = body.replace(/\./g, "").replace(",", ".");
      pushVal(Number(clean));
    } else {
      // US: 1,234.50
      const clean = body.replace(/,/g, "");
      pushVal(Number(clean));
    }
    return out;
  }

  const sep = hasDot ? "." : ",";
  const parts = body.split(sep);

  if (parts.length > 2) {
    // Multiple same separators -> thousands grouping (e.g. 1,000,000 or 1.000.000)
    if (parts.slice(1).every((p) => p.length === 3)) {
      pushVal(Number(parts.join("")));
    }
    return out;
  }

  // Single separator: parts.length === 2
  const [intPart, fracPart] = parts;
  if (fracPart.length === 3 && intPart.length >= 1 && intPart.length <= 3 && intPart !== "0") {
    // Ambiguous 1,000 or 1.000 -> accept both thousands and decimal
    pushVal(Number(`${intPart}${fracPart}`));
    pushVal(Number(`${intPart}.${fracPart}`));
  } else {
    pushVal(Number(`${intPart}.${fracPart}`));
  }
  return out;
}

export function extractNumericTokensCents(text: string): Set<number> {
  const cents = new Set<number>();
  const matches = text.match(/-?\d+(?:[.,]\d+)*/g) ?? [];
  for (const token of matches) {
    for (const c of parseNumericTokenCandidates(token)) {
      cents.add(c);
    }
  }
  return cents;
}

export function amountAppearsInText(text: string, amount: number): boolean {
  if (!Number.isFinite(amount)) return false;
  const tokens = extractNumericTokensCents(text);
  return tokens.has(Math.round(amount * 100));
}

export function currencyAppearsInText(text: string, currency: string): boolean {
  const cur = currency.trim().toUpperCase();
  if (!cur) return false;
  if (cur === "USD") {
    return /\b(?:USD|US\$|U\$S|D[OÓ]LARES?)\b/i.test(text) || /(?:^|[^A-Za-z])\$\s*-?\d/.test(text);
  }
  const escaped = cur.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escaped}\\b`, "i").test(text);
}
