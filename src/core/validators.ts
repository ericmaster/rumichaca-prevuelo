import { z } from "zod";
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

export const BLOCKING_ISSUE_CODES = new Set<ValidationIssueCode>([
  "TOTAL_MISMATCH",
  "CURRENCY_NOT_USD",
  "NO_LINES",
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
      message: `Total declarado (${inv.totalUsd}) no coincide con suma de líneas (${sumLines})`,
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
