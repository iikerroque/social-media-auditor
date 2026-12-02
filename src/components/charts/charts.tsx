"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Pie,
  PieChart,
} from "recharts";
import { scoreColor } from "@/components/score";

export const CHART = {
  ink: "#172033",
  muted: "#788397",
  line: "#E7EAF0",
  lime: "#B7F36B",
  limeStrong: "#8FD43C",
  series: ["#172033", "#8FD43C", "#7C8BA6", "#C9B79C", "#3D6FD9", "#D7A98C"],
};

const axis = { stroke: CHART.muted, fontSize: 11, tickLine: false, axisLine: false } as const;

function ChartTooltip({ active, payload, label, unit = "" }: { active?: boolean; payload?: { name?: string; value?: number | string; color?: string; payload?: Record<string, unknown> }[]; label?: string | number; unit?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-line bg-surface px-3 py-2 text-[12px] shadow-pop">
      {label !== undefined && <div className="mb-1 font-medium text-ink">{label}</div>}
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2 text-ink-soft">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
          <span>{p.name}</span>
          <span className="ml-auto pl-3 font-medium tabular-nums text-ink">
            {typeof p.value === "number" ? p.value.toLocaleString("es-ES") : (p.value ?? "—")}
            {unit}
          </span>
        </div>
      ))}
    </div>
  );
}

export function ChartFrame({ height = 260, children }: { height?: number; children: React.ReactElement }) {
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  );
}

/** Evolución de puntuaciones globales (una línea por marca). */
export function ScoreTrendChart({ data, series }: { data: Record<string, string | number | null>[]; series: string[] }) {
  return (
    <ChartFrame height={240}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
        <CartesianGrid stroke={CHART.line} vertical={false} />
        <XAxis dataKey="label" {...axis} />
        <YAxis domain={[0, 100]} {...axis} />
        <Tooltip content={<ChartTooltip unit="/100" />} />
        {series.length > 1 && <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 12 }} />}
        {series.map((s, i) => (
          <Line key={s} type="monotone" dataKey={s} name={s} stroke={CHART.series[i % CHART.series.length]} strokeWidth={2} dot={{ r: 3.5, strokeWidth: 0, fill: CHART.series[i % CHART.series.length] }} activeDot={{ r: 5 }} connectNulls />
        ))}
      </LineChart>
    </ChartFrame>
  );
}

/** Radar de las 8 categorías (opcionalmente comparando dos auditorías). */
export function CategoryRadar({ data, keys }: { data: { category: string; [k: string]: string | number | null }[]; keys: { key: string; label: string }[] }) {
  return (
    <ChartFrame height={300}>
      <RadarChart data={data} outerRadius="72%">
        <PolarGrid stroke={CHART.line} />
        <PolarAngleAxis dataKey="category" tick={{ fill: CHART.muted, fontSize: 11 }} />
        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
        <Tooltip content={<ChartTooltip unit="/100" />} />
        {keys.length > 1 && <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 12 }} />}
        {keys.map((k, i) => (
          <Radar key={k.key} dataKey={k.key} name={k.label} stroke={i === 0 ? CHART.ink : CHART.limeStrong} fill={i === 0 ? CHART.ink : CHART.lime} fillOpacity={i === 0 ? 0.08 : 0.25} strokeWidth={2} />
        ))}
      </RadarChart>
    </ChartFrame>
  );
}

/** Barras horizontales de puntuación por categoría. */
export function CategoryBars({ data }: { data: { name: string; score: number | null }[] }) {
  return (
    <ChartFrame height={Math.max(200, data.length * 34)}>
      <BarChart data={data.map((d) => ({ ...d, value: d.score ?? 0 }))} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }}>
        <CartesianGrid stroke={CHART.line} horizontal={false} />
        <XAxis type="number" domain={[0, 100]} {...axis} />
        <YAxis type="category" dataKey="name" width={110} {...axis} tick={{ fill: CHART.ink, fontSize: 11.5 }} />
        <Tooltip content={<ChartTooltip unit="/100" />} cursor={{ fill: "#F1F3F6" }} />
        <Bar dataKey="value" name="Puntuación" radius={[0, 3, 3, 0]} barSize={14}>
          {data.map((d, i) => (
            <Cell key={i} fill={scoreColor(d.score)} />
          ))}
        </Bar>
      </BarChart>
    </ChartFrame>
  );
}

/** Barras verticales simples (comparativas). La marca se resalta en verde lima. */
export function CompareBars({ data, unit = "", highlight, height = 240 }: { data: { name: string; value: number | null }[]; unit?: string; highlight?: string; height?: number }) {
  return (
    <ChartFrame height={height}>
      <BarChart data={data.map((d) => ({ ...d, v: d.value }))} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid stroke={CHART.line} vertical={false} />
        <XAxis dataKey="name" {...axis} interval={0} tick={{ fill: CHART.muted, fontSize: 10.5 }} tickFormatter={(v: string) => (v.length > 14 ? `${v.slice(0, 13)}…` : v)} />
        <YAxis {...axis} tickFormatter={(v: number) => v.toLocaleString("es-ES", { notation: "compact" })} />
        <Tooltip content={<ChartTooltip unit={unit} />} cursor={{ fill: "#F1F3F6" }} />
        <Bar dataKey="v" name="Valor" radius={[3, 3, 0, 0]} maxBarSize={44}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.name === highlight ? CHART.limeStrong : CHART.ink} fillOpacity={d.name === highlight ? 1 : 0.85} />
          ))}
        </Bar>
      </BarChart>
    </ChartFrame>
  );
}

/** Donut de distribución. */
export function Donut({ data, height = 200 }: { data: { name: string; value: number }[]; height?: number }) {
  const total = data.reduce((a, d) => a + d.value, 0);
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div style={{ width: height, height }} className="shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="95%" paddingAngle={1.5} stroke="none">
              {data.map((_, i) => (
                <Cell key={i} fill={CHART.series[i % CHART.series.length]} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="w-full space-y-1.5 text-[12.5px]">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ background: CHART.series[i % CHART.series.length] }} />
            <span className="text-ink-soft">{d.name}</span>
            <span className="ml-auto tabular-nums text-ink">{total ? Math.round((d.value / total) * 100) : 0} %</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Barras agrupadas (p. ej. interacciones medias por formato). */
export function GroupedBars({ data, keys, height = 240, unit = "" }: { data: Record<string, string | number | null>[]; keys: { key: string; label: string }[]; height?: number; unit?: string }) {
  return (
    <ChartFrame height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid stroke={CHART.line} vertical={false} />
        <XAxis dataKey="name" {...axis} />
        <YAxis {...axis} tickFormatter={(v: number) => v.toLocaleString("es-ES", { notation: "compact" })} />
        <Tooltip content={<ChartTooltip unit={unit} />} cursor={{ fill: "#F1F3F6" }} />
        {keys.length > 1 && <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 12 }} />}
        {keys.map((k, i) => (
          <Bar key={k.key} dataKey={k.key} name={k.label} fill={CHART.series[i % CHART.series.length]} radius={[3, 3, 0, 0]} maxBarSize={36} />
        ))}
      </BarChart>
    </ChartFrame>
  );
}
