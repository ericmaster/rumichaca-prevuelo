import { describe, expect, it, vi } from "vitest";
import type { AiBinding } from "../src/ai/run";
import { verifyHs } from "../src/ai/verify";

describe("verifyHs", () => {
  it("devuelve compatible=true cuando la descripción coincide con capítulo/partida", async () => {
    const ai: AiBinding = {
      run: async () => ({
        response: {
          compatible: true,
          reason: "Resina de polipropileno corresponde al capítulo 39 y partida 3902.",
        },
        usage: { prompt_tokens: 50, completion_tokens: 20, total_tokens: 70 },
      }),
    };

    const res = await verifyHs(ai, "Resina PP virgen grado inyección", "3902.10.00.00");
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.compatible).toBe(true);
      expect(res.reason).toContain("3902");
      expect(res.usage).toEqual({ promptTokens: 50, completionTokens: 20, totalTokens: 70 });
    }
  });

  it("devuelve compatible=false cuando el producto no coincide con la subpartida", async () => {
    const ai: AiBinding = {
      run: async () => ({
        response: {
          compatible: false,
          reason: "Perfumería pertenece al capítulo 33, no a polímeros del capítulo 39.",
        },
      }),
    };

    const res = await verifyHs(ai, "Perfumes y lociones cosméticas", "3902100000");
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.compatible).toBe(false);
      expect(res.reason).toContain("capítulo 33");
    }
  });

  it("sanitiza reason cuando el modelo menciona tarifa, ISD o %", async () => {
    const ai: AiBinding = {
      run: async () => ({
        response: {
          compatible: false,
          reason: "Aplica tarifa ISD 5% y no está exento de arancel.",
        },
      }),
    };

    const res = await verifyHs(ai, "Perfumes cosméticos", "3902100000");
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.compatible).toBe(false);
      expect(res.reason).not.toMatch(/isd|tarifa|arancel|exent|%/i);
      expect(res.reason.length).toBeLessThanOrEqual(200);
    }
  });

  it("devuelve ok=false cuando el modelo falla o entrega JSON inválido", async () => {
    const ai: AiBinding = {
      run: async () => ({ response: "no es json" }),
    };

    const res = await verifyHs(ai, "Resina PP", "3902100000", { retries: 0 });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.reason).toBe("NOT_JSON");
    }
  });

  it("falla sin llamar al modelo cuando descripción está vacía o HS no tiene 10 dígitos", async () => {
    const run = vi.fn();
    const resEmpty = await verifyHs({ run }, "   ", "3902100000");
    const resShort = await verifyHs({ run }, "Resina PP", "390210000");

    expect(run).not.toHaveBeenCalled();
    expect(resEmpty.ok).toBe(false);
    expect(resShort.ok).toBe(false);
  });
});
