import { z } from "zod";
import { CATEGORY_KEYS } from "../types";

// Sin restricciones de longitud en el esquema: los límites se aplican al
// fusionar la respuesta (ver lib/ai/merge.ts) para no descartar respuestas válidas.
const text = (_max: number) => z.string();
const list = (_max: number, _len = 400) => z.array(z.string());

export const CategoryNarrativeSchema = z.object({
  key: z.enum(CATEGORY_KEYS),
  diagnosis: text(1200).describe("Diagnóstico de 2-4 frases basado exclusivamente en los criterios y datos aportados."),
  positives: list(5).describe("Aspectos positivos respaldados por datos o criterios cumplidos."),
  problems: list(5).describe("Problemas detectados respaldados por criterios no cumplidos."),
  recommendations: list(5).describe("Recomendaciones concretas y accionables."),
});

export const CategoriesOutputSchema = z.object({
  categories: z.array(CategoryNarrativeSchema),
});
export type CategoriesOutput = z.infer<typeof CategoriesOutputSchema>;

export const CompetitionOutputSchema = z.object({
  categories: z.array(CategoryNarrativeSchema),
  competitor_insights: z
    .array(
      z.object({
        competitor: text(160),
        strengths: list(4),
        weaknesses: list(4),
        takeaway: text(400).describe("Qué puede aprender o aprovechar la marca de este competidor."),
      }),
    ),
});
export type CompetitionOutput = z.infer<typeof CompetitionOutputSchema>;

export const ContentOutputSchema = z.object({
  pillars: z
    .array(z.object({ name: text(80), share: z.number().describe("% de publicaciones, calculado de los datos"), description: text(300) })),
  themes: list(8, 160),
  gaps: list(6),
  message_quality: text(800),
  audience_fit: text(800),
  opportunities: list(6),
  recommendations: list(6),
});
export type ContentOutput = z.infer<typeof ContentOutputSchema>;

export const SummaryOutputSchema = z.object({
  executive_summary: text(1600).describe("Resumen ejecutivo para el cliente, 4-6 frases."),
  conclusions: text(1200),
  key_problems: list(6),
  opportunities: list(6),
});
export type SummaryOutput = z.infer<typeof SummaryOutputSchema>;

export const PlanOutputSchema = z.object({
  objectives: list(5, 300),
  kpis: z.array(z.object({ name: text(120), target: text(160), source: text(120) })),
  content_types: z.array(z.object({ format: text(80), frequency: text(80), purpose: text(200) })),
  weekly_focus: z.array(z.object({ week: z.number().int(), focus: text(200) })),
  items: z
    .array(
      z.object({
        title: text(140),
        description: text(500),
        priority: z.enum(["alta", "media", "baja"]),
        week: z.number().int().describe("Semana 1 a 4"),
        category: z.enum([...CATEGORY_KEYS, "contenido", "medicion"]),
        expected_result: text(300),
      }),
    ),
});
export type PlanOutput = z.infer<typeof PlanOutputSchema>;

export const AI_TASKS = ["brand", "performance", "competition", "content", "summary", "plan"] as const;
export type AiTask = (typeof AI_TASKS)[number];

export const AiRequestSchema = z.object({
  payload: z.record(z.string(), z.unknown()),
});
