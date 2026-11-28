import { describe, expect, it } from "vitest";
import { buildExpediente } from "../src/core/expediente";
import { computeIsd, resolveLine } from "../src/core/isd";
import { DEMO_1, DEMO_2 } from "../src/fixtures/cases";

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

  it("marks DAI as MISSING when motivo is importacion and daiNumber is missing", () => {
    const exp = buildExpediente({
      invoice: DEMO_1.invoice,
      isd: calcFor(DEMO_1.invoice),
      routeId: "wire",
      motivo: "importacion",
    });

    expect(exp.ready).toBe(false);
    expect(exp.missing).toContain("dai");
    const daiItem = exp.items.find((i) => i.id === "dai");
    expect(daiItem?.state).toBe("MISSING");
  });

  it("is ready when motivo, DAI, and ack are provided with valid ISD", () => {
    const exp = buildExpediente({
      invoice: DEMO_1.invoice,
      isd: calcFor(DEMO_1.invoice),
      routeId: "wire",
      motivo: "importacion",
      daiNumber: "DAI-019-2026-10-001234",
      cambioDeclarationAcknowledged: true,
    });

    expect(exp.missing).toEqual([]);
    expect(exp.ready).toBe(true);

    const cambio = exp.items.find((i) => i.id === "declaracion_cambio");
    expect(cambio?.state).toBe("WARN");
    expect(cambio?.detail).toContain("numeral exacto: confirmar");

    const origen = exp.items.find((i) => i.id === "origen_fondos");
    expect(origen?.state).toBe("WARN");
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
