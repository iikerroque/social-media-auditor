"use client";

import { CATEGORY_LABELS } from "../labels";
import { buildContext } from "../scoring/criteria";
import { analyzeContentRules, buildPlanRules, priorityFor, scoreAudit } from "../scoring/engine";
import type { DataStore } from "../data/store";
import type { ActionItem, AuditBundle, AuditResult, CategoryKey, ContentAnalysis, Post } from "../types";
import { addDays, todayISO, uid } from "../utils";
import type { AiTask, CategoriesOutput, CompetitionOutput, ContentOutput, PlanOutput, SummaryOutput } from "./schemas";

export type StepState = "pending" | "running" | "done" | "fallback" | "skipped";
export interface PipelineStep {
  id: "rules" | AiTask | "save";
  label: string;
  state: StepState;
  detail?: string;
}

export interface AiStatus {
  configured: boolean;
  available: boolean;
  model: string | null;
  reason: string | null;
}

export async function fetchAiStatus(): Promise<AiStatus> {
  try {
    const r = await fetch("/api/ai/status", { cache: "no-store" });
    return (await r.json()) as AiStatus;
  } catch {
    return { configured: false, available: false, model: null, reason: "No se pudo contactar con el servidor." };
  }
}

class AiCallError extends Error {}

async function callAi<T>(task: AiTask, payload: Record<string, unknown>): Promise<{ output: T; model: string }> {
  const r = await fetch(`/api/ai/${task}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ payload }),
  });
  const json = await r.json().catch(() => ({}));
  if (!r.ok) throw new AiCallError(json.error ?? `Error ${r.status}`);
  return json as { output: T; model: string };
}

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const cutList = (l: string[], n: number, len = 400) => l.filter(Boolean).slice(0, n).map((s) => cut(s, len));

/** Datos mínimos para la IA (sin imágenes ni identificadores internos). */
function slimPosts(posts: Post[]) {
  return posts.map(({ image_url: _i, id: _id, brand_id: _b, created_at: _c, ...p }) => p);
}

function brandPayload(b: AuditBundle) {
  const { id: _id, user_id: _u, content_analysis: _ca, created_at: _c, ...brand } = b.brand;
  return brand;
}

function categoryPayload(result: AuditResult, keys: CategoryKey[]) {
  return result.categories
    .filter((c) => keys.includes(c.key))
    .map((c) => ({ key: c.key, name: CATEGORY_LABELS[c.key], score: c.score, coverage: c.coverage, priority: c.priority, criteria: c.criteria }));
}

function mergeCategories(result: AuditResult, out: CategoriesOutput["categories"]) {
  out.forEach((n) => {
    const c = result.categories.find((x) => x.key === n.key);
    if (!c) return;
    c.diagnosis = cut(n.diagnosis, 1400) || c.diagnosis;
    if (n.positives.length || c.score === null) c.positives = cutList(n.positives, 5);
    if (n.problems.length) c.problems = cutList(n.problems, 5);
    if (n.recommendations.length) c.recommendations = cutList(n.recommendations, 5);
    c.narrative_source = "ai";
  });
}

/**
 * Ejecuta la auditoría completa:
 * 1. Puntuación determinista (motor de reglas).
 * 2. Análisis cualitativos con IA en llamadas separadas (si está disponible).
 * 3. Plan de acción de 30 días.
 * 4. Guardado.
 * Si una llamada de IA falla, se conserva el texto del motor de reglas y se registra un aviso.
 */
export async function runAuditPipeline(opts: {
  store: DataStore;
  bundle: AuditBundle;
  useAi: boolean;
  onStep: (steps: PipelineStep[]) => void;
}): Promise<AuditResult> {
  const { store, bundle, useAi } = opts;
  const steps: PipelineStep[] = [
    { id: "rules", label: "Cálculo de puntuaciones con criterios documentados", state: "pending" },
    { id: "brand", label: "Identidad, posicionamiento y perfiles", state: "pending" },
    { id: "performance", label: "Frecuencia, engagement y comunidad", state: "pending" },
    { id: "competition", label: "Competencia y oportunidades", state: "pending" },
    { id: "content", label: "Análisis de contenido", state: "pending" },
    { id: "summary", label: "Resumen ejecutivo y conclusiones", state: "pending" },
    { id: "plan", label: "Plan de acción de 30 días", state: "pending" },
    { id: "save", label: "Guardado de resultados", state: "pending" },
  ];
  const set = (id: PipelineStep["id"], state: StepState, detail?: string) => {
    const s = steps.find((x) => x.id === id);
    if (s) Object.assign(s, { state, detail });
    opts.onStep(steps.map((x) => ({ ...x })));
  };

  await store.setAuditStatus(bundle.audit.id, "analyzing");

  set("rules", "running");
  const result = scoreAudit(bundle);
  const stats = buildContext(bundle).stats;
  set("rules", "done", result.global_score === null ? "Datos insuficientes para la puntuación global" : `Puntuación global ${result.global_score}/100`);

  const brand = brandPayload(bundle);
  const profiles = bundle.profiles.map(({ id: _i, audit_id: _a, ...p }) => p);
  const competitors = bundle.competitors.map(({ id: _i, audit_id: _a, ...c }) => c);
  const metrics = bundle.metrics.map(({ id: _i, audit_id: _a, ...m }) => m);
  let model: string | null = null;
  let aiUsed = false;

  const tryAi = async <T,>(task: AiTask, payload: Record<string, unknown>, apply: (o: T) => void) => {
    if (!useAi) {
      set(task, "skipped", "Motor de reglas");
      return;
    }
    set(task, "running");
    try {
      const { output, model: m } = await callAi<T>(task, payload);
      apply(output);
      model = m;
      aiUsed = true;
      set(task, "done", "IA");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Error";
      result.warnings.push(`IA · ${steps.find((s) => s.id === task)?.label}: ${msg} Se muestra el texto del motor de reglas.`);
      set(task, "fallback", msg);
    }
  };

  // Análisis independientes en paralelo.
  await Promise.all([
    tryAi<CategoriesOutput>("brand", { brand, profiles, categories: categoryPayload(result, ["identidad", "optimizacion"]) }, (o) => mergeCategories(result, o.categories)),
    tryAi<CategoriesOutput>(
      "performance",
      { brand, profiles, metrics, network_stats: stats, categories: categoryPayload(result, ["frecuencia", "engagement", "comunidad"]) },
      (o) => mergeCategories(result, o.categories),
    ),
    tryAi<CompetitionOutput>(
      "competition",
      { brand, network_stats: stats, competitors, own_formats: [...new Set(bundle.posts.map((p) => p.format))], categories: categoryPayload(result, ["competencia", "oportunidades"]) },
      (o) => {
        mergeCategories(result, o.categories);
        if (o.competitor_insights.length)
          result.competitor_insights = o.competitor_insights.slice(0, 5).map((ci) => ({
            competitor: cut(ci.competitor, 160),
            strengths: cutList(ci.strengths, 4),
            weaknesses: cutList(ci.weaknesses, 4),
            takeaway: cut(ci.takeaway, 400),
          }));
      },
    ),
    bundle.posts.length
      ? tryAi<ContentOutput>("content", { brand, posts: slimPosts(bundle.posts), rules: result.content_analysis }, (o) => {
          result.content_analysis = contentFromAi(o, bundle.posts.length);
        })
      : Promise.resolve(set("content", "skipped", "Sin publicaciones registradas")),
  ]);

  // Prioridad siempre derivada de la puntuación (consistencia).
  result.categories.forEach((c) => (c.priority = priorityFor(c.score)));

  await tryAi<SummaryOutput>(
    "summary",
    {
      brand,
      global_score: result.global_score,
      provisional: result.provisional,
      data_coverage: result.data_coverage,
      categories: result.categories.map((c) => ({ key: c.key, name: CATEGORY_LABELS[c.key], score: c.score, priority: c.priority, diagnosis: c.diagnosis, problems: c.problems })),
      warnings: result.warnings,
    },
    (o) => {
      result.executive_summary = cut(o.executive_summary, 1800) || result.executive_summary;
      result.conclusions = cut(o.conclusions, 1400) || result.conclusions;
      if (o.key_problems.length) result.key_problems = cutList(o.key_problems, 6);
      if (o.opportunities.length) result.opportunities = cutList(o.opportunities, 6);
    },
  );

  const start = todayISO();
  let { plan, items } = buildPlanRules(bundle, result, start);
  await tryAi<PlanOutput>(
    "plan",
    {
      brand,
      start_date: start,
      global_score: result.global_score,
      categories: result.categories.map((c) => ({ key: c.key, score: c.score, priority: c.priority, problems: c.problems, recommendations: c.recommendations })),
      content_analysis: result.content_analysis,
    },
    (o) => {
      if (!o.items.length) throw new Error("Plan vacío");
      const planId = uid();
      plan = {
        ...plan,
        id: planId,
        objectives: cutList(o.objectives, 5, 300),
        kpis: o.kpis.slice(0, 8),
        content_types: o.content_types.slice(0, 6),
        weekly_focus: o.weekly_focus.slice(0, 4).map((w) => ({ week: Math.min(4, Math.max(1, w.week)), focus: cut(w.focus, 200) })),
        narrative_source: "ai",
      };
      items = o.items.slice(0, 20).map(
        (it, i): ActionItem => {
          const week = Math.min(4, Math.max(1, it.week));
          return {
            id: uid(),
            plan_id: planId,
            title: cut(it.title, 140),
            description: cut(it.description, 500),
            priority: it.priority,
            week,
            due_date: addDays(start, (week - 1) * 7 + 4),
            category: it.category,
            expected_result: cut(it.expected_result, 300),
            status: "pendiente",
            position: i,
          };
        },
      );
    },
  );

  if (aiUsed) {
    result.narrative_source = "ai";
    result.model = model;
  }

  set("save", "running");
  try {
    await store.saveResult(result);
    await store.savePlan(plan, items);
    await store.setAuditStatus(bundle.audit.id, "completed", result.global_score);
    if (result.content_analysis) await store.updateBrandContentAnalysis(bundle.brand.id, result.content_analysis);
    set("save", "done");
  } catch (e) {
    set("save", "fallback", e instanceof Error ? e.message : "Error al guardar");
    await store.setAuditStatus(bundle.audit.id, "failed").catch(() => undefined);
    throw e;
  }
  return result;
}

function contentFromAi(o: ContentOutput, count: number): ContentAnalysis {
  return {
    generated_at: new Date().toISOString(),
    narrative_source: "ai",
    post_count: count,
    pillars: o.pillars.slice(0, 8).map((p) => ({ name: cut(p.name, 80), share: Math.max(0, Math.min(100, p.share)), description: cut(p.description, 300) })),
    themes: cutList(o.themes, 8, 160),
    gaps: cutList(o.gaps, 6),
    message_quality: cut(o.message_quality, 900),
    audience_fit: cut(o.audience_fit, 900),
    opportunities: cutList(o.opportunities, 6),
    recommendations: cutList(o.recommendations, 6),
  };
}

/** Análisis de contenido aislado (sección Contenido). */
export async function analyzeContent(opts: { posts: Post[]; brand: AuditBundle["brand"]; useAi: boolean }): Promise<{ analysis: ContentAnalysis; warning?: string }> {
  const rules = analyzeContentRules(opts.posts, opts.brand.audience);
  if (!opts.useAi) return { analysis: rules };
  try {
    const { id: _id, user_id: _u, content_analysis: _ca, created_at: _c, ...brand } = opts.brand;
    const { output } = await callAi<ContentOutput>("content", { brand, posts: slimPosts(opts.posts), rules });
    return { analysis: contentFromAi(output, opts.posts.length) };
  } catch (e) {
    return { analysis: rules, warning: e instanceof Error ? e.message : "Error de IA" };
  }
}
