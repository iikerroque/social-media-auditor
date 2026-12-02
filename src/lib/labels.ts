import type {
  ActionStatus,
  CategoryKey,
  DataSource,
  NarrativeSource,
  Network,
  PostCategory,
  PostFormat,
  Priority,
} from "./types";

export const NETWORK_LABELS: Record<Network, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  facebook: "Facebook",
  linkedin: "LinkedIn",
  youtube: "YouTube",
  x: "X",
};

export const FORMAT_LABELS: Record<PostFormat, string> = {
  reel: "Reel",
  carrusel: "Carrusel",
  imagen: "Imagen",
  video: "Vídeo",
  story: "Story",
  articulo: "Artículo",
};

export const POST_CATEGORY_LABELS: Record<PostCategory, string> = {
  educativo: "Educativo",
  inspiracional: "Inspiracional",
  promocional: "Promocional",
  comunidad: "Comunidad",
  entretenimiento: "Entretenimiento",
  corporativo: "Corporativo",
  producto: "Producto",
  testimonios: "Testimonios",
};

export const CATEGORY_LABELS: Record<CategoryKey, string> = {
  identidad: "Identidad y posicionamiento",
  optimizacion: "Optimización de perfiles",
  contenidos: "Estrategia de contenidos",
  frecuencia: "Frecuencia y consistencia",
  engagement: "Engagement",
  comunidad: "Comunidad",
  competencia: "Competencia",
  oportunidades: "Oportunidades de crecimiento",
};

export const CATEGORY_SHORT: Record<CategoryKey, string> = {
  identidad: "Identidad",
  optimizacion: "Perfiles",
  contenidos: "Contenidos",
  frecuencia: "Frecuencia",
  engagement: "Engagement",
  comunidad: "Comunidad",
  competencia: "Competencia",
  oportunidades: "Oportunidades",
};

export const SOURCE_LABELS: Record<DataSource, string> = {
  manual: "Introducido por el usuario",
  csv: "Importado (CSV)",
  integration: "Integración",
  estimate: "Estimación",
  demo: "Dato de demostración",
};

export const SOURCE_SHORT: Record<DataSource, string> = {
  manual: "Manual",
  csv: "CSV",
  integration: "Integración",
  estimate: "Estimación",
  demo: "Demo",
};

export const NARRATIVE_LABELS: Record<NarrativeSource, string> = {
  ai: "Evaluación cualitativa de IA (Claude)",
  rules: "Generado por el motor de reglas",
  demo: "Texto de demostración",
};

export const PRIORITY_LABELS: Record<Priority, string> = { alta: "Alta", media: "Media", baja: "Baja" };

export const STATUS_LABELS: Record<ActionStatus, string> = {
  pendiente: "Pendiente",
  en_curso: "En curso",
  completada: "Completada",
};

export const ACTION_CATEGORY_LABELS: Record<string, string> = {
  ...CATEGORY_LABELS,
  contenido: "Contenido",
  medicion: "Medición",
};

export const SECTORS = [
  "Moda y complementos",
  "Belleza y cosmética",
  "Restauración",
  "Alimentación y bebidas",
  "Tecnología y software",
  "Salud y bienestar",
  "Fitness y deporte",
  "Educación y formación",
  "Inmobiliaria",
  "Turismo y hostelería",
  "Servicios profesionales",
  "Diseño y arquitectura",
  "Retail y e-commerce",
  "Automoción",
  "ONG y sector público",
  "Otro",
];

export const GOALS = [
  "Notoriedad de marca",
  "Captación de leads",
  "Ventas online",
  "Tráfico a la web",
  "Fidelización de clientes",
  "Construcción de comunidad",
  "Posicionamiento como referente",
  "Captación de talento",
];

export function scoreLevel(score: number | null): { label: string; tone: "good" | "mid" | "low" | "none" } {
  if (score === null) return { label: "Datos insuficientes", tone: "none" };
  if (score >= 75) return { label: "Sólido", tone: "good" };
  if (score >= 50) return { label: "Mejorable", tone: "mid" };
  return { label: "Crítico", tone: "low" };
}
