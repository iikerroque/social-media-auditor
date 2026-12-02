"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { AuditWizard } from "@/components/audit/wizard";
import { PageHeader } from "@/components/page";
import { useQuery } from "@/components/providers";
import { Skeleton } from "@/components/ui/skeleton";
import { initialWizard, wizardFromBrand } from "@/lib/audit-form";

function NewAudit() {
  const params = useSearchParams();
  const brandId = params.get("marca");
  const brand = useQuery((s) => (brandId ? s.getBrand(brandId) : Promise.resolve(null)), [brandId]);
  return (
    <>
      <PageHeader
        title="Nueva auditoría"
        description="Completa los cinco pasos. Puedes guardar un borrador en cualquier momento y continuar más tarde."
        crumbs={[{ label: "Inicio", href: "/dashboard" }, { label: "Auditorías", href: "/auditorias" }, { label: "Nueva" }]}
      />
      {brand.loading ? <Skeleton className="h-96" /> : <AuditWizard initial={brand.data ? wizardFromBrand(brand.data) : initialWizard()} />}
    </>
  );
}

export default function NewAuditPage() {
  return (
    <React.Suspense>
      <NewAudit />
    </React.Suspense>
  );
}
