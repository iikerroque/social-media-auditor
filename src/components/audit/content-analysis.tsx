"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { NarrativeBadge } from "@/components/badges";
import { Donut, GroupedBars } from "@/components/charts/charts";
import { ListCard } from "./overview";
import { FORMAT_LABELS, POST_CATEGORY_LABELS } from "@/lib/labels";
import { postInteractions, shareBy } from "@/lib/scoring/stats";
import { POST_FORMATS, type ContentAnalysis, type Post } from "@/lib/types";
import { fmtDate, round } from "@/lib/utils";
import { Lightbulb, Target, SearchX } from "lucide-react";

/** Gráficos calculados directamente a partir de las publicaciones registradas. */
export function ContentCharts({ posts }: { posts: Post[] }) {
  const formats = shareBy(posts.map((p) => p.format)).map((f) => ({ name: FORMAT_LABELS[f.key], value: f.count }));
  const cats = shareBy(posts.map((p) => p.category)).map((f) => ({ name: POST_CATEGORY_LABELS[f.key], value: f.count }));
  const perf = POST_FORMATS.map((f) => {
    const list = posts.filter((p) => p.format === f);
    const vals = list.map(postInteractions).filter((x): x is number => x !== null);
    return { name: FORMAT_LABELS[f], interacciones: vals.length ? round(vals.reduce((a, b) => a + b, 0) / vals.length) : null, n: list.length };
  }).filter((x) => x.n > 0);
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card>
        <CardHeader>
          <CardTitle>Formatos</CardTitle>
          <CardDescription>Distribución de {posts.length} publicaciones</CardDescription>
        </CardHeader>
        <CardContent>
          <Donut data={formats} height={150} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Categorías</CardTitle>
          <CardDescription>Pilares asignados al registrar</CardDescription>
        </CardHeader>
        <CardContent>
          <Donut data={cats} height={150} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Interacciones medias por formato</CardTitle>
          <CardDescription>Me gusta + comentarios + compartidos + guardados</CardDescription>
        </CardHeader>
        <CardContent>
          <GroupedBars data={perf} keys={[{ key: "interacciones", label: "Interacciones" }]} height={190} />
        </CardContent>
      </Card>
    </div>
  );
}

export function ContentAnalysisView({ analysis }: { analysis: ContentAnalysis }) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Pilares de contenido</CardTitle>
            <CardDescription>
              Basado en {analysis.post_count} publicaciones · {fmtDate(analysis.generated_at)}
            </CardDescription>
          </div>
          <NarrativeBadge source={analysis.narrative_source} />
        </CardHeader>
        <CardContent className="space-y-3">
          {analysis.pillars.map((p) => (
            <div key={p.name}>
              <div className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className="font-medium text-ink">{p.name}</span>
                <span className="tabular-nums text-muted">{p.share} %</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted-bg">
                <div className="h-full rounded-full bg-ink" style={{ width: `${p.share}%` }} />
              </div>
              {p.description && <p className="mt-1 text-[12.5px] text-muted">{p.description}</p>}
            </div>
          ))}
          {analysis.themes.length > 0 && (
            <div className="border-t border-line pt-4">
              <p className="mb-2 text-[12px] font-medium uppercase tracking-wider text-muted">Temáticas predominantes</p>
              <div className="flex flex-wrap gap-1.5">
                {analysis.themes.map((t) => (
                  <Badge key={t} variant="default" className="px-2 py-1 text-[12px]">
                    {t}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Calidad del mensaje</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[13.5px] leading-relaxed text-ink-soft">{analysis.message_quality}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex-row items-center gap-2">
            <Target className="h-4 w-4 text-ink" />
            <CardTitle>Coherencia con el público objetivo</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[13.5px] leading-relaxed text-ink-soft">{analysis.audience_fit}</p>
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <ListCard title="Carencias" icon={SearchX} tone="danger" items={analysis.gaps} empty="No se detectan carencias." />
        <ListCard title="Oportunidades de contenido" icon={Lightbulb} tone="lime" items={analysis.opportunities} empty="—" />
        <ListCard title="Recomendaciones editoriales" icon={Target} tone="ink" items={analysis.recommendations} empty="—" />
      </div>
    </div>
  );
}
