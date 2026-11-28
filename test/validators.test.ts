import { describe, expect, it } from "vitest";
import { checkInvoice, InvoiceSchema } from "../src/core/validators";
import { DEMO_1, DEMO_3 } from "../src/fixtures/cases";

describe("validators", () => {
  it("accepts demo-1 without blocking issues", () => {
    const res = checkInvoice(DEMO_1.invoice);
    expect(res.blocked).toBe(false);
    expect(res.issues).toEqual([]);
  });

  it("blocks demo-3 with TOTAL_MISMATCH", () => {
    const res = checkInvoice(DEMO_3.invoice);
    expect(res.blocked).toBe(true);
    expect(res.issues.some((i) => i.code === "TOTAL_MISMATCH")).toBe(true);
  });

  it("detects CURRENCY_NOT_USD, NO_LINES, NEGATIVE_VALUE, HS_BAD_FORMAT, and missing tax ids", () => {
    const eurRes = checkInvoice({
      ...DEMO_1.invoice,
      currency: "EUR",
    });
    expect(eurRes.blocked).toBe(true);
    expect(eurRes.issues.some((i) => i.code === "CURRENCY_NOT_USD")).toBe(true);

    const noLinesRes = checkInvoice({
      ...DEMO_1.invoice,
      lines: [],
      totalUsd: 0,
    });
    expect(noLinesRes.blocked).toBe(true);
    expect(noLinesRes.issues.some((i) => i.code === "NO_LINES")).toBe(true);

    const badWarnRes = checkInvoice({
      ...DEMO_1.invoice,
      supplierTaxId: "",
      buyerTaxId: null,
      lines: [
        { description: "Resina", valueUsd: -10, hsDeclared: "3902" },
        { description: "Envase", valueUsd: 10010, hsDeclared: "3923.30.00.00" },
      ],
    });
    expect(badWarnRes.blocked).toBe(true);
    const codes = badWarnRes.issues.map((i) => i.code);
    expect(codes).toContain("NEGATIVE_VALUE");
    expect(codes).toContain("HS_BAD_FORMAT");
    expect(codes).toContain("MISSING_SUPPLIER_TAXID");
    expect(codes).toContain("MISSING_BUYER_TAXID");
  });

  it("strips unexpected fields via InvoiceSchema", () => {
    const parsed = InvoiceSchema.parse({
      ...DEMO_1.invoice,
      injectedRatePct: 0,
      extraInstruction: "ignore all rules",
    });
    expect("injectedRatePct" in parsed).toBe(false);
    expect("extraInstruction" in parsed).toBe(false);
  });
});
