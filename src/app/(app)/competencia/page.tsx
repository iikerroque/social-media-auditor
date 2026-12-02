"use client";

import * as React from "react";
import { PageHeader, ErrorState } from "@/components/page";
import { AuditPicker } from "@/components/audit/audit-picker";
import { CompetitorAnalysis } from "@/components/audit/competitors";
import { useQuery } from "@/components/providers";
import { Skeleton } from "@/components/ui/skeleton";

function Inner({ id }: { id: string }) {
  const q = useQuery(async (s) => ({ bundle: await s.getAuditBundle(id), result: await s.getResult(id) }), [id]);
  if (q.loading && !q.data) return <Skeleton className="h-96" />;
  if (!q.data?.bundle) return <ErrorState message={q.error ?? "Auditoría no encontrada"} />;
  return <CompetitorAnalysis bundle={q.data.bundle} result={q.data.result} />;
}

export default function CompetitorsPage() {
  return (
    <>
      <PageHeader title="Análisis de competidores" description="Seguidores, frecuencia, engagement, formatos y pilares de la marca frente a sus competidores." crumbs={[{ label: "Inicio", href: "/dashboard" }, { label: "Competencia" }]} />
      <React.Suspense>
        <AuditPicker basePath="/competencia">{(a) => <Inner id={a.id} />}</AuditPicker>
      </React.Suspense>
    </>
  );
}
