import { buildPlanRules, scoreAudit } from "../scoring/engine";
import { addDays } from "../utils";
import type {
  ActionItem,
  ActionPlan,
  Audit,
  AuditBundle,
  AuditResult,
  Brand,
  CategoryKey,
  Competitor,
  Metric,
  Post,
  PostCategory,
  PostFormat,
  Report,
  SocialProfile,
  Network,
} from "../types";

/**
 * DATOS DE DEMOSTRACIÓN.
 * NOVA Studio y sus tres competidores son marcas ficticias creadas para
 * mostrar las funcionalidades del producto. Todas las cifras son inventadas
 * y se marcan con origen "demo" en la interfaz.
 */

export const DEMO_BRAND_ID = "demo-brand-nova";
export const DEMO_AUDIT_ID = "demo-audit-nova-nov";
export const DEMO_AUDIT_PREV_ID = "demo-audit-nova-sep";

const created = "2026-09-08T09:00:00.000Z";

export const demoBrand: Brand = {
  id: DEMO_BRAND_ID,
  name: "NOVA Studio",
  sector: "Diseño y arquitectura",
  website: "https://novastudio.example",
  description:
    "Estudio de interiorismo y diseño de espacios en Valencia especializado en reformas integrales de viviendas y pequeños locales comerciales. Combina diseño mediterráneo contemporáneo, materiales sostenibles y gestión completa de la obra.",
  audience:
    "Parejas y familias de 30 a 50 años que compran o reforman vivienda en Valencia, y pequeños negocios (cafeterías, tiendas, clínicas) que quieren renovar su local.",
  location: "Valencia, España",
  goal: "Captación de leads",
  is_demo: true,
  content_analysis: null,
  created_at: created,
};

function svgThumb(seed: number, label: string): string {
  const palettes = [
    ["#E9E3D8", "#C9B79C", "#172033"],
    ["#DDE6D5", "#9CB38A", "#2F4A0C"],
    ["#ECE6F2", "#B6A7C9", "#3A4559"],
    ["#F2E4DA", "#D7A98C", "#5A3A2A"],
    ["#E1E8EF", "#97A9BD", "#172033"],
  ];
  const [bg, shape, ink] = palettes[seed % palettes.length];
  const x = 40 + ((seed * 37) % 120);
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='320' viewBox='0 0 320 320'><rect width='320' height='320' fill='${bg}'/><rect x='${x}' y='70' width='150' height='180' rx='4' fill='${shape}'/><circle cx='${300 - x}' cy='120' r='46' fill='${ink}' opacity='0.12'/><text x='24' y='292' font-family='Inter, Arial' font-size='16' font-weight='600' fill='${ink}'>${label}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function profile(audit_id: string, network: Network, p: Partial<SocialProfile>): SocialProfile {
  return {
    id: `${audit_id}-p-${network}`,
    audit_id,
    network,
    url: "",
    username: "",
    followers: null,
    posts_per_week: null,
    bio: "",
    has_link_in_bio: false,
    has_contact_info: false,
    branded_avatar: true,
    notes: "",
    source: "demo",
    ...p,
  };
}

function metric(audit_id: string, network: Network, m: Partial<Metric>): Metric {
  return {
    id: `${audit_id}-m-${network}`,
    audit_id,
    network,
    reach: null,
    impressions: null,
    interactions: null,
    likes: null,
    comments: null,
    shares: null,
    saves: null,
    views: null,
    clicks: null,
    followers_gained: null,
    posts_published: null,
    source: "demo",
    ...m,
  };
}

function competitor(audit_id: string, i: number, c: Partial<Competitor>): Competitor {
  return {
    id: `${audit_id}-c-${i}`,
    audit_id,
    name: "",
    website: "",
    sector: "Diseño y arquitectura",
    network: "instagram",
    profile_url: "",
    followers: null,
    posts_per_week: null,
    engagement_rate: null,
    formats: [],
    pillars: [],
    strengths: "",
    weaknesses: "",
    source: "demo",
    ...c,
  };
}

// ----------------------------------------------------------- Auditoría actual (noviembre)
const A = DEMO_AUDIT_ID;
const demoAudit: Audit = {
  id: A,
  brand_id: DEMO_BRAND_ID,
  title: "Auditoría noviembre 2026",
  status: "completed",
  period_start: "2026-10-01",
  period_end: "2026-11-30",
  global_score: null,
  is_demo: true,
  created_at: "2026-11-28T10:00:00.000Z",
  updated_at: "2026-11-28T10:00:00.000Z",
};

const demoProfiles: SocialProfile[] = [
  profile(A, "instagram", {
    url: "https://instagram.com/novastudio.vlc",
    username: "@novastudio.vlc",
    followers: 8420,
    posts_per_week: 3,
    bio: "Interiorismo y reformas integrales en Valencia. Diseño mediterráneo y sostenible. Pide tu primera visita ↓",
    has_link_in_bio: true,
    has_contact_info: true,
  }),
  profile(A, "linkedin", {
    url: "https://linkedin.com/company/nova-studio-vlc",
    username: "nova-studio-vlc",
    followers: 1260,
    posts_per_week: 1,
    bio: "Estudio de interiorismo en Valencia.",
    has_link_in_bio: true,
    has_contact_info: false,
  }),
  profile(A, "tiktok", {
    url: "https://tiktok.com/@novastudio",
    username: "@novastudio",
    followers: 2150,
    posts_per_week: 1.5,
    bio: "",
    has_link_in_bio: false,
    has_contact_info: false,
    branded_avatar: false,
  }),
];

const demoMetrics: Metric[] = [
  metric(A, "instagram", { reach: 61200, impressions: 98400, likes: 2310, comments: 162, shares: 118, saves: 540, views: 41200, clicks: 386, followers_gained: 214, posts_published: 13 }),
  metric(A, "linkedin", { reach: 9800, impressions: 14100, likes: 168, comments: 14, shares: 21, saves: 0, clicks: 97, followers_gained: 38, posts_published: 4 }),
  metric(A, "tiktok", { reach: 30500, impressions: 30500, likes: 1480, comments: 41, shares: 64, saves: 120, views: 30500, clicks: 12, followers_gained: 182, posts_published: 6 }),
];

const demoCompetitors: Competitor[] = [
  competitor(A, 1, {
    name: "Atelier Lume (ficticio)",
    website: "https://atelierlume.example",
    network: "instagram",
    profile_url: "https://instagram.com/atelierlume.example",
    followers: 15200,
    posts_per_week: 5,
    engagement_rate: 2.1,
    formats: ["reel", "carrusel", "story"],
    pillars: ["Antes y después", "Tendencias", "Equipo"],
    strengths: "Reels de antes/después muy consistentes; Identidad visual reconocible",
    weaknesses: "Poca información de precios y proceso; Responde tarde a comentarios",
  }),
  competitor(A, 2, {
    name: "Casa Norte Interiorismo (ficticio)",
    website: "https://casanorte.example",
    network: "instagram",
    profile_url: "https://instagram.com/casanorte.example",
    followers: 6100,
    posts_per_week: 2,
    engagement_rate: 3.4,
    formats: ["carrusel", "imagen"],
    pillars: ["Proyectos", "Consejos"],
    strengths: "Carruseles educativos muy guardados; Comunidad muy participativa",
    weaknesses: "No usa vídeo; Frecuencia baja e irregular",
  }),
  competitor(A, 3, {
    name: "Forma & Hogar (ficticio)",
    website: "https://formayhogar.example",
    network: "tiktok",
    profile_url: "https://tiktok.com/@formayhogar.example",
    followers: 23800,
    posts_per_week: 6,
    engagement_rate: 6.2,
    formats: ["video", "reel"],
    pillars: ["Trucos de decoración", "Humor", "Obras"],
    strengths: "Gran alcance en TikTok; Formatos de serie reconocibles",
    weaknesses: "Contenido poco ligado a la contratación de servicios; Escasa presencia en LinkedIn",
  }),
];

const postSeed: [string, Network, PostFormat, PostCategory, string, number, number, number, number, number][] = [
  ["2026-10-02", "instagram", "carrusel", "educativo", "5 errores al elegir suelo para la cocina (y cómo evitarlos). Guarda este carrusel para tu reforma.", 412, 31, 22, 148, 6100],
  ["2026-10-06", "instagram", "reel", "producto", "Antes y después: reforma integral de un piso de 80 m² en Ruzafa. Luz natural, madera clara y cocina abierta.", 486, 22, 30, 96, 9800],
  ["2026-10-09", "instagram", "imagen", "promocional", "Últimas plazas para iniciar obra en enero. Pide tu primera visita sin compromiso en el enlace de la bio.", 98, 6, 2, 4, 2900],
  ["2026-10-14", "linkedin", "articulo", "corporativo", "Cómo gestionamos una reforma integral: planificación, presupuesto cerrado y seguimiento semanal con el cliente.", 54, 5, 8, 0, 2600],
  ["2026-10-16", "instagram", "carrusel", "inspiracional", "Paleta mediterránea para el salón: arena, terracota y verde oliva.", 301, 12, 14, 122, 5200],
  ["2026-10-21", "tiktok", "video", "entretenimiento", "Lo que nadie te cuenta de una obra 😅", 520, 14, 25, 30, 11200],
  ["2026-10-23", "instagram", "imagen", "promocional", "Nuevo servicio de diseño de locales comerciales.", 76, 3, 1, 2, 2400],
  ["2026-10-30", "instagram", "reel", "producto", "Tour por la cafetería que diseñamos en el Cabanyal: mobiliario a medida y materiales reciclados.", 398, 19, 26, 61, 8700],
  ["2026-11-04", "instagram", "imagen", "promocional", "Black Friday: 10 % en proyectos de diseño contratados este mes. Escríbenos por DM.", 88, 9, 3, 3, 2700],
  ["2026-11-06", "linkedin", "imagen", "corporativo", "Damos la bienvenida a Laura, nueva arquitecta técnica del equipo.", 71, 6, 2, 0, 2100],
  ["2026-11-12", "instagram", "carrusel", "educativo", "Presupuesto de una reforma de baño en 2026: partidas, rangos y en qué no recortar. Guárdalo.", 455, 38, 19, 171, 6900],
  ["2026-11-18", "tiktok", "video", "producto", "Antes y después en 30 segundos: cocina en Benimaclet", 610, 12, 21, 52, 12800],
  ["2026-11-20", "instagram", "imagen", "promocional", "Agenda abierta para visitas en diciembre.", 64, 2, 1, 1, 2200],
  ["2026-11-26", "instagram", "reel", "testimonios", "Marta y Jorge nos cuentan cómo vivieron su reforma con nosotros. Cuéntanos tu proyecto en el enlace de la bio.", 288, 24, 9, 22, 6400],
];

export const demoPosts: Post[] = postSeed.map(([date, network, format, category, text, likes, comments, shares, saves, reach], i) => ({
  id: `demo-post-${i + 1}`,
  brand_id: DEMO_BRAND_ID,
  network,
  image_url: svgThumb(i, ["Cocina", "Ruzafa", "Visitas", "Proceso", "Salón", "Obra", "Locales", "Cafetería", "Oferta", "Equipo", "Baño", "Benimaclet", "Agenda", "Clientes"][i]),
  text,
  format,
  category,
  published_at: date,
  likes,
  comments,
  shares,
  saves,
  reach,
  views: format === "reel" || format === "video" ? Math.round(reach * 1.3) : null,
  source: "demo",
  created_at: `${date}T12:00:00.000Z`,
}));

// ----------------------------------------------------------- Auditoría anterior (septiembre)
const B = DEMO_AUDIT_PREV_ID;
const prevAudit: Audit = {
  ...demoAudit,
  id: B,
  title: "Auditoría septiembre 2026",
  period_start: "2026-08-01",
  period_end: "2026-09-30",
  created_at: "2026-09-30T10:00:00.000Z",
  updated_at: "2026-09-30T10:00:00.000Z",
};
const prevProfiles = demoProfiles.map((p) => ({
  ...p,
  id: p.id.replace(A, B),
  audit_id: B,
  followers: Math.round((p.followers ?? 0) * 0.93),
  posts_per_week: p.network === "instagram" ? 2 : p.network === "tiktok" ? 0.5 : 0.5,
  bio: p.network === "instagram" ? "Interiorismo en Valencia." : p.bio,
  has_contact_info: false,
}));
const prevMetrics = demoMetrics.map((m) => ({
  ...m,
  id: m.id.replace(A, B),
  audit_id: B,
  reach: Math.round((m.reach ?? 0) * 0.7),
  likes: Math.round((m.likes ?? 0) * 0.62),
  comments: Math.round((m.comments ?? 0) * 0.5),
  shares: Math.round((m.shares ?? 0) * 0.5),
  saves: Math.round((m.saves ?? 0) * 0.45),
  clicks: Math.round((m.clicks ?? 0) * 0.5),
  followers_gained: Math.round((m.followers_gained ?? 0) * 0.45),
}));
const prevCompetitors = demoCompetitors.map((c) => ({ ...c, id: c.id.replace(A, B), audit_id: B }));
// Publicaciones del periodo anterior (agosto-septiembre): misma línea editorial, fechas dentro de ese periodo.
const prevPosts: Post[] = demoPosts
  .filter((p) => p.published_at < "2026-10-24")
  .map((p, i) => {
    const date = addDays(p.published_at, -61);
    return { ...p, id: `demo-post-prev-${i + 1}`, published_at: date, created_at: `${date}T12:00:00.000Z` };
  });

const DEMO_DIAGNOSIS: Partial<Record<CategoryKey, string>> = {
  identidad:
    "NOVA Studio comunica con claridad qué hace y para quién en Instagram, pero el posicionamiento se diluye en LinkedIn y TikTok, donde las biografías son genéricas o inexistentes y los nombres de usuario no coinciden.",
  optimizacion:
    "Instagram está bien optimizado (bio con propuesta de valor, enlace y contacto). TikTok es el perfil más débil: sin biografía, sin enlace y con un avatar que no es el de la marca.",
  contenidos:
    "La parrilla combina formatos con criterio y los carruseles educativos son el contenido que más se guarda. El peso del contenido promocional sin desarrollo resta rendimiento.",
  frecuencia:
    "Instagram cumple la referencia de frecuencia, pero LinkedIn y TikTok publican por debajo de lo necesario para generar tracción sostenida.",
  engagement:
    "TikTok ofrece la mejor tasa de interacción en relación con sus seguidores, mientras que Instagram mantiene una interacción correcta sobre alcance. Las piezas promocionales son las que menos interacción generan.",
  comunidad:
    "La comunidad crece en las tres redes y guarda mucho contenido útil, aunque la conversación (comentarios) aún es moderada.",
  competencia:
    "Frente a sus competidores ficticios de referencia, NOVA Studio tiene menos seguidores y publica con menos frecuencia, pero su engagement es competitivo en Instagram.",
  oportunidades:
    "La principal oportunidad está en convertir el buen rendimiento del vídeo y los carruseles en tráfico cualificado hacia la web, especialmente desde TikTok, que hoy apenas genera clics.",
};

function finalizeDemo(bundle: AuditBundle, narrative: boolean): AuditResult {
  const r = scoreAudit(bundle);
  r.id = `${bundle.audit.id}-result`;
  r.created_at = bundle.audit.created_at;
  if (r.content_analysis) r.content_analysis.generated_at = bundle.audit.created_at;
  if (!narrative) return r;
  r.narrative_source = "demo";
  r.categories = r.categories.map((c) => (DEMO_DIAGNOSIS[c.key] ? { ...c, diagnosis: DEMO_DIAGNOSIS[c.key] as string, narrative_source: "demo" } : c));
  r.executive_summary = `${r.executive_summary} En comparación con la auditoría de septiembre, NOVA Studio ha mejorado en optimización de perfiles y comunidad gracias a una biografía más clara en Instagram y a los carruseles educativos. Las principales palancas pendientes son TikTok (perfil sin optimizar) y el tráfico hacia la web.`;
  r.conclusions = `${r.conclusions} Para una marca de servicios locales como NOVA Studio, el objetivo de captación de leads exige unir el contenido que ya funciona (antes/después y guías de presupuesto) con un recorrido claro hacia la solicitud de visita.`;
  r.competitor_insights = r.competitor_insights.map((ci) => ({
    ...ci,
    takeaway:
      ci.competitor.startsWith("Atelier")
        ? "Su constancia en reels de antes/después marca el estándar de frecuencia en Instagram."
        : ci.competitor.startsWith("Casa Norte")
          ? "Demuestra que los carruseles educativos generan comunidad incluso con poca frecuencia."
          : "El vídeo seriado en TikTok genera gran alcance; NOVA puede adaptarlo con un enfoque más orientado a captación.",
  }));
  return r;
}

export interface DemoDataset {
  brands: Brand[];
  audits: Audit[];
  profiles: SocialProfile[];
  competitors: Competitor[];
  metrics: Metric[];
  posts: Post[];
  results: AuditResult[];
  plans: ActionPlan[];
  items: ActionItem[];
  reports: Report[];
}

export function buildDemoDataset(): DemoDataset {
  const bundleNow: AuditBundle = { brand: demoBrand, audit: demoAudit, profiles: demoProfiles, competitors: demoCompetitors, metrics: demoMetrics, posts: demoPosts };
  const bundlePrev: AuditBundle = { brand: demoBrand, audit: prevAudit, profiles: prevProfiles, competitors: prevCompetitors, metrics: prevMetrics, posts: prevPosts };
  const resultNow = finalizeDemo(bundleNow, true);
  const resultPrev = finalizeDemo(bundlePrev, false);
  const audits = [
    { ...prevAudit, global_score: resultPrev.global_score },
    { ...demoAudit, global_score: resultNow.global_score },
  ];

  const { plan, items } = buildPlanRules(bundleNow, resultNow, "2026-12-01");
  plan.id = "demo-plan-nova";
  plan.narrative_source = "demo";
  plan.created_at = demoAudit.created_at;
  const planItems = items.map((it, i) => ({
    ...it,
    id: `demo-item-${i + 1}`,
    plan_id: plan.id,
    status: (i < 2 ? "completada" : i < 4 ? "en_curso" : "pendiente") as ActionItem["status"],
  }));

  const brand = { ...demoBrand, content_analysis: resultNow.content_analysis };
  const report: Report = {
    id: "demo-report-nova-nov",
    audit_id: A,
    title: "Informe de auditoría · NOVA Studio · Noviembre 2026",
    created_at: "2026-11-28T12:00:00.000Z",
    snapshot: {
      brand,
      audit: audits[1],
      profiles: demoProfiles,
      competitors: demoCompetitors,
      metrics: demoMetrics,
      result: resultNow,
      plan,
      items: planItems,
    },
  };

  return {
    brands: [brand],
    audits,
    profiles: [...prevProfiles, ...demoProfiles],
    competitors: [...prevCompetitors, ...demoCompetitors],
    metrics: [...prevMetrics, ...demoMetrics],
    posts: [...demoPosts, ...prevPosts],
    results: [resultPrev, resultNow],
    plans: [plan],
    items: planItems,
    reports: [report],
  };
}
