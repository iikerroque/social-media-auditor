"use client";

import { use } from "react";
import { AuditWizard } from "@/components/audit/wizard";
import { ErrorState, PageHeader } from "@/components/page";
import { useQuery } from "@/components/providers";
import { Skeleton } from "@/components/ui/skeleton";
import { wizardFromBundle } from "@/lib/audit-form";

export default function EditAuditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const q = useQuery((s) => s.getAuditBundle(id), [id]);
  return (
    <>
      <PageHeader
        title="Editar auditoría"
        description="Modifica los datos y vuelve a lanzar el análisis. El resultado anterior se sustituirá; los informes ya generados conservan su copia."
        crumbs={[
          { label: "Auditorías", href: "/auditorias" },
          { label: q.data?.brand.name ?? "…", href: q.data?.audit.status === "completed" ? `/auditorias/${id}` : undefined },
          { label: "Editar" },
        ]}
      />
      {q.loading && !q.data ? <Skeleton className="h-96" /> : q.data ? <AuditWizard initial={wizardFromBundle(q.data)} editing /> : <ErrorState message="No se ha encontrado la auditoría." />}
    </>
  );
}
