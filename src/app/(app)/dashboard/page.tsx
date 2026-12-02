"use client";

import Link from "next/link";
import { ArrowUpRight, ClipboardList, FileText, Gauge, Lightbulb, ListChecks, Plus, Sparkles } from "lucide-react";
import { useData, useQuery } from "@/components/providers";
import { EmptyState, ErrorState, PageHeader, StatCard } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ScorePill, ScoreRing } from "@/components/score";
import { ScoreTrendChart } from "@/components/charts/charts";
import { DemoBadge } from "@/components/badges";
import { Badge } from "@/components/ui/badge";
import { CATEGORY_LABELS } from "@/lib/labels";
import { fmtDate } from "@/lib/utils";

function greeting() {
  const h = new Date().getHours();
  return h < 13 ? "Buenos días" : h < 21 ? "Buenas tardes" : "Buenas noches";
}

export default function DashboardPage() {
  const { displayName } = useData();
  const q = useQuery(async (s) => {
    const [audits, results, plans, reports] = await Promise.all([s.listAudits(), s.listResults(), s.listPlans(), s.listReports()]);
    return { audits, results, plans, reports };
  });

  if (q.loading && !q.data) return <DashboardSkeleton />;
  if (q.error) return <ErrorState message={q.error} />;
  const { audits, results, plans, reports } = q.data!;

  const completed = audits.filter((a) => a.status === "completed");
  // Última auditoría completada por marca.
  const latestByBrand = new Map<string, (typeof audits)[number]>();
  [...completed].sort((a, b) => a.created_at.localeCompare(b.created_at)).forEach((a) => latestByBrand.set(a.brand_id, a));
  const latest = [...latestByBrand.values()];
  const scored = latest.filter((a) => a.global_score !== null);
  const avg = scored.length ? Math.round(scored.reduce((s, a) => s + (a.global_score as number), 0) / scored.length) : null;
  const latestResults = latest.map((a) => results.find((r) => r.audit_id === a.id)).filter(Boolean);
  const opportunities = latestResults.reduce((s, r) => s + r!.categories.reduce((x, c) => x + c.problems.length, 0), 0);
  const allItems = plans.flatMap((p) => p.items);
  const done = allItems.filter((i) => i.status === "completada").length;

  // Evolución: una serie por marca.
  const brands = [...new Set(completed.map((a) => a.brand_name))];
  const trend = [...completed]
    .filter((a) => a.global_score !== null)
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((a) => ({ label: fmtDate(a.created_at, { day: "numeric", month: "short" }), [a.brand_name]: a.global_score }));

  // Áreas a priorizar en las últimas auditorías.
  const weakAreas = latestResults
    .flatMap((r) => r!.categories.filter((c) => c.priority === "alta").map((c) => ({ c, audit: latest.find((a) => a.id === r!.audit_id)! })))
    .slice(0, 5);

  const header = (
    <PageHeader
      title={`${greeting()}${displayName ? `, ${displayName}` : ""}`}
      description="Resumen de tus auditorías, puntuaciones y planes de acción."
      actions={
        <Button asChild variant="accent">
          <Link href="/auditorias/nueva">
            <Plus />
            Nueva auditoría
          </Link>
        </Button>
      }
    />
  );

  if (!audits.length)
    return (
      <>
        {header}
        <EmptyState
          icon={Sparkles}
          title="Aún no tienes auditorías"
          description="Crea tu primera auditoría: introduce los datos de la marca, sus redes, competidores y métricas, y obtén un diagnóstico puntuado con plan de acción."
          action={
            <Button asChild variant="accent">
              <Link href="/auditorias/nueva">
                <Plus />
                Crear la primera auditoría
              </Link>
            </Button>
          }
        />
      </>
    );

  return (
    <>
      {header}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Auditorías realizadas" value={completed.length} sub={`${audits.length - completed.length} en borrador o en curso`} icon={ClipboardList} />
        <StatCard label="Puntuación media" value={avg ?? "—"} sub={`Última auditoría de ${latest.length} marca${latest.length === 1 ? "" : "s"}`} icon={Gauge} help="Media de la puntuación global de la última auditoría completada de cada marca." />
        <StatCard label="Oportunidades de mejora" value={opportunities} sub="Problemas detectados en las últimas auditorías" icon={Lightbulb} />
        <StatCard label="Acciones completadas" value={`${done}/${allItems.length}`} sub="En los planes de acción activos" icon={ListChecks} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Evolución de las puntuaciones</CardTitle>
            <CardDescription>Puntuación global de cada auditoría completada, por fecha.</CardDescription>
          </CardHeader>
          <CardContent>
            {trend.length ? (
              <ScoreTrendChart data={trend} series={brands} />
            ) : (
              <p className="py-16 text-center text-sm text-muted">Completa una auditoría para ver la evolución.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Prioridades detectadas</CardTitle>
            <CardDescription>Categorías con puntuación crítica.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {weakAreas.length ? (
              weakAreas.map(({ c, audit }, i) => (
                <Link key={i} href={`/auditorias/${audit.id}?tab=categorias`} className="flex items-center justify-between gap-3 rounded-md border border-line px-3 py-2.5 transition-colors hover:bg-muted-bg/60">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-ink">{CATEGORY_LABELS[c.key]}</p>
                    <p className="truncate text-[12px] text-muted">{audit.brand_name}</p>
                  </div>
                  <ScorePill score={c.score} />
                </Link>
              ))
            ) : (
              <p className="text-sm text-muted">No hay categorías en estado crítico.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Auditorías recientes</CardTitle>
              <CardDescription>Últimas auditorías creadas o actualizadas.</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/auditorias">
                Ver todas <ArrowUpRight />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="divide-y divide-line">
            {audits.slice(0, 5).map((a) => (
              <Link key={a.id} href={a.status === "completed" ? `/auditorias/${a.id}` : `/auditorias/${a.id}/editar`} className="flex items-center gap-4 py-3 transition-colors first:pt-0 hover:opacity-80">
                <ScoreRing score={a.global_score} size={44} stroke={4} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-[13.5px] font-medium text-ink">{a.brand_name}</p>
                    {a.is_demo && <DemoBadge />}
                  </div>
                  <p className="truncate text-[12.5px] text-muted">
                    {a.title} · {fmtDate(a.created_at)}
                  </p>
                </div>
                <Badge variant={a.status === "completed" ? "lime" : a.status === "failed" ? "danger" : "outline"}>
                  {a.status === "completed" ? "Completada" : a.status === "analyzing" ? "Analizando" : a.status === "failed" ? "Error" : "Borrador"}
                </Badge>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Últimos informes</CardTitle>
              <CardDescription>Informes generados para clientes.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {reports.length ? (
              reports.slice(0, 4).map((r) => (
                <Link key={r.id} href={`/informes/${r.id}`} className="flex items-start gap-3 rounded-md p-2 transition-colors hover:bg-muted-bg/70">
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
                  <div className="min-w-0">
                    <p className="line-clamp-2 text-[13px] font-medium text-ink">{r.title}</p>
                    <p className="text-[12px] text-muted">{fmtDate(r.created_at)}</p>
                  </div>
                </Link>
              ))
            ) : (
              <p className="text-sm text-muted">Aún no has generado informes.</p>
            )}
            <Button asChild variant="outline" size="sm" className="mt-2 w-full">
              <Link href="/informes">Ir a informes</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div>
      <Skeleton className="mb-2 h-7 w-64" />
      <Skeleton className="mb-8 h-4 w-80" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-[104px]" />
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-[320px] lg:col-span-2" />
        <Skeleton className="h-[320px]" />
      </div>
    </div>
  );
}
