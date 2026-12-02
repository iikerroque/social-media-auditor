"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Minus } from "lucide-react";
import { useQuery } from "@/components/providers";
import { ErrorState, Notice, PageHeader } from "@/components/page";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { ScoreRing } from "@/components/score";
import { CategoryRadar } from "@/components/charts/charts";
import { CATEGORY_LABELS, CATEGORY_SHORT, NETWORK_LABELS } from "@/lib/labels";
import { networkStats } from "@/lib/scoring/stats";
import { cn, fmtDate, fmtNumber, fmtPct, round } from "@/lib/utils";

function Delta({ v, unit = "", digits = 0 }: { v: number | null; unit?: string; digits?: number }) {
  if (v === null) return <span className="text-muted">—</span>;
  const r = round(v, digits);
  const Icon = r > 0 ? ArrowUpRight : r < 0 ? ArrowDownRight : Minus;
  return (
    <span className={cn("inline-flex items-center gap-0.5 font-medium tabular-nums", r > 0 ? "text-lime-ink" : r < 0 ? "text-danger" : "text-muted")}>
      <Icon className="h-3.5 w-3.5" />
      {r > 0 ? "+" : ""}
      {r.toLocaleString("es-ES")}
      {unit}
    </span>
  );
}

function Compare() {
  const params = useSearchParams();
  const ids = [params.get("a") ?? "", params.get("b") ?? ""];
  const q = useQuery(async (s) => Promise.all(ids.map(async (id) => ({ bundle: await s.getAuditBundle(id), result: await s.getResult(id) }))), [ids.join()]);
  if (q.loading && !q.data) return <Skeleton className="h-96" />;
  if (q.error || !q.data) return <ErrorState message={q.error ?? "Error"} />;
  const [x, y] = q.data;
  if (!x.bundle || !y.bundle || !x.result || !y.result) return <ErrorState message="Selecciona dos auditorías completadas." />;
  // Ordenar por fecha: A = anterior, B = posterior.
  const xo = { bundle: x.bundle, result: x.result };
  const yo = { bundle: y.bundle, result: y.result };
  const [A, B] = xo.bundle.audit.created_at <= yo.bundle.audit.created_at ? [xo, yo] : [yo, xo];
  const ra = A.result, rb = B.result;
  const sa = networkStats(A.bundle.profiles, A.bundle.metrics);
  const sb = networkStats(B.bundle.profiles, B.bundle.metrics);
  const nets = [...new Set([...sa, ...sb].map((s) => s.network))];
  const la = fmtDate(A.bundle.audit.created_at);
  const lb = fmtDate(B.bundle.audit.created_at);
  const sameBrand = A.bundle.brand.id === B.bundle.brand.id;

  return (
    <>
      <PageHeader
        title={`Comparativa · ${B.bundle.brand.name}`}
        description={`${A.bundle.audit.title} (${la}) frente a ${B.bundle.audit.title} (${lb})`}
        crumbs={[{ label: "Informes", href: "/informes" }, { label: "Comparar auditorías" }]}
      />
      {!sameBrand && <Notice tone="warn" className="mb-6">Las auditorías corresponden a marcas distintas.</Notice>}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="flex items-center justify-around p-6">
          <div className="text-center">
            <ScoreRing score={ra.global_score} size={96} stroke={7} />
            <p className="mt-2 text-[12px] text-muted">{la}</p>
          </div>
          <ArrowRight className="h-5 w-5 text-muted" />
          <div className="text-center">
            <ScoreRing score={rb.global_score} size={96} stroke={7} />
            <p className="mt-2 text-[12px] text-muted">{lb}</p>
          </div>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Evolución por categoría</CardTitle>
            <CardDescription>
              Variación global: <Delta v={ra.global_score !== null && rb.global_score !== null ? rb.global_score - ra.global_score : null} unit=" pts" />
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryRadar
              data={rb.categories.map((c) => ({ category: CATEGORY_SHORT[c.key], antes: ra.categories.find((o) => o.key === c.key)?.score ?? 0, despues: c.score ?? 0 }))}
              keys={[{ key: "antes", label: la }, { key: "despues", label: lb }]}
            />
          </CardContent>
        </Card>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Puntuaciones</CardTitle></CardHeader>
          <Table>
            <THead><TR><TH>Categoría</TH><TH className="text-right">{la}</TH><TH className="text-right">{lb}</TH><TH className="text-right">Variación</TH></TR></THead>
            <TBody>
              {rb.categories.map((c) => {
                const o = ra.categories.find((x) => x.key === c.key);
                return (
                  <TR key={c.key}>
                    <TD>{CATEGORY_LABELS[c.key]}</TD>
                    <TD className="text-right tabular-nums">{o?.score ?? "—"}</TD>
                    <TD className="text-right tabular-nums">{c.score ?? "—"}</TD>
                    <TD className="text-right"><Delta v={o?.score != null && c.score !== null ? c.score - o.score : null} /></TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        </Card>
        <Card>
          <CardHeader><CardTitle>Indicadores por red</CardTitle><CardDescription>Calculados a partir de las métricas de cada auditoría.</CardDescription></CardHeader>
          <Table>
            <THead><TR><TH>Red</TH><TH className="text-right">Seguidores</TH><TH className="text-right">Engagement</TH><TH className="text-right">Crecimiento</TH></TR></THead>
            <TBody>
              {nets.map((n) => {
                const a = sa.find((s) => s.network === n);
                const b = sb.find((s) => s.network === n);
                return (
                  <TR key={n}>
                    <TD>{NETWORK_LABELS[n]}</TD>
                    <TD className="text-right">
                      <div className="tabular-nums">{fmtNumber(b?.followers)}</div>
                      <Delta v={a?.followers != null && b?.followers != null ? b.followers - a.followers : null} />
                    </TD>
                    <TD className="text-right">
                      <div className="tabular-nums">{fmtPct(b?.engagementRate, 2)}</div>
                      <Delta v={a?.engagementRate != null && b?.engagementRate != null ? b.engagementRate - a.engagementRate : null} unit=" pp" digits={2} />
                    </TD>
                    <TD className="text-right">
                      <div className="tabular-nums">{fmtPct(b?.growthRate, 2)}</div>
                      <Delta v={a?.growthRate != null && b?.growthRate != null ? b.growthRate - a.growthRate : null} unit=" pp" digits={2} />
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        </Card>
      </div>
      <div className="mt-6 flex gap-2">
        <Link href={`/auditorias/${A.bundle.audit.id}`} className="text-[13px] text-ink underline-offset-4 hover:underline">Ver auditoría de {la}</Link>
        <span className="text-muted">·</span>
        <Link href={`/auditorias/${B.bundle.audit.id}`} className="text-[13px] text-ink underline-offset-4 hover:underline">Ver auditoría de {lb}</Link>
      </div>
    </>
  );
}

export default function ComparePage() {
  return (
    <React.Suspense>
      <Compare />
    </React.Suspense>
  );
}
