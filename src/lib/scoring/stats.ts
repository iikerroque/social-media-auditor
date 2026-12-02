import type { Competitor, Metric, Network, Post, SocialProfile } from "../types";
import { round, sum } from "../utils";
import { CTA_PATTERNS } from "./benchmarks";

const has = (v: number | null | undefined): v is number => typeof v === "number" && Number.isFinite(v);

/** Interacciones de una fila de métricas: usa el total declarado o la suma de sus componentes. */
export function metricInteractions(m: Metric): number | null {
  if (has(m.interactions)) return m.interactions;
  const parts = [m.likes, m.comments, m.shares, m.saves];
  if (parts.some(has)) return sum(parts);
  return null;
}

export interface NetworkStats {
  network: Network;
  followers: number | null;
  postsPerWeek: number | null;
  interactions: number | null;
  postsPublished: number | null;
  reach: number | null;
  clicks: number | null;
  followersGained: number | null;
  comments: number | null;
  sharesSaves: number | null;
  /** Interacciones por publicación / seguidores (%). Solo si hay datos suficientes. */
  engagementRate: number | null;
  /** Interacciones / alcance (%). */
  reachEngagement: number | null;
  /** Seguidores ganados / seguidores (%). */
  growthRate: number | null;
  /** Clics / alcance (%). */
  ctr: number | null;
}

export function networkStats(profiles: SocialProfile[], metrics: Metric[]): NetworkStats[] {
  return profiles.map((p) => {
    const m = metrics.find((x) => x.network === p.network);
    const interactions = m ? metricInteractions(m) : null;
    const posts = m && has(m.posts_published) ? m.posts_published : null;
    const followers = has(p.followers) ? p.followers : null;
    const reach = m && has(m.reach) ? m.reach : null;
    const clicks = m && has(m.clicks) ? m.clicks : null;
    const gained = m && has(m.followers_gained) ? m.followers_gained : null;
    const comments = m && has(m.comments) ? m.comments : null;
    const sharesSaves = m && (has(m.shares) || has(m.saves)) ? sum([m.shares, m.saves]) : null;
    return {
      network: p.network,
      followers,
      postsPerWeek: has(p.posts_per_week) ? p.posts_per_week : null,
      interactions,
      postsPublished: posts,
      reach,
      clicks,
      followersGained: gained,
      comments,
      sharesSaves,
      engagementRate:
        interactions !== null && posts && followers ? round((interactions / posts / followers) * 100, 2) : null,
      reachEngagement: interactions !== null && reach ? round((interactions / reach) * 100, 2) : null,
      growthRate: gained !== null && followers ? round((gained / followers) * 100, 2) : null,
      ctr: clicks !== null && reach ? round((clicks / reach) * 100, 2) : null,
    };
  });
}

export function postInteractions(p: Post): number | null {
  const parts = [p.likes, p.comments, p.shares, p.saves];
  if (!parts.some(has)) return null;
  return sum(parts);
}

export function hasCTA(text: string): boolean {
  const t = text.toLowerCase();
  return CTA_PATTERNS.some((w) => new RegExp(`(^|[^\\p{L}])${w}([^\\p{L}]|$)`, "u").test(t));
}

export function shareBy<T extends string>(items: T[]): { key: T; count: number; share: number }[] {
  const map = new Map<T, number>();
  items.forEach((i) => map.set(i, (map.get(i) ?? 0) + 1));
  return [...map.entries()]
    .map(([key, count]) => ({ key, count, share: items.length ? round((count / items.length) * 100, 1) : 0 }))
    .sort((a, b) => b.count - a.count);
}

const STOPWORDS = new Set(
  (
    "a al algo ante antes como con contra cual cuando de del desde donde dos el ella ellas ellos en entre era es esa ese eso esta este esto estos estas fue ha hay la las le les lo los mas más me mi mis muy no nos nuestra nuestro nuestros nuestras o os otra otro para pero por porque que qué se ser si sí sin sobre su sus también te tu tus un una uno unos unas y ya yo hoy aquí cada todo toda todos todas este esta nuevo nueva vez tiene tienen hace hacer puede pueden link enlace bio más mejor antes después nuestro gracias"
  ).split(/\s+/),
);

/** Palabras más frecuentes de los textos (temáticas observables, sin interpretación). */
export function topKeywords(texts: string[], limit = 8): { word: string; count: number }[] {
  const map = new Map<string, number>();
  texts.forEach((t) => {
    const words = new Set(
      t
        .toLowerCase()
        .replace(/https?:\/\/\S+/g, " ")
        .replace(/[#@]/g, " ")
        .split(/[^\p{L}]+/u)
        .filter((w) => w.length >= 5 && !STOPWORDS.has(w)),
    );
    words.forEach((w) => map.set(w, (map.get(w) ?? 0) + 1));
  });
  return [...map.entries()]
    .filter(([, c]) => c >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([word, count]) => ({ word, count }));
}

export function normalizeHandle(h: string): string {
  return h
    .trim()
    .toLowerCase()
    .replace(/^@/, "")
    .replace(/[^a-z0-9]/g, "");
}

export function competitorNetworkComparison(
  competitors: Competitor[],
  stats: NetworkStats[],
): {
  name: string;
  network: Network;
  followersRatio: number | null;
  frequencyRatio: number | null;
  engagementRatio: number | null;
}[] {
  return competitors.map((c) => {
    const s = stats.find((x) => x.network === c.network);
    const ratio = (a: number | null | undefined, b: number | null | undefined) =>
      has(a) && has(b) && b > 0 ? round(a / b, 2) : null;
    return {
      name: c.name,
      network: c.network,
      followersRatio: ratio(s?.followers, c.followers),
      frequencyRatio: ratio(s?.postsPerWeek, c.posts_per_week),
      engagementRatio: ratio(s?.engagementRate, c.engagement_rate),
    };
  });
}
