"use client";

import * as React from "react";
import { use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Download, ExternalLink, Loader2, Pencil, Trash2 } from "lucide-react";
import { useData, useQuery } from "@/components/providers";
import { ErrorState, Notice, PageHeader } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { DemoBadge, NarrativeBadge } from "@/components/badges";
import { ScorePill } from "@/components/score";
import type { Report } from "@/lib/types";
import { fmtDate } from "@/lib/utils";

const SECTIONS = ["Portada", "Datos de la empresa", "Resumen ejecutivo", "Puntuación global", "Análisis por categorías", "Análisis de contenidos", "Comparativa de competidores", "Problemas detectados", "Oportunidades de crecimiento", "Plan de acción de 30 días", "Conclusiones"];

async function buildPdf(report: Report) {
  const mod = await import("@/components/report/report-pdf");
  return mod.renderReportPdf(report);
}

export default function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { store, refresh } = useData();
  const q = useQuery((s) => s.getReport(id), [id]);
  const [url, setUrl] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [downloading, setDownloading] = React.useState(false);

  React.useEffect(() => {
    if (!q.data) return;
    let revoke: string | null = null;
    buildPdf(q.data)
      .then((blob) => {
        revoke = URL.createObjectURL(blob);
        setUrl(revoke);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "No se pudo generar la vista previa"));
    return () => {
      if (revoke) URL.revokeObjectURL(revoke);
    };
  }, [q.data]);

  if (q.loading && !q.data) return <Skeleton className="h-[600px]" />;
  if (!q.data) return <ErrorState message={q.error ?? "Informe no encontrado"} />;
  const r = q.data;

  const download = async () => {
    setDownloading(true);
    try {
      const blob = await buildPdf(r);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${r.snapshot.brand.name.replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase()}-auditoria-${r.created_at.slice(0, 10)}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      toast.success("PDF descargado");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo generar el PDF");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <PageHeader
        crumbs={[{ label: "Informes", href: "/informes" }, { label: r.snapshot.brand.name }]}
        title={r.title}
        description={`Generado el ${fmtDate(r.created_at, { day: "numeric", month: "long", year: "numeric" })}`}
        meta={
          <>
            {r.snapshot.audit.is_demo && <DemoBadge />}
            <ScorePill score={r.snapshot.result.global_score} />
            <NarrativeBadge source={r.snapshot.result.narrative_source} model={r.snapshot.result.model} />
          </>
        }
        actions={
          <>
            <ConfirmDialog
              trigger={<Button variant="ghost" size="icon" aria-label="Eliminar"><Trash2 /></Button>}
              title="¿Eliminar el informe?"
              description="Esta acción no afecta a la auditoría."
              confirmLabel="Eliminar"
              destructive
              onConfirm={async () => {
                await store.deleteReport(r.id);
                refresh();
                router.push("/informes");
              }}
            />
            <Button asChild variant="outline">
              <Link href={`/auditorias/${r.audit_id}/editar`}><Pencil />Editar auditoría</Link>
            </Button>
            <Button onClick={download} disabled={downloading}>
              {downloading ? <Loader2 className="animate-spin" /> : <Download />}
              Descargar PDF
            </Button>
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
        <Card className="overflow-hidden">
          {error ? (
            <div className="p-6"><ErrorState message={error} /></div>
          ) : url ? (
            <iframe title="Vista previa del informe" src={`${url}#view=FitH`} className="h-[78vh] w-full bg-muted-bg" />
          ) : (
            <div className="flex h-[78vh] flex-col items-center justify-center gap-3 text-sm text-muted">
              <Loader2 className="h-5 w-5 animate-spin" /> Generando vista previa del PDF…
            </div>
          )}
        </Card>
        <div className="space-y-4">
          <Card className="p-4">
            <p className="mb-3 text-[12px] font-medium uppercase tracking-wider text-muted">Contenido del informe</p>
            <ol className="space-y-1.5 text-[13px] text-ink-soft">
              {SECTIONS.map((s, i) => (
                <li key={s} className="flex gap-2"><span className="w-5 tabular-nums text-muted">{i + 1}.</span>{s}</li>
              ))}
            </ol>
          </Card>
          <Notice>El informe es una copia fija. Si editas y vuelves a analizar la auditoría, genera un informe nuevo para reflejar los cambios.</Notice>
          {url && (
            <Button asChild variant="link" className="px-0">
              <a href={url} target="_blank" rel="noreferrer"><ExternalLink />Abrir en otra pestaña</a>
            </Button>
          )}
        </div>
      </div>
    </>
  );
}
