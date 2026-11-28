import { describe, expect, it } from "vitest";
import {
  compareRoutes,
  isEligibleBusinessRoute,
  routeBelo,
  routeFintechSim,
  routeWire,
} from "../src/core/routes";

describe("routes", () => {
  it("computes wire Pichincha brackets and notes accurately", () => {
    expect(routeWire(1000).feeUsd).toBe(56.97);
    expect(routeWire(1000.01).feeUsd).toBe(76.31);
    expect(routeWire(5000).feeUsd).toBe(76.31);
    expect(routeWire(10000).feeUsd).toBe(97.96);
    expect(routeWire(10000.01).feeUsd).toBe(115);

    const w = routeWire(10000);
    expect(w.corresponsalUsd).toBe(0);
    expect(w.providerReceives).toEqual({ currency: "USD", amount: 10000 });
    expect(w.notes.some((n) => n.includes("no incluido"))).toBe(true);
    expect(w.notes.some((n) => n.includes("no medida"))).toBe(true);
    expect(w.sources[0]).toContain("pichincha.com");
  });

  it("computes simulated fintech route with simulated: true and eligibleForRecommendation: false", () => {
    const f = routeFintechSim(10000);
    expect(f.simulated).toBe(true);
    expect(f.eligibleForRecommendation).toBe(false);
    expect(f.feeUsd).toBe(106);
    expect(f.costBeforeIsdUsd).toBe(106);
    expect(f.providerReceives).toEqual({ currency: "USD", amount: 10000 });
  });

  it("computes Belo route fxCost, shortfallUsd, requiredSendUsd, and fails closed when bid is missing", () => {
    const b = routeBelo(10000, {
      bidUsdtColt: 3441.24,
      refRateCopPerUsd: 3498.46,
      refRateLabel: "TRM Superfinanciera",
      asOf: "2026-11-27T19:00:00-05:00",
    });

    expect(b.label).toBe("Belo / COLt (cotización de referencia)");
    expect(b.eligibleForRecommendation).toBe(false);
    expect(b.referenceOnly).toBe(true);
    expect(b.unavailable).toBeUndefined();
    expect(b.fxCostUsd).not.toBeNull();
    expect(Math.abs((b.fxCostUsd ?? 0) - 163.56)).toBeLessThanOrEqual(0.01);
    expect(b.providerReceives).toEqual({ currency: "COP", amount: 34412400 });
    expect(b.providerReceivesUsd).toEqual({
      amount: 9836.44,
      trmRate: 3498.46,
      asOf: "2026-11-27T19:00:00-05:00",
      source: "TRM Superfinanciera",
      shortfallUsd: 163.56,
      requiredSendUsd: 10166.28,
    });
    expect(b.notes.some((n) => n.includes("Cotización de referencia · pago a S.A.S. no confirmado"))).toBe(true);
    expect(b.notes.some((n) => n.includes("estimado: comisión/red no publicada"))).toBe(true);
    expect(b.notes.some((n) => n.includes("1 USD ≈ 1 USDT"))).toBe(true);
    expect(b.asOf).toBe("2026-11-27T19:00:00-05:00");

    const missing = routeBelo(10000, { refRateCopPerUsd: 3498.46 });
    expect(missing.unavailable).toBe(true);
    expect(missing.eligibleForRecommendation).toBe(false);
    expect(missing.costBeforeIsdUsd).toBeNull();
    expect(missing.providerReceives).toBeNull();

    const inverted = routeBelo(10000, { bidUsdtColt: 3700, refRateCopPerUsd: 3600 });
    expect(inverted.unavailable).toBe(true);
    expect(inverted.eligibleForRecommendation).toBe(false);
    expect(inverted.costBeforeIsdUsd).toBeNull();
    expect(inverted.unavailableReason).toContain("inconsistencia");
  });

  it("compares routes sorted by costBeforeIsdUsd and sets totalUsd null when ISD is null", () => {
    const withIsd = compareRoutes(10000, 350, {
      belo: {
        bidUsdtColt: 3441.24,
        refRateCopPerUsd: 3498.46,
        asOf: "2026-11-27T19:00:00-05:00",
      },
    });

    expect(withIsd.map((r) => r.id)).toEqual(["wire", "fintech", "belo"]);
    expect(withIsd[0].eligibleForRecommendation).toBe(true);
    expect(withIsd[1].eligibleForRecommendation).toBe(false);
    expect(withIsd[2].eligibleForRecommendation).toBe(false);
    expect(withIsd[0].totalUsd).toBe(447.96);
    expect(withIsd[1].totalUsd).toBe(456);
    expect(Math.abs((withIsd[2].totalUsd ?? 0) - 513.56)).toBeLessThanOrEqual(0.01);

    const withoutIsd = compareRoutes(10000, null, {
      belo: {
        bidUsdtColt: 3441.24,
        refRateCopPerUsd: 3498.46,
        asOf: "2026-11-27T19:00:00-05:00",
      },
    });

    expect(withoutIsd).toHaveLength(3);
    for (const r of withoutIsd) {
      expect(r.totalUsd).toBeNull();
      expect(r.blockedReason).toBeTruthy();
    }
  });

  it("ranks only real sourced eligible routes first (wire before fintech & belo even at $8.000)", () => {
    const at8k = compareRoutes(8000, 200, {
      belo: {
        bidUsdtColt: 3495,
        refRateCopPerUsd: 3500,
        asOf: "2026-11-27T19:00:00-05:00",
      },
    });

    // At $8.000: wire fee=97.96, fintech fee=86.00, belo fxCost≈11.43,
    // yet wire MUST remain first because fintech (simulated) and belo (referenceOnly) are not eligible.
    expect(at8k[0].id).toBe("wire");
    expect(at8k[0].eligibleForRecommendation).toBe(true);
    expect(isEligibleBusinessRoute(at8k[0])).toBe(true);

    const fintech = at8k.find((r) => r.id === "fintech")!;
    const belo = at8k.find((r) => r.id === "belo")!;
    expect(fintech.eligibleForRecommendation).toBe(false);
    expect(isEligibleBusinessRoute(fintech)).toBe(false);
    expect(belo.eligibleForRecommendation).toBe(false);
    expect(isEligibleBusinessRoute(belo)).toBe(false);
  });
});
