import { NETWORK_LABELS, FORMAT_LABELS } from "../labels";
import type { AuditBundle, Brand, CategoryKey, PostFormat, SocialProfile } from "../types";
import { fmtNumber, fmtPct, median, round } from "../utils";
import { ENGAGEMENT_REFERENCE, FREQUENCY_REFERENCE, MIN_POSTS_FOR_CONTENT } from "./benchmarks";
import {
  competitorNetworkComparison,
  hasCTA,
  networkStats,
  normalizeHandle,
  shareBy,
  type NetworkStats,
} from "./stats";

type ProfileTest = (p: SocialProfile, brand: Brand) => boolean;

export interface EvalContext extends AuditBundle {
  stats: NetworkStats[];
}

export interface Evaluation {
  points: number;
  evaluable: boolean;
  evidence: string;
}

export interface CriterionDef {
  id: string;
  category: CategoryKey;
  label: string;
  max: number;
  /** Regla documentada, visible en la página de Metodología. */
  rule: string;
  /** Qué hace falta para poder evaluarlo. */
  requires: string;
  positive: string;
  problem: string;
  action: { title: string; description: string; expected: string };
  evaluate: (ctx: EvalContext) => Evaluation;
}

const NA = (evidence: string): Evaluation => ({ points: 0, evaluable: false, evidence });
const ok = (points: number, evidence: string): Evaluation => ({ points: round(points, 1), evaluable: true, evidence });

const tiers = (value: number, steps: [number, number][], fallback = 0) => {
  for (const [threshold, pts] of steps) if (value >= threshold) return pts;
  return fallback;
};

const words = (s: string) =>
  s
    .toLowerCase()
    .split(/[^\p{L}]+/u)
    .filter((w) => w.length >= 5);

export function buildContext(bundle: AuditBundle): EvalContext {
  return { ...bundle, stats: networkStats(bundle.profiles, bundle.metrics) };
}

export const CRITERIA: CriterionDef[] = [
  // ------------------------------------------------------------------ IDENTIDAD
  {
    id: "ID1",
    category: "identidad",
    label: "Propuesta de valor descrita",
    max: 20,
    rule: "Descripción del negocio ≥ 120 caracteres: 20 pts; ≥ 50: 10 pts; menos: 0.",
    requires: "Descripción del negocio",
    positive: "La propuesta de valor está descrita con detalle.",
    problem: "La propuesta de valor no está suficientemente definida.",
    action: {
      title: "Redactar la propuesta de valor",
      description: "Definir en 2-3 frases qué ofrece la marca, a quién y en qué se diferencia, y usarla como base de bios y mensajes.",
      expected: "Mensaje de marca unificado y reutilizable en todos los perfiles.",
    },
    evaluate: ({ brand }) => {
      const n = brand.description.trim().length;
      return ok(tiers(n, [[120, 20], [50, 10]]), `${n} caracteres en la descripción del negocio.`);
    },
  },
  {
    id: "ID2",
    category: "identidad",
    label: "Público objetivo definido",
    max: 15,
    rule: "Descripción del público ≥ 40 caracteres: 15 pts; ≥ 15: 8 pts.",
    requires: "Público objetivo",
    positive: "El público objetivo está identificado.",
    problem: "El público objetivo es vago o no está definido.",
    action: {
      title: "Definir buyer persona principal",
      description: "Documentar edad, intereses, necesidades y redes que usa el público principal para orientar el tono y los formatos.",
      expected: "Contenido más relevante y segmentado.",
    },
    evaluate: ({ brand }) => {
      const n = brand.audience.trim().length;
      return ok(tiers(n, [[40, 15], [15, 8]]), `${n} caracteres en la definición del público.`);
    },
  },
  {
    id: "ID3",
    category: "identidad",
    label: "Objetivo de marketing definido",
    max: 10,
    rule: "Objetivo principal informado: 10 pts.",
    requires: "Objetivo de marketing",
    positive: "Existe un objetivo de marketing claro que orienta la estrategia.",
    problem: "No hay un objetivo de marketing explícito.",
    action: {
      title: "Fijar un objetivo principal medible",
      description: "Elegir un objetivo prioritario (p. ej. leads o tráfico web) y asociarle un KPI y una meta a 30 días.",
      expected: "Decisiones de contenido alineadas con un resultado de negocio.",
    },
    evaluate: ({ brand }) =>
      ok(brand.goal.trim() ? 10 : 0, brand.goal.trim() ? `Objetivo: ${brand.goal}.` : "Sin objetivo informado."),
  },
  {
    id: "ID4",
    category: "identidad",
    label: "Coherencia del nombre de usuario entre redes",
    max: 20,
    rule: "Todos los usuarios iguales (normalizados): 20 pts; el más común en ≥ 60 % de redes: 12 pts; resto: 4 pts. Requiere ≥ 2 perfiles.",
    requires: "Nombre de usuario en al menos 2 redes",
    positive: "El nombre de usuario es coherente entre redes, lo que facilita encontrar la marca.",
    problem: "Los nombres de usuario difieren entre redes y dificultan el reconocimiento.",
    action: {
      title: "Unificar nombres de usuario",
      description: "Usar el mismo @usuario en todas las redes (o la variante más cercana disponible).",
      expected: "Mayor reconocimiento y facilidad de búsqueda.",
    },
    evaluate: ({ profiles }) => {
      const handles = profiles.map((p) => normalizeHandle(p.username)).filter(Boolean);
      if (handles.length < 2) return NA("Se necesitan al menos dos perfiles con usuario.");
      const top = shareBy(handles)[0];
      const pts = top.count === handles.length ? 20 : top.share >= 60 ? 12 : 4;
      return ok(pts, `${top.count} de ${handles.length} ${handles.length === 1 ? "perfil usa" : "perfiles usan"} «${top.key}».`);
    },
  },
  {
    id: "ID5",
    category: "identidad",
    label: "Biografía presente en todas las redes",
    max: 15,
    rule: "Puntos proporcionales al % de perfiles con biografía informada.",
    requires: "Al menos un perfil",
    positive: "Todos los perfiles tienen biografía.",
    problem: "Hay perfiles sin biografía.",
    action: {
      title: "Completar biografías",
      description: "Escribir una bio en cada red con propuesta de valor, público y llamada a la acción.",
      expected: "Perfiles que explican la marca en el primer vistazo.",
    },
    evaluate: ({ profiles }) => {
      if (!profiles.length) return NA("Sin perfiles sociales.");
      const withBio = profiles.filter((p) => p.bio.trim().length > 0).length;
      return ok((withBio / profiles.length) * 15, `${withBio} de ${profiles.length} ${profiles.length === 1 ? "perfil" : "perfiles"} con biografía.`);
    },
  },
  {
    id: "ID6",
    category: "identidad",
    label: "Coherencia entre biografía y negocio",
    max: 20,
    rule: "% de biografías que contienen al menos un término relevante de la descripción o el sector (palabras de ≥ 5 letras), proporcional.",
    requires: "Biografías y descripción del negocio",
    positive: "Las biografías reflejan la actividad real del negocio.",
    problem: "Las biografías no reflejan con claridad la actividad del negocio.",
    action: {
      title: "Alinear bios con el posicionamiento",
      description: "Incluir en cada bio la categoría del negocio y el beneficio principal con las mismas palabras clave.",
      expected: "Posicionamiento consistente y mejor encontrabilidad.",
    },
    evaluate: ({ profiles, brand }) => {
      const bios = profiles.filter((p) => p.bio.trim());
      const vocab = new Set([...words(brand.description), ...words(brand.sector)]);
      if (!bios.length || !vocab.size) return NA("Faltan biografías o descripción del negocio.");
      const aligned = bios.filter((p) => words(p.bio).some((w) => vocab.has(w))).length;
      return ok((aligned / bios.length) * 20, `${aligned} de ${bios.length} biografías comparten términos con la descripción del negocio.`);
    },
  },

  // ------------------------------------------------------------------ OPTIMIZACIÓN
  ...(
    [
      ["OP1", "URL del perfil informada", 10, (p) => !!p.url.trim(), "Registrar la URL de cada perfil", "Guardar la URL pública de cada perfil para su seguimiento."],
      ["OP2", "Biografía completa (≥ 60 caracteres)", 25, (p) => p.bio.trim().length >= 60, "Ampliar las biografías", "Reescribir las bios con propuesta de valor, prueba social y llamada a la acción (≥ 60 caracteres)."],
      ["OP3", "Enlace en la biografía", 20, (p) => p.has_link_in_bio, "Añadir enlace en bio", "Incluir un enlace con UTM a la web o a una página de destino específica en cada perfil."],
      ["OP4", "Datos de contacto visibles", 15, (p) => p.has_contact_info, "Activar botones de contacto", "Configurar email, teléfono o botón de contacto en los perfiles de empresa."],
      ["OP5", "Foto de perfil de marca", 15, (p) => p.branded_avatar, "Unificar la imagen de perfil", "Usar el logotipo o símbolo de marca, legible a tamaño pequeño, en todas las redes."],
      [
        "OP6",
        "Usuario reconocible de la marca",
        15,
        (p, brand) => {
          const h = normalizeHandle(p.username);
          const tokens = brand.name.toLowerCase().split(/\s+/).map((t: string) => t.replace(/[^a-z0-9]/g, "")).filter((t: string) => t.length >= 3);
          return !!h && tokens.some((t: string) => h.includes(t));
        },
        "Ajustar el nombre de usuario",
        "Incluir el nombre de la marca en el @usuario de cada red.",
      ],
    ] as [string, string, number, ProfileTest, string, string][]
  ).map(
    ([id, label, max, test, title, description]): CriterionDef => ({
      id,
      category: "optimizacion",
      label,
      max,
      rule: `Puntos proporcionales al % de perfiles que cumplen: ${label.toLowerCase()}.`,
      requires: "Al menos un perfil",
      positive: `${label}: se cumple en todos los perfiles.`,
      problem: `${label}: no se cumple en todos los perfiles.`,
      action: { title, description, expected: "Perfiles más completos y con mayor conversión de visitas." },
      evaluate: ({ profiles, brand }) => {
        if (!profiles.length) return NA("Sin perfiles sociales.");
        const okP = profiles.filter((p) => test(p, brand));
        const missing = profiles.filter((p) => !test(p, brand)).map((p) => NETWORK_LABELS[p.network]);
        return ok(
          (okP.length / profiles.length) * max,
          `${okP.length} de ${profiles.length} ${profiles.length === 1 ? "perfil" : "perfiles"}.${missing.length ? ` Falta en: ${missing.join(", ")}.` : ""}`,
        );
      },
    }),
  ),

  // ------------------------------------------------------------------ CONTENIDOS
  {
    id: "CO1",
    category: "contenidos",
    label: "Diversidad de formatos",
    max: 20,
    rule: `≥ 3 formatos distintos: 20 pts; 2: 10 pts; 1: 0. Requiere ≥ ${MIN_POSTS_FOR_CONTENT} publicaciones registradas.`,
    requires: `${MIN_POSTS_FOR_CONTENT} publicaciones registradas`,
    positive: "Se combinan varios formatos de contenido.",
    problem: "El contenido depende de muy pocos formatos.",
    action: {
      title: "Introducir nuevos formatos",
      description: "Probar al menos un formato nuevo (reel, carrusel o vídeo) por semana y comparar su rendimiento.",
      expected: "Mayor alcance y aprendizaje sobre qué formato funciona mejor.",
    },
    evaluate: ({ posts }) => {
      if (posts.length < MIN_POSTS_FOR_CONTENT) return NA(`${posts.length} publicaciones registradas (mínimo ${MIN_POSTS_FOR_CONTENT}).`);
      const f = shareBy(posts.map((p) => p.format));
      return ok(tiers(f.length, [[3, 20], [2, 10]]), `${f.length} formatos: ${f.map((x) => `${FORMAT_LABELS[x.key]} ${x.share} %`).join(", ")}.`);
    },
  },
  {
    id: "CO2",
    category: "contenidos",
    label: "Pilares de contenido definidos",
    max: 20,
    rule: "≥ 4 categorías de contenido: 20 pts; 3: 15; 2: 8; 1: 0.",
    requires: `${MIN_POSTS_FOR_CONTENT} publicaciones registradas`,
    positive: "El contenido se apoya en varios pilares temáticos.",
    problem: "Faltan pilares de contenido diferenciados.",
    action: {
      title: "Definir 4 pilares de contenido",
      description: "Establecer pilares (p. ej. educativo, producto, comunidad, testimonios) y asignar cada publicación a uno.",
      expected: "Calendario editorial equilibrado y reconocible.",
    },
    evaluate: ({ posts }) => {
      if (posts.length < MIN_POSTS_FOR_CONTENT) return NA(`${posts.length} publicaciones registradas.`);
      const c = shareBy(posts.map((p) => p.category));
      return ok(tiers(c.length, [[4, 20], [3, 15], [2, 8]]), `${c.length} categorías distintas.`);
    },
  },
  {
    id: "CO3",
    category: "contenidos",
    label: "Equilibrio entre pilares",
    max: 15,
    rule: "Pilar principal ≤ 40 % del total: 15 pts; ≤ 55 %: 8 pts; más: 0.",
    requires: `${MIN_POSTS_FOR_CONTENT} publicaciones registradas`,
    positive: "Ningún pilar monopoliza la parrilla.",
    problem: "Un único tipo de contenido concentra la mayor parte de la parrilla.",
    action: {
      title: "Reequilibrar la parrilla",
      description: "Limitar el pilar dominante al 40 % y redistribuir el resto entre los demás pilares.",
      expected: "Contenido más variado y menor fatiga de la audiencia.",
    },
    evaluate: ({ posts }) => {
      if (posts.length < MIN_POSTS_FOR_CONTENT) return NA(`${posts.length} publicaciones registradas.`);
      const top = shareBy(posts.map((p) => p.category))[0];
      return ok(tiers(-top.share, [[-40, 15], [-55, 8]]), `Pilar principal: ${top.key} (${top.share} %).`);
    },
  },
  {
    id: "CO4",
    category: "contenidos",
    label: "Peso del contenido promocional",
    max: 15,
    rule: "Contenido promocional ≤ 30 %: 15 pts; ≤ 45 %: 8 pts; más: 0.",
    requires: `${MIN_POSTS_FOR_CONTENT} publicaciones registradas`,
    positive: "El contenido promocional está en una proporción saludable.",
    problem: "Exceso de contenido promocional frente a contenido de valor.",
    action: {
      title: "Aplicar la regla 70/30",
      description: "Mantener al menos un 70 % de contenido de valor (educativo, comunidad, inspiración) frente al promocional.",
      expected: "Más interacción y menos rechazo al contenido comercial.",
    },
    evaluate: ({ posts }) => {
      if (posts.length < MIN_POSTS_FOR_CONTENT) return NA(`${posts.length} publicaciones registradas.`);
      const promo = (posts.filter((p) => p.category === "promocional").length / posts.length) * 100;
      return ok(tiers(-promo, [[-30, 15], [-45, 8]]), `${round(promo, 1)} % de publicaciones promocionales.`);
    },
  },
  {
    id: "CO5",
    category: "contenidos",
    label: "Desarrollo del mensaje",
    max: 15,
    rule: "Longitud media del texto ≥ 90 caracteres: 15 pts; ≥ 50: 8 pts.",
    requires: `${MIN_POSTS_FOR_CONTENT} publicaciones registradas`,
    positive: "Los textos desarrollan el mensaje y aportan contexto.",
    problem: "Los textos son demasiado breves para transmitir valor.",
    action: {
      title: "Mejorar los copies",
      description: "Estructurar cada copy con gancho, desarrollo y llamada a la acción.",
      expected: "Mayor tiempo de lectura y comprensión del mensaje.",
    },
    evaluate: ({ posts }) => {
      if (posts.length < MIN_POSTS_FOR_CONTENT) return NA(`${posts.length} publicaciones registradas.`);
      const avg = posts.reduce((a, p) => a + p.text.trim().length, 0) / posts.length;
      return ok(tiers(avg, [[90, 15], [50, 8]]), `Longitud media: ${Math.round(avg)} caracteres.`);
    },
  },
  {
    id: "CO6",
    category: "contenidos",
    label: "Uso de llamadas a la acción",
    max: 15,
    rule: "≥ 40 % de publicaciones con CTA reconocible: 15 pts; ≥ 20 %: 8 pts.",
    requires: `${MIN_POSTS_FOR_CONTENT} publicaciones registradas`,
    positive: "Las publicaciones invitan a la acción con frecuencia.",
    problem: "Pocas publicaciones incluyen una llamada a la acción.",
    action: {
      title: "Añadir CTA en cada publicación",
      description: "Cerrar cada publicación con una acción concreta: guardar, comentar, visitar la web o escribir por DM.",
      expected: "Más interacciones y clics.",
    },
    evaluate: ({ posts }) => {
      if (posts.length < MIN_POSTS_FOR_CONTENT) return NA(`${posts.length} publicaciones registradas.`);
      const pct = (posts.filter((p) => hasCTA(p.text)).length / posts.length) * 100;
      return ok(tiers(pct, [[40, 15], [20, 8]]), `${round(pct, 0)} % de publicaciones con CTA detectada.`);
    },
  },

  // ------------------------------------------------------------------ FRECUENCIA
  {
    id: "FR1",
    category: "frecuencia",
    label: "Frecuencia frente a la referencia de cada red",
    max: 60,
    rule: "Media por red de min(publicaciones semanales / referencia, 1) × 60. Referencias: Instagram 3, TikTok 4, Facebook 3, LinkedIn 2, YouTube 1, X 5 por semana.",
    requires: "Frecuencia de publicación de los perfiles",
    positive: "La frecuencia de publicación alcanza la referencia en las redes principales.",
    problem: "La frecuencia de publicación está por debajo de la referencia.",
    action: {
      title: "Aumentar la cadencia de publicación",
      description: "Planificar un calendario que alcance la frecuencia de referencia en cada red, priorizando la red principal.",
      expected: "Mayor presencia en el feed y más oportunidades de alcance.",
    },
    evaluate: ({ stats }) => {
      const rows = stats.filter((s) => s.postsPerWeek !== null);
      if (!rows.length) return NA("No se ha indicado la frecuencia de publicación.");
      const ratios = rows.map((s) => Math.min((s.postsPerWeek as number) / FREQUENCY_REFERENCE[s.network].min, 1));
      const avg = ratios.reduce((a, b) => a + b, 0) / ratios.length;
      return ok(avg * 60, rows.map((s) => `${NETWORK_LABELS[s.network]}: ${s.postsPerWeek}/sem (ref. ${FREQUENCY_REFERENCE[s.network].min})`).join(" · "));
    },
  },
  {
    id: "FR2",
    category: "frecuencia",
    label: "Regularidad entre publicaciones",
    max: 25,
    rule: "Coeficiente de variación de los días entre publicaciones registradas: < 0,6: 25 pts; < 1: 15; resto: 5. Requiere ≥ 5 publicaciones con fecha.",
    requires: "5 publicaciones con fecha",
    positive: "Las publicaciones mantienen un ritmo regular.",
    problem: "La publicación es irregular, con picos y periodos de inactividad.",
    action: {
      title: "Crear un calendario editorial fijo",
      description: "Definir días y horas fijas de publicación y programar el contenido con antelación.",
      expected: "Hábito de consumo en la audiencia y mejor señal para el algoritmo.",
    },
    evaluate: ({ posts }) => {
      const dates = posts
        .map((p) => new Date(p.published_at).getTime())
        .filter((d) => !Number.isNaN(d))
        .sort((a, b) => a - b);
      if (dates.length < 5) return NA(`${dates.length} publicaciones con fecha (mínimo 5).`);
      const gaps = dates.slice(1).map((d, i) => (d - dates[i]) / 86400000);
      const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
      if (mean === 0) return ok(5, "Todas las publicaciones registradas tienen la misma fecha.");
      const sd = Math.sqrt(gaps.reduce((a, g) => a + (g - mean) ** 2, 0) / gaps.length);
      const cv = sd / mean;
      return ok(cv < 0.6 ? 25 : cv < 1 ? 15 : 5, `Intervalo medio ${round(mean, 1)} días; variación ${round(cv, 2)}.`);
    },
  },
  {
    id: "FR3",
    category: "frecuencia",
    label: "Perfiles activos",
    max: 15,
    rule: "Proporción de perfiles con al menos 1 publicación semanal × 15.",
    requires: "Frecuencia de publicación de los perfiles",
    positive: "Todos los perfiles están activos.",
    problem: "Hay perfiles abiertos pero prácticamente inactivos.",
    action: {
      title: "Reactivar o cerrar perfiles inactivos",
      description: "Decidir si cada perfil inactivo se reactiva con un mínimo semanal o se deja de promocionar.",
      expected: "Imagen de marca activa en todos los canales visibles.",
    },
    evaluate: ({ stats }) => {
      const rows = stats.filter((s) => s.postsPerWeek !== null);
      if (!rows.length) return NA("No se ha indicado la frecuencia de publicación.");
      const active = rows.filter((s) => (s.postsPerWeek as number) >= 1).length;
      return ok((active / rows.length) * 15, `${active} de ${rows.length} ${rows.length === 1 ? "perfil publica" : "perfiles publican"} al menos una vez por semana.`);
    },
  },

  // ------------------------------------------------------------------ ENGAGEMENT
  {
    id: "EN1",
    category: "engagement",
    label: "Tasa de engagement frente a la referencia",
    max: 60,
    rule: "Engagement = interacciones / publicaciones / seguidores × 100. Media por red de min(engagement / referencia, 1) × 60. Referencias: Instagram 2,5 %, TikTok 5 %, Facebook 1 %, LinkedIn 2 %, YouTube 2 %, X 0,8 %.",
    requires: "Interacciones, publicaciones realizadas y seguidores",
    positive: "La tasa de engagement alcanza o supera la referencia.",
    problem: "La tasa de engagement está por debajo de la referencia.",
    action: {
      title: "Optimizar contenido para interacción",
      description: "Usar ganchos en los 3 primeros segundos, preguntas abiertas y formatos guardables (carruseles, guías).",
      expected: "Incremento de la tasa de engagement por publicación.",
    },
    evaluate: ({ stats }) => {
      const rows = stats.filter((s) => s.engagementRate !== null);
      if (!rows.length) return NA("Faltan interacciones, publicaciones o seguidores en las métricas.");
      const avg = rows.reduce((a, s) => a + Math.min((s.engagementRate as number) / ENGAGEMENT_REFERENCE[s.network], 1), 0) / rows.length;
      return ok(avg * 60, rows.map((s) => `${NETWORK_LABELS[s.network]}: ${fmtPct(s.engagementRate, 2)} (ref. ${fmtPct(ENGAGEMENT_REFERENCE[s.network])})`).join(" · "));
    },
  },
  {
    id: "EN2",
    category: "engagement",
    label: "Interacción sobre alcance",
    max: 40,
    rule: "Interacciones / alcance × 100 (media de redes): ≥ 5 %: 40 pts; ≥ 2,5 %: 25; > 0: 10.",
    requires: "Interacciones y alcance",
    positive: "Las personas alcanzadas interactúan en buena proporción.",
    problem: "El contenido llega pero genera poca interacción.",
    action: {
      title: "Mejorar la relevancia del contenido",
      description: "Analizar las 5 publicaciones con más interacción sobre alcance y replicar su enfoque.",
      expected: "Mayor proporción de interacción por persona alcanzada.",
    },
    evaluate: ({ stats }) => {
      const rows = stats.filter((s) => s.reachEngagement !== null);
      if (!rows.length) return NA("Faltan alcance o interacciones.");
      const avg = rows.reduce((a, s) => a + (s.reachEngagement as number), 0) / rows.length;
      return ok(tiers(avg, [[5, 40], [2.5, 25], [0.0001, 10]]), `Interacción media sobre alcance: ${fmtPct(avg, 2)}.`);
    },
  },

  // ------------------------------------------------------------------ COMUNIDAD
  {
    id: "CM1",
    category: "comunidad",
    label: "Crecimiento de seguidores",
    max: 40,
    rule: "Seguidores ganados / seguidores (periodo analizado): ≥ 3 %: 40 pts; ≥ 1,5 %: 28; ≥ 0,5 %: 15; > 0: 8; ≤ 0: 0.",
    requires: "Seguidores ganados y seguidores",
    positive: "La comunidad crece a buen ritmo.",
    problem: "El crecimiento de la comunidad es lento o negativo.",
    action: {
      title: "Activar palancas de crecimiento",
      description: "Colaboraciones con perfiles afines, contenido compartible y promoción cruzada entre redes.",
      expected: "Aumento del ritmo de nuevos seguidores.",
    },
    evaluate: ({ stats }) => {
      const rows = stats.filter((s) => s.growthRate !== null);
      if (!rows.length) return NA("Faltan seguidores ganados en las métricas.");
      const avg = rows.reduce((a, s) => a + (s.growthRate as number), 0) / rows.length;
      return ok(avg > 0 ? tiers(avg, [[3, 40], [1.5, 28], [0.5, 15]], 8) : 0, `Crecimiento medio: ${fmtPct(avg, 2)} en el periodo.`);
    },
  },
  {
    id: "CM2",
    category: "comunidad",
    label: "Conversación",
    max: 30,
    rule: "Comentarios / interacciones: ≥ 6 %: 30 pts; ≥ 3 %: 18; > 0: 8.",
    requires: "Comentarios e interacciones",
    positive: "La audiencia conversa con la marca.",
    problem: "Hay poca conversación: la audiencia reacciona pero no comenta.",
    action: {
      title: "Fomentar la conversación",
      description: "Preguntar a la audiencia, responder a todos los comentarios en menos de 24 h y destacar respuestas.",
      expected: "Más comentarios y relación más cercana.",
    },
    evaluate: ({ stats }) => {
      const rows = stats.filter((s) => s.comments !== null && s.interactions);
      if (!rows.length) return NA("Faltan comentarios o interacciones.");
      const pct = (rows.reduce((a, s) => a + (s.comments as number), 0) / rows.reduce((a, s) => a + (s.interactions as number), 0)) * 100;
      return ok(tiers(pct, [[6, 30], [3, 18], [0.0001, 8]]), `Comentarios: ${fmtPct(pct, 1)} de las interacciones.`);
    },
  },
  {
    id: "CM3",
    category: "comunidad",
    label: "Amplificación (compartidos y guardados)",
    max: 30,
    rule: "(Compartidos + guardados) / interacciones: ≥ 15 %: 30 pts; ≥ 7 %: 18; > 0: 8.",
    requires: "Compartidos o guardados e interacciones",
    positive: "La comunidad comparte y guarda el contenido.",
    problem: "El contenido se comparte y guarda poco.",
    action: {
      title: "Crear contenido guardable y compartible",
      description: "Guías, checklists, datos útiles y piezas con las que la audiencia se identifique.",
      expected: "Más alcance orgánico por recomendación.",
    },
    evaluate: ({ stats }) => {
      const rows = stats.filter((s) => s.sharesSaves !== null && s.interactions);
      if (!rows.length) return NA("Faltan compartidos/guardados.");
      const pct = (rows.reduce((a, s) => a + (s.sharesSaves as number), 0) / rows.reduce((a, s) => a + (s.interactions as number), 0)) * 100;
      return ok(tiers(pct, [[15, 30], [7, 18], [0.0001, 8]]), `Compartidos y guardados: ${fmtPct(pct, 1)} de las interacciones.`);
    },
  },

  // ------------------------------------------------------------------ COMPETENCIA
  {
    id: "CP1",
    category: "competencia",
    label: "Seguidores frente a competidores",
    max: 35,
    rule: "Mediana de (seguidores de la marca / seguidores del competidor) en la misma red: ≥ 1: 35 pts; ≥ 0,5: 20; resto: 8.",
    requires: "Competidores con seguidores y perfil de la marca en esa red",
    positive: "La marca tiene una comunidad igual o mayor que sus competidores.",
    problem: "La comunidad de la marca es menor que la de sus competidores.",
    action: {
      title: "Plan de captación frente a competidores",
      description: "Identificar los contenidos con más tracción de los competidores y adaptar los temas con enfoque propio.",
      expected: "Reducir la distancia en seguidores con la competencia.",
    },
    evaluate: ({ competitors, stats }) => {
      const r = competitorNetworkComparison(competitors, stats).map((x) => x.followersRatio).filter((x): x is number => x !== null);
      if (!r.length) return NA("Faltan seguidores de competidores comparables.");
      const m = median(r) as number;
      return ok(tiers(m, [[1, 35], [0.5, 20]], 8), `Ratio mediano de seguidores: ${round(m, 2)}× (${r.length} comparaciones).`);
    },
  },
  {
    id: "CP2",
    category: "competencia",
    label: "Frecuencia frente a competidores",
    max: 30,
    rule: "Mediana de (frecuencia de la marca / frecuencia del competidor): ≥ 1: 30 pts; ≥ 0,7: 18; resto: 6.",
    requires: "Frecuencia de competidores y de la marca en la misma red",
    positive: "La marca publica con una frecuencia similar o superior a la competencia.",
    problem: "La competencia publica con más frecuencia.",
    action: {
      title: "Igualar la cadencia de la competencia",
      description: "Ajustar el calendario para no quedar por debajo de la frecuencia media de los competidores directos.",
      expected: "Mayor cuota de presencia en el feed de la audiencia compartida.",
    },
    evaluate: ({ competitors, stats }) => {
      const r = competitorNetworkComparison(competitors, stats).map((x) => x.frequencyRatio).filter((x): x is number => x !== null);
      if (!r.length) return NA("Faltan frecuencias comparables.");
      const m = median(r) as number;
      return ok(tiers(m, [[1, 30], [0.7, 18]], 6), `Ratio mediano de frecuencia: ${round(m, 2)}×.`);
    },
  },
  {
    id: "CP3",
    category: "competencia",
    label: "Engagement frente a competidores",
    max: 35,
    rule: "Mediana de (engagement de la marca / engagement del competidor): ≥ 1: 35 pts; ≥ 0,7: 20; resto: 8.",
    requires: "Engagement de competidores y métricas de la marca",
    positive: "El engagement de la marca está a la altura de la competencia.",
    problem: "El engagement de la marca es inferior al de la competencia.",
    action: {
      title: "Analizar el contenido ganador de la competencia",
      description: "Revisar las 10 publicaciones con más interacción de cada competidor e identificar patrones de formato y tema.",
      expected: "Hipótesis de contenido validadas por el mercado.",
    },
    evaluate: ({ competitors, stats }) => {
      const r = competitorNetworkComparison(competitors, stats).map((x) => x.engagementRatio).filter((x): x is number => x !== null);
      if (!r.length) return NA("Faltan tasas de engagement comparables.");
      const m = median(r) as number;
      return ok(tiers(m, [[1, 35], [0.7, 20]], 8), `Ratio mediano de engagement: ${round(m, 2)}×.`);
    },
  },

  // ------------------------------------------------------------------ OPORTUNIDADES
  {
    id: "OP_A",
    category: "oportunidades",
    label: "Presencia multicanal",
    max: 20,
    rule: "Redes activas (≥ 1 publicación/semana): ≥ 3: 20 pts; 2: 12; 1: 5.",
    requires: "Perfiles con frecuencia",
    positive: "La marca está activa en varios canales.",
    problem: "La presencia se concentra en muy pocos canales.",
    action: {
      title: "Evaluar un nuevo canal",
      description: "Analizar si el público objetivo está en otra red y lanzar una prueba de 4 semanas con contenido reutilizado.",
      expected: "Nueva vía de alcance con coste incremental bajo.",
    },
    evaluate: ({ stats }) => {
      const rows = stats.filter((s) => s.postsPerWeek !== null);
      if (!rows.length) return NA("Sin frecuencia de publicación.");
      const active = rows.filter((s) => (s.postsPerWeek as number) >= 1).length;
      return ok(tiers(active, [[3, 20], [2, 12], [1, 5]]), `${active} redes activas.`);
    },
  },
  {
    id: "OP_B",
    category: "oportunidades",
    label: "Aprovechamiento del vídeo corto",
    max: 25,
    rule: "% de publicaciones en reel o vídeo: ≥ 30 %: 25 pts; > 0: 12; 0: 0. Sin publicaciones registradas: perfil activo en TikTok o YouTube = 12 pts.",
    requires: "Publicaciones registradas o perfiles",
    positive: "El vídeo corto tiene un peso relevante en la estrategia.",
    problem: "El vídeo corto está infrautilizado.",
    action: {
      title: "Lanzar una serie de vídeo corto",
      description: "Crear una serie semanal de reels/vídeos de 15-30 s con un formato repetible.",
      expected: "Mayor alcance a audiencias que aún no siguen la marca.",
    },
    evaluate: ({ posts, stats }) => {
      if (posts.length) {
        const pct = (posts.filter((p) => p.format === "reel" || p.format === "video").length / posts.length) * 100;
        return ok(pct >= 30 ? 25 : pct > 0 ? 12 : 0, `${round(pct, 0)} % de las publicaciones son vídeo.`);
      }
      if (!stats.length) return NA("Sin publicaciones ni perfiles.");
      const video = stats.some((s) => (s.network === "tiktok" || s.network === "youtube") && (s.postsPerWeek ?? 0) >= 1);
      return ok(video ? 12 : 0, video ? "Perfil de vídeo activo (sin publicaciones registradas)." : "Sin canal de vídeo activo.");
    },
  },
  {
    id: "OP_C",
    category: "oportunidades",
    label: "Tráfico hacia la web",
    max: 25,
    rule: "Clics / alcance: ≥ 1,5 %: 25 pts; ≥ 0,5 %: 14; > 0: 6; 0: 0.",
    requires: "Clics y alcance",
    positive: "Las redes generan tráfico cualificado hacia la web.",
    problem: "Las redes apenas generan tráfico hacia la web.",
    action: {
      title: "Optimizar el recorrido hacia la web",
      description: "Crear una página de destino para redes con UTM, y enlazarla desde bio, stories y publicaciones clave.",
      expected: "Más visitas y conversiones atribuibles a redes sociales.",
    },
    evaluate: ({ stats }) => {
      const rows = stats.filter((s) => s.clicks !== null && s.reach);
      if (!rows.length) return NA("Faltan clics o alcance.");
      const pct = (rows.reduce((a, s) => a + (s.clicks as number), 0) / rows.reduce((a, s) => a + (s.reach as number), 0)) * 100;
      return ok(pct > 0 ? tiers(pct, [[1.5, 25], [0.5, 14]], 6) : 0, `CTR sobre alcance: ${fmtPct(pct, 2)} (${fmtNumber(rows.reduce((a, s) => a + (s.clicks as number), 0))} clics).`);
    },
  },
  {
    id: "OP_D",
    category: "oportunidades",
    label: "Crecimiento en todas las redes",
    max: 15,
    rule: "Todas las redes con métricas ganan seguidores: 15 pts; alguna: 8; ninguna: 0.",
    requires: "Seguidores ganados",
    positive: "Todas las redes ganan seguidores.",
    problem: "Hay redes estancadas o perdiendo seguidores.",
    action: {
      title: "Revisar las redes estancadas",
      description: "Auditar el contenido de las redes sin crecimiento y adaptar formatos al comportamiento de cada plataforma.",
      expected: "Crecimiento positivo en todos los canales.",
    },
    evaluate: ({ stats }) => {
      const rows = stats.filter((s) => s.followersGained !== null);
      if (!rows.length) return NA("Faltan seguidores ganados.");
      const g = rows.filter((s) => (s.followersGained as number) > 0).length;
      return ok(g === rows.length ? 15 : g > 0 ? 8 : 0, `${g} de ${rows.length} redes con crecimiento positivo.`);
    },
  },
  {
    id: "OP_E",
    category: "oportunidades",
    label: "Formatos usados por la competencia",
    max: 15,
    rule: "Formatos que usa la competencia y la marca no: ninguno: 15 pts; 1: 8; ≥ 2: 0.",
    requires: "Formatos de competidores y publicaciones de la marca",
    positive: "La marca cubre los formatos que usa su competencia.",
    problem: "La competencia usa formatos que la marca no trabaja.",
    action: {
      title: "Cubrir los formatos de la competencia",
      description: "Probar los formatos que la competencia utiliza y la marca no, midiendo su rendimiento durante 4 semanas.",
      expected: "Eliminar desventajas de formato frente a la competencia.",
    },
    evaluate: ({ competitors, posts }) => {
      const compFormats = new Set<PostFormat>(competitors.flatMap((c) => c.formats));
      if (!compFormats.size || !posts.length) return NA("Faltan formatos de competidores o publicaciones propias.");
      const own = new Set(posts.map((p) => p.format));
      const missing = [...compFormats].filter((f) => !own.has(f));
      return ok(
        missing.length === 0 ? 15 : missing.length === 1 ? 8 : 0,
        missing.length ? `No utilizados: ${missing.map((f) => FORMAT_LABELS[f]).join(", ")}.` : "Se cubren todos los formatos de la competencia.",
      );
    },
  },
];

export function criteriaFor(category: CategoryKey) {
  return CRITERIA.filter((c) => c.category === category);
}
