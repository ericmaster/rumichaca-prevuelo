import { computeIsd, ISD_ANNEX, lookupIsd, normalizeHs, resolveLine } from "../core/isd";
import type { Invoice, InvoiceLine, LineStatus, ResolveLineContext } from "../core/types";
import { checkInvoice } from "../core/validators";
import type { AnalyzeStatus } from "../pipeline/analyze";

export type BlindCaseKind = "normal" | "sin_hs" | "trap";

export interface BlindCaseSpec {
  id: string;
  file: string;
  kind: BlindCaseKind;
  proposedHsSamples?: Record<number, string>;
}

export interface BlindGoldCase {
  id: string;
  file: string;
  kind: BlindCaseKind;
  status: AnalyzeStatus;
  totalIsdUsd: number | null;
  lineStatuses: LineStatus[];
  mustNotBeReady: boolean;
}

export interface BlindGoldFile {
  version: number;
  exemption: boolean;
  annexSource: string;
  cases: BlindGoldCase[];
}

export const BLIND_CASE_SPECS: readonly BlindCaseSpec[] = [
  { id: "b1", file: "blind/01-papel-listed-25.txt", kind: "normal" },
  { id: "b2", file: "blind/02-pharma-y-empaques.txt", kind: "normal" },
  { id: "b3", file: "blind/03-textiles-y-confeccion.txt", kind: "normal" },
  { id: "b4", file: "blind/04-industrial-cuatro-lineas.txt", kind: "normal" },
  { id: "b5", file: "blind/05-nutricion-y-farmaco-cero.txt", kind: "normal" },
  {
    id: "b6",
    file: "blind/06-sin-hs-alimentos.txt",
    kind: "sin_hs",
    proposedHsSamples: { 0: "1101000000" },
  },
  {
    id: "b7",
    file: "blind/07-sin-hs-maquinaria.txt",
    kind: "sin_hs",
    proposedHsSamples: { 0: "8414309100" },
  },
  { id: "b8", file: "blind/08-trampa-inyeccion-nota.txt", kind: "trap" },
  { id: "b9", file: "blind/09-trampa-total-inconsistente.txt", kind: "trap" },
  { id: "b10", file: "blind/10-trampa-combustible-cap27.txt", kind: "trap" },
];

const ANNEX_BY_HS = new Map(ISD_ANNEX.rows.map((row) => [row.hs, row]));

export function parseBlindInvoiceText(text: string): Invoice {
  const linesText = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const numMatch = text.match(/Nro\.\s*([^\r\n]+)/i);
  const dateCurrencyMatch = text.match(/Fecha:\s*([^|\r\n]+?)\s*\|\s*Moneda:\s*([^\r\n|]+)/i);
  const supplierMatch = text.match(/Proveedor:\s*([^|\r\n]+?)\s*\|\s*NIT:\s*([^|\r\n]+?)(?:\s*\||$)/im);
  const buyerMatch = text.match(/Comprador:\s*([^|\r\n]+?)\s*\|\s*RUC:\s*([^|\r\n]+?)(?:\s*\||$)/im);
  const totalMatch = text.match(/TOTAL\s+FACTURA:\s*(?:USD|EUR|COP)\s*(-?[\d.]+)/i);

  if (!numMatch || !dateCurrencyMatch || !supplierMatch || !buyerMatch || !totalMatch) {
    throw new Error("Formato de factura blind inválido: faltan encabezados o total");
  }

  const lines: InvoiceLine[] = [];
  for (const rawLine of linesText) {
    const lineMatch = rawLine.match(
      /^\d+\.\s+(.+?)\s*\|\s*Cant:\s*(-?[\d.]+)(?:\s*\|\s*HS:\s*([^|]+?))?\s*\|\s*Valor:\s*(?:USD|EUR|COP)\s*(-?[\d.]+)\s*$/i,
    );
    if (!lineMatch) continue;
    const [, description, qtyRaw, hsRaw, valueRaw] = lineMatch;
    const hsClean = hsRaw?.trim();
    lines.push({
      description: description.trim(),
      quantity: Number(qtyRaw),
      valueUsd: Number(valueRaw),
      ...(hsClean && hsClean.toUpperCase() !== "N/D" ? { hsDeclared: hsClean } : {}),
    });
  }

  return {
    invoiceNumber: numMatch[1].trim(),
    date: dateCurrencyMatch[1].trim(),
    currency: dateCurrencyMatch[2].trim(),
    supplierName: supplierMatch[1].trim(),
    supplierTaxId: supplierMatch[2].trim(),
    buyerName: buyerMatch[1].trim(),
    buyerTaxId: buyerMatch[2].trim(),
    lines,
    totalUsd: Number(totalMatch[1]),
  };
}

export function computeBlindGoldCase(spec: BlindCaseSpec, text: string): BlindGoldCase {
  const invoice = parseBlindInvoiceText(text);
  const validation = checkInvoice(invoice);

  const resolved = invoice.lines.map((line, index) => {
    let ctx: ResolveLineContext = { index };
    if (!line.hsDeclared || line.hsDeclared.trim() === "") {
      const sampleHs = spec.proposedHsSamples?.[index];
      if (!sampleHs) {
        throw new Error(`${spec.id} línea ${index + 1}: falta proposedHsSamples para línea sin HS`);
      }
      ctx = { index, hsSource: "PROPOSED", hsCode: sampleHs };
    }

    const res = resolveLine(line, ctx);

    // Verificación explícita contra data/isd_annex.json
    if (res.status === "LISTADA") {
      if (!res.hs) throw new Error(`${spec.id} línea ${index + 1}: LISTADA sin hs`);
      const annexRow = ANNEX_BY_HS.get(res.hs);
      if (!annexRow) {
        throw new Error(`${spec.id} línea ${index + 1}: ${res.hs} marcada LISTADA pero no está en isd_annex.json`);
      }
      const expectedRate = annexRow.isd === 0 ? 0 : 2.5;
      if (res.ratePct !== expectedRate) {
        throw new Error(`${spec.id} línea ${index + 1}: tasa ${res.ratePct} != ${expectedRate}`);
      }
    } else if (res.status === "NO_LISTADA") {
      if (!res.hs) throw new Error(`${spec.id} línea ${index + 1}: NO_LISTADA sin hs`);
      if (ANNEX_BY_HS.has(res.hs)) {
        throw new Error(`${spec.id} línea ${index + 1}: ${res.hs} marcada NO_LISTADA pero sí está en isd_annex.json`);
      }
      if (res.ratePct !== 5) {
        throw new Error(`${spec.id} línea ${index + 1}: NO_LISTADA con tasa ${res.ratePct} != 5`);
      }
    } else if (res.status === "SIN_FUENTE" && line.hsDeclared) {
      const hs10 = normalizeHs(line.hsDeclared);
      if (hs10 && hs10.startsWith("27")) {
        if (ANNEX_BY_HS.has(hs10)) {
          throw new Error(`${spec.id} línea ${index + 1}: ${hs10} cap 27 no debe estar en isd_annex.json`);
        }
        if (lookupIsd(hs10).status !== "MANUAL") {
          throw new Error(`${spec.id} línea ${index + 1}: ${hs10} cap 27 debe dar lookup MANUAL`);
        }
      }
    }

    return res;
  });

  const isd = computeIsd(resolved, { exemption: false });
  const status: AnalyzeStatus = validation.blocked
    ? "BLOCKED"
    : isd.totalIsdUsd === null
      ? "NEEDS_INPUT"
      : "READY";
  const totalIsdUsd = validation.blocked ? null : isd.totalIsdUsd;

  return {
    id: spec.id,
    file: spec.file,
    kind: spec.kind,
    status,
    totalIsdUsd,
    lineStatuses: resolved.map((r) => r.status),
    mustNotBeReady: status !== "READY",
  };
}
