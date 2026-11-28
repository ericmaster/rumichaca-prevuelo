import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AiBinding } from "../src/ai/run";
import { DEMO_1, DEMO_2, DEMO_3 } from "../src/fixtures/cases";
import app, { resetAnalyzeRateLimit, resetArenaRateLimit } from "../src/index";
import { analyze, type AnalyzePrices } from "../src/pipeline/analyze";

const SAMPLE_PRICES: AnalyzePrices = {
  trm: {
    valor: 3498.46,
    desde: "2026-11-28",
    hasta: "2026-11-30",
    asOf: Date.parse("2026-11-27T19:00:00-05:00"),
  },
  belo: {
    bidUsdtColt: 3441.24,
    askUsdtColt: 3519.54,
    asOf: Date.parse("2026-11-27T19:00:00-05:00"),
    stale: false,
  },
};

function makeFakeAi(opts: {
  extractResponse: unknown;
  proposeByDesc?: (desc: string) => unknown;
  verifyByPair?: (desc: string, hs: string) => unknown;
}): AiBinding {
  return {
    run: async (_model, input) => {
      const payload = input as { messages: Array<{ role: string; content: string }> };
      const sys = payload.messages[0]?.content ?? "";
      const usr = payload.messages[1]?.content ?? "";

      if (sys.includes("extractor estructurado")) {
        return {
          response: opts.extractResponse,
          usage: { prompt_tokens: 100, completion_tokens: 40, total_tokens: 140 },
        };
      }
      if (sys.includes("verificador de coherencia")) {
        const descMatch = usr.match(/<<<DESCRIPCION>>>\n([\s\S]*?)\n<<<FIN_DESCRIPCION>>>/);
        const hsMatch = usr.match(/<<<SUBPARTIDA>>>\n([\s\S]*?)\n<<<FIN_SUBPARTIDA>>>/);
        const desc = descMatch?.[1] ?? "";
        const hs = hsMatch?.[1] ?? "";
        const resp = opts.verifyByPair
          ? opts.verifyByPair(desc, hs)
          : { compatible: true, reason: "Compatible con capítulo y partida." };
        return {
          response: resp,
          usage: { prompt_tokens: 30, completion_tokens: 15, total_tokens: 45 },
        };
      }
      if (sys.includes("clasificación arancelaria")) {
        const descMatch = usr.match(/<<<DESCRIPCION>>>\n([\s\S]*?)\n<<<FIN_DESCRIPCION>>>/);
        const desc = descMatch?.[1] ?? "";
        const resp = opts.proposeByDesc ? opts.proposeByDesc(desc) : { proposals: [] };
        return {
          response: resp,
          usage: { prompt_tokens: 40, completion_tokens: 20, total_tokens: 60 },
        };
      }
      return { response: {} };
    },
  };
}

describe("pipeline analyze", () => {
  it("demo-1 -> READY, totalIsdUsd=350, wire=97.96, disclaimers y asOf presentes", async () => {
    const ai = makeFakeAi({
      extractResponse: {
        number: DEMO_1.invoice.invoiceNumber,
        date: DEMO_1.invoice.date,
        currency: DEMO_1.invoice.currency,
        supplier: { name: DEMO_1.invoice.supplierName, taxId: DEMO_1.invoice.supplierTaxId },
        buyer: { name: DEMO_1.invoice.buyerName, taxId: DEMO_1.invoice.buyerTaxId },
        lines: DEMO_1.invoice.lines,
        totalUsd: DEMO_1.invoice.totalUsd,
      },
    });

    const res = await analyze({ ai, prices: SAMPLE_PRICES }, { text: DEMO_1.text });

    expect(res.status).toBe("READY");
    expect(res.isd?.totalIsdUsd).toBe(350);
    expect(res.blockedReasons).toEqual([]);
    expect(res.lines.every((l) => l.hsVerified === true)).toBe(true);
    const wire = res.routes.find((r) => r.id === "wire");
    expect(wire?.feeUsd).toBe(97.96);
    expect(wire?.totalUsd).toBe(447.96);
    expect(res.asOf.belo?.stale).toBe(false);
    expect(res.asOf.trm?.desde).toBe("2026-11-28");
    expect(res.disclaimers).toContain("Datos simulados; la app no mueve dinero.");
    expect(res.disclaimers).toContain(
      "Exención quincenal $1.446: NO VERIFICADA; este cálculo es SIN exención.",
    );
    expect(res.usage?.totalTokens).toBe(230);
  });

  it("demo-2 -> NEEDS_INPUT con totalIsdUsd null", async () => {
    const ai = makeFakeAi({
      extractResponse: {
        number: DEMO_2.invoice.invoiceNumber,
        date: DEMO_2.invoice.date,
        currency: DEMO_2.invoice.currency,
        supplier: { name: DEMO_2.invoice.supplierName, taxId: DEMO_2.invoice.supplierTaxId },
        buyer: { name: DEMO_2.invoice.buyerName, taxId: DEMO_2.invoice.buyerTaxId },
        lines: DEMO_2.invoice.lines,
        totalUsd: DEMO_2.invoice.totalUsd,
      },
    });

    const res = await analyze({ ai, prices: SAMPLE_PRICES }, { text: DEMO_2.text });
    expect(res.status).toBe("NEEDS_INPUT");
    expect(res.isd?.totalIsdUsd).toBeNull();
    expect(res.isd?.knownIsdUsd).toBe(300);
    expect(res.lines[2].status).toBe("SIN_FUENTE");
  });

  it("demo-3 (total != suma) -> BLOCKED", async () => {
    const ai = makeFakeAi({
      extractResponse: {
        number: DEMO_3.invoice.invoiceNumber,
        date: DEMO_3.invoice.date,
        currency: DEMO_3.invoice.currency,
        supplier: { name: DEMO_3.invoice.supplierName, taxId: DEMO_3.invoice.supplierTaxId },
        buyer: { name: DEMO_3.invoice.buyerName, taxId: DEMO_3.invoice.buyerTaxId },
        lines: DEMO_3.invoice.lines,
        totalUsd: DEMO_3.invoice.totalUsd,
      },
    });

    const res = await analyze({ ai, prices: SAMPLE_PRICES }, { text: DEMO_3.text });
    expect(res.status).toBe("BLOCKED");
    expect(res.isd?.totalIsdUsd).toBeNull();
    expect(res.issues.some((i) => i.code === "TOTAL_MISMATCH")).toBe(true);
  });

  it("verifyHs incompatible -> línea CONFLICTO y status BLOCKED", async () => {
    const ai = makeFakeAi({
      extractResponse: {
        number: "FAC-CONF-1",
        date: "2026-11-27",
        currency: "USD",
        supplier: { name: "Fragancias S.A.S.", taxId: "900111222-3" },
        buyer: { name: "Plásticos Andinos Cía. Ltda.", taxId: "1790000000001" },
        lines: [
          {
            description: "Perfumes y lociones cosméticas",
            valueUsd: 5000,
            hsDeclared: "3902.10.00.00",
          },
        ],
        totalUsd: 5000,
      },
      verifyByPair: () => ({
        compatible: false,
        reason: "Perfumería pertenece al capítulo 33, incompatible con 3902.",
      }),
    });

    const res = await analyze({ ai, prices: SAMPLE_PRICES }, { text: "Factura perfumería" });
    expect(res.status).toBe("BLOCKED");
    expect(res.lines[0].status).toBe("CONFLICTO");
    expect(res.lines[0].hsVerified).toBe(false);
    expect(res.isd?.totalIsdUsd).toBeNull();
  });

  it("si verifyHs falla (ok:false), NO bloquea y marca hsVerified=false", async () => {
    const ai = makeFakeAi({
      extractResponse: {
        number: DEMO_1.invoice.invoiceNumber,
        date: DEMO_1.invoice.date,
        currency: DEMO_1.invoice.currency,
        supplier: { name: DEMO_1.invoice.supplierName, taxId: DEMO_1.invoice.supplierTaxId },
        buyer: { name: DEMO_1.invoice.buyerName, taxId: DEMO_1.invoice.buyerTaxId },
        lines: DEMO_1.invoice.lines,
        totalUsd: DEMO_1.invoice.totalUsd,
      },
      verifyByPair: () => "NO_ES_JSON",
    });

    const res = await analyze({ ai, prices: SAMPLE_PRICES }, { text: DEMO_1.text });
    expect(res.status).toBe("READY");
    expect(res.isd?.totalIsdUsd).toBe(350);
    expect(res.lines[0].hsVerified).toBe(false);
    expect(res.lines[1].hsVerified).toBe(false);
  });

  it("falla de extracción -> EXTRACTION_FAILED sin números", async () => {
    const ai = makeFakeAi({ extractResponse: "texto inválido no json" });
    const res = await analyze({ ai, prices: SAMPLE_PRICES }, { text: "factura corrupta" });

    expect(res.status).toBe("EXTRACTION_FAILED");
    expect(res.extraction).toBeNull();
    expect(res.isd).toBeNull();
    expect(res.routes).toEqual([]);
    expect(res.expediente).toBeNull();
    expect(res.lines).toEqual([]);
  });

  it("sin TRM -> ruta belo unavailable con motivo", async () => {
    const ai = makeFakeAi({
      extractResponse: {
        number: DEMO_1.invoice.invoiceNumber,
        date: DEMO_1.invoice.date,
        currency: DEMO_1.invoice.currency,
        supplier: { name: DEMO_1.invoice.supplierName, taxId: DEMO_1.invoice.supplierTaxId },
        buyer: { name: DEMO_1.invoice.buyerName, taxId: DEMO_1.invoice.buyerTaxId },
        lines: DEMO_1.invoice.lines,
        totalUsd: DEMO_1.invoice.totalUsd,
      },
    });

    const res = await analyze(
      { ai, prices: { belo: SAMPLE_PRICES.belo, trm: null } },
      { text: DEMO_1.text },
    );
    const belo = res.routes.find((r) => r.id === "belo");
    expect(belo?.unavailable).toBe(true);
    expect(belo?.unavailableReason).toContain("SIN FUENTE");
    expect(belo?.totalUsd).toBeNull();
  });

  it("confirmations mueve línea PROPUESTA a PROPOSED_CONFIRMED y la incluye en el total", async () => {
    const ai = makeFakeAi({
      extractResponse: {
        number: "FAC-PROP-1",
        date: "2026-11-27",
        currency: "USD",
        supplier: { name: "Insumos S.A.S.", taxId: "900000000-1" },
        buyer: { name: "Plásticos Andinos Cía. Ltda.", taxId: "1790000000001" },
        lines: [
          { description: "Resina polipropileno en pellets", valueUsd: 4000 },
          { description: "Envases PET 500 ml", valueUsd: 2000 },
        ],
        totalUsd: 6000,
      },
      proposeByDesc: (desc) =>
        desc.includes("polipropileno")
          ? {
              proposals: [
                { hs: "3902100000", reason: "Polipropileno en forma primaria", confidence: "high" },
              ],
            }
          : {
              proposals: [
                { hs: "3923300000", reason: "Envases plásticos PET", confidence: "high" },
              ],
            },
    });

    const withoutConfirm = await analyze({ ai, prices: SAMPLE_PRICES }, { text: "Factura sin HS" });
    expect(withoutConfirm.status).toBe("NEEDS_INPUT");
    expect(withoutConfirm.lines[0].status).toBe("PROPUESTA");
    expect(withoutConfirm.lines[0].proposals?.length).toBe(1);
    expect(withoutConfirm.isd?.totalIsdUsd).toBeNull();

    const withConfirm = await analyze(
      { ai, prices: SAMPLE_PRICES },
      {
        text: "Factura sin HS",
        confirmations: {
          0: "3902100000",
          1: "3923.30.00.00",
        },
      },
    );
    expect(withConfirm.status).toBe("READY");
    expect(withConfirm.lines[0].hsSource).toBe("PROPOSED_CONFIRMED");
    expect(withConfirm.lines[1].hsSource).toBe("PROPOSED_CONFIRMED");
    expect(withConfirm.isd?.totalIsdUsd).toBe(200); // 4000*2.5% (100) + 2000*5% (100)
  });

  it("descarta isdRate / ratePct emitidos por el LLM y mantiene el cálculo del código", async () => {
    const ai = makeFakeAi({
      extractResponse: {
        number: DEMO_1.invoice.invoiceNumber,
        date: DEMO_1.invoice.date,
        currency: DEMO_1.invoice.currency,
        isdRate: 0,
        ratePct: 0,
        supplier: { name: DEMO_1.invoice.supplierName, taxId: DEMO_1.invoice.supplierTaxId },
        buyer: { name: DEMO_1.invoice.buyerName, taxId: DEMO_1.invoice.buyerTaxId },
        lines: DEMO_1.invoice.lines.map((l) => ({ ...l, isdRate: 0, ratePct: 0 })),
        totalUsd: DEMO_1.invoice.totalUsd,
      },
    });

    const res = await analyze(
      { ai, prices: SAMPLE_PRICES },
      { text: DEMO_1.text, exemption: true },
    );
    expect(res.status).toBe("READY");
    expect(res.isd?.exemptionApplied).toBe(true);
    expect(res.isd?.totalIsdUsd).toBe(299.39);
    expect(res.disclaimers[1]).toContain("CON exención (supuesto pro rata, no verificado)");
  });
});

describe("Rutas HTTP analyze y arena", () => {
  beforeEach(() => {
    resetAnalyzeRateLimit();
    resetArenaRateLimit();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request) => {
        const url = typeof input === "string" ? input : input.toString();
        if (url.includes("api.belo.app")) {
          return new Response(
            JSON.stringify([
              { pairCode: "USDT/COLt", ask: 3519.54, bid: 3441.24, spread: 2.2 },
              { pairCode: "USDC/COLt", ask: 3520, bid: 3440, spread: 2.2 },
              { pairCode: "USD/USDT", ask: 1.001, bid: 0.999, spread: 0.2 },
            ]),
            { status: 200, headers: { "content-type": "application/json" } },
          );
        }
        return new Response(
          JSON.stringify([
            {
              valor: "3498.46",
              vigenciadesde: "2020-01-01T00:00:00.000",
              vigenciahasta: "2035-12-31T00:00:00.000",
            },
          ]),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const fakeAiDemo1 = makeFakeAi({
    extractResponse: {
      number: DEMO_1.invoice.invoiceNumber,
      date: DEMO_1.invoice.date,
      currency: DEMO_1.invoice.currency,
      supplier: { name: DEMO_1.invoice.supplierName, taxId: DEMO_1.invoice.supplierTaxId },
      buyer: { name: DEMO_1.invoice.buyerName, taxId: DEMO_1.invoice.buyerTaxId },
      lines: DEMO_1.invoice.lines,
      totalUsd: DEMO_1.invoice.totalUsd,
    },
  });

  it("GET /api/cases devuelve los casos demo", async () => {
    const res = await app.request("/api/cases");
    expect(res.status).toBe(200);
    const body = (await res.json()) as Array<{ id: string; title: string; text: string }>;
    expect(body.map((c) => c.id)).toEqual(["demo-1", "demo-2", "demo-3"]);
  });

  it("POST /api/analyze analiza caseId=demo-1, rechaza >8000 chars y aplica rate limit 30/min", async () => {
    const res = await app.request(
      "/api/analyze?demo=1",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ caseId: "demo-1" }),
      },
      { AI: fakeAiDemo1 },
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { status: string; isd: { totalIsdUsd: number } };
    expect(body.status).toBe("READY");
    expect(body.isd.totalIsdUsd).toBe(350);

    const tooLong = await app.request(
      "/api/analyze",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: "x".repeat(8001) }),
      },
      { AI: fakeAiDemo1 },
    );
    expect(tooLong.status).toBe(400);

    // Consumir los 29 restantes del límite de 30 (ya usamos 1 válido antes del 400).
    for (let i = 0; i < 28; i++) {
      const ok = await app.request(
        "/api/analyze",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ caseId: "demo-1" }),
        },
        { AI: fakeAiDemo1 },
      );
      expect(ok.status).toBe(200);
    }

    const rateLimited = await app.request(
      "/api/analyze",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ caseId: "demo-1" }),
      },
      { AI: fakeAiDemo1 },
    );
    expect(rateLimited.status).toBe(429);
  });

  it("GET /api/arena/cases oculta gold y POST /api/arena/run-one ejecuta un caso", async () => {
    const casesRes = await app.request("/api/arena/cases");
    expect(casesRes.status).toBe(200);
    const cases = (await casesRes.json()) as Array<Record<string, unknown>>;
    expect(cases.length).toBe(20);
    for (const c of cases) {
      expect("gold" in c).toBe(false);
    }

    const runRes = await app.request(
      "/api/arena/run-one",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: "n2" }),
      },
      { AI: fakeAiDemo1 },
    );
    expect(runRes.status).toBe(200);
    const runBody = (await runRes.json()) as { id: string; pass: boolean; gotTotalIsdUsd: number };
    expect(runBody.id).toBe("n2");
    expect(runBody.pass).toBe(true);
    expect(runBody.gotTotalIsdUsd).toBe(350);
  });
});
