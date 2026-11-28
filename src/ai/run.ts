import type { ZodType, ZodTypeDef } from "zod";

// Spike 27-nov-2026 (3 casos, Worker desplegado): mistral-small 5,0–7,5 s y 3/3 JSON válido; llama-3.3-70b 6–15 s; gpt-oss-120b 13 s; gpt-oss-20b 24 s (2 intentos); glm-4.7-flash, qwen3.8-27b y gemma-4-26b: timeout 20 s.
export const DEFAULT_AI_MODEL = "@cf/mistralai/mistral-small-3.1-24b-instruct" as const;

export const ALLOWED_AI_MODELS = [
  "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
  "@cf/openai/gpt-oss-120b",
  "@cf/openai/gpt-oss-20b",
  "@cf/zai-org/glm-4.7-flash",
  "@cf/qwen/qwen3.8-27b",
  "@cf/google/gemma-4-26b-a4b-it",
  "@cf/mistralai/mistral-small-3.1-24b-instruct",
  "@cf/meta/llama-4-scout-17b-16e-instruct",
  "@cf/google/gemma-3-12b-it",
] as const;

export type AllowedAiModel = (typeof ALLOWED_AI_MODELS)[number];

export interface MarkdownDocument {
  name: string;
  blob: Blob;
}

export type MarkdownConversionItem =
  | { format: "markdown" | "text"; data: string; name?: string }
  | { format: "error"; error: string; name?: string };

export interface AiBinding {
  run(model: string, input: unknown): Promise<unknown>;
  toMarkdown?(
    files: MarkdownDocument[] | MarkdownDocument,
    options?: unknown,
  ): Promise<MarkdownConversionItem[] | MarkdownConversionItem>;
}

export interface AiUsage {
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
}

export type RunJsonErrorReason = "AI_ERROR" | "NOT_JSON" | "SCHEMA";

export type RunJsonResult<T> =
  | {
      ok: true;
      data: T;
      latencyMs: number;
      attempts: number;
      usage?: AiUsage;
    }
  | {
      ok: false;
      reason: RunJsonErrorReason;
      detail: string;
      latencyMs: number;
      attempts: number;
      usage?: AiUsage;
    };

export type MultimodalPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

export type UserMessageContent = string | MultimodalPart[];

export interface RunJsonOptions<T> {
  model: string;
  system: string;
  user: UserMessageContent;
  schema: ZodType<T, ZodTypeDef, unknown>;
  jsonSchema: Record<string, unknown>;
  retries?: number;
  timeoutMs?: number;
  omitResponseFormat?: boolean;
}

class TimeoutError extends Error {
  constructor(timeoutMs: number) {
    super(`Timeout tras ${timeoutMs} ms`);
    this.name = "TimeoutError";
  }
}

/** Extrae el primer objeto JSON balanceado `{...}` desde texto libre o con fences markdown. */
export function extractFirstJsonObject(text: string): unknown | undefined {
  let pos = 0;
  while (pos < text.length) {
    const start = text.indexOf("{", pos);
    if (start === -1) return undefined;

    let depth = 0;
    let inString = false;
    let escaped = false;

    for (let i = start; i < text.length; i++) {
      const ch = text[i];
      if (inString) {
        if (escaped) {
          escaped = false;
        } else if (ch === "\\") {
          escaped = true;
        } else if (ch === '"') {
          inString = false;
        }
        continue;
      }

      if (ch === '"') {
        inString = true;
      } else if (ch === "{") {
        depth++;
      } else if (ch === "}") {
        depth--;
        if (depth === 0) {
          const candidate = text.slice(start, i + 1);
          try {
            const parsed: unknown = JSON.parse(candidate);
            if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
              return parsed;
            }
          } catch {
            // El bloque no era JSON válido; intenta desde la siguiente llave de apertura.
          }
          break;
        }
      }
    }

    pos = start + 1;
  }
  return undefined;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Normaliza las variantes de respuesta de Workers AI (`response` string/objeto o formato OpenAI `choices`). */
export function extractRawPayload(result: unknown): unknown {
  if (typeof result === "string") return result;
  if (!isPlainObject(result)) return undefined;

  if ("response" in result && result.response !== undefined && result.response !== null) {
    if (typeof result.response === "string" || isPlainObject(result.response)) {
      return result.response;
    }
  }

  if (Array.isArray(result.choices) && result.choices.length > 0) {
    const first = result.choices[0];
    if (isPlainObject(first)) {
      if (isPlainObject(first.message) && first.message.content !== undefined && first.message.content !== null) {
        return first.message.content;
      }
      if (typeof first.text === "string") {
        return first.text;
      }
    }
  }

  return undefined;
}

function toFiniteNumber(val: unknown): number | undefined {
  return typeof val === "number" && Number.isFinite(val) ? val : undefined;
}

export function extractUsage(result: unknown): AiUsage | undefined {
  if (!isPlainObject(result) || !isPlainObject(result.usage)) return undefined;
  const u = result.usage;
  const promptTokens = toFiniteNumber(u.prompt_tokens) ?? toFiniteNumber(u.input_tokens);
  const completionTokens = toFiniteNumber(u.completion_tokens) ?? toFiniteNumber(u.output_tokens);
  const totalTokens = toFiniteNumber(u.total_tokens);

  if (promptTokens === undefined && completionTokens === undefined && totalTokens === undefined) {
    return undefined;
  }

  const out: AiUsage = {};
  if (promptTokens !== undefined) out.promptTokens = promptTokens;
  if (completionTokens !== undefined) out.completionTokens = completionTokens;
  if (totalTokens !== undefined) out.totalTokens = totalTokens;
  return out;
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new TimeoutError(timeoutMs)), timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

function summarizeZodError(error: { issues: Array<{ path: (string | number)[]; message: string }> }): string {
  return error.issues
    .slice(0, 3)
    .map((issue) => `${issue.path.length > 0 ? issue.path.join(".") : "root"}: ${issue.message}`)
    .join("; ");
}

/** Ejecuta Workers AI con JSON Schema, validación zod, reintento acotado y fallo cerrado. */
export async function runJson<T>(ai: AiBinding, opts: RunJsonOptions<T>): Promise<RunJsonResult<T>> {
  const retries = Math.max(0, opts.retries ?? 1);
  const timeoutMs = opts.timeoutMs ?? 20_000;
  const maxAttempts = 1 + retries;
  const startedAt = Date.now();

  let lastReason: RunJsonErrorReason = "AI_ERROR";
  let lastDetail = "Sin respuesta";
  let lastUsage: AiUsage | undefined;
  let attempts = 0;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    attempts = attempt;
    const messages: Array<{ role: string; content: UserMessageContent }> = [
      { role: "system", content: opts.system },
      { role: "user", content: opts.user },
    ];
    if (attempt > 1) {
      messages.push({
        role: "user",
        content:
          "Tu respuesta anterior no cumplió el esquema JSON requerido. Responde únicamente con un objeto JSON válido que cumpla exactamente el esquema, sin texto adicional.",
      });
    }

    let rawResult: unknown;
    try {
      rawResult = await withTimeout(
        ai.run(opts.model, {
          messages,
          ...(opts.omitResponseFormat
            ? {}
            : {
                response_format: {
                  type: "json_schema",
                  json_schema: opts.jsonSchema,
                },
              }),
          temperature: 0,
          max_tokens: 1500,
        }),
        timeoutMs,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (err instanceof TimeoutError) {
        return {
          ok: false,
          reason: "AI_ERROR",
          detail: msg,
          latencyMs: Date.now() - startedAt,
          attempts,
          ...(lastUsage ? { usage: lastUsage } : {}),
        };
      }
      lastReason = "AI_ERROR";
      lastDetail = msg;
      continue;
    }

    const usage = extractUsage(rawResult);
    if (usage) lastUsage = usage;

    const payload = extractRawPayload(rawResult);
    let parsedObj: unknown;
    if (typeof payload === "string") {
      parsedObj = extractFirstJsonObject(payload);
    } else if (isPlainObject(payload)) {
      parsedObj = payload;
    }

    if (parsedObj === undefined) {
      lastReason = "NOT_JSON";
      lastDetail = "No se encontró un objeto JSON válido en la respuesta del modelo";
      continue;
    }

    const validated = opts.schema.safeParse(parsedObj);
    if (!validated.success) {
      lastReason = "SCHEMA";
      lastDetail = summarizeZodError(validated.error);
      continue;
    }

    return {
      ok: true,
      data: validated.data,
      latencyMs: Date.now() - startedAt,
      attempts,
      ...(lastUsage ? { usage: lastUsage } : {}),
    };
  }

  return {
    ok: false,
    reason: lastReason,
    detail: lastDetail,
    latencyMs: Date.now() - startedAt,
    attempts,
    ...(lastUsage ? { usage: lastUsage } : {}),
  };
}
