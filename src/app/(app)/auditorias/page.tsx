"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ClipboardList, MoreHorizontal, Pencil, Plus, Search, Trash2, Eye, RefreshCw } from "lucide-react";
import { useData, useQuery } from "@/components/providers";
import { EmptyState, ErrorState, PageHeader } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { ScorePill } from "@/components/score";
import { DemoBadge } from "@/components/badges";
import { fmtDate } from "@/lib/utils";

const STATUS: Record<string, { label: string; v: "lime" | "outline" | "info" | "danger" }> = {
  completed: { label: "Completada", v: "lime" },
  draft: { label: "Borrador", v: "outline" },
  analyzing: { label: "Analizando", v: "info" },
  failed: { label: "Error", v: "danger" },
};

export default function AuditsPage() {
  const router = useRouter();
  const { store, refresh } = useData();
  const q = useQuery((s) => s.listAudits());
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState("all");

  const rows = (q.data ?? []).filter(
    (a) => (status === "all" || a.status === status) && `${a.brand_name} ${a.title}`.toLowerCase().includes(search.toLowerCase()),
  );

  const remove = async (id: string) => {
    await store.deleteAudit(id);
    toast.success("Auditoría eliminada");
    refresh();
  };

  return (
    <>
      <PageHeader
        title="Auditorías"
        description="Todas las auditorías de tus marcas. Abre una para ver resultados, editar sus datos o volver a analizarla."
        crumbs={[{ label: "Inicio", href: "/dashboard" }, { label: "Auditorías" }]}
        actions={
          <Button asChild variant="accent">
            <Link href="/auditorias/nueva">
              <Plus />
              Nueva auditoría
            </Link>
          </Button>
        }
      />
      {q.error && <ErrorState message={q.error} />}
      {q.loading && !q.data ? (
        <Skeleton className="h-72" />
      ) : !q.data?.length ? (
        <EmptyState
          icon={ClipboardList}
          title="Sin auditorías"
          description="Crea tu primera auditoría para analizar la presencia digital de una marca."
          action={
            <Button asChild>
              <Link href="/auditorias/nueva">Crear auditoría</Link>
            </Button>
          }
        />
      ) : (
        <Card>
          <div className="flex flex-col gap-2 border-b border-line p-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input className="pl-9" placeholder="Buscar por marca o título" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="sm:w-48">
              <Select
                value={status}
                onValueChange={setStatus}
                options={[{ value: "all", label: "Todos los estados" }, ...Object.entries(STATUS).map(([value, s]) => ({ value, label: s.label }))]}
              />
            </div>
          </div>
          <Table>
            <THead>
              <TR>
                <TH>Marca</TH>
                <TH className="hidden md:table-cell">Auditoría</TH>
                <TH className="hidden sm:table-cell">Fecha</TH>
                <TH>Estado</TH>
                <TH>Puntuación</TH>
                <TH className="w-10" />
              </TR>
            </THead>
            <TBody>
              {rows.map((a) => (
                <TR key={a.id} className="cursor-pointer" onClick={() => router.push(a.status === "completed" ? `/auditorias/${a.id}` : `/auditorias/${a.id}/editar`)}>
                  <TD>
                    <div className="flex items-center gap-2 font-medium">
                      {a.brand_name}
                      {a.is_demo && <DemoBadge />}
                    </div>
                  </TD>
                  <TD className="hidden text-ink-soft md:table-cell">{a.title}</TD>
                  <TD className="hidden text-ink-soft sm:table-cell">{fmtDate(a.created_at)}</TD>
                  <TD>
                    <Badge variant={STATUS[a.status].v}>{STATUS[a.status].label}</Badge>
                  </TD>
                  <TD>{a.status === "completed" ? <ScorePill score={a.global_score} /> : <span className="text-muted">—</span>}</TD>
                  <TD onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label="Acciones">
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        {a.status === "completed" && (
                          <DropdownMenuItem asChild>
                            <Link href={`/auditorias/${a.id}`}>
                              <Eye /> Ver resultados
                            </Link>
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem asChild>
                          <Link href={`/auditorias/${a.id}/editar`}>
                            <Pencil /> Editar datos
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link href={`/auditorias/${a.id}/analizar`}>
                            <RefreshCw /> Volver a analizar
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <ConfirmDialog
                          trigger={
                            <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-danger [&_svg]:text-danger">
                              <Trash2 /> Eliminar
                            </DropdownMenuItem>
                          }
                          title="¿Eliminar esta auditoría?"
                          description="Se eliminarán sus datos, resultados, plan de acción e informes asociados. Esta acción no se puede deshacer."
                          confirmLabel="Eliminar"
                          destructive
                          onConfirm={() => remove(a.id)}
                        />
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TD>
                </TR>
              ))}
              {!rows.length && (
                <TR>
                  <TD colSpan={6} className="py-10 text-center text-muted">
                    Ninguna auditoría coincide con los filtros.
                  </TD>
                </TR>
              )}
            </TBody>
          </Table>
        </Card>
      )}
    </>
  );
}
