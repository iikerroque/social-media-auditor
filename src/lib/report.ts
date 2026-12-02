import type { DataStore } from "./data/store";
import type { Report } from "./types";
import { fmtDate } from "./utils";

/** Genera un informe guardando una copia (snapshot) del estado actual de la auditoría. */
export async function generateReport(store: DataStore, auditId: string): Promise<Report> {
  const [bundle, result, plan] = await Promise.all([store.getAuditBundle(auditId), store.getResult(auditId), store.getPlan(auditId)]);
  if (!bundle || !result) throw new Error("La auditoría no tiene resultados. Analízala antes de generar el informe.");
  const { posts: _p, ...rest } = bundle;
  void _p;
  return store.createReport({
    audit_id: auditId,
    title: `Informe de auditoría · ${bundle.brand.name} · ${fmtDate(new Date().toISOString(), { month: "long", year: "numeric" })}`,
    snapshot: { ...rest, result, plan: plan?.plan ?? null, items: plan?.items ?? [] },
  });
}
