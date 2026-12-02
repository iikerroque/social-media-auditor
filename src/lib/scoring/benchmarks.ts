import type { CategoryKey, Network } from "../types";

/**
 * Valores de referencia internos del motor de puntuación.
 *
 * IMPORTANTE: no son datos de mercado verificados ni medias del sector. Son
 * umbrales orientativos y explícitos que la herramienta utiliza para que la
 * puntuación sea consistente y reproducible. Se muestran en la página
 * "Metodología" y pueden ajustarse aquí.
 */
export const FREQUENCY_REFERENCE: Record<Network, { min: number; label: string }> = {
  instagram: { min: 3, label: "3 publicaciones/semana" },
  tiktok: { min: 4, label: "4 publicaciones/semana" },
  facebook: { min: 3, label: "3 publicaciones/semana" },
  linkedin: { min: 2, label: "2 publicaciones/semana" },
  youtube: { min: 1, label: "1 publicación/semana" },
  x: { min: 5, label: "5 publicaciones/semana" },
};

/** Tasa de engagement de referencia por publicación (interacciones / seguidores, %). */
export const ENGAGEMENT_REFERENCE: Record<Network, number> = {
  instagram: 2.5,
  tiktok: 5,
  facebook: 1,
  linkedin: 2,
  youtube: 2,
  x: 0.8,
};

/** Peso de cada categoría en la puntuación global (suma 100). */
export const CATEGORY_WEIGHTS: Record<CategoryKey, number> = {
  identidad: 12,
  optimizacion: 12,
  contenidos: 15,
  frecuencia: 12,
  engagement: 15,
  comunidad: 12,
  competencia: 10,
  oportunidades: 12,
};

/** Una categoría solo recibe puntuación si se pueden evaluar al menos este % de sus puntos. */
export const MIN_CATEGORY_COVERAGE = 50;
/** Por debajo de esta cobertura global, la puntuación global se marca como provisional. */
export const MIN_GLOBAL_COVERAGE = 60;
/** Mínimo de publicaciones registradas para evaluar la estrategia de contenidos. */
export const MIN_POSTS_FOR_CONTENT = 5;

export const CTA_PATTERNS = [
  "enlace",
  "link",
  "bio",
  "reserva",
  "descubre",
  "descarga",
  "escríbenos",
  "escribenos",
  "comenta",
  "cuéntanos",
  "cuentanos",
  "guarda",
  "comparte",
  "visita",
  "apúntate",
  "apuntate",
  "inscríbete",
  "inscribete",
  "compra",
  "pide",
  "solicita",
  "llámanos",
  "contacta",
  "dm",
  "mensaje",
  "suscríbete",
  "suscribete",
  "regístrate",
  "registrate",
];

export const SCORE_BANDS = [
  { min: 75, label: "Sólido", description: "La categoría funciona bien; mantener y optimizar." },
  { min: 50, label: "Mejorable", description: "Base correcta con carencias relevantes." },
  { min: 0, label: "Crítico", description: "Requiere actuación prioritaria." },
];
