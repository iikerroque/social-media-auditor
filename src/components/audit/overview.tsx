"use client";

import * as React from "react";
import { AlertTriangle, ChevronDown, Lightbulb, TriangleAlert, CheckCircle2, CircleMinus } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { HelpTip, Notice } from "@/components/page";
import { NarrativeBadge, PriorityBadge, ScoredByRulesBadge } from "@/components/badges";
import { ScoreBar, ScorePill, ScoreRing } from "@/components/score";
import { CategoryBars, CategoryRadar } from "@/components/charts/charts";
import { CATEGORY_LABELS, CATEGORY_SHORT, scoreLevel } from "@/lib/labels";
import { CATEGORY_WEIGHTS } from "@/lib/scoring/benchmarks";
import type { AuditBundle, AuditResult, CategoryResult } from "@/lib/types";
import { cn, fmtDate, fmtNumber } from "@/lib/utils";

export function OverviewTab({ bundle, result }: { bundle: AuditBundle; result: AuditResult }) {
  const lvl = scoreLevel(result.global_score);
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="flex flex-col items-center justify-center gap-3 p-6 text-center">
          <ScoreRing score={result.global_score} size={150} stroke={11} label="de 100" />
          <div>
            <p className="text-[15px] font-semibold text-ink">Puntuación global de presencia digital</p>
            <p className="text-[13px] text-muted">
              {lvl.label} · cobertura de datos {result.data_coverage} %
              <HelpTip className="ml-1 align-middle" content="Media ponderada de las categorías con datos suficientes. La cobertura indica qué parte del modelo de puntuación se ha podido evaluar con los datos aportados." />
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-1.5">
            <ScoredByRulesBadge />
            {result.provisional && <Badge variant="warn">Provisional</Badge>}
          </div>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle>Resumen ejecutivo</CardTitle>
            <NarrativeBadge source={result.narrative_source} model={result.model} />
          </CardHeader>
          <CardContent>
            <p className="text-[14px] leading-relaxed text-ink-soft">{result.executive_summary}</p>
            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 text-[12.5px] sm:grid-cols-4">
              <Meta k="Perfiles" v={bundle.profiles.length} />
              <Meta k="Seguidores (declarados)" v={fmtNumber(bundle.profiles.reduce((a, p) => a + (p.followers ?? 0), 0))} />
              <Meta k="Publicaciones analizadas" v={bundle.posts.length} />
              <Meta k="Competidores" v={bundle.competitors.length} />
            </div>
          </CardContent>
        </Card>
      </div>

      {result.warnings.length > 0 && (
        <Notice tone="warn" icon={AlertTriangle}>
          <p className="font-medium text-ink">Limitaciones del análisis</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {result.warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </Notice>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Puntuación por categoría</CardTitle>
            <CardDescription>Las categorías sin datos suficientes aparecen en gris y no cuentan en la media.</CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryBars data={result.categories.map((c) => ({ name: CATEGORY_SHORT[c.key], score: c.score }))} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Perfil de la marca</CardTitle>
            <CardDescription>Vista global de fortalezas y debilidades.</CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryRadar data={result.categories.map((c) => ({ category: CATEGORY_SHORT[c.key], actual: c.score ?? 0 }))} keys={[{ key: "actual", label: "Puntuación" }]} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ListCard title="Problemas detectados" icon={TriangleAlert} tone="danger" items={result.key_problems} empty="No se han detectado problemas relevantes con los datos aportados." />
        <ListCard title="Oportunidades de crecimiento" icon={Lightbulb} tone="lime" items={result.opportunities} empty="Sin oportunidades identificadas." />
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Conclusiones</CardTitle>
          <span className="text-[12px] text-muted">Análisis del {fmtDate(result.created_at)}</span>
        </CardHeader>
        <CardContent>
          <p className="text-[14px] leading-relaxed text-ink-soft">{result.conclusions}</p>
        </CardContent>
      </Card>
    </div>
  );
}

function Meta({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div>
      <p className="text-muted">{k}</p>
      <p className="mt-0.5 text-[15px] font-semibold tabular-nums text-ink">{v}</p>
    </div>
  );
}

export function ListCard({ title, icon: Icon, items, empty, tone }: { title: string; icon: React.ElementType; items: string[]; empty: string; tone: "danger" | "lime" | "ink" }) {
  return (
    <Card>
      <CardHeader className="flex-row items-center gap-2">
        <Icon className={cn("h-4 w-4", tone === "danger" ? "text-danger" : tone === "lime" ? "text-lime-strong" : "text-ink")} />
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length ? (
          <ul className="space-y-2.5">
            {items.map((t, i) => (
              <li key={i} className="flex gap-2.5 text-[13.5px] leading-relaxed text-ink-soft">
                <span className={cn("mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full", tone === "danger" ? "bg-danger" : tone === "lime" ? "bg-lime-strong" : "bg-ink")} />
                {t}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">{empty}</p>
        )}
      </CardContent>
    </Card>
  );
}

export function CategoriesTab({ result }: { result: AuditResult }) {
  return (
    <div className="space-y-4">
      {result.categories.map((c) => (
        <CategoryCard key={c.key} c={c} />
      ))}
    </div>
  );
}

function CategoryCard({ c }: { c: CategoryResult }) {
  const [open, setOpen] = React.useState(false);
  return (
    <Card>
      <div className="flex flex-col gap-4 p-5 md:flex-row md:items-start">
        <ScoreRing score={c.score} size={72} stroke={6} className="shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[16px] font-semibold text-ink">{CATEGORY_LABELS[c.key]}</h3>
            {c.score === null ? <Badge variant="outline">Datos insuficientes</Badge> : <PriorityBadge priority={c.priority} />}
            <NarrativeBadge source={c.narrative_source} />
          </div>
          <p className="mt-1 text-[12px] text-muted">
            Peso en la puntuación global: {CATEGORY_WEIGHTS[c.key]} % · Criterios evaluables: {c.coverage} %
          </p>
          <p className="mt-3 text-[14px] leading-relaxed text-ink-soft">{c.diagnosis}</p>
        </div>
      </div>
      <div className="grid gap-px border-t border-line bg-line md:grid-cols-3">
        <Column title="Aspectos positivos" items={c.positives} dot="bg-lime-strong" empty="Ninguno destacable con los datos actuales." />
        <Column title="Problemas detectados" items={c.problems} dot="bg-danger" empty="Sin problemas relevantes." />
        <Column title="Recomendaciones" items={c.recommendations} dot="bg-ink" empty="Sin recomendaciones." />
      </div>
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between border-t border-line px-5 py-3 text-[13px] font-medium text-ink-soft transition-colors hover:bg-muted-bg/50">
        Criterios de puntuación ({c.criteria.length})
        <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="border-t border-line px-5 py-3 animate-in fade-in-0">
          <ul className="divide-y divide-line">
            {c.criteria.map((cr) => (
              <li key={cr.id} className="grid gap-1 py-2.5 md:grid-cols-[1fr_120px] md:gap-6">
                <div>
                  <div className="flex items-center gap-2 text-[13px] font-medium text-ink">
                    {cr.evaluable ? cr.points / cr.max >= 0.7 ? <CheckCircle2 className="h-4 w-4 text-lime-strong" /> : <TriangleAlert className="h-4 w-4 text-warn" /> : <CircleMinus className="h-4 w-4 text-muted" />}
                    <span className="text-muted">{cr.id}</span> {cr.label}
                  </div>
                  <p className="mt-0.5 pl-6 text-[12.5px] text-muted">{cr.evidence}</p>
                </div>
                <div className="pl-6 md:pl-0">
                  {cr.evaluable ? (
                    <>
                      <p className="text-right text-[12.5px] tabular-nums text-ink">
                        {cr.points} / {cr.max}
                      </p>
                      <ScoreBar score={(cr.points / cr.max) * 100} className="mt-1" />
                    </>
                  ) : (
                    <p className="text-right text-[12px] text-muted">No evaluable</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

function Column({ title, items, dot, empty }: { title: string; items: string[]; dot: string; empty: string }) {
  return (
    <div className="bg-surface p-5">
      <p className="mb-2.5 text-[12px] font-medium uppercase tracking-wider text-muted">{title}</p>
      {items.length ? (
        <ul className="space-y-2">
          {items.map((t, i) => (
            <li key={i} className="flex gap-2 text-[13px] leading-relaxed text-ink-soft">
              <span className={cn("mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full", dot)} />
              {t}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[13px] text-muted">{empty}</p>
      )}
    </div>
  );
}

export { ScorePill };
