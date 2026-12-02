"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ClipboardList } from "lucide-react";
import { useQuery } from "@/components/providers";
import { EmptyState, ErrorState } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { AuditListItem } from "@/lib/data/store";
import { fmtDate } from "@/lib/utils";

/** Selector de auditoría completada (sincronizado con ?auditoria=) usado en Competencia y Plan. */
export function AuditPicker({ basePath, children }: { basePath: string; children: (audit: AuditListItem) => React.ReactNode }) {
  const router = useRouter();
  const params = useSearchParams();
  const q = useQuery((s) => s.listAudits());
  if (q.loading && !q.data) return <Skeleton className="h-96" />;
  if (q.error) return <ErrorState message={q.error} />;
  const audits = (q.data ?? []).filter((a) => a.status === "completed");
  if (!audits.length)
    return (
      <EmptyState
        icon={ClipboardList}
        title="No hay auditorías completadas"
        description="Completa una auditoría para ver esta sección."
        action={
          <Button asChild>
            <Link href="/auditorias/nueva">Nueva auditoría</Link>
          </Button>
        }
      />
    );
  const current = audits.find((a) => a.id === params.get("auditoria")) ?? audits[0];
  return (
    <>
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center">
        <span className="text-[13px] text-muted">Auditoría</span>
        <div className="sm:w-80">
          <Select value={current.id} onValueChange={(v) => router.replace(`${basePath}?auditoria=${v}`)} options={audits.map((a) => ({ value: a.id, label: `${a.brand_name} · ${a.title} (${fmtDate(a.created_at)})` }))} />
        </div>
        <Button asChild variant="link" className="sm:ml-auto">
          <Link href={`/auditorias/${current.id}`}>Ver auditoría completa</Link>
        </Button>
      </div>
      {children(current)}
    </>
  );
}
