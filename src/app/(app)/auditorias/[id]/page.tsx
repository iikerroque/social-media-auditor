"use client";

import * as React from "react";
import { use } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { BarChart3, Database, FileDown, GitCompareArrows, Image as ImageIcon, LayoutList, ListChecks, Loader2, Pencil, RefreshCw, Swords } from "lucide-react";
import { useData, useQuery } from "@/components/providers";
import { EmptyState, ErrorState, PageHeader } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { DemoBadge } from "@/components/badges";
import { NetworkIcon } from "@/components/network-icon";
import { OverviewTab, CategoriesTab } from "@/components/audit/overview";
import { ContentAnalysisView, ContentCharts } from "@/components/audit/content-analysis";
import { CompetitorAnalysis } from "@/components/audit/competitors";
import { PlanView } from "@/components/audit/plan";
import { DataTab } from "@/components/audit/data-tab";
import { generateReport } from "@/lib/report";
import { fmtDate } from "@/lib/utils";

function AuditDetail({ id }: { id: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const { store, refresh } = useData();
  const [busy, setBusy] = React.useState(false);
  const q = useQuery(
    async (s) => {
      const [bundle, result, plan, audits] = await Promise.all([s.getAuditBundle(id), s.getResult(id), s.getPlan(id), s.listAudits()]);
      return { bundle, result, plan, audits };
    },
    [id],
  );
  const tab = params.get("tab") ?? "resumen";

  if (q.loading && !q.data)
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-72" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-[420px]" />
      </div>
    );
  if (q.error) return <ErrorState message={q.error} />;
  const { bundle, result, plan, audits } = q.data!;
  if (!bundle) return <ErrorState message="No se ha encontrado la auditoría." />;

  const previous = audits
    .filter((a) => a.brand_id === bundle.brand.id && a.id !== id && a.status === "completed" && a.created_at < bundle.audit.created_at)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];

  const onReport = async () => {
    setBusy(true);
    try {
      const r = await generateReport(store, id);
      toast.success("Informe generado");
      refresh();
      router.push(`/informes/${r.id}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo generar el informe");
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        crumbs={[{ label: "Auditorías", href: "/auditorias" }, { label: bundle.brand.name }]}
        title={bundle.brand.name}
        description={`${bundle.audit.title} · ${bundle.brand.sector} · ${bundle.brand.location}`}
        meta={
          <>
            {bundle.audit.is_demo && <DemoBadge />}
            <span className="text-[12px] text-muted">
              Periodo {fmtDate(bundle.audit.period_start)} – {fmtDate(bundle.audit.period_end)}
            </span>
            <span className="flex gap-1">
              {bundle.profiles.map((p) => (
                <NetworkIcon key={p.id} network={p.network} size="sm" />
              ))}
            </span>
          </>
        }
        actions={
          <>
            {previous && (
              <Button asChild variant="ghost">
                <Link href={`/informes/comparar?a=${previous.id}&b=${id}`}>
                  <GitCompareArrows />
                  Comparar
                </Link>
              </Button>
            )}
            <Button asChild variant="outline">
              <Link href={`/auditorias/${id}/editar`}>
                <Pencil />
                Editar
              </Link>
            </Button>
            <ConfirmDialog
              trigger={
                <Button variant="outline">
                  <RefreshCw />
                  Reanalizar
                </Button>
              }
              title="¿Volver a analizar la auditoría?"
              description="Se recalcularán las puntuaciones y se regenerarán los textos y el plan de acción (el progreso del plan actual se perderá). Los informes ya generados no cambian."
              confirmLabel="Reanalizar"
              onConfirm={() => router.push(`/auditorias/${id}/analizar`)}
            />
            <Button onClick={onReport} disabled={!result || busy}>
              {busy ? <Loader2 className="animate-spin" /> : <FileDown />}
              Generar informe
            </Button>
          </>
        }
      />

      {!result ? (
        <EmptyState
          icon={BarChart3}
          title="Esta auditoría aún no se ha analizado"
          description="Revisa los datos y lanza el análisis para obtener puntuaciones, diagnóstico y plan de acción."
          action={
            <Button asChild variant="accent">
              <Link href={`/auditorias/${id}/analizar`}>Analizar ahora</Link>
            </Button>
          }
        />
      ) : (
        <Tabs value={tab} onValueChange={(v) => router.replace(`/auditorias/${id}?tab=${v}`, { scroll: false })}>
          <TabsList>
            <TabsTrigger value="resumen">
              <BarChart3 /> Resumen
            </TabsTrigger>
            <TabsTrigger value="categorias">
              <LayoutList /> Categorías
            </TabsTrigger>
            <TabsTrigger value="contenido">
              <ImageIcon /> Contenido
            </TabsTrigger>
            <TabsTrigger value="competencia">
              <Swords /> Competencia
            </TabsTrigger>
            <TabsTrigger value="plan">
              <ListChecks /> Plan 30 días
            </TabsTrigger>
            <TabsTrigger value="datos">
              <Database /> Datos
            </TabsTrigger>
          </TabsList>
          <TabsContent value="resumen">
            <OverviewTab bundle={bundle} result={result} />
          </TabsContent>
          <TabsContent value="categorias">
            <CategoriesTab result={result} />
          </TabsContent>
          <TabsContent value="contenido" className="space-y-6">
            {bundle.posts.length ? <ContentCharts posts={bundle.posts} /> : null}
            {result.content_analysis ? (
              <ContentAnalysisView analysis={result.content_analysis} />
            ) : (
              <EmptyState
                icon={ImageIcon}
                title="Sin publicaciones en el periodo analizado"
                description={`Solo se analizan las publicaciones con fecha entre el ${fmtDate(bundle.audit.period_start)} y el ${fmtDate(bundle.audit.period_end)}. Regístralas en la sección Contenido y vuelve a analizar la auditoría.`}
                action={
                  <Button asChild variant="outline">
                    <Link href={`/contenido?marca=${bundle.brand.id}`}>Ir a Contenido</Link>
                  </Button>
                }
              />
            )}
          </TabsContent>
          <TabsContent value="competencia">
            <CompetitorAnalysis bundle={bundle} result={result} />
          </TabsContent>
          <TabsContent value="plan">
            {plan ? <PlanView plan={plan.plan} items={plan.items} /> : <EmptyState icon={ListChecks} title="Sin plan de acción" description="Vuelve a analizar la auditoría para generar el plan." />}
          </TabsContent>
          <TabsContent value="datos">
            <DataTab bundle={bundle} />
          </TabsContent>
        </Tabs>
      )}
    </>
  );
}

export default function AuditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <React.Suspense>
      <AuditDetail id={id} />
    </React.Suspense>
  );
}
