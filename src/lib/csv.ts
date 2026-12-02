import { NETWORKS, type Metric, type Network } from "./types";

type MetricKey = Exclude<keyof Metric, "id" | "audit_id" | "network" | "source">;

/** Cabeceras aceptadas (en español o inglés) para cada métrica. */
const HEADER_MAP: Record<string, MetricKey | "network"> = {
  red: "network",
  network: "network",
  plataforma: "network",
  alcance: "reach",
  reach: "reach",
  impresiones: "impressions",
  impressions: "impressions",
  interacciones: "interactions",
  interactions: "interactions",
  engagement: "interactions",
  me_gusta: "likes",
  megusta: "likes",
  likes: "likes",
  comentarios: "comments",
  comments: "comments",
  compartidos: "shares",
  shares: "shares",
  guardados: "saves",
  saves: "saves",
  visualizaciones: "views",
  reproducciones: "views",
  views: "views",
  clics: "clicks",
  clicks: "clicks",
  seguidores_ganados: "followers_gained",
  nuevos_seguidores: "followers_gained",
  followers_gained: "followers_gained",
  publicaciones: "posts_published",
  publicaciones_realizadas: "posts_published",
  posts: "posts_published",
};

const NETWORK_ALIASES: Record<string, Network> = {
  instagram: "instagram",
  ig: "instagram",
  tiktok: "tiktok",
  facebook: "facebook",
  fb: "facebook",
  linkedin: "linkedin",
  youtube: "youtube",
  yt: "youtube",
  x: "x",
  twitter: "x",
};

export const CSV_TEMPLATE =
  "red,alcance,impresiones,interacciones,me_gusta,comentarios,compartidos,guardados,visualizaciones,clics,seguidores_ganados,publicaciones\ninstagram,61200,98400,,2310,162,118,540,41200,386,214,13\nlinkedin,9800,14100,,168,14,21,0,,97,38,4\n";

function splitLine(line: string, delim: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else quoted = !quoted;
    } else if (ch === delim && !quoted) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

export function parseNumber(raw: string): number | null {
  const s = raw.replace(/\s|%/g, "");
  if (!s) return null;
  let n: number;
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) n = Number(s.replace(/\./g, "").replace(",", "."));
  else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) n = Number(s.replace(/,/g, ""));
  else n = Number(s.replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
}

export function parseMetricsCsv(text: string): { rows: (Partial<Record<MetricKey, number | null>> & { network: Network })[]; errors: string[]; ignoredColumns: string[] } {
  const lines = text.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
  const errors: string[] = [];
  if (lines.length < 2) return { rows: [], errors: ["El archivo debe tener una cabecera y al menos una fila."], ignoredColumns: [] };
  const delim = (lines[0].match(/;/g)?.length ?? 0) > (lines[0].match(/,/g)?.length ?? 0) ? ";" : lines[0].includes("\t") ? "\t" : ",";
  const headers = splitLine(lines[0], delim).map((h) =>
    h
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/\s+/g, "_"),
  );
  const mapped = headers.map((h) => HEADER_MAP[h]);
  const ignoredColumns = headers.filter((h, i) => !mapped[i]);
  if (!mapped.includes("network")) return { rows: [], errors: ["Falta la columna «red» con el nombre de la red social."], ignoredColumns };

  const rows: (Partial<Record<MetricKey, number | null>> & { network: Network })[] = [];
  lines.slice(1).forEach((line, idx) => {
    const cells = splitLine(line, delim);
    const netRaw = (cells[mapped.indexOf("network")] ?? "").toLowerCase().trim();
    const network = NETWORK_ALIASES[netRaw];
    if (!network || !NETWORKS.includes(network)) {
      errors.push(`Fila ${idx + 2}: red «${netRaw || "vacía"}» no reconocida.`);
      return;
    }
    const row: Partial<Record<MetricKey, number | null>> & { network: Network } = { network };
    mapped.forEach((key, i) => {
      if (!key || key === "network") return;
      const n = parseNumber(cells[i] ?? "");
      if (n !== null && (Number.isNaN(n) || (key !== "followers_gained" && n < 0))) {
        errors.push(`Fila ${idx + 2}: valor no válido en «${headers[i]}» (${cells[i]}).`);
        return;
      }
      row[key] = n;
    });
    rows.push(row);
  });
  return { rows, errors, ignoredColumns };
}
