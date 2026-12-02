// Modelo de dominio de Social Media Auditor.
// Los nombres de campo coinciden con las columnas de Supabase (snake_case)
// para que el mapeo entre la base de datos y la aplicación sea directo.

export const NETWORKS = ["instagram", "tiktok", "facebook", "linkedin", "youtube", "x"] as const;
export type Network = (typeof NETWORKS)[number];

export const POST_FORMATS = ["reel", "carrusel", "imagen", "video", "story", "articulo"] as const;
export type PostFormat = (typeof POST_FORMATS)[number];

export const POST_CATEGORIES = [
  "educativo",
  "inspiracional",
  "promocional",
  "comunidad",
  "entretenimiento",
  "corporativo",
  "producto",
  "testimonios",
] as const;
export type PostCategory = (typeof POST_CATEGORIES)[number];

/**
 * Origen de un dato. Se muestra siempre junto al dato para no mezclar
 * información aportada por el usuario con estimaciones o evaluaciones de IA.
 */
export const DATA_SOURCES = ["manual", "csv", "integration", "estimate", "demo"] as const;
export type DataSource = (typeof DATA_SOURCES)[number];

export type AuditStatus = "draft" | "analyzing" | "completed" | "failed";
export type Priority = "alta" | "media" | "baja";
export type ActionStatus = "pendiente" | "en_curso" | "completada";
/** Quién redactó el texto cualitativo. La puntuación siempre la calcula el motor de reglas. */
export type NarrativeSource = "ai" | "rules" | "demo";

export interface Brand {
  id: string;
  user_id?: string | null;
  name: string;
  sector: string;
  website: string;
  description: string;
  audience: string;
  location: string;
  goal: string;
  is_demo: boolean;
  content_analysis?: ContentAnalysis | null;
  created_at: string;
}

export interface Audit {
  id: string;
  user_id?: string | null;
  brand_id: string;
  title: string;
  status: AuditStatus;
  period_start: string | null;
  period_end: string | null;
  global_score: number | null;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface SocialProfile {
  id: string;
  audit_id: string;
  network: Network;
  url: string;
  username: string;
  followers: number | null;
  posts_per_week: number | null;
  bio: string;
  has_link_in_bio: boolean;
  has_contact_info: boolean;
  branded_avatar: boolean;
  notes: string;
  source: DataSource;
}

export interface Competitor {
  id: string;
  audit_id: string;
  name: string;
  website: string;
  sector: string;
  network: Network;
  profile_url: string;
  followers: number | null;
  posts_per_week: number | null;
  engagement_rate: number | null; // % interacciones / seguidores por publicación
  formats: PostFormat[];
  pillars: string[];
  strengths: string;
  weaknesses: string;
  source: DataSource;
}

export interface Metric {
  id: string;
  audit_id: string;
  network: Network;
  reach: number | null;
  impressions: number | null;
  interactions: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves: number | null;
  views: number | null;
  clicks: number | null;
  followers_gained: number | null;
  posts_published: number | null;
  source: DataSource;
}

export interface Post {
  id: string;
  brand_id: string;
  network: Network;
  image_url: string | null;
  text: string;
  format: PostFormat;
  category: PostCategory;
  published_at: string;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves: number | null;
  reach: number | null;
  views: number | null;
  source: DataSource;
  created_at: string;
}

// ---------- Resultados ----------

export const CATEGORY_KEYS = [
  "identidad",
  "optimizacion",
  "contenidos",
  "frecuencia",
  "engagement",
  "comunidad",
  "competencia",
  "oportunidades",
] as const;
export type CategoryKey = (typeof CATEGORY_KEYS)[number];

export interface CriterionResult {
  id: string;
  label: string;
  points: number;
  max: number;
  /** false cuando no hay datos para evaluarlo (no suma ni resta). */
  evaluable: boolean;
  evidence: string;
}

export interface CategoryResult {
  key: CategoryKey;
  /** null = datos insuficientes para una conclusión cuantitativa. */
  score: number | null;
  /** Porcentaje de puntos evaluables sobre el total del criterio (0-100). */
  coverage: number;
  criteria: CriterionResult[];
  priority: Priority;
  diagnosis: string;
  positives: string[];
  problems: string[];
  recommendations: string[];
  narrative_source: NarrativeSource;
}

export interface ContentAnalysis {
  generated_at: string;
  narrative_source: NarrativeSource;
  post_count: number;
  pillars: { name: string; share: number; description: string }[];
  themes: string[];
  gaps: string[];
  message_quality: string;
  audience_fit: string;
  opportunities: string[];
  recommendations: string[];
}

export interface CompetitorInsight {
  competitor: string;
  strengths: string[];
  weaknesses: string[];
  takeaway: string;
}

export interface AuditResult {
  id: string;
  audit_id: string;
  global_score: number | null;
  data_coverage: number;
  provisional: boolean;
  categories: CategoryResult[];
  executive_summary: string;
  conclusions: string;
  key_problems: string[];
  opportunities: string[];
  competitor_insights: CompetitorInsight[];
  content_analysis: ContentAnalysis | null;
  narrative_source: NarrativeSource;
  model: string | null;
  warnings: string[];
  created_at: string;
}

export interface ActionPlan {
  id: string;
  audit_id: string;
  start_date: string;
  objectives: string[];
  kpis: { name: string; target: string; source: string }[];
  content_types: { format: string; frequency: string; purpose: string }[];
  weekly_focus: { week: number; focus: string }[];
  narrative_source: NarrativeSource;
  created_at: string;
}

export interface ActionItem {
  id: string;
  plan_id: string;
  title: string;
  description: string;
  priority: Priority;
  due_date: string;
  week: number;
  category: CategoryKey | "contenido" | "medicion";
  expected_result: string;
  status: ActionStatus;
  position: number;
}

export interface Report {
  id: string;
  audit_id: string;
  title: string;
  created_at: string;
  /** Copia del resultado en el momento de generar el informe. */
  snapshot: ReportSnapshot;
}

export interface ReportSnapshot {
  brand: Brand;
  audit: Audit;
  profiles: SocialProfile[];
  competitors: Competitor[];
  metrics: Metric[];
  result: AuditResult;
  plan: ActionPlan | null;
  items: ActionItem[];
}

/** Datos completos de una auditoría (lo que recoge el asistente). */
export interface AuditBundle {
  brand: Brand;
  audit: Audit;
  profiles: SocialProfile[];
  competitors: Competitor[];
  metrics: Metric[];
  posts: Post[];
}
