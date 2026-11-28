import { describe, expect, it } from "vitest";
import { buildExpediente } from "../src/core/expediente";
import { computeIsd, resolveLine } from "../src/core/isd";
import { DEMO_1, DEMO_2, DEMO_3 } from "../src/fixtures/cases";

function calcFor(invoice: typeof DEMO_1.invoice) {
  return computeIsd(invoice.lines.map((l, index) => resolveLine(l, { index })));
}

describe("expediente", () => {
  it("marks demo-2 as not ready because ISD has unresolved lines", () => {
    const exp = buildExpediente({
      invoice: DEMO_2.invoice,
      isd: calcFor(DEMO_2.invoice),
      routeId: "wire",
      motivo: "importacion",
      daiNumber: "DAI-2026-0001",
    });

    expect(exp.ready).toBe(false);
    expect(exp.missing).toContain("subpartidas");
    expect(exp.missing).toContain("calculo_isd");
  });

  it("keeps subpartidas OK when invoice is blocked by TOTAL_MISMATCH and omits amounts in calculo_isd", () => {
    const baseIsd = calcFor(DEMO_3.invoice);
    const blockedIsd = {
      ...baseIsd,
      totalIsdUsd: null,
      blockedReasons: ["Total declarado (USD\u00A08.500,00) no coincide con suma de líneas (USD\u00A010.000,00)"],
    };
    const exp = buildExpediente({
      invoice: DEMO_3.invoice,
      isd: blockedIsd,
      routeId: "wire",
    });

    expect(exp.ready).toBe(false);
    expect(exp.items.find((i) => i.id === "factura")?.state).toBe("MISSING");
    expect(exp.items.find((i) => i.id === "subpartidas")?.state).toBe("OK");
    expect(exp.items.find((i) => i.id === "formulario_transferencia")?.state).toBe("MISSING");

    const calcItem = exp.items.find((i) => i.id === "calculo_isd");
    expect(calcItem?.state).toBe("MISSING");
    expect(calcItem?.detail.toLowerCase()).not.toContain("conocido");
    expect(calcItem?.detail).not.toMatch(/USD\s*\d/);
  });

  it("marks DAI as WARN ('lo aporta tu contador/banco') and motivo as optional WARN when omitted, keeping ready if ISD OK", () => {
    const exp = buildExpediente({
      invoice: DEMO_1.invoice,
      isd: calcFor(DEMO_1.invoice),
      routeId: "wire",
    });

    expect(exp.ready).toBe(true);
    expect(exp.missing).toEqual([]);
    const facturaItem = exp.items.find((i) => i.id === "factura");
    const subpartidasItem = exp.items.find((i) => i.id === "subpartidas");
    const daiItem = exp.items.find((i) => i.id === "dai");
    const motivoItem = exp.items.find((i) => i.id === "motivo");
    const isdItem = exp.items.find((i) => i.id === "calculo_isd");
    const g323Item = exp.items.find((i) => i.id === "origen_fondos");

    expect(facturaItem?.detail).toContain("USD\u00A010.000,00");
    expect(subpartidasItem?.detail).toContain("2 líneas");
    expect(daiItem?.state).toBe("WARN");
    expect(daiItem?.detail).toContain("Lo aporta tu contador/banco");
    expect(daiItem?.detail).not.toMatch(/^Pendiente:/i);
    expect(motivoItem?.state).toBe("WARN");
    expect(motivoItem?.detail).toContain("Opcional · elígelo aquí");
    expect(isdItem?.detail).toContain("USD\u00A0350,00");
    expect(isdItem?.detail).not.toContain("sin exención");
    expect(g323Item?.detail).toContain("umbral por confirmar");
  });

  it("reflects extra blocking issues (e.g. DUPLICATE_INVOICE) on factura and sets ready=false", () => {
    const exp = buildExpediente({
      invoice: DEMO_1.invoice,
      isd: calcFor(DEMO_1.invoice),
      routeId: "wire",
      extraIssues: [
        {
          code: "DUPLICATE_INVOICE",
          severity: "BLOCK",
          message: "Texto contiene múltiples totales de factura",
        },
      ],
    });

    expect(exp.ready).toBe(false);
    expect(exp.missing).toContain("factura");
    expect(exp.missing).toContain("formulario_transferencia");
  });

  it("handles origen_fondos threshold and evidencia_precio asOf rules", () => {
    const smallInvoice = {
      ...DEMO_1.invoice,
      lines: [{ description: "Resina PP", valueUsd: 4000, hsDeclared: "3902.10.00.00" }],
      totalUsd: 4000,
    };

    const beloOk = buildExpediente({
      invoice: smallInvoice,
      isd: calcFor(smallInvoice),
      routeId: "belo",
      motivo: "anticipo",
      priceAsOf: "2026-11-27T19:00:00-05:00",
    });

    expect(beloOk.ready).toBe(true);
    expect(beloOk.items.find((i) => i.id === "origen_fondos")?.state).toBe("OK");
    expect(beloOk.items.find((i) => i.id === "evidencia_precio")?.state).toBe("OK");

    const beloMissingAsOf = buildExpediente({
      invoice: smallInvoice,
      isd: calcFor(smallInvoice),
      routeId: "belo",
      motivo: "anticipo",
    });

    expect(beloMissingAsOf.ready).toBe(false);
    expect(beloMissingAsOf.missing).toContain("evidencia_precio");
  });
});
