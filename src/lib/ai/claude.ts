import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { BASE_SYSTEM, TASK_PROMPTS } from "./prompts";
import {
  CategoriesOutputSchema,
  CompetitionOutputSchema,
  ContentOutputSchema,
  PlanOutputSchema,
  SummaryOutputSchema,
  type AiTask,
} from "./schemas";

export const AI_MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";

export function isAiConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

const SCHEMAS: Record<AiTask, z.ZodType> = {
  brand: CategoriesOutputSchema,
  performance: CategoriesOutputSchema,
  competition: CompetitionOutputSchema,
  content: ContentOutputSchema,
  summary: SummaryOutputSchema,
  plan: PlanOutputSchema,
};

export class AiError extends Error {
  constructor(
    message: string,
    public code: "not_configured" | "incomplete" | "refusal" | "invalid" | "rate_limit" | "api" | "too_large",
    public status = 502,
  ) {
    super(message);
  }
}

const MAX_INPUT_CHARS = 120_000;

let client: Anthropic | null = null;
function getClient() {
  if (!client) client = new Anthropic({ maxRetries: 2, timeout: 110_000 });
  return client;
}

/** Ejecuta un análisis concreto y devuelve la salida validada con su esquema Zod. */
export async function runAiTask(task: AiTask, payload: unknown): Promise<{ output: unknown; model: string; usage: { input: number; output: number } }> {
  if (!isAiConfigured()) throw new AiError("La IA no está configurada (falta ANTHROPIC_API_KEY).", "not_configured", 503);
  const cfg = TASK_PROMPTS[task];
  const input = JSON.stringify(payload);
  if (input.length > MAX_INPUT_CHARS) {
    throw new AiError("Los datos de la auditoría superan el tamaño máximo admitido para el análisis.", "too_large", 413);
  }

  try {
    const response = await getClient().beta.messages.parse({
      model: AI_MODEL,
      max_tokens: cfg.maxTokens,
      system: BASE_SYSTEM,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: betaZodOutputFormat(SCHEMAS[task]) },
      messages: [
        {
          role: "user",
          content: `${cfg.instructions}\n\nDatos de la auditoría (JSON):\n<datos>\n${input}\n</datos>`,
        },
      ],
    });

    if (response.stop_reason === "refusal") {
      throw new AiError("El modelo no ha podido completar este análisis.", "refusal");
    }
    if (response.stop_reason === "max_tokens") {
      throw new AiError("La respuesta de la IA quedó incompleta (límite de tokens).", "incomplete");
    }
    if (!response.parsed_output) {
      throw new AiError("La respuesta de la IA no cumple el formato esperado.", "invalid");
    }
    return {
      output: response.parsed_output,
      model: response.model,
      usage: { input: response.usage.input_tokens, output: response.usage.output_tokens },
    };
  } catch (err) {
    if (err instanceof AiError) throw err;
    if (err instanceof Anthropic.RateLimitError) throw new AiError("Límite de uso de la API alcanzado. Inténtalo en unos minutos.", "rate_limit", 429);
    if (err instanceof Anthropic.AuthenticationError) throw new AiError("La API key de Anthropic no es válida.", "not_configured", 503);
    if (err instanceof Anthropic.APIError) throw new AiError(`Error de la API de Anthropic (${err.status ?? "red"}).`, "api", 502);
    if (err instanceof Error && /parse|json|zod/i.test(err.message)) throw new AiError("La respuesta de la IA no es un JSON válido.", "invalid");
    throw err;
  }
}
