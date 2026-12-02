"use client";

import * as React from "react";
import { ListChecks } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/page";
import { AuditPicker } from "@/components/audit/audit-picker";
import { PlanView } from "@/components/audit/plan";
import { useQuery } from "@/components/providers";
import { Skeleton } from "@/components/ui/skeleton";

function Inner({ id }: { id: string }) {
  const q = useQuery((s) => s.getPlan(id), [id]);
  if (q.loading && !q.data) return <Skeleton className="h-96" />;
  if (!q.data) return <EmptyState icon={ListChecks} title="Sin plan de acción" description="Vuelve a analizar la auditoría para generar su plan de 30 días." />;
  return <PlanView plan={q.data.plan} items={q.data.items} />;
}

export default function PlanPage() {
  return (
    <>
      <PageHeader title="Plan de acción" description="Acciones de los próximos 30 días. Marca su estado a medida que avanzas." crumbs={[{ label: "Inicio", href: "/dashboard" }, { label: "Plan de acción" }]} />
      <React.Suspense>
        <AuditPicker basePath="/plan">{(a) => <Inner id={a.id} />}</AuditPicker>
      </React.Suspense>
    </>
  );
}
