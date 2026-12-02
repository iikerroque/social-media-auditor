"use client";

import * as React from "react";
import { toast } from "sonner";
import { CalendarDays, Flag, Gauge, LayoutGrid, List, Target } from "lucide-react";
import { useData } from "@/components/providers";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { NarrativeBadge, PriorityBadge, StatusBadge } from "@/components/badges";
import { ACTION_CATEGORY_LABELS, STATUS_LABELS } from "@/lib/labels";
import type { ActionItem, ActionPlan, ActionStatus } from "@/lib/types";
import { addDays, cn, fmtDate } from "@/lib/utils";

export function PlanView({ plan, items: initialItems }: { plan: ActionPlan; items: ActionItem[] }) {
  const { store, refresh } = useData();
  const [items, setItems] = React.useState(initialItems);
  const [view, setView] = React.useState<"calendar" | "list">("calendar");
  const [filter, setFilter] = React.useState("all");
  React.useEffect(() => setItems(initialItems), [initialItems]);

  const setStatus = async (id: string, status: ActionStatus) => {
    const prev = items;
    setItems((list) => list.map((i) => (i.id === id ? { ...i, status } : i)));
    try {
      await store.updateItemStatus(id, status);
      if (status === "completada") toast.success("Acción completada");
      refresh();
    } catch (e) {
      setItems(prev);
      toast.error(e instanceof Error ? e.message : "No se pudo actualizar la acción");
    }
  };

  const done = items.filter((i) => i.status === "completada").length;
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;
  const visible = items.filter((i) => filter === "all" || i.priority === filter || i.status === filter);
  const weeks = [1, 2, 3, 4];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Plan de acción de 30 días</CardTitle>
              <CardDescription>
                Del {fmtDate(plan.start_date)} al {fmtDate(addDays(plan.start_date, 29))}
              </CardDescription>
            </div>
            <NarrativeBadge source={plan.narrative_source} />
          </CardHeader>
          <CardContent>
            <div className="flex items-end justify-between text-[13px]">
              <span className="text-muted">Progreso</span>
              <span className="font-medium tabular-nums text-ink">
                {done}/{items.length} acciones · {pct} %
              </span>
            </div>
            <Progress value={pct} className="mt-2 h-2" indicatorClassName="bg-lime-strong" />
            <p className="mb-2 mt-5 flex items-center gap-1.5 text-[12px] font-medium uppercase tracking-wider text-muted">
              <Target className="h-3.5 w-3.5" /> Objetivos
            </p>
            <ul className="space-y-1.5">
              {plan.objectives.map((o, i) => (
                <li key={i} className="flex gap-2 text-[13.5px] text-ink-soft">
                  <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-lime-strong" />
                  {o}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex-row items-center gap-2">
            <Gauge className="h-4 w-4" />
            <CardTitle>Indicadores a medir</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {plan.kpis.map((k, i) => (
              <div key={i} className="border-b border-line pb-2.5 text-[13px] last:border-0 last:pb-0">
                <p className="font-medium text-ink">{k.name}</p>
                <p className="text-ink-soft">{k.target}</p>
                <p className="text-[11.5px] text-muted">Fuente: {k.source}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tipos de contenido recomendados</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {plan.content_types.map((c, i) => (
            <div key={i} className="rounded-md border border-line p-3">
              <p className="text-[13.5px] font-medium text-ink">{c.format}</p>
              <p className="mt-0.5 text-[12.5px] text-lime-ink">{c.frequency}</p>
              <p className="mt-1.5 text-[12.5px] text-muted">{c.purpose}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="flex items-center gap-2 text-[15px] font-semibold text-ink">
          <CalendarDays className="h-4 w-4" /> Calendario de acciones
        </h3>
        <div className="flex gap-2">
          <div className="w-44">
            <Select
              value={filter}
              onValueChange={setFilter}
              options={[
                { value: "all", label: "Todas" },
                { value: "alta", label: "Prioridad alta" },
                { value: "media", label: "Prioridad media" },
                { value: "baja", label: "Prioridad baja" },
                { value: "pendiente", label: "Pendientes" },
                { value: "en_curso", label: "En curso" },
                { value: "completada", label: "Completadas" },
              ]}
            />
          </div>
          <div className="flex rounded-md border border-line bg-surface p-0.5">
            <Button variant={view === "calendar" ? "subtle" : "ghost"} size="icon-sm" aria-label="Vista semanal" onClick={() => setView("calendar")}>
              <LayoutGrid />
            </Button>
            <Button variant={view === "list" ? "subtle" : "ghost"} size="icon-sm" aria-label="Vista de lista" onClick={() => setView("list")}>
              <List />
            </Button>
          </div>
        </div>
      </div>

      {view === "calendar" ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {weeks.map((w) => {
            const list = visible.filter((i) => i.week === w);
            return (
              <div key={w} className="rounded-lg border border-line bg-surface/60">
                <div className="border-b border-line px-4 py-3">
                  <p className="text-[13px] font-semibold text-ink">Semana {w}</p>
                  <p className="text-[12px] text-muted">{plan.weekly_focus.find((f) => f.week === w)?.focus}</p>
                </div>
                <div className="space-y-2 p-2.5">
                  {list.map((i) => (
                    <ActionCard key={i.id} item={i} onStatus={setStatus} compact />
                  ))}
                  {!list.length && <p className="px-2 py-4 text-center text-[12.5px] text-muted">Sin acciones</p>}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2">
          {[...visible]
            .sort((a, b) => a.week - b.week || a.position - b.position)
            .map((i) => (
              <ActionCard key={i.id} item={i} onStatus={setStatus} />
            ))}
        </div>
      )}
    </div>
  );
}

function ActionCard({ item, onStatus, compact }: { item: ActionItem; onStatus: (id: string, s: ActionStatus) => void; compact?: boolean }) {
  const done = item.status === "completada";
  return (
    <div className={cn("rounded-md border border-line bg-surface p-3 shadow-card transition-opacity", done && "opacity-70")}>
      <div className="flex items-start gap-2.5">
        <Checkbox className="mt-0.5" checked={done} onCheckedChange={(v) => onStatus(item.id, v ? "completada" : "pendiente")} aria-label="Marcar como completada" />
        <div className="min-w-0 flex-1">
          <p className={cn("text-[13px] font-medium leading-snug text-ink", done && "line-through decoration-muted")}>{item.title}</p>
          <p className={cn("mt-1 text-[12.5px] leading-relaxed text-muted", compact && "line-clamp-3")}>{item.description}</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <PriorityBadge priority={item.priority} />
            <span className="inline-flex items-center gap-1 text-[11px] text-muted">
              <Flag className="h-3 w-3" />
              {fmtDate(item.due_date, { day: "numeric", month: "short" })}
            </span>
            <span className="text-[11px] text-muted">· {ACTION_CATEGORY_LABELS[item.category] ?? item.category}</span>
          </div>
          {!compact && <p className="mt-2 text-[12.5px] text-ink-soft">Resultado esperado: {item.expected_result}</p>}
          <div className="mt-2 flex items-center justify-between gap-2">
            <StatusBadge status={item.status} />
            <select
              aria-label="Estado"
              value={item.status}
              onChange={(e) => onStatus(item.id, e.target.value as ActionStatus)}
              className="rounded border border-line bg-surface px-1.5 py-0.5 text-[11.5px] text-ink-soft focus:outline-none focus:ring-2 focus:ring-lime/60"
            >
              {(Object.keys(STATUS_LABELS) as ActionStatus[]).map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
