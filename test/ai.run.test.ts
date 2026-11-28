import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { DEFAULT_AI_MODEL, runJson, type AiBinding } from "../src/ai/run";

const SimpleSchema = z
  .object({
    item: z.string(),
    value: z.number(),
  })
  .strip();

const SIMPLE_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: ["item", "value"],
  properties: {
    item: { type: "string" },
    value: { type: "number" },
  },
};

describe("runJson", () => {
  it("(a) parsea respuesta válida string JSON en `response` y captura usage", async () => {
    const run = vi.fn(async () => ({
      response: '{"item":"resina","value":6000}',
      usage: { prompt_tokens: 120, completion_tokens: 35, total_tokens: 155 },
    }));
    const ai: AiBinding = { run };

    const res = await runJson(ai, {
      model: DEFAULT_AI_MODEL,
      system: "sys",
      user: "usr",
      schema: SimpleSchema,
      jsonSchema: SIMPLE_JSON_SCHEMA,
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data).toEqual({ item: "resina", value: 6000 });
      expect(res.attempts).toBe(1);
      expect(res.usage).toEqual({ promptTokens: 120, completionTokens: 35, totalTokens: 155 });
      expect(res.latencyMs).toBeGreaterThanOrEqual(0);
    }
    expect(run).toHaveBeenCalledWith(
      DEFAULT_AI_MODEL,
      expect.objectContaining({
        temperature: 0,
        max_tokens: 1500,
        response_format: { type: "json_schema", json_schema: SIMPLE_JSON_SCHEMA },
      }),
    );
  });

  it("(b) acepta objeto ya parseado en `response`", async () => {
    const ai: AiBinding = {
      run: async () => ({
        response: { item: "envases", value: 4000, extraIgnored: true },
      }),
    };

    const res = await runJson(ai, {
      model: DEFAULT_AI_MODEL,
      system: "sys",
      user: "usr",
      schema: SimpleSchema,
      jsonSchema: SIMPLE_JSON_SCHEMA,
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data).toEqual({ item: "envases", value: 4000 });
      expect(res.attempts).toBe(1);
    }
  });

  it("(c) soporta formato OpenAI choices[0].message.content con fences ```json y texto extra", async () => {
    const ai: AiBinding = {
      run: async () => ({
        choices: [
          {
            message: {
              content:
                'Aquí tienes el resultado solicitado:\n```json\n{"item": "resina PP", "value": 6000}\n```\nFin de la respuesta.',
            },
          },
        ],
      }),
    };

    const res = await runJson(ai, {
      model: "@cf/openai/gpt-oss-20b",
      system: "sys",
      user: "usr",
      schema: SimpleSchema,
      jsonSchema: SIMPLE_JSON_SCHEMA,
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data).toEqual({ item: "resina PP", value: 6000 });
      expect(res.attempts).toBe(1);
    }
  });

  it("(d) reintenta tras JSON inválido y tiene éxito en el segundo intento", async () => {
    const run = vi
      .fn<AiBinding["run"]>()
      .mockResolvedValueOnce({ response: "Lo siento, no es JSON" })
      .mockResolvedValueOnce({ response: '{"item":"insumos","value":1000}' });

    const res = await runJson(
      { run },
      {
        model: DEFAULT_AI_MODEL,
        system: "sys",
        user: "usr",
        schema: SimpleSchema,
        jsonSchema: SIMPLE_JSON_SCHEMA,
      },
    );

    expect(run).toHaveBeenCalledTimes(2);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.attempts).toBe(2);
      expect(res.data).toEqual({ item: "insumos", value: 1000 });
    }
  });

  it("(e1) falla cerrado con NOT_JSON tras dos fallos sin JSON", async () => {
    const run = vi.fn<AiBinding["run"]>().mockResolvedValue({ response: "texto sin llaves" });

    const res = await runJson(
      { run },
      {
        model: DEFAULT_AI_MODEL,
        system: "sys",
        user: "usr",
        schema: SimpleSchema,
        jsonSchema: SIMPLE_JSON_SCHEMA,
      },
    );

    expect(run).toHaveBeenCalledTimes(2);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.reason).toBe("NOT_JSON");
      expect(res.attempts).toBe(2);
    }
  });

  it("(e2) falla cerrado con SCHEMA tras dos respuestas fuera de esquema", async () => {
    const run = vi.fn<AiBinding["run"]>().mockResolvedValue({ response: '{"item":"resina","value":"no-num"}' });

    const res = await runJson(
      { run },
      {
        model: DEFAULT_AI_MODEL,
        system: "sys",
        user: "usr",
        schema: SimpleSchema,
        jsonSchema: SIMPLE_JSON_SCHEMA,
      },
    );

    expect(run).toHaveBeenCalledTimes(2);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.reason).toBe("SCHEMA");
      expect(res.attempts).toBe(2);
    }
  });

  it("(h) devuelve AI_ERROR cuando excede timeoutMs", async () => {
    const run = vi.fn<AiBinding["run"]>().mockImplementation(() => new Promise(() => {}));

    const res = await runJson(
      { run },
      {
        model: DEFAULT_AI_MODEL,
        system: "sys",
        user: "usr",
        schema: SimpleSchema,
        jsonSchema: SIMPLE_JSON_SCHEMA,
        timeoutMs: 25,
      },
    );

    expect(run).toHaveBeenCalledTimes(1);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.reason).toBe("AI_ERROR");
      expect(res.detail.toLowerCase()).toContain("timeout");
    }
  });
});
