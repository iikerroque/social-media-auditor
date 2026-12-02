"use client";

import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { SourceBadge } from "@/components/badges";
import { NetworkIcon } from "@/components/network-icon";
import { HelpTip, Notice } from "@/components/page";
import { METRIC_FIELDS } from "@/lib/audit-form";
import { NETWORK_LABELS } from "@/lib/labels";
import { networkStats } from "@/lib/scoring/stats";
import type { AuditBundle } from "@/lib/types";
import { fmtNumber, fmtPct } from "@/lib/utils";
import { Check, Minus } from "lucide-react";

const Yes = ({ v }: { v: boolean }) => (v ? <Check className="h-4 w-4 text-lime-strong" strokeWidth={3} /> : <Minus className="h-4 w-4 text-muted/50" />);

/** Datos de entrada de la auditoría, con el origen de cada uno. */
export function DataTab({ bundle }: { bundle: AuditBundle }) {
  const stats = networkStats(bundle.profiles, bundle.metrics);
  return (
    <div className="space-y-6">
      <Notice>
        Esta pestaña muestra los datos tal como se introdujeron o importaron. Los indicadores derivados se calculan con fórmulas fijas a partir de ellos y se etiquetan como «Calculado».
      </Notice>
      <Card>
        <CardHeader>
          <CardTitle>Perfiles sociales</CardTitle>
        </CardHeader>
        <Table>
          <THead>
            <TR>
              <TH>Red</TH>
              <TH>Usuario</TH>
              <TH className="text-right">Seguidores</TH>
              <TH className="text-right">Publ./sem.</TH>
              <TH>Bio</TH>
              <TH>Enlace</TH>
              <TH>Contacto</TH>
              <TH>Avatar</TH>
              <TH>Origen</TH>
            </TR>
          </THead>
          <TBody>
            {bundle.profiles.map((p) => (
              <TR key={p.id}>
                <TD>
                  <div className="flex items-center gap-2">
                    <NetworkIcon network={p.network} size="sm" /> {NETWORK_LABELS[p.network]}
                  </div>
                </TD>
                <TD>{p.url ? <a href={p.url} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">{p.username}</a> : p.username}</TD>
                <TD className="text-right tabular-nums">{fmtNumber(p.followers)}</TD>
                <TD className="text-right tabular-nums">{p.posts_per_week ?? "—"}</TD>
                <TD className="max-w-[220px] truncate text-[12.5px] text-ink-soft" title={p.bio}>
                  {p.bio || <span className="text-muted">Sin bio</span>}
                </TD>
                <TD><Yes v={p.has_link_in_bio} /></TD>
                <TD><Yes v={p.has_contact_info} /></TD>
                <TD><Yes v={p.branded_avatar} /></TD>
                <TD><SourceBadge source={p.source} /></TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Métricas del periodo</CardTitle>
          <CardDescription>{bundle.metrics.length ? "Valores aportados por red." : "No se han aportado métricas."}</CardDescription>
        </CardHeader>
        {bundle.metrics.length > 0 && (
          <Table>
            <THead>
              <TR>
                <TH>Métrica</TH>
                {bundle.metrics.map((m) => (
                  <TH key={m.id} className="text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {NETWORK_LABELS[m.network]} <SourceBadge source={m.source} />
                    </div>
                  </TH>
                ))}
              </TR>
            </THead>
            <TBody>
              {METRIC_FIELDS.map(([k, label]) => (
                <TR key={k}>
                  <TD className="text-ink-soft">{label}</TD>
                  {bundle.metrics.map((m) => (
                    <TD key={m.id} className="text-right tabular-nums">
                      {fmtNumber(m[k])}
                    </TD>
                  ))}
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>

      <Card>
        <CardHeader className="flex-row items-center gap-2">
          <CardTitle>Indicadores derivados</CardTitle>
          <Badge variant="info">Calculado</Badge>
          <HelpTip content="Engagement = interacciones / publicaciones / seguidores. Interacción sobre alcance = interacciones / alcance. Crecimiento = seguidores ganados / seguidores. CTR = clics / alcance." />
        </CardHeader>
        <Table>
          <THead>
            <TR>
              <TH>Red</TH>
              <TH className="text-right">Interacciones</TH>
              <TH className="text-right">Engagement/publ.</TH>
              <TH className="text-right">Interacción s/ alcance</TH>
              <TH className="text-right">Crecimiento</TH>
              <TH className="text-right">CTR</TH>
            </TR>
          </THead>
          <TBody>
            {stats.map((s) => (
              <TR key={s.network}>
                <TD>{NETWORK_LABELS[s.network]}</TD>
                <TD className="text-right tabular-nums">{fmtNumber(s.interactions)}</TD>
                <TD className="text-right tabular-nums">{fmtPct(s.engagementRate, 2)}</TD>
                <TD className="text-right tabular-nums">{fmtPct(s.reachEngagement, 2)}</TD>
                <TD className="text-right tabular-nums">{fmtPct(s.growthRate, 2)}</TD>
                <TD className="text-right tabular-nums">{fmtPct(s.ctr, 2)}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </Card>
    </div>
  );
}
