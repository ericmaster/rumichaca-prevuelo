import { z } from "zod";

/** Normaliza una subpartida eliminando espacios, puntos y guiones. */
export function normalizeHs(raw: string): string {
  return raw.trim().replace(/[\s.-]+/g, "");
}

const optStr = z.preprocess((val) => {
  if (val === null || val === undefined) return undefined;
  if (typeof val === "string") {
    const trimmed = val.trim();
    return trimmed.length === 0 ? undefined : trimmed;
  }
  return val;
}, z.string().trim().min(1).optional());

const optNum = z.preprocess(
  (val) => (val === null || val === undefined ? undefined : val),
  z.number().finite().optional(),
);

export const PartySchema = z
  .object({
    name: z.string().trim().min(1),
    taxId: optStr,
  })
  .strip();

export const InvoiceLineSchema = z
  .object({
    description: z.string().trim().min(1),
    quantity: optNum,
    valueUsd: z.number().finite(),
    hsDeclared: optStr,
  })
  .strip();

export const ExtractedInvoiceSchema = z
  .object({
    number: optStr,
    date: optStr,
    currency: optStr,
    supplier: PartySchema,
    buyer: PartySchema,
    lines: z.array(InvoiceLineSchema).min(1).max(50),
    totalUsd: optNum,
  })
  .strip();

export type ExtractedInvoice = z.infer<typeof ExtractedInvoiceSchema>;

export const HsConfidenceSchema = z.enum(["high", "medium", "low"]);

export const HsProposalItemSchema = z
  .object({
    hs: z
      .string()
      .transform(normalizeHs)
      .refine((v) => /^\d{10}$/.test(v), "hs debe tener 10 dígitos numéricos"),
    reason: z.string().trim().min(1).max(200),
    confidence: HsConfidenceSchema,
  })
  .strip();

export const HsProposalsSchema = z
  .object({
    proposals: z.array(HsProposalItemSchema).max(3),
  })
  .strip();

/** Esquema permisivo previo al post-proceso determinista en `proposeHs`. */
export const RawHsProposalsSchema = z
  .object({
    proposals: z.array(
      z
        .object({
          hs: z.string(),
          reason: z.string(),
          confidence: HsConfidenceSchema,
        })
        .strip(),
    ),
  })
  .strip();

export type HsProposalItem = z.infer<typeof HsProposalItemSchema>;
export type HsProposals = z.infer<typeof HsProposalsSchema>;

export const EXTRACTED_INVOICE_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: ["supplier", "buyer", "lines"],
  properties: {
    number: { type: "string" },
    date: { type: "string" },
    currency: { type: "string" },
    supplier: {
      type: "object",
      additionalProperties: false,
      required: ["name"],
      properties: {
        name: { type: "string" },
        taxId: { type: "string" },
      },
    },
    buyer: {
      type: "object",
      additionalProperties: false,
      required: ["name"],
      properties: {
        name: { type: "string" },
        taxId: { type: "string" },
      },
    },
    lines: {
      type: "array",
      minItems: 1,
      maxItems: 50,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["description", "valueUsd"],
        properties: {
          description: { type: "string" },
          quantity: { type: "number" },
          valueUsd: { type: "number" },
          hsDeclared: { type: "string" },
        },
      },
    },
    totalUsd: { type: "number" },
  },
};

export const HS_PROPOSALS_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: ["proposals"],
  properties: {
    proposals: {
      type: "array",
      maxItems: 3,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["hs", "reason", "confidence"],
        properties: {
          hs: { type: "string" },
          reason: { type: "string" },
          confidence: { type: "string", enum: ["high", "medium", "low"] },
        },
      },
    },
  },
};

export const VerifyHsSchema = z
  .object({
    compatible: z.boolean(),
    reason: z.string().trim().min(1).max(200),
  })
  .strip();

export type VerifyHsData = z.infer<typeof VerifyHsSchema>;

export const VERIFY_HS_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: ["compatible", "reason"],
  properties: {
    compatible: { type: "boolean" },
    reason: { type: "string" },
  },
};
