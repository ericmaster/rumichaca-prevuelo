import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AiBinding } from "../src/ai/run";
import { DEMO_1 } from "../src/fixtures/cases";
import app, { resetAnalyzeRateLimit, resetExtractRateLimit } from "../src/index";

function makeFakeExtractAi(opts: {
  markdownText?: string;
  markdownError?: string;
  extractResponse?: unknown;
  verifyCompatible?: boolean;
}): AiBinding {
  return {
    toMarkdown: async (files) => {
      const list = Array.isArray(files) ? files : [files];
      if (opts.markdownError) {
        return [{ name: list[0]?.name ?? "doc.pdf", format: "error", error: opts.markdownError }];
      }
      return [
        {
          name: list[0]?.name ?? "doc.pdf",
          format: "markdown",
          data: opts.markdownText ?? DEMO_1.text,
        },
      ];
    },
    run: async (_model, input) => {
      const payload = input as { messages: Array<{ role: string; content: unknown }> };
      const sys = typeof payload.messages[0]?.content === "string" ? payload.messages[0].content : "";

      if (sys.includes("extractor estructurado")) {
        return {
          response: opts.extractResponse ?? {
            number: DEMO_1.invoice.invoiceNumber,
            date: DEMO_1.invoice.date,
            currency: DEMO_1.invoice.currency,
            supplier: { name: DEMO_1.invoice.supplierName, taxId: DEMO_1.invoice.supplierTaxId },
            buyer: { name: DEMO_1.invoice.buyerName, taxId: DEMO_1.invoice.buyerTaxId },
            lines: DEMO_1.invoice.lines,
            totalUsd: DEMO_1.invoice.totalUsd,
          },
          usage: { prompt_tokens: 120, completion_tokens: 45, total_tokens: 165 },
        };
      }

      if (sys.includes("verificador de coherencia")) {
        return {
          response: {
            compatible: opts.verifyCompatible ?? true,
            reason: "Compatible con capítulo y partida.",
          },
          usage: { prompt_tokens: 30, completion_tokens: 12, total_tokens: 42 },
        };
      }

      return { response: { proposals: [] } };
    },
  };
}

describe("POST /api/extract y POST /api/analyze estructurado", () => {
  beforeEach(() => {
    resetExtractRateLimit();
    resetAnalyzeRateLimit();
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

  it("POST /api/extract extrae PDF con toMarkdown + extractInvoice", async () => {
    const ai = makeFakeExtractAi({});
    const form = new FormData();
    form.append("file", new File([new Uint8Array([37, 80, 68, 70])], "factura.pdf", { type: "application/pdf" }));

    const res = await app.request("/api/extract", { method: "POST", body: form }, { AI: ai });
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      ok: boolean;
      method: string;
      sourceText?: string;
      invoice?: { totalUsd?: number; lines: unknown[] };
    };
    expect(body.ok).toBe(true);
    expect(body.method).toBe("pdf-text");
    expect(body.sourceText).toContain("FAC-SIM-2026-001");
    expect(body.invoice?.totalUsd).toBe(10000);
    expect(body.invoice?.lines.length).toBe(2);
  });

  it("POST /api/extract extrae imágenes JPG y PNG con visión", async () => {
    const ai = makeFakeExtractAi({});

    const jpgForm = new FormData();
    jpgForm.append("file", new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "foto.jpg", { type: "image/jpeg" }));
    const jpgRes = await app.request("/api/extract", { method: "POST", body: jpgForm }, { AI: ai });
    expect(jpgRes.status).toBe(200);
    const jpgBody = (await jpgRes.json()) as { ok: boolean; method: string; invoice?: { totalUsd?: number } };
    expect(jpgBody.ok).toBe(true);
    expect(jpgBody.method).toBe("vision");
    expect(jpgBody.invoice?.totalUsd).toBe(10000);

    const pngForm = new FormData();
    pngForm.append("file", new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], "foto.png", { type: "image/png" }));
    const pngRes = await app.request("/api/extract", { method: "POST", body: pngForm }, { AI: ai });
    expect(pngRes.status).toBe(200);
    const pngBody = (await pngRes.json()) as { ok: boolean; method: string };
    expect(pngBody.ok).toBe(true);
    expect(pngBody.method).toBe("vision");
  });

  it("POST /api/extract rechaza tipo no permitido (415) y archivo >5 MB (413)", async () => {
    const ai = makeFakeExtractAi({});

    const badTypeForm = new FormData();
    badTypeForm.append("file", new File(["hola"], "nota.txt", { type: "text/plain" }));
    const badTypeRes = await app.request("/api/extract", { method: "POST", body: badTypeForm }, { AI: ai });
    expect(badTypeRes.status).toBe(415);

    const tooBigBytes = new Uint8Array(5 * 1024 * 1024 + 10);
    const bigForm = new FormData();
    bigForm.append("file", new File([tooBigBytes], "grande.pdf", { type: "application/pdf" }));
    const bigRes = await app.request("/api/extract", { method: "POST", body: bigForm }, { AI: ai });
    expect(bigRes.status).toBe(413);
  });

  it("POST /api/extract falla cerrado con EXTRACTION_FAILED cuando el modelo devuelve JSON inválido", async () => {
    const ai = makeFakeExtractAi({ extractResponse: "no es un json valido" });
    const form = new FormData();
    form.append("file", new File([new Uint8Array([0xff, 0xd8, 0xff])], "foto.jpg", { type: "image/jpeg" }));

    const res = await app.request("/api/extract", { method: "POST", body: form }, { AI: ai });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; status: string; reason: string };
    expect(body.ok).toBe(false);
    expect(body.status).toBe("EXTRACTION_FAILED");
    expect(body.reason.length).toBeGreaterThan(5);
  });

  it("POST /api/analyze estructurado devuelve READY e ISD $350 en escenario demo (resina $6.000 2,5% + envases $4.000 5%)", async () => {
    const ai = makeFakeExtractAi({});
    const res = await app.request(
      "/api/analyze",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          invoice: {
            number: "REA-2026-0418",
            date: "2026-11-24",
            currency: "USD",
            supplier: { name: "Resinas y Envases Andinos S.A.S.", taxId: "901.482.730-6" },
            buyer: { name: "Empaques del Carchi Cía. Ltda.", taxId: "0491502843001" },
            lines: [
              { description: "Resina de polipropileno virgen", quantity: 4000, valueUsd: 6000, hsDeclared: "3902.10.00.00" },
              { description: "Envases plásticos PET 500 ml", quantity: 20000, valueUsd: 4000, hsDeclared: "3923.30.00.00" },
            ],
            totalUsd: 10000,
          },
          userEdited: false,
        }),
      },
      { AI: ai },
    );

    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      status: string;
      isd: { totalIsdUsd: number | null; exemptionApplied: boolean };
      inputHash: string;
    };
    expect(body.status).toBe("READY");
    expect(body.isd.totalIsdUsd).toBe(350);
    expect(body.isd.exemptionApplied).toBe(false);
    expect(body.inputHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("POST /api/analyze estructurado con total que no cuadra -> BLOCKED (TOTAL_MISMATCH)", async () => {
    const ai = makeFakeExtractAi({});
    const res = await app.request(
      "/api/analyze",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          invoice: {
            number: "CFN-2026-0999",
            date: "2026-11-27",
            currency: "USD",
            supplier: { name: "Comercializadora Frontera Norte S.A.S.", taxId: "901.999.104-2" },
            buyer: { name: "Importadora Sierra Centro Cía. Ltda.", taxId: "1792401822001" },
            lines: [
              { description: "Resina de polipropileno virgen", valueUsd: 6000, hsDeclared: "3902.10.00.00" },
              { description: "Envases plásticos PET 500 ml", valueUsd: 4000, hsDeclared: "3923.30.00.00" },
            ],
            totalUsd: 8500,
          },
          userEdited: true,
        }),
      },
      { AI: ai },
    );

    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      status: string;
      isd: { totalIsdUsd: number | null };
      issues: Array<{ code: string }>;
    };
    expect(body.status).toBe("BLOCKED");
    expect(body.isd.totalIsdUsd).toBeNull();
    expect(body.issues.some((i) => i.code === "TOTAL_MISMATCH")).toBe(true);
  });

  it("POST /api/analyze estructurado aplica AMOUNT_NOT_IN_TEXT si userEdited=false y lo omite si userEdited=true", async () => {
    const ai = makeFakeExtractAi({});
    const baseInvoice = {
      number: "REA-2026-0418",
      date: "2026-11-24",
      currency: "USD",
      supplier: { name: "Resinas y Envases Andinos S.A.S.", taxId: "901.482.730-6" },
      buyer: { name: "Empaques del Carchi Cía. Ltda.", taxId: "0491502843001" },
      lines: [
        { description: "Resina de polipropileno virgen", valueUsd: 7000, hsDeclared: "3902.10.00.00" },
      ],
      totalUsd: 7000,
    };

    const notEditedRes = await app.request(
      "/api/analyze",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          invoice: baseInvoice,
          sourceText: "FACTURA REA-2026-0418\n1. Resina de polipropileno virgen | HS: 3902.10.00.00 | USD 6000.00\nTOTAL: USD 6000.00",
          userEdited: false,
        }),
      },
      { AI: ai },
    );
    const notEditedBody = (await notEditedRes.json()) as {
      status: string;
      issues: Array<{ code: string }>;
    };
    expect(notEditedBody.status).toBe("BLOCKED");
    expect(notEditedBody.issues.some((i) => i.code === "AMOUNT_NOT_IN_TEXT")).toBe(true);

    const editedRes = await app.request(
      "/api/analyze",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          invoice: baseInvoice,
          sourceText: "FACTURA REA-2026-0418\n1. Resina de polipropileno virgen | HS: 3902.10.00.00 | USD 6000.00\nTOTAL: USD 6000.00",
          userEdited: true,
        }),
      },
      { AI: ai },
    );
    const editedBody = (await editedRes.json()) as { status: string; isd: { totalIsdUsd: number | null } };
    expect(editedBody.status).toBe("READY");
    expect(editedBody.isd.totalIsdUsd).toBe(175);
  });

  it("POST /api/analyze estructurado valida límites zod (>50 líneas, strings >200, montos negativos)", async () => {
    const ai = makeFakeExtractAi({});

    const res51 = await app.request(
      "/api/analyze",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          invoice: {
            currency: "USD",
            supplier: { name: "Proveedor S.A.S." },
            buyer: { name: "Comprador Cía. Ltda." },
            lines: Array.from({ length: 51 }, (_, i) => ({ description: `Item ${i}`, valueUsd: 10 })),
            totalUsd: 510,
          },
        }),
      },
      { AI: ai },
    );
    expect(res51.status).toBe(400);

    const resLongStr = await app.request(
      "/api/analyze",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          invoice: {
            currency: "USD",
            supplier: { name: "x".repeat(201) },
            buyer: { name: "Comprador Cía. Ltda." },
            lines: [{ description: "Resina", valueUsd: 100 }],
            totalUsd: 100,
          },
        }),
      },
      { AI: ai },
    );
    expect(resLongStr.status).toBe(400);

    const resNeg = await app.request(
      "/api/analyze",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          invoice: {
            currency: "USD",
            supplier: { name: "Proveedor S.A.S." },
            buyer: { name: "Comprador Cía. Ltda." },
            lines: [{ description: "Resina", valueUsd: -10 }],
            totalUsd: 100,
          },
        }),
      },
      { AI: ai },
    );
    expect(resNeg.status).toBe(400);
  });

  it("normaliza filas de tabla markdown partidas por toMarkdown y pasa analyze con userEdited=false", async () => {
    const wrappedMarkdown = [
      "FACTURA COMERCIAL REA-2026-0418",
      "Moneda: USD",
      "| 1 | Resina de polipropileno virgen grado",
      "inyección (sacos 25 kg) | 3902.10.00.00 | 4000 | USD 6000.00 |",
      "| 2 | Envases plásticos PET con tapa rosca 500",
      "ml | 3923.30.00.00 | 20000 | USD 4000.00 |",
      "TOTAL FACTURA USD 10000.00",
    ].join("\n");

    const ai = makeFakeExtractAi({
      markdownText: wrappedMarkdown,
      extractResponse: {
        number: "REA-2026-0418",
        date: "2026-11-24",
        currency: "USD",
        supplier: { name: "Resinas y Envases Andinos S.A.S.", taxId: "901.482.730-6" },
        buyer: { name: "Empaques del Carchi Cía. Ltda.", taxId: "0491502843001" },
        lines: [
          {
            description: "Resina de polipropileno virgen grado inyección (sacos 25 kg)",
            quantity: 4000,
            valueUsd: 6000,
            hsDeclared: "3902.10.00.00",
          },
          {
            description: "Envases plásticos PET con tapa rosca 500 ml",
            quantity: 20000,
            valueUsd: 4000,
            hsDeclared: "3923.30.00.00",
          },
        ],
        totalUsd: 10000,
      },
    });

    const form = new FormData();
    form.append("file", new File([new Uint8Array([37, 80, 68, 70])], "resinas.pdf", { type: "application/pdf" }));
    const extractRes = await app.request("/api/extract", { method: "POST", body: form }, { AI: ai });
    const extractBody = (await extractRes.json()) as {
      ok: boolean;
      sourceText: string;
      invoice: unknown;
    };
    expect(extractBody.ok).toBe(true);
    expect(extractBody.sourceText).toContain("| 2 | Envases plásticos PET con tapa rosca 500 ml | 3923.30.00.00 |");

    const analyzeRes = await app.request(
      "/api/analyze",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          invoice: extractBody.invoice,
          sourceText: extractBody.sourceText,
          userEdited: false,
        }),
      },
      { AI: ai },
    );
    const analyzeBody = (await analyzeRes.json()) as {
      status: string;
      isd: { totalIsdUsd: number | null };
    };
    expect(analyzeBody.status).toBe("READY");
    expect(analyzeBody.isd.totalIsdUsd).toBe(350);
  });
});
