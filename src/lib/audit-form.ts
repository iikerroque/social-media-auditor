import { z } from "zod";
import { parseNumber } from "./csv";
import { NETWORKS, type AuditBundle, type DataSource, type Network, type PostFormat } from "./types";
import type { AuditDraftInput } from "./data/store";

/** Estado del asistente. Los números se guardan como texto mientras se editan. */
export interface ProfileForm {
  enabled: boolean;
  url: string;
  username: string;
  followers: string;
  posts_per_week: string;
  bio: string;
  has_link_in_bio: boolean;
  has_contact_info: boolean;
  branded_avatar: boolean;
  notes: string;
}

export interface CompetitorForm {
  key: string;
  name: string;
  website: string;
  sector: string;
  network: Network;
  profile_url: string;
  followers: string;
  posts_per_week: string;
  engagement_rate: string;
  formats: PostFormat[];
  pillars: string;
  strengths: string;
  weaknesses: string;
}

export const METRIC_FIELDS = [
  ["reach", "Alcance", "Cuentas únicas que vieron el contenido en el periodo."],
  ["impressions", "Impresiones", "Veces totales que se mostró el contenido."],
  ["interactions", "Interacciones", "Total de interacciones. Si se deja vacío se calcula sumando me gusta, comentarios, compartidos y guardados."],
  ["likes", "Me gusta", ""],
  ["comments", "Comentarios", ""],
  ["shares", "Compartidos", ""],
  ["saves", "Guardados", ""],
  ["views", "Visualizaciones", "Reproducciones de vídeo."],
  ["clicks", "Clics", "Clics en enlaces (bio, publicaciones, botones)."],
  ["followers_gained", "Seguidores ganados", "Seguidores netos ganados en el periodo (puede ser negativo)."],
  ["posts_published", "Publicaciones realizadas", "Número de publicaciones en el periodo analizado."],
] as const;
export type MetricField = (typeof METRIC_FIELDS)[number][0];

export interface WizardState {
  brandId?: string;
  auditId?: string;
  brand: { name: string; sector: string; website: string; description: string; audience: string; location: string; goal: string };
  audit: { title: string; period_start: string; period_end: string };
  profiles: Record<Network, ProfileForm>;
  competitors: CompetitorForm[];
  metrics: Record<Network, Record<MetricField, string>>;
  metricSource: Record<Network, DataSource>;
}

const emptyProfile = (): ProfileForm => ({
  enabled: false,
  url: "",
  username: "",
  followers: "",
  posts_per_week: "",
  bio: "",
  has_link_in_bio: false,
  has_contact_info: false,
  branded_avatar: false,
  notes: "",
});
const emptyMetrics = () => Object.fromEntries(METRIC_FIELDS.map(([k]) => [k, ""])) as Record<MetricField, string>;

export function emptyCompetitor(): CompetitorForm {
  return { key: Math.random().toString(36).slice(2), name: "", website: "", sector: "", network: "instagram", profile_url: "", followers: "", posts_per_week: "", engagement_rate: "", formats: [], pillars: "", strengths: "", weaknesses: "" };
}

export function initialWizard(): WizardState {
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const end = new Date(today.getFullYear(), today.getMonth(), 0);
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return {
    brand: { name: "", sector: "", website: "", description: "", audience: "", location: "", goal: "" },
    audit: { title: `Auditoría ${today.toLocaleDateString("es-ES", { month: "long", year: "numeric" })}`, period_start: iso(start), period_end: iso(end) },
    profiles: Object.fromEntries(NETWORKS.map((n) => [n, emptyProfile()])) as Record<Network, ProfileForm>,
    competitors: [],
    metrics: Object.fromEntries(NETWORKS.map((n) => [n, emptyMetrics()])) as Record<Network, Record<MetricField, string>>,
    metricSource: Object.fromEntries(NETWORKS.map((n) => [n, "manual"])) as Record<Network, DataSource>,
  };
}

const s = (v: number | null | undefined) => (v === null || v === undefined ? "" : String(v));

export function wizardFromBundle(b: AuditBundle): WizardState {
  const w = initialWizard();
  w.brandId = b.brand.id;
  w.auditId = b.audit.id;
  w.brand = { name: b.brand.name, sector: b.brand.sector, website: b.brand.website, description: b.brand.description, audience: b.brand.audience, location: b.brand.location, goal: b.brand.goal };
  w.audit = { title: b.audit.title, period_start: b.audit.period_start ?? "", period_end: b.audit.period_end ?? "" };
  b.profiles.forEach((p) => {
    w.profiles[p.network] = { enabled: true, url: p.url, username: p.username, followers: s(p.followers), posts_per_week: s(p.posts_per_week), bio: p.bio, has_link_in_bio: p.has_link_in_bio, has_contact_info: p.has_contact_info, branded_avatar: p.branded_avatar, notes: p.notes };
  });
  w.competitors = b.competitors.map((c) => ({ ...emptyCompetitor(), name: c.name, website: c.website, sector: c.sector, network: c.network, profile_url: c.profile_url, followers: s(c.followers), posts_per_week: s(c.posts_per_week), engagement_rate: s(c.engagement_rate), formats: c.formats, pillars: c.pillars.join(", "), strengths: c.strengths, weaknesses: c.weaknesses }));
  b.metrics.forEach((m) => {
    w.metrics[m.network] = Object.fromEntries(METRIC_FIELDS.map(([k]) => [k, s(m[k])])) as Record<MetricField, string>;
    w.metricSource[m.network] = m.source;
  });
  return w;
}

/** Brand data only, used to start a new audit for an existing brand. */
export function wizardFromBrand(b: AuditBundle["brand"]): WizardState {
  const w = initialWizard();
  w.brandId = b.id;
  w.brand = { name: b.name, sector: b.sector, website: b.website, description: b.description, audience: b.audience, location: b.location, goal: b.goal };
  return w;
}

// ---------------------------------------------------------------- Validación
const urlOpt = z
  .string()
  .trim()
  .refine((v) => !v || /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(v), "Introduce una URL válida (https://…)");
const numOpt = (opts: { int?: boolean; min?: number; max?: number; label: string }) =>
  z.string().refine((v) => {
    if (!v.trim()) return true;
    const n = parseNumber(v);
    if (n === null || Number.isNaN(n)) return false;
    if (opts.int && !Number.isInteger(n)) return false;
    if (opts.min !== undefined && n < opts.min) return false;
    if (opts.max !== undefined && n > opts.max) return false;
    return true;
  }, `${opts.label}: introduce un número válido${opts.min !== undefined ? ` (mín. ${opts.min})` : ""}${opts.max !== undefined ? ` (máx. ${opts.max})` : ""}`);

export const brandStepSchema = z.object({
  brand: z.object({
    name: z.string().trim().min(2, "Introduce el nombre de la empresa").max(120),
    sector: z.string().min(1, "Selecciona un sector"),
    website: urlOpt,
    description: z.string().trim().min(20, "Describe el negocio (mínimo 20 caracteres)").max(2000),
    audience: z.string().trim().min(10, "Describe el público objetivo (mínimo 10 caracteres)").max(1000),
    location: z.string().trim().min(2, "Indica la ubicación").max(160),
    goal: z.string().min(1, "Selecciona el objetivo principal"),
  }),
  audit: z
    .object({ title: z.string().trim().min(3, "Pon un título a la auditoría").max(160), period_start: z.string(), period_end: z.string() })
    .refine((a) => !a.period_start || !a.period_end || a.period_start <= a.period_end, { message: "La fecha de inicio debe ser anterior a la de fin", path: ["period_end"] }),
});

const profileSchema = z.object({
  url: urlOpt,
  username: z.string().trim().min(1, "Introduce el nombre de usuario").max(80),
  followers: numOpt({ int: true, min: 0, label: "Seguidores" }).refine((v) => v.trim() !== "", "Introduce el número de seguidores"),
  posts_per_week: numOpt({ min: 0, max: 100, label: "Frecuencia" }).refine((v) => v.trim() !== "", "Introduce la frecuencia semanal"),
  bio: z.string().max(500, "Máximo 500 caracteres"),
});

const competitorSchema = z.object({
  name: z.string().trim().min(2, "Introduce el nombre"),
  website: urlOpt,
  profile_url: urlOpt,
  sector: z.string().max(120),
  followers: numOpt({ int: true, min: 0, label: "Seguidores" }),
  posts_per_week: numOpt({ min: 0, max: 100, label: "Frecuencia" }),
  engagement_rate: numOpt({ min: 0, max: 100, label: "Engagement" }),
});

export type Errors = Record<string, string>;

function collect(result: z.ZodSafeParseResult<unknown>, prefix = ""): Errors {
  if (result.success) return {};
  const out: Errors = {};
  result.error.issues.forEach((i) => {
    const k = prefix + i.path.join(".");
    if (!out[k]) out[k] = i.message;
  });
  return out;
}

export function validateStep(step: number, w: WizardState): Errors {
  if (step === 0) return collect(brandStepSchema.safeParse({ brand: w.brand, audit: w.audit }));
  if (step === 1) {
    const enabled = NETWORKS.filter((n) => w.profiles[n].enabled);
    if (!enabled.length) return { profiles: "Selecciona al menos una red social" };
    return enabled.reduce<Errors>((acc, n) => ({ ...acc, ...collect(profileSchema.safeParse(w.profiles[n]), `profiles.${n}.`) }), {});
  }
  if (step === 2) {
    if (w.competitors.length > 5) return { competitors: "Máximo cinco competidores" };
    return w.competitors.reduce<Errors>((acc, c, i) => ({ ...acc, ...collect(competitorSchema.safeParse(c), `competitors.${i}.`) }), {});
  }
  if (step === 3) {
    const errs: Errors = {};
    NETWORKS.filter((n) => w.profiles[n].enabled).forEach((n) => {
      METRIC_FIELDS.forEach(([k, label]) => {
        const v = w.metrics[n][k];
        if (!v.trim()) return;
        const num = parseNumber(v);
        if (num === null || Number.isNaN(num) || (k !== "followers_gained" && num < 0) || !Number.isInteger(num)) errs[`metrics.${n}.${k}`] = `${label}: número entero no válido`;
      });
    });
    return errs;
  }
  return {};
}

const toNum = (v: string) => {
  const n = parseNumber(v);
  return n === null || Number.isNaN(n) ? null : n;
};

export function hasMetrics(w: WizardState, n: Network) {
  return METRIC_FIELDS.some(([k]) => w.metrics[n][k].trim() !== "");
}

export function wizardToInput(w: WizardState): AuditDraftInput {
  const enabled = NETWORKS.filter((n) => w.profiles[n].enabled);
  return {
    brand: { id: w.brandId, ...w.brand, website: w.brand.website.trim() },
    audit: { id: w.auditId, title: w.audit.title.trim(), period_start: w.audit.period_start || null, period_end: w.audit.period_end || null },
    profiles: enabled.map((n) => {
      const p = w.profiles[n];
      return { network: n, url: p.url.trim(), username: p.username.trim(), followers: toNum(p.followers), posts_per_week: toNum(p.posts_per_week), bio: p.bio.trim(), has_link_in_bio: p.has_link_in_bio, has_contact_info: p.has_contact_info, branded_avatar: p.branded_avatar, notes: p.notes.trim(), source: "manual" as const };
    }),
    competitors: w.competitors.map((c) => ({
      name: c.name.trim(),
      website: c.website.trim(),
      sector: c.sector.trim(),
      network: c.network,
      profile_url: c.profile_url.trim(),
      followers: toNum(c.followers),
      posts_per_week: toNum(c.posts_per_week),
      engagement_rate: toNum(c.engagement_rate),
      formats: c.formats,
      pillars: c.pillars.split(",").map((x) => x.trim()).filter(Boolean),
      strengths: c.strengths.trim(),
      weaknesses: c.weaknesses.trim(),
      source: "manual" as const,
    })),
    metrics: enabled
      .filter((n) => hasMetrics(w, n))
      .map((n) => ({
        network: n,
        ...(Object.fromEntries(METRIC_FIELDS.map(([k]) => [k, toNum(w.metrics[n][k])])) as Record<MetricField, number | null>),
        source: w.metricSource[n],
      })),
  };
}
