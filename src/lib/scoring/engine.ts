import { CATEGORY_LABELS, FORMAT_LABELS, NETWORK_LABELS, POST_CATEGORY_LABELS, scoreLevel } from "../labels";
import {
  CATEGORY_KEYS,
  POST_CATEGORIES,
  POST_FORMATS,
  type ActionItem,
  type ActionPlan,
  type AuditBundle,
  type AuditResult,
  type CategoryKey,
  type CategoryResult,
  type ContentAnalysis,
  type CriterionResult,
  type Post,
  type Priority,
} from "../types";
import { addDays, fmtNumber, plural, round, uid } from "../utils";
import { CATEGORY_WEIGHTS, MIN_CATEGORY_COVERAGE, MIN_GLOBAL_COVERAGE, MIN_POSTS_FOR_CONTENT } from "./benchmarks";
import { buildContext, CRITERIA, criteriaFor, type CriterionDef, type EvalContext } from "./criteria";
import { hasCTA, postInteractions, shareBy, topKeywords } from "./stats";

export function priorityFor(score: number | null): Priority {
  if (score === null) return "media";
  if (score < 50) return "alta";
  if (score < 75) return "media";
  return "baja";
}

interface ScoredCriterion {
  def: CriterionDef;
  result: CriterionResult;
}

function evaluateCategory(key: CategoryKey, ctx: EvalContext): { category: CategoryResult; scored: ScoredCriterion[] } {
  const defs = criteriaFor(key);
  const scored: ScoredCriterion[] = defs.map((def) => {
    const e = def.evaluate(ctx);
    return {
      def,
      result: { id: def.id, label: def.label, max: def.max, points: e.evaluable ? e.points : 0, evaluable: e.evaluable, evidence: e.evidence },
    };
  });
  const totalMax = defs.reduce((a, d) => a + d.max, 0);
  const evalMax = scored.filter((s) => s.result.evaluable).reduce((a, s) => a + s.def.max, 0);
  const points = scored.filter((s) => s.result.evaluable).reduce((a, s) => a + s.result.points, 0);
  const coverage = totalMax ? round((evalMax / totalMax) * 100) : 0;
  const score = coverage >= MIN_CATEGORY_COVERAGE && evalMax > 0 ? Math.round((points / evalMax) * 100) : null;

  const positives = scored.filter((s) => s.result.evaluable && s.result.points / s.def.max >= 0.7).map((s) => `${s.def.positive} ${s.result.evidence}`);
  const problems = scored.filter((s) => s.result.evaluable && s.result.points / s.def.max < 0.5).map((s) => `${s.def.problem} ${s.result.evidence}`);
  const missing = scored.filter((s) => !s.result.evaluable);
  const recommendations = scored
    .filter((s) => s.result.evaluable && s.result.points / s.def.max < 0.7)
    .sort((a, b) => a.result.points / a.def.max - b.result.points / b.def.max)
    .map((s) => `${s.def.action.title}: ${s.def.action.description}`);
  missing.forEach((m) => recommendations.push(`Aportar datos para evaluar «${m.def.label}» (${m.def.requires}).`));

  const level = scoreLevel(score);
  const diagnosis =
    score === null
      ? `No hay datos suficientes para puntuar ${CATEGORY_LABELS[key].toLowerCase()}: solo se puede evaluar el ${coverage} % de los criterios. ${missing.map((m) => m.result.evidence).join(" ")}`
      : `${CATEGORY_LABELS[key]} obtiene ${score}/100 (${level.label.toLowerCase()}), con el ${coverage} % de los criterios evaluables. ${
          problems.length ? `El punto más débil es «${scored.filter((s) => s.result.evaluable).sort((a, b) => a.result.points / a.def.max - b.result.points / b.def.max)[0].def.label.toLowerCase()}».` : "No se detectan carencias relevantes en los criterios evaluados."
        }`;

  return {
    scored,
    category: {
      key,
      score,
      coverage,
      criteria: scored.map((s) => s.result),
      priority: priorityFor(score),
      diagnosis,
      positives,
      problems,
      recommendations: recommendations.slice(0, 6),
      narrative_source: "rules",
    },
  };
}

export function computeGlobal(categories: CategoryResult[]) {
  const scored = categories.filter((c) => c.score !== null);
  const weightSum = scored.reduce((a, c) => a + CATEGORY_WEIGHTS[c.key], 0);
  const global = weightSum ? Math.round(scored.reduce((a, c) => a + (c.score as number) * CATEGORY_WEIGHTS[c.key], 0) / weightSum) : null;
  // Cobertura global = suma de pesos × cobertura de cada categoría.
  const coverage = round(categories.reduce((a, c) => a + CATEGORY_WEIGHTS[c.key] * (c.score === null ? 0 : c.coverage / 100), 0));
  return { global, coverage, provisional: coverage < MIN_GLOBAL_COVERAGE };
}

/** Análisis de contenido determinista (sin IA). */
export function analyzeContentRules(posts: Post[], audience: string): ContentAnalysis {
  const cats = shareBy(posts.map((p) => p.category));
  const formats = shareBy(posts.map((p) => p.format));
  const keywords = topKeywords(posts.map((p) => p.text));
  const byFormat = POST_FORMATS.map((f) => {
    const list = posts.filter((p) => p.format === f);
    const vals = list.map(postInteractions).filter((x): x is number => x !== null);
    return { f, n: list.length, avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null };
  }).filter((x) => x.n > 0 && x.avg !== null);
  const best = [...byFormat].sort((a, b) => (b.avg as number) - (a.avg as number))[0];
  const avgLen = posts.length ? posts.reduce((a, p) => a + p.text.length, 0) / posts.length : 0;
  const cta = posts.length ? (posts.filter((p) => hasCTA(p.text)).length / posts.length) * 100 : 0;
  // Comparación léxica aproximada por raíz (primeras 5 letras).
  const stem = (w: string) => w.slice(0, 5);
  const audienceWords = new Set(audience.toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length >= 5).map(stem));
  const fit = posts.length ? (posts.filter((p) => p.text.toLowerCase().split(/[^\p{L}]+/u).some((w) => w.length >= 5 && audienceWords.has(stem(w)))).length / posts.length) * 100 : 0;

  const missingCats = (["educativo", "comunidad", "testimonios", "inspiracional"] as const).filter((c) => !cats.some((x) => x.key === c));
  const missingFormats = (["reel", "carrusel", "video"] as const).filter((f) => !formats.some((x) => x.key === f));

  const gaps = [
    ...missingCats.map((c) => `No hay contenido de tipo «${POST_CATEGORY_LABELS[c].toLowerCase()}».`),
    ...missingFormats.map((f) => `No se utiliza el formato ${FORMAT_LABELS[f].toLowerCase()}.`),
  ];
  if (posts.length < MIN_POSTS_FOR_CONTENT) gaps.unshift(`Solo hay ${posts.length} publicaciones registradas; el análisis es orientativo (mínimo recomendado: ${MIN_POSTS_FOR_CONTENT}).`);

  return {
    generated_at: new Date().toISOString(),
    narrative_source: "rules",
    post_count: posts.length,
    pillars: cats.map((c) => ({ name: POST_CATEGORY_LABELS[c.key], share: c.share, description: `${c.count} ${c.count === 1 ? "publicación" : "publicaciones"}` })),
    themes: keywords.map((k) => `${k.word} (${k.count})`),
    gaps,
    message_quality: posts.length
      ? `Longitud media de ${Math.round(avgLen)} caracteres; el ${Math.round(cta)} % de las publicaciones incluye una llamada a la acción reconocible.`
      : "Sin publicaciones registradas.",
    audience_fit: audienceWords.size
      ? `El ${Math.round(fit)} % de las publicaciones menciona términos de la descripción del público objetivo. Es un indicador léxico aproximado, no una medida de afinidad real.`
      : "No hay descripción de público objetivo para comparar.",
    opportunities: [
      ...(best ? [`El formato con más interacciones medias registradas es ${FORMAT_LABELS[best.f].toLowerCase()} (${fmtNumber(Math.round(best.avg as number))} por publicación, ${best.n} publicaciones).`] : []),
      ...missingCats.slice(0, 2).map((c) => `Incorporar contenido ${POST_CATEGORY_LABELS[c].toLowerCase()} para diversificar la parrilla.`),
    ],
    recommendations: [
      ...(cta < 40 ? ["Añadir una llamada a la acción explícita en al menos el 40 % de las publicaciones."] : []),
      ...(avgLen < 90 ? ["Desarrollar más los textos: gancho, valor y cierre con acción."] : []),
      ...(cats[0] && cats[0].share > 40 ? [`Reducir el peso del pilar «${POST_CATEGORY_LABELS[cats[0].key]}» (${cats[0].share} %).`] : []),
      ...(best ? [`Priorizar el formato ${FORMAT_LABELS[best.f].toLowerCase()} y probar variaciones de tema dentro de él.`] : []),
      ...missingFormats.slice(0, 1).map((f) => `Probar el formato ${FORMAT_LABELS[f].toLowerCase()} durante 4 semanas.`),
    ],
  };
}

/** Evalúa una auditoría completa con el motor de reglas. La IA solo enriquece los textos. */
export function scoreAudit(bundle: AuditBundle): AuditResult {
  const ctx = buildContext(bundle);
  const evaluated = CATEGORY_KEYS.map((k) => evaluateCategory(k, ctx));
  const categories = evaluated.map((e) => e.category);
  const { global, coverage, provisional } = computeGlobal(categories);

  const warnings: string[] = [];
  categories.filter((c) => c.score === null).forEach((c) => warnings.push(`${CATEGORY_LABELS[c.key]}: datos insuficientes, categoría excluida de la puntuación global.`));
  if (provisional) warnings.push(`La cobertura de datos es del ${coverage} %: la puntuación global es provisional.`);
  if (!bundle.metrics.length) warnings.push("No se han aportado métricas: engagement y comunidad no pueden evaluarse.");

  const worst = evaluated
    .flatMap((e) => e.scored)
    .filter((s) => s.result.evaluable && s.result.points / s.def.max < 0.5)
    .sort((a, b) => a.result.points / a.def.max - b.result.points / b.def.max);
  const key_problems = worst.slice(0, 6).map((s) => `${s.def.problem} ${s.result.evidence}`);
  const oppCat = categories.find((c) => c.key === "oportunidades");
  const opportunities = [
    ...(oppCat?.recommendations ?? []).slice(0, 3),
    ...worst.slice(0, 3).map((s) => `${s.def.action.title}: ${s.def.action.expected}`),
  ].slice(0, 6);

  const sorted = categories.filter((c) => c.score !== null).sort((a, b) => (b.score as number) - (a.score as number));
  const strongest = sorted[0];
  const weakest = sorted[sorted.length - 1];
  const totalFollowers = bundle.profiles.reduce((a, p) => a + (p.followers ?? 0), 0);

  const executive_summary =
    global === null
      ? `No hay datos suficientes para calcular una puntuación global de ${bundle.brand.name}. Complete perfiles, métricas y publicaciones para obtener un diagnóstico cuantitativo.`
      : `${bundle.brand.name} obtiene una puntuación global de presencia digital de ${global}/100 (${scoreLevel(global).label.toLowerCase()})${provisional ? ", con carácter provisional por la cobertura de datos" : ""}. Se ${bundle.profiles.length === 1 ? "ha" : "han"} analizado ${plural(bundle.profiles.length, "perfil", "perfiles")} (${bundle.profiles.map((p) => NETWORK_LABELS[p.network]).join(", ")}) con ${fmtNumber(totalFollowers)} seguidores declarados, ${plural(bundle.posts.length, "publicación", "publicaciones")} y ${plural(bundle.competitors.length, "competidor", "competidores")}. ${strongest ? `La categoría más sólida es ${CATEGORY_LABELS[strongest.key].toLowerCase()} (${strongest.score}/100)` : ""}${weakest && weakest !== strongest ? ` y la que requiere más atención es ${CATEGORY_LABELS[weakest.key].toLowerCase()} (${weakest.score}/100).` : "."}`;

  const conclusions =
    global === null
      ? "La auditoría no puede concluir sin más datos."
      : `La prioridad para los próximos 30 días es actuar sobre ${categories
          .filter((c) => c.priority === "alta")
          .map((c) => CATEGORY_LABELS[c.key].toLowerCase())
          .join(", ") || "las categorías de prioridad media"}. ${worst[0] ? `La acción de mayor impacto esperado es «${worst[0].def.action.title.toLowerCase()}».` : ""} Se recomienda repetir la auditoría al finalizar el plan para medir la evolución con los mismos criterios.`;

  return {
    id: uid(),
    audit_id: bundle.audit.id,
    global_score: global,
    data_coverage: coverage,
    provisional,
    categories,
    executive_summary,
    conclusions,
    key_problems,
    opportunities,
    competitor_insights: bundle.competitors.map((c) => ({
      competitor: c.name,
      strengths: c.strengths ? c.strengths.split(/\n|;/).map((s) => s.trim()).filter(Boolean) : [],
      weaknesses: c.weaknesses ? c.weaknesses.split(/\n|;/).map((s) => s.trim()).filter(Boolean) : [],
      takeaway: "",
    })),
    content_analysis: bundle.posts.length ? analyzeContentRules(bundle.posts, bundle.brand.audience) : null,
    narrative_source: "rules",
    model: null,
    warnings,
    created_at: new Date().toISOString(),
  };
}

/** Plan de acción determinista a partir de los criterios con peor resultado. */
export function buildPlanRules(bundle: AuditBundle, result: AuditResult, startDate: string): { plan: ActionPlan; items: ActionItem[] } {
  const ctx = buildContext(bundle);
  const weak = CRITERIA.map((def) => ({ def, e: def.evaluate(ctx) }))
    .filter((x) => x.e.evaluable && x.e.points / x.def.max < 0.7)
    .sort((a, b) => a.e.points / a.def.max - b.e.points / b.def.max);
  const missingData = result.categories.filter((c) => c.score === null);

  const planId = uid();
  const items: ActionItem[] = [];
  let pos = 0;
  const push = (week: number, i: Omit<ActionItem, "id" | "plan_id" | "week" | "due_date" | "status" | "position">) => {
    items.push({ ...i, id: uid(), plan_id: planId, week, due_date: addDays(startDate, (week - 1) * 7 + 4), status: "pendiente", position: pos++ });
  };

  // Semana 1: optimización rápida y medición.
  weak
    .filter((w) => w.def.category === "optimizacion" || w.def.category === "identidad")
    .slice(0, 3)
    .forEach((w) => push(1, { title: w.def.action.title, description: w.def.action.description, priority: "alta", category: w.def.category, expected_result: w.def.action.expected }));
  missingData.forEach((c) =>
    push(1, {
      title: `Recopilar datos de ${CATEGORY_LABELS[c.key].toLowerCase()}`,
      description: `Exportar las estadísticas nativas de cada red e importarlas (CSV) para poder evaluar ${CATEGORY_LABELS[c.key].toLowerCase()}.`,
      priority: "media",
      category: "medicion",
      expected_result: "Auditoría completa y medible.",
    }),
  );
  push(1, {
    title: "Configurar la medición base",
    description: "Registrar los valores actuales de seguidores, alcance, interacciones y clics para comparar al final del plan.",
    priority: "media",
    category: "medicion",
    expected_result: "Línea base para medir el impacto del plan.",
  });
  // Semanas 2-4: contenido, engagement y crecimiento.
  const rest = weak.filter((w) => w.def.category !== "optimizacion" && w.def.category !== "identidad");
  rest.slice(0, 9).forEach((w, i) => {
    const week = 2 + (i % 3);
    const cat = result.categories.find((c) => c.key === w.def.category);
    push(week, { title: w.def.action.title, description: w.def.action.description, priority: cat?.priority ?? "media", category: w.def.category, expected_result: w.def.action.expected });
  });
  push(4, {
    title: "Revisión de resultados y nueva auditoría",
    description: "Comparar los KPI con la línea base y repetir la auditoría para medir la evolución con los mismos criterios.",
    priority: "media",
    category: "medicion",
    expected_result: "Evolución documentada y siguientes prioridades.",
  });

  const ca = result.content_analysis;
  const plan: ActionPlan = {
    id: planId,
    audit_id: bundle.audit.id,
    start_date: startDate,
    objectives: [
      ...(result.global_score !== null ? [`Mejorar la puntuación global desde ${result.global_score}/100 en la próxima auditoría.`] : []),
      ...result.categories
        .filter((c) => c.priority === "alta" && c.score !== null)
        .slice(0, 3)
        .map((c) => `Elevar ${CATEGORY_LABELS[c.key].toLowerCase()} por encima de 50/100 (actual: ${c.score}).`),
      ...(missingData.length ? ["Completar los datos que faltan para obtener una auditoría con cobertura total."] : []),
      ...(bundle.brand.goal ? [`Alinear el contenido con el objetivo principal: ${bundle.brand.goal.toLowerCase()}.`] : []),
    ],
    kpis: [
      { name: "Tasa de engagement por publicación", target: "Alcanzar la referencia de cada red", source: "Estadísticas nativas" },
      { name: "Seguidores ganados", target: "Crecimiento positivo en todas las redes", source: "Estadísticas nativas" },
      { name: "Clics a la web", target: "CTR ≥ 0,5 % sobre alcance", source: "Estadísticas nativas / UTM" },
      { name: "Publicaciones realizadas", target: "Cumplir el calendario semanal", source: "Calendario editorial" },
      { name: "Comentarios por publicación", target: "Aumento respecto a la línea base", source: "Estadísticas nativas" },
    ],
    content_types: [
      { format: "Reel / vídeo corto", frequency: "2 por semana", purpose: "Alcance a nuevas audiencias" },
      { format: "Carrusel educativo", frequency: "1-2 por semana", purpose: "Guardados y autoridad" },
      { format: "Stories con interacción", frequency: "3-5 por semana", purpose: "Conversación y comunidad" },
      ...(ca?.gaps.length ? [{ format: "Formato o pilar no cubierto", frequency: "1 por semana", purpose: "Cubrir carencias detectadas" }] : []),
    ],
    weekly_focus: [
      { week: 1, focus: "Optimización de perfiles y línea base de medición" },
      { week: 2, focus: "Estrategia de contenidos y nuevos formatos" },
      { week: 3, focus: "Engagement, conversación y comunidad" },
      { week: 4, focus: "Crecimiento, análisis de resultados y siguiente auditoría" },
    ],
    narrative_source: "rules",
    created_at: new Date().toISOString(),
  };
  return { plan, items };
}

export { CATEGORY_KEYS, POST_CATEGORIES };
