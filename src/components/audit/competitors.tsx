"use client";

import { Check, Minus, Swords } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { EmptyState, HelpTip, Notice } from "@/components/page";
import { NarrativeBadge, SourceBadge } from "@/components/badges";
import { NetworkIcon } from "@/components/network-icon";
import { CompareBars } from "@/components/charts/charts";
import { FORMAT_LABELS, NETWORK_LABELS, POST_CATEGORY_LABELS } from "@/lib/labels";
import { networkStats } from "@/lib/scoring/stats";
import { POST_FORMATS, type AuditBundle, type AuditResult, type DataSource, type Network, type PostFormat } from "@/lib/types";
import { fmtNumber, fmtPct } from "@/lib/utils";

interface Row {
  name: string;
  isBrand: boolean;
  network: Network;
  followers: number | null;
  ppw: number | null;
  er: number | null;
  formats: PostFormat[];
  pillars: string[];
  source: DataSource;
  erSource: string;
}

export function buildPositioning(bundle: AuditBundle): Row[] {
  const stats = networkStats(bundle.profiles, bundle.metrics);
  const nets = [...new Set(bundle.competitors.map((c) => c.network))];
  const brandRows: Row[] = nets
    .map((n): Row | null => {
      const p = bundle.profiles.find((x) => x.network === n);
      if (!p) return null;
      const s = stats.find((x) => x.network === n);
      const posts = bundle.posts.filter((x) => x.network === n);
      return {
        name: `${bundle.brand.name} (${NETWORK_LABELS[n]})`,
        isBrand: true,
        network: n,
        followers: p.followers,
        ppw: p.posts_per_week,
        er: s?.engagementRate ?? null,
        formats: [...new Set(posts.map((x) => x.format))],
        pillars: [...new Set(posts.map((x) => POST_CATEGORY_LABELS[x.category]))],
        source: p.source,
        erSource: s?.engagementRate !== null && s?.engagementRate !== undefined ? "Calculado de las métricas" : "Sin métricas",
      };
    })
    .filter((x): x is Row => x !== null);
  const compRows: Row[] = bundle.competitors.map((c) => ({
    name: c.name,
    isBrand: false,
    network: c.network,
    followers: c.followers,
    ppw: c.posts_per_week,
    er: c.engagement_rate,
    formats: c.formats,
    pillars: c.pillars,
    source: c.source,
    erSource: c.engagement_rate !== null ? "Introducido" : "No informado",
  }));
  return [...brandRows, ...compRows];
}

export function CompetitorAnalysis({ bundle, result }: { bundle: AuditBundle; result: AuditResult | null }) {
  if (!bundle.competitors.length)
    return <EmptyState icon={Swords} title="Sin competidores en esta auditoría" description="Edita la auditoría y añade hasta cinco competidores para obtener la comparativa." />;

  const rows = buildPositioning(bundle);
  const comp = result?.categories.find((c) => c.key === "competencia");
  const insights = result?.competitor_insights ?? [];
  const chart = (pick: (r: Row) => number | null) => rows.map((r) => ({ name: r.isBrand ? r.name.replace(` (${NETWORK_LABELS[r.network]})`, ` · ${NETWORK_LABELS[r.network]}`) : r.name.replace(" (ficticio)", ""), value: pick(r), brand: r.isBrand }));
  const highlightNames = (data: ReturnType<typeof chart>) => data.filter((d) => d.brand).map((d) => d.name);

  const followers = chart((r) => r.followers);
  const freq = chart((r) => r.ppw);
  const er = chart((r) => r.er);

  return (
    <div className="space-y-6">
      <Notice>
        Comparativa construida exclusivamente con los datos introducidos. La marca se compara en la misma red que cada competidor; los valores no informados se muestran como «—» y no se estiman.
      </Notice>
      {comp && (
        <Card>
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle>Diagnóstico competitivo</CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant="default">{comp.score === null ? "Datos insuficientes" : `${comp.score}/100`}</Badge>
              <NarrativeBadge source={comp.narrative_source} />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-[14px] leading-relaxed text-ink-soft">{comp.diagnosis}</p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {(
          [
            ["Seguidores", followers, "", "Seguidores en la red principal de cada competidor."],
            ["Publicaciones por semana", freq, "", "Frecuencia declarada."],
            ["Engagement por publicación", er, " %", "Marca: calculado de sus métricas. Competidores: valor introducido."],
          ] as const
        ).map(([title, data, unit, help]) => (
          <Card key={title}>
            <CardHeader>
              <CardTitle className="flex items-center gap-1.5">
                {title}
                <HelpTip content={help} />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CompareBars data={data.map((d) => ({ name: d.name, value: d.value }))} unit={unit} highlight={highlightNames(data)[0]} height={220} />
              {highlightNames(data).length > 1 && <p className="mt-1 text-[11.5px] text-muted">Resaltada la primera red de la marca.</p>}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tabla de posicionamiento</CardTitle>
          <CardDescription>Datos de la marca y de cada competidor, con su origen.</CardDescription>
        </CardHeader>
        <Table>
          <THead>
            <TR>
              <TH>Marca</TH>
              <TH>Red</TH>
              <TH className="text-right">Seguidores</TH>
              <TH className="text-right">Publ./sem.</TH>
              <TH className="text-right">Engagement</TH>
              <TH>Pilares</TH>
              <TH>Origen</TH>
            </TR>
          </THead>
          <TBody>
            {rows.map((r) => (
              <TR key={r.name} className={r.isBrand ? "bg-lime-soft/50 hover:bg-lime-soft/70" : ""}>
                <TD className="font-medium">{r.name}</TD>
                <TD>
                  <NetworkIcon network={r.network} size="sm" />
                </TD>
                <TD className="text-right tabular-nums">{fmtNumber(r.followers)}</TD>
                <TD className="text-right tabular-nums">{r.ppw ?? "—"}</TD>
                <TD className="text-right tabular-nums" title={r.erSource}>
                  {fmtPct(r.er, 2)}
                </TD>
                <TD className="max-w-[220px] truncate text-[12.5px] text-ink-soft">{r.pillars.join(", ") || "—"}</TD>
                <TD>
                  <SourceBadge source={r.source} />
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Formatos utilizados</CardTitle>
          <CardDescription>Marca: según publicaciones registradas en esa red. Competidores: según lo introducido.</CardDescription>
        </CardHeader>
        <Table>
          <THead>
            <TR>
              <TH>Formato</TH>
              {rows.map((r) => (
                <TH key={r.name} className="text-center">
                  {r.isBrand ? NETWORK_LABELS[r.network] : r.name.replace(" (ficticio)", "")}
                  {r.isBrand && <span className="block text-[10.5px] text-lime-ink">Marca</span>}
                </TH>
              ))}
            </TR>
          </THead>
          <TBody>
            {POST_FORMATS.map((f) => (
              <TR key={f}>
                <TD className="font-medium">{FORMAT_LABELS[f]}</TD>
                {rows.map((r) => (
                  <TD key={r.name} className="text-center">
                    {r.formats.includes(f) ? <Check className="mx-auto h-4 w-4 text-lime-strong" strokeWidth={3} /> : <Minus className="mx-auto h-4 w-4 text-line" />}
                  </TD>
                ))}
              </TR>
            ))}
          </TBody>
        </Table>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {bundle.competitors.map((c) => {
          const ins = insights.find((i) => i.competitor === c.name);
          const strengths = ins?.strengths.length ? ins.strengths : c.strengths.split(/;|\n/).map((s) => s.trim()).filter(Boolean);
          const weaknesses = ins?.weaknesses.length ? ins.weaknesses : c.weaknesses.split(/;|\n/).map((s) => s.trim()).filter(Boolean);
          return (
            <Card key={c.id}>
              <CardHeader className="flex-row items-center gap-3">
                <NetworkIcon network={c.network} />
                <div className="min-w-0">
                  <CardTitle className="truncate">{c.name}</CardTitle>
                  <CardDescription className="truncate">{c.website || c.sector}</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-[13px]">
                <div>
                  <p className="mb-1 text-[11.5px] font-medium uppercase tracking-wider text-muted">Fortalezas</p>
                  {strengths.length ? strengths.map((s, i) => <p key={i} className="text-ink-soft">+ {s}</p>) : <p className="text-muted">No informadas</p>}
                </div>
                <div>
                  <p className="mb-1 text-[11.5px] font-medium uppercase tracking-wider text-muted">Debilidades</p>
                  {weaknesses.length ? weaknesses.map((s, i) => <p key={i} className="text-ink-soft">– {s}</p>) : <p className="text-muted">No informadas</p>}
                </div>
                {ins?.takeaway && <p className="rounded-md bg-muted-bg px-3 py-2 text-ink-soft">{ins.takeaway}</p>}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
