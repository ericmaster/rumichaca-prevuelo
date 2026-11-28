import { describe, expect, it, vi } from "vitest";
import { proposeHs } from "../src/ai/propose";
import type { AiBinding } from "../src/ai/run";

describe("proposeHs", () => {
  it("(g) descarta códigos de 9 dígitos y razones que mencionan tarifa/ISD/%, normaliza 10 dígitos y limita a 3", async () => {
    const ai: AiBinding = {
      run: async () => ({
        response: {
          proposals: [
            { hs: "3902.10.00", reason: "Solo 9 dígitos (inválido)", confidence: "high" },
            { hs: "0000.10.00.00", reason: "Capítulo 00 inexistente", confidence: "high" },
            { hs: "7700.10.00.00", reason: "Capítulo 77 reservado", confidence: "high" },
            { hs: "9900.10.00.00", reason: "Capítulo 99 fuera de rango", confidence: "high" },
            { hs: "3902.10.00.00", reason: "Polipropileno en forma primaria; aplica ISD 0%", confidence: "high" },
            { hs: "3923.30.00.00", reason: "Envases plásticos para transporte", confidence: "high" },
            { hs: "3902100000", reason: "Polipropileno virgen en gránulos", confidence: "medium" },
            { hs: "3901-10-00-00", reason: "Tiene tarifa reducida del 2.5%", confidence: "low" },
            { hs: "3920.20.90.00", reason: "Láminas de polipropileno", confidence: "low" },
            { hs: "3926.90.90.90", reason: "Otras manufacturas plásticas", confidence: "low" },
          ],
        },
      }),
    };

    const res = await proposeHs(ai, "Resina PP virgen y envases plásticos");

    expect(res.ok).toBe(true);
    expect(res.status).toBe("PROPOSED");
    if (res.ok) {
      expect(res.proposals).toEqual([
        { hs: "3923300000", reason: "Envases plásticos para transporte", confidence: "high" },
        { hs: "3902100000", reason: "Polipropileno virgen en gránulos", confidence: "medium" },
        { hs: "3920209000", reason: "Láminas de polipropileno", confidence: "low" },
      ]);
    }
  });

  it("(i) devuelve proposals [] sin llamar al modelo cuando la descripción está vacía", async () => {
    const run = vi.fn();
    const res = await proposeHs({ run }, "   ");

    expect(run).not.toHaveBeenCalled();
    expect(res).toEqual({
      ok: true,
      status: "PROPOSED",
      proposals: [],
      latencyMs: 0,
      attempts: 0,
    });
  });

  it("devuelve proposals [] cuando todos los candidatos son filtrados", async () => {
    const ai: AiBinding = {
      run: async () => ({
        response: {
          proposals: [
            { hs: "12345", reason: "Código corto", confidence: "low" },
            { hs: "3902100000", reason: "Exento de ISD según lista", confidence: "high" },
          ],
        },
      }),
    };

    const res = await proposeHs(ai, "Resina PP grado extrusión");
    expect(res.ok).toBe(true);
    expect(res.status).toBe("PROPOSED");
    if (res.ok) {
      expect(res.proposals).toEqual([]);
    }
  });
});
