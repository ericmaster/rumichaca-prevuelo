import { describe, expect, it } from "vitest";
import { computeIsd, ISD_ANNEX, lookupIsd, normalizeHs, resolveLine } from "../src/core/isd";
import { DEMO_1, DEMO_2 } from "../src/fixtures/cases";

describe("isd annex & lookup", () => {
  it("loads 1123 annex rows (1014 at 2.5%, 109 at 0%) with no duplicate hs codes", () => {
    expect(ISD_ANNEX.rows).toHaveLength(1123);
    const rate25 = ISD_ANNEX.rows.filter((r) => r.isd === 2.5).length;
    const rate0 = ISD_ANNEX.rows.filter((r) => r.isd === 0).length;
    const uniqueHs = new Set(ISD_ANNEX.rows.map((r) => r.hs));

    expect(rate25).toBe(1014);
    expect(rate0).toBe(109);
    expect(uniqueHs.size).toBe(1123);
  });

  it("normalizes HS codes by stripping dots and spaces", () => {
    expect(normalizeHs("3902.10.00.00")).toBe("3902100000");
    expect(normalizeHs(" 3902 10 00 00 ")).toBe("3902100000");
    expect(normalizeHs("123")).toBeNull();
    expect(normalizeHs("390210000A")).toBeNull();
    expect(normalizeHs(null)).toBeNull();
  });

  it("looks up listed 2.5%, listed 0%, not listed 5%, chapter 27 manual, and invalid codes", () => {
    const listed25 = lookupIsd("3902100000");
    expect(listed25).toEqual({
      status: "LISTED",
      hs: "3902100000",
      ratePct: 2.5,
      orden: 674,
      source: "Acuerdo MPCEI-2026-0043-A, orden 674, RO 361 (3-sep-2026)",
    });

    const dotted = lookupIsd("3902.10.00.00");
    expect(dotted).toEqual(listed25);

    const notListed = lookupIsd("3923300000");
    expect(notListed).toEqual({
      status: "NOT_LISTED",
      hs: "3923300000",
      ratePct: 5,
      source: "SRI: tarifa general ISD 2026 5\u00A0% (no figura en el listado)",
    });

    const pharma = lookupIsd("3004101000");
    expect(pharma).toEqual({
      status: "LISTED",
      hs: "3004101000",
      ratePct: 0,
      orden: 418,
      source: "Acuerdo MPCEI-2026-0043-A, orden 418, RO 361 (3-sep-2026)",
    });

    const fuel = lookupIsd("2710121000");
    expect(fuel.status).toBe("MANUAL");
    if (fuel.status === "MANUAL") {
      expect(fuel.reason).toBe("combustibles (cap. 27): 0\u00A0% según SRI, confirmar");
    }

    const fuelListed = lookupIsd("2712200000");
    expect(fuelListed).toEqual({
      status: "LISTED",
      hs: "2712200000",
      ratePct: 2.5,
      orden: 180,
      source: "Acuerdo MPCEI-2026-0043-A, orden 180, RO 361 (3-sep-2026)",
    });

    for (const badChap of ["0000000000", "7700000000", "9800000000", "9999999999"]) {
      expect(lookupIsd(badChap).status).toBe("INVALID");
    }

    const invalid = lookupIsd("123");
    expect(invalid.status).toBe("INVALID");
  });
});

describe("resolveLine & computeIsd", () => {
  it("computes demo-1 as 350 and worstCase as 500", () => {
    const resolved = DEMO_1.invoice.lines.map((line, index) => resolveLine(line, { index }));
    expect(resolved[0].status).toBe("LISTADA");
    expect(resolved[0].ratePct).toBe(2.5);
    expect(resolved[1].status).toBe("NO_LISTADA");
    expect(resolved[1].ratePct).toBe(5);

    const calc = computeIsd(resolved);
    expect(calc.totalIsdUsd).toBe(350);
    expect(calc.knownIsdUsd).toBe(350);
    expect(calc.maxIfUnresolvedUsd).toBe(350);
    expect(calc.worstCase5pctUsd).toBe(500);
    expect(calc.exemptionApplied).toBe(false);
    expect(calc.exemptionVerified).toBe(false);
    expect(calc.blockedReasons).toEqual([]);
  });

  it("computes demo-2 with totalIsdUsd null, known 300, maxIfUnresolved 350", () => {
    const resolved = DEMO_2.invoice.lines.map((line, index) => resolveLine(line, { index }));
    expect(resolved[2].status).toBe("SIN_FUENTE");
    expect(resolved[2].ratePct).toBeNull();

    const calc = computeIsd(resolved);
    expect(calc.totalIsdUsd).toBeNull();
    expect(calc.knownIsdUsd).toBe(300);
    expect(calc.maxIfUnresolvedUsd).toBe(350);
    expect(calc.worstCase5pctUsd).toBe(500);
    expect(calc.blockedReasons.length).toBe(1);
  });

  it("applies pro-rata exemption when ON and keeps exemptionVerified false", () => {
    const resolved = DEMO_1.invoice.lines.map((line, index) => resolveLine(line, { index }));
    const calc = computeIsd(resolved, { exemption: true });

    expect(calc.exemptionApplied).toBe(true);
    expect(calc.exemptionVerified).toBe(false);
    expect(calc.totalIsdUsd).not.toBeNull();
    expect(Math.abs((calc.totalIsdUsd ?? 0) - 299.39)).toBeLessThanOrEqual(0.01);
  });

  it("excludes unconfirmed PROPOSED lines and includes PROPOSED_CONFIRMED lines", () => {
    const line = { description: "Resina PP", valueUsd: 1000 };
    const proposed = resolveLine(line, { index: 0, hsProposed: "3902100000", confirmed: false });
    expect(proposed.status).toBe("PROPUESTA");
    expect(proposed.ratePct).toBeNull();

    const calcUnconfirmed = computeIsd([proposed]);
    expect(calcUnconfirmed.totalIsdUsd).toBeNull();
    expect(calcUnconfirmed.knownIsdUsd).toBe(0);
    expect(calcUnconfirmed.maxIfUnresolvedUsd).toBe(50);

    const confirmed = resolveLine(line, { index: 0, hsProposed: "3902100000", confirmed: true });
    expect(confirmed.status).toBe("LISTADA");
    expect(confirmed.hsSource).toBe("PROPOSED_CONFIRMED");
    expect(confirmed.ratePct).toBe(2.5);

    const calcConfirmed = computeIsd([confirmed]);
    expect(calcConfirmed.totalIsdUsd).toBe(25);
    expect(calcConfirmed.knownIsdUsd).toBe(25);
  });

  it("blocks CONFLICTO and MANUAL lines as non-computable", () => {
    const conflictLine = resolveLine(
      { description: "Resina PP", valueUsd: 1000, hsDeclared: "3902100000" },
      { index: 0, conflict: true },
    );
    expect(conflictLine.status).toBe("CONFLICTO");
    expect(conflictLine.ratePct).toBeNull();

    const manualLine = resolveLine(
      { description: "Diésel", valueUsd: 1000, hsDeclared: "2710121000" },
      { index: 1 },
    );
    expect(manualLine.status).toBe("SIN_FUENTE");
    expect(manualLine.ratePct).toBeNull();

    const calc = computeIsd([conflictLine, manualLine]);
    expect(calc.totalIsdUsd).toBeNull();
    expect(calc.blockedReasons).toHaveLength(2);
  });

  it("matches sum of rounded per-line ISD amounts with totalIsdUsd", () => {
    const lines = Array.from({ length: 7 }, (_, index) =>
      resolveLine({ description: "Resina PP", valueUsd: 1.1, hsDeclared: "3902100000" }, { index }),
    );
    const calc = computeIsd(lines);
    const sumPerLine = Math.round(calc.perLine.reduce((s, l) => s + (l.isdUsd ?? 0), 0) * 100) / 100;
    expect(sumPerLine).toBe(0.21);
    expect(calc.totalIsdUsd).toBe(sumPerLine);
  });
});
