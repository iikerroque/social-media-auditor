import { PageHeader, Notice } from "@/components/page";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CATEGORY_LABELS, NETWORK_LABELS, SOURCE_LABELS } from "@/lib/labels";
import { CATEGORY_WEIGHTS, ENGAGEMENT_REFERENCE, FREQUENCY_REFERENCE, MIN_CATEGORY_COVERAGE, MIN_GLOBAL_COVERAGE, SCORE_BANDS } from "@/lib/scoring/benchmarks";
import { CRITERIA } from "@/lib/scoring/criteria";
import { CATEGORY_KEYS, DATA_SOURCES, NETWORKS } from "@/lib/types";

export const metadata = { title: "Metodología" };

export default function MethodologyPage() {
  return (
    <>
      <PageHeader
        title="Metodología de puntuación"
        description="Cómo se calcula cada puntuación. Los criterios son deterministas: con los mismos datos se obtiene siempre la misma puntuación."
        crumbs={[{ label: "Inicio", href: "/dashboard" }, { label: "Metodología" }]}
      />
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader><CardTitle>1. Criterios por categoría</CardTitle></CardHeader>
            <CardContent className="text-[13px] leading-relaxed text-ink-soft">
              Cada categoría suma 100 puntos repartidos entre varios criterios. La puntuación es la proporción de puntos obtenidos sobre los puntos <strong>evaluables</strong>.
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>2. Datos insuficientes</CardTitle></CardHeader>
            <CardContent className="text-[13px] leading-relaxed text-ink-soft">
              Si menos del {MIN_CATEGORY_COVERAGE} % de los puntos de una categoría se puede evaluar, la categoría no recibe puntuación y se excluye de la media. No se rellenan datos ausentes.
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>3. Puntuación global</CardTitle></CardHeader>
            <CardContent className="text-[13px] leading-relaxed text-ink-soft">
              Media ponderada de las categorías puntuadas. Si la cobertura de datos ponderada es inferior al {MIN_GLOBAL_COVERAGE} %, se marca como provisional.
            </CardContent>
          </Card>
        </div>

        <Notice>
          La IA (Claude) no asigna puntuaciones. Recibe los criterios ya calculados y redacta el diagnóstico, los aspectos positivos, los problemas y las recomendaciones, con la instrucción de no inventar cifras. Sin IA configurada, el motor de reglas genera estos textos a partir de los criterios.
        </Notice>

        <Card>
          <CardHeader><CardTitle>Pesos y niveles</CardTitle></CardHeader>
          <CardContent className="grid gap-6 md:grid-cols-2">
            <ul className="space-y-1.5 text-[13px]">
              {CATEGORY_KEYS.map((k) => (
                <li key={k} className="flex justify-between border-b border-line pb-1.5 last:border-0">
                  <span className="text-ink-soft">{CATEGORY_LABELS[k]}</span>
                  <span className="font-medium tabular-nums text-ink">{CATEGORY_WEIGHTS[k]} %</span>
                </li>
              ))}
            </ul>
            <div className="space-y-3">
              {SCORE_BANDS.map((b) => (
                <div key={b.label} className="rounded-md border border-line p-3 text-[13px]">
                  <p className="font-medium text-ink">{b.label} · {b.min === 0 ? "0-49" : b.min === 50 ? "50-74" : "75-100"}</p>
                  <p className="text-muted">{b.description}</p>
                </div>
              ))}
              <p className="text-[12.5px] text-muted">Prioridad de cada categoría: alta (&lt; 50), media (50-74), baja (≥ 75).</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Valores de referencia internos</CardTitle>
            <CardDescription>Umbrales orientativos usados por los criterios de frecuencia y engagement. No son medias de mercado verificadas; se documentan para que la puntuación sea transparente y pueden ajustarse en el código (lib/scoring/benchmarks.ts).</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-2 text-[13px] sm:grid-cols-6">
              {NETWORKS.map((n) => (
                <div key={n} className="rounded-md border border-line p-3">
                  <p className="font-medium text-ink">{NETWORK_LABELS[n]}</p>
                  <p className="mt-1 text-muted">{FREQUENCY_REFERENCE[n].min} publ./sem.</p>
                  <p className="text-muted">{ENGAGEMENT_REFERENCE[n].toLocaleString("es-ES")} % engag.</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {CATEGORY_KEYS.map((k) => (
          <Card key={k}>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>{CATEGORY_LABELS[k]}</CardTitle>
              <Badge>Peso {CATEGORY_WEIGHTS[k]} %</Badge>
            </CardHeader>
            <CardContent className="divide-y divide-line">
              {CRITERIA.filter((c) => c.category === k).map((c) => (
                <div key={c.id} className="grid gap-1 py-3 md:grid-cols-[1fr_2fr_70px] md:gap-6">
                  <p className="text-[13px] font-medium text-ink"><span className="text-muted">{c.id}</span> {c.label}</p>
                  <div className="text-[12.5px] text-ink-soft">
                    <p>{c.rule}</p>
                    <p className="mt-0.5 text-muted">Requiere: {c.requires}</p>
                  </div>
                  <p className="text-[13px] font-medium tabular-nums text-ink md:text-right">{c.max} pts</p>
                </div>
              ))}
            </CardContent>
          </Card>
        ))}

        <Card>
          <CardHeader><CardTitle>Origen de los datos</CardTitle><CardDescription>Cada dato se etiqueta con su procedencia.</CardDescription></CardHeader>
          <CardContent className="grid gap-2 text-[13px] sm:grid-cols-2">
            {DATA_SOURCES.map((s) => (
              <p key={s} className="text-ink-soft"><strong className="text-ink">{SOURCE_LABELS[s]}</strong></p>
            ))}
            <p className="text-ink-soft"><strong className="text-ink">Calculado</strong>: indicador derivado con una fórmula fija.</p>
            <p className="text-ink-soft"><strong className="text-ink">Evaluación cualitativa de IA</strong>: texto interpretativo, nunca una cifra.</p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
