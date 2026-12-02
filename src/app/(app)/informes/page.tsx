"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FileText, GitCompareArrows, Trash2 } from "lucide-react";
import { useData, useQuery } from "@/components/providers";
import { EmptyState, ErrorState, PageHeader } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { ScorePill } from "@/components/score";
import { DemoBadge } from "@/components/badges";
import { fmtDate } from "@/lib/utils";

export default function ReportsPage() {
  const router = useRouter();
  const { store, refresh } = useData();
  const q = useQuery(async (s) => ({ reports: await s.listReports(), audits: await s.listAudits() }));
  const [a, setA] = React.useState("");
  const [b, setB] = React.useState("");

  if (q.loading && !q.data) return <Skeleton className="h-96" />;
  if (q.error) return <ErrorState message={q.error} />;
  const { reports, audits } = q.data!;
  const completed = audits.filter((x) => x.status === "completed");
  const auditA = completed.find((x) => x.id === a);
  const optionsB = completed.filter((x) => x.id !== a && (!auditA || x.brand_id === auditA.brand_id));

  return (
    <>
      <PageHeader title="Informes" description="Informes generados para clientes, descargables en PDF. Cada informe conserva una copia de los datos del momento en que se generó." crumbs={[{ label: "Inicio", href: "/dashboard" }, { label: "Informes" }]} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {!reports.length ? (
            <EmptyState icon={FileText} title="Aún no hay informes" description="Abre una auditoría completada y pulsa «Generar informe»." action={<Button asChild variant="outline"><Link href="/auditorias">Ver auditorías</Link></Button>} />
          ) : (
            <Card>
              <Table>
                <THead>
                  <TR>
                    <TH>Informe</TH>
                    <TH className="hidden sm:table-cell">Fecha</TH>
                    <TH>Puntuación</TH>
                    <TH className="w-10" />
                  </TR>
                </THead>
                <TBody>
                  {reports.map((r) => (
                    <TR key={r.id} className="cursor-pointer" onClick={() => router.push(`/informes/${r.id}`)}>
                      <TD>
                        <div className="flex items-start gap-2.5">
                          <FileText className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
                          <div>
                            <p className="font-medium">{r.title}</p>
                            {r.snapshot.audit.is_demo && <DemoBadge />}
                          </div>
                        </div>
                      </TD>
                      <TD className="hidden text-ink-soft sm:table-cell">{fmtDate(r.created_at)}</TD>
                      <TD><ScorePill score={r.snapshot.result.global_score} /></TD>
                      <TD onClick={(e) => e.stopPropagation()}>
                        <ConfirmDialog
                          trigger={<Button variant="ghost" size="icon-sm" aria-label="Eliminar informe"><Trash2 /></Button>}
                          title="¿Eliminar el informe?"
                          description="La auditoría no se verá afectada; solo se elimina esta versión del informe."
                          confirmLabel="Eliminar"
                          destructive
                          onConfirm={async () => {
                            await store.deleteReport(r.id);
                            toast.success("Informe eliminado");
                            refresh();
                          }}
                        />
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </Card>
          )}
        </div>
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><GitCompareArrows className="h-4 w-4" />Comparar auditorías</CardTitle>
            <CardDescription>Compara dos auditorías de la misma marca realizadas en fechas diferentes.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Select value={a} onValueChange={(v) => { setA(v); setB(""); }} placeholder="Auditoría inicial" options={completed.map((x) => ({ value: x.id, label: `${x.brand_name} · ${fmtDate(x.created_at)}` }))} />
            <Select value={b} onValueChange={setB} disabled={!a} placeholder={a && !optionsB.length ? "No hay otra auditoría de esta marca" : "Auditoría a comparar"} options={optionsB.map((x) => ({ value: x.id, label: `${x.brand_name} · ${fmtDate(x.created_at)}` }))} />
            <Button className="w-full" disabled={!a || !b} onClick={() => router.push(`/informes/comparar?a=${a}&b=${b}`)}>Comparar</Button>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
