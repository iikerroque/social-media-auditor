"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Check, Download, FileSpreadsheet, Loader2, Plus, Save, Sparkles, Trash2, Upload } from "lucide-react";
import { useData, useQuery } from "@/components/providers";
import { Field, HelpTip, Notice } from "@/components/page";
import { NetworkIcon } from "@/components/network-icon";
import { SourceBadge } from "@/components/badges";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { CSV_TEMPLATE, parseMetricsCsv } from "@/lib/csv";
import { FORMAT_LABELS, GOALS, NETWORK_LABELS, SECTORS } from "@/lib/labels";
import { NETWORKS, POST_FORMATS, type Network } from "@/lib/types";
import { cn, fmtDate, fmtNumber } from "@/lib/utils";
import {
  emptyCompetitor,
  hasMetrics,
  METRIC_FIELDS,
  validateStep,
  wizardFromBrand,
  wizardToInput,
  type Errors,
  type WizardState,
} from "@/lib/audit-form";
import { parseNumber } from "@/lib/csv";

const STEPS = [
  { title: "Marca", description: "Información de la empresa" },
  { title: "Redes sociales", description: "Perfiles a auditar" },
  { title: "Competencia", description: "Hasta cinco competidores" },
  { title: "Métricas", description: "Manual o CSV" },
  { title: "Confirmación", description: "Revisar y analizar" },
];

export function AuditWizard({ initial, editing }: { initial: WizardState; editing?: boolean }) {
  const router = useRouter();
  const { store, refresh } = useData();
  const [step, setStep] = React.useState(0);
  const [w, setW] = React.useState<WizardState>(initial);
  const [errors, setErrors] = React.useState<Errors>({});
  const [saving, setSaving] = React.useState(false);
  const topRef = React.useRef<HTMLDivElement>(null);

  const update = (fn: (draft: WizardState) => void) =>
    setW((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });

  const go = (target: number) => {
    if (target > step) {
      for (let s = step; s < target; s++) {
        const e = validateStep(s, w);
        if (Object.keys(e).length) {
          setErrors(e);
          setStep(s);
          toast.error("Revisa los campos marcados antes de continuar.");
          return;
        }
      }
    }
    setErrors({});
    setStep(target);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const save = async (analyze: boolean) => {
    for (let s = 0; s < 4; s++) {
      const e = validateStep(s, w);
      if (Object.keys(e).length) {
        if (!analyze && s > 0) break; // un borrador solo exige el paso 1
        setErrors(e);
        setStep(s);
        toast.error("Hay campos pendientes de corregir.");
        return;
      }
    }
    setSaving(true);
    try {
      const id = await store.saveAuditDraft(wizardToInput(w));
      refresh();
      if (analyze) {
        router.push(`/auditorias/${id}/analizar`);
      } else {
        toast.success("Borrador guardado");
        router.push(`/auditorias`);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo guardar la auditoría");
      setSaving(false);
    }
  };

  return (
    <div ref={topRef} className="scroll-mt-24">
      <Stepper step={step} onStep={go} />
      <div className="mt-6">
        {step === 0 && <BrandStep w={w} update={update} errors={errors} setW={setW} editing={editing} />}
        {step === 1 && <NetworksStep w={w} update={update} errors={errors} />}
        {step === 2 && <CompetitorsStep w={w} update={update} errors={errors} />}
        {step === 3 && <MetricsStep w={w} update={update} errors={errors} />}
        {step === 4 && <ReviewStep w={w} onEdit={go} />}
      </div>

      <div className="sticky bottom-0 z-20 -mx-4 mt-8 border-t border-line bg-background/95 px-4 py-3 backdrop-blur md:mx-0 md:rounded-lg md:border md:bg-surface md:shadow-card">
        <div className="flex items-center justify-between gap-2">
          <Button variant="ghost" onClick={() => go(step - 1)} disabled={step === 0 || saving}>
            <ArrowLeft />
            <span className="hidden sm:inline">Anterior</span>
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => save(false)} disabled={saving}>
              <Save />
              <span className="hidden sm:inline">Guardar borrador</span>
            </Button>
            {step < 4 ? (
              <Button onClick={() => go(step + 1)} disabled={saving}>
                Siguiente
                <ArrowRight />
              </Button>
            ) : (
              <Button variant="accent" onClick={() => save(true)} disabled={saving}>
                {saving ? <Loader2 className="animate-spin" /> : <Sparkles />}
                {editing ? "Guardar y volver a analizar" : "Iniciar auditoría"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Stepper({ step, onStep }: { step: number; onStep: (s: number) => void }) {
  return (
    <ol className="grid grid-cols-5 gap-2">
      {STEPS.map((s, i) => {
        const state = i < step ? "done" : i === step ? "current" : "todo";
        return (
          <li key={s.title}>
            <button type="button" onClick={() => onStep(i)} className="group w-full text-left">
              <div className={cn("h-1 rounded-full transition-colors", state === "todo" ? "bg-line" : state === "current" ? "bg-ink" : "bg-lime-strong")} />
              <div className="mt-2.5 flex items-center gap-2">
                <span
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10.5px] font-semibold",
                    state === "done" && "bg-lime text-ink",
                    state === "current" && "bg-ink text-white",
                    state === "todo" && "border border-line bg-surface text-muted",
                  )}
                >
                  {state === "done" ? <Check className="h-3 w-3" strokeWidth={3} /> : i + 1}
                </span>
                <span className={cn("hidden truncate text-[13px] font-medium sm:block", state === "todo" ? "text-muted" : "text-ink")}>{s.title}</span>
              </div>
              <p className="mt-0.5 hidden pl-7 text-[11.5px] text-muted md:block">{s.description}</p>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

type StepProps = { w: WizardState; update: (fn: (d: WizardState) => void) => void; errors: Errors };

// ------------------------------------------------------------------ Paso 1
function BrandStep({ w, update, errors, setW, editing }: StepProps & { setW: (w: WizardState) => void; editing?: boolean }) {
  const brands = useQuery((s) => s.listBrands());
  const b = w.brand;
  const set = (k: keyof WizardState["brand"]) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => update((d) => void (d.brand[k] = e.target.value));
  return (
    <Card>
      <CardHeader>
        <CardTitle>Información de la marca</CardTitle>
        <CardDescription>Estos datos permiten evaluar la identidad y el posicionamiento. Cuanto más concretos, mejor será el análisis.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {!editing && !!brands.data?.length && (
          <div className="flex flex-col gap-2 rounded-md border border-line bg-background p-3 sm:flex-row sm:items-center">
            <span className="text-[13px] text-ink-soft">¿Auditar de nuevo una marca existente?</span>
            <div className="sm:ml-auto sm:w-64">
              <Select
                value={w.brandId ?? ""}
                onValueChange={(id) => {
                  const brand = brands.data!.find((x) => x.id === id);
                  if (brand) setW({ ...wizardFromBrand(brand), audit: w.audit });
                }}
                placeholder="Seleccionar marca"
                options={brands.data.map((x) => ({ value: x.id, label: x.name }))}
              />
            </div>
          </div>
        )}
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Nombre de la empresa" htmlFor="name" required error={errors["brand.name"]}>
            <Input id="name" value={b.name} onChange={set("name")} aria-invalid={!!errors["brand.name"]} placeholder="Ej.: NOVA Studio" />
          </Field>
          <Field label="Sector" required error={errors["brand.sector"]}>
            <Select value={b.sector} onValueChange={(v) => update((d) => void (d.brand.sector = v))} options={SECTORS.map((s) => ({ value: s, label: s }))} invalid={!!errors["brand.sector"]} placeholder="Seleccionar sector" />
          </Field>
          <Field label="Página web" htmlFor="website" error={errors["brand.website"]} hint="Opcional">
            <Input id="website" value={b.website} onChange={set("website")} aria-invalid={!!errors["brand.website"]} placeholder="https://" />
          </Field>
          <Field label="Ubicación geográfica" htmlFor="location" required error={errors["brand.location"]}>
            <Input id="location" value={b.location} onChange={set("location")} aria-invalid={!!errors["brand.location"]} placeholder="Ciudad, país o ámbito (nacional, online…)" />
          </Field>
          <Field label="Descripción del negocio" htmlFor="desc" required error={errors["brand.description"]} className="md:col-span-2" help="Qué ofrece, a quién y qué la diferencia. Se usa para evaluar la coherencia de las biografías." hint={`${b.description.length} caracteres · se recomiendan 120 o más`}>
            <Textarea id="desc" value={b.description} onChange={set("description")} aria-invalid={!!errors["brand.description"]} rows={3} />
          </Field>
          <Field label="Público objetivo" htmlFor="aud" required error={errors["brand.audience"]} className="md:col-span-2" help="Perfil del cliente ideal: edad, situación, necesidades, intereses.">
            <Textarea id="aud" value={b.audience} onChange={set("audience")} aria-invalid={!!errors["brand.audience"]} rows={2} />
          </Field>
          <Field label="Objetivo principal de marketing" required error={errors["brand.goal"]}>
            <Select value={b.goal} onValueChange={(v) => update((d) => void (d.brand.goal = v))} options={GOALS.map((s) => ({ value: s, label: s }))} invalid={!!errors["brand.goal"]} placeholder="Seleccionar objetivo" />
          </Field>
          <Field label="Título de la auditoría" htmlFor="title" required error={errors["audit.title"]}>
            <Input id="title" value={w.audit.title} onChange={(e) => update((d) => void (d.audit.title = e.target.value))} aria-invalid={!!errors["audit.title"]} />
          </Field>
          <Field label="Inicio del periodo analizado" htmlFor="ps" help="Periodo al que corresponden las métricas.">
            <Input id="ps" type="date" value={w.audit.period_start} onChange={(e) => update((d) => void (d.audit.period_start = e.target.value))} />
          </Field>
          <Field label="Fin del periodo analizado" htmlFor="pe" error={errors["audit.period_end"]}>
            <Input id="pe" type="date" value={w.audit.period_end} onChange={(e) => update((d) => void (d.audit.period_end = e.target.value))} aria-invalid={!!errors["audit.period_end"]} />
          </Field>
        </div>
      </CardContent>
    </Card>
  );
}

// ------------------------------------------------------------------ Paso 2
function NetworksStep({ w, update, errors }: StepProps) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Selecciona las redes sociales</CardTitle>
          <CardDescription>Marca las redes en las que la marca tiene perfil. Para cada una se piden datos básicos y, opcionalmente, información de optimización.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {NETWORKS.map((n) => {
              const on = w.profiles[n].enabled;
              return (
                <button
                  key={n}
                  type="button"
                  aria-pressed={on}
                  onClick={() => update((d) => void (d.profiles[n].enabled = !on))}
                  className={cn("flex items-center gap-2.5 rounded-md border px-3 py-2.5 text-left text-[13px] font-medium transition-all", on ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink hover:border-ink/30")}
                >
                  <NetworkIcon network={n} size="sm" className={on ? "border-white/20 bg-white/10 text-white" : ""} />
                  {NETWORK_LABELS[n]}
                  {on && <Check className="ml-auto h-3.5 w-3.5 text-lime" />}
                </button>
              );
            })}
          </div>
          {errors.profiles && <p className="mt-2 text-[12px] text-danger">{errors.profiles}</p>}
        </CardContent>
      </Card>

      {NETWORKS.filter((n) => w.profiles[n].enabled).map((n) => {
        const p = w.profiles[n];
        const e = (k: string) => errors[`profiles.${n}.${k}`];
        const set = (k: "url" | "username" | "followers" | "posts_per_week" | "bio" | "notes") => (ev: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => update((d) => void (d.profiles[n][k] = ev.target.value));
        return (
          <Card key={n} className="animate-in fade-in-0 slide-in-from-top-1 duration-200">
            <CardHeader className="flex-row items-center gap-3">
              <NetworkIcon network={n} size="lg" />
              <div>
                <CardTitle>{NETWORK_LABELS[n]}</CardTitle>
                <CardDescription>Datos del perfil de la marca</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <Field label="URL del perfil" error={e("url")}>
                <Input value={p.url} onChange={set("url")} aria-invalid={!!e("url")} placeholder="https://" />
              </Field>
              <Field label="Nombre de usuario" required error={e("username")}>
                <Input value={p.username} onChange={set("username")} aria-invalid={!!e("username")} placeholder="@usuario" />
              </Field>
              <Field label="Número de seguidores" required error={e("followers")}>
                <Input inputMode="numeric" value={p.followers} onChange={set("followers")} aria-invalid={!!e("followers")} placeholder="0" />
              </Field>
              <Field label="Frecuencia de publicación" required error={e("posts_per_week")} hint="Publicaciones por semana (admite decimales, p. ej. 0,5)" help="Media de publicaciones semanales en el último mes.">
                <Input inputMode="decimal" value={p.posts_per_week} onChange={set("posts_per_week")} aria-invalid={!!e("posts_per_week")} placeholder="3" />
              </Field>
              <Field label="Biografía actual" className="md:col-span-2" error={e("bio")} hint="Opcional, pero necesaria para evaluar la optimización del perfil.">
                <Textarea value={p.bio} onChange={set("bio")} rows={2} />
              </Field>
              <div className="flex flex-wrap gap-x-6 gap-y-3 md:col-span-2">
                {(
                  [
                    ["has_link_in_bio", "Tiene enlace en la biografía"],
                    ["has_contact_info", "Muestra datos o botón de contacto"],
                    ["branded_avatar", "Foto de perfil con la marca"],
                  ] as const
                ).map(([k, label]) => (
                  <label key={k} className="flex cursor-pointer items-center gap-2 text-[13px] text-ink-soft">
                    <Checkbox checked={p[k]} onCheckedChange={(v) => update((d) => void (d.profiles[n][k] = v === true))} />
                    {label}
                  </label>
                ))}
              </div>
              <Field label="Datos adicionales" className="md:col-span-2" hint="Opcional: destacados, campañas activas, observaciones…">
                <Input value={p.notes} onChange={set("notes")} />
              </Field>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

// ------------------------------------------------------------------ Paso 3
function CompetitorsStep({ w, update, errors }: StepProps) {
  return (
    <div className="space-y-4">
      <Notice>Introduce solo datos que hayas comprobado (perfil público, herramientas de terceros). La aplicación no inventa cifras de competidores: los campos vacíos se excluyen de la comparación.</Notice>
      {w.competitors.length === 0 && (
        <Card>
          <CardContent className="py-10 text-center">
            <p className="text-sm text-muted">Sin competidores. Puedes continuar sin ellos, pero la categoría «Competencia» quedará sin evaluar.</p>
          </CardContent>
        </Card>
      )}
      {w.competitors.map((c, i) => {
        const e = (k: string) => errors[`competitors.${i}.${k}`];
        const set = (k: "name" | "website" | "sector" | "profile_url" | "followers" | "posts_per_week" | "engagement_rate" | "pillars" | "strengths" | "weaknesses") => (ev: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
          update((d) => void (d.competitors[i][k] = ev.target.value));
        return (
          <Card key={c.key} className="animate-in fade-in-0 duration-200">
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Competidor {i + 1}</CardTitle>
              <Button variant="ghost" size="icon-sm" aria-label="Eliminar competidor" onClick={() => update((d) => void d.competitors.splice(i, 1))}>
                <Trash2 />
              </Button>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <Field label="Nombre" required error={e("name")}>
                <Input value={c.name} onChange={set("name")} aria-invalid={!!e("name")} />
              </Field>
              <Field label="Página web" error={e("website")}>
                <Input value={c.website} onChange={set("website")} aria-invalid={!!e("website")} placeholder="https://" />
              </Field>
              <Field label="Red principal">
                <Select value={c.network} onValueChange={(v) => update((d) => void (d.competitors[i].network = v as Network))} options={NETWORKS.map((n) => ({ value: n, label: NETWORK_LABELS[n] }))} />
              </Field>
              <Field label="Perfil en redes sociales" error={e("profile_url")}>
                <Input value={c.profile_url} onChange={set("profile_url")} aria-invalid={!!e("profile_url")} placeholder="https://" />
              </Field>
              <Field label="Sector">
                <Input value={c.sector} onChange={set("sector")} placeholder={w.brand.sector} />
              </Field>
              <div className="grid grid-cols-3 gap-3">
                <Field label="Seguidores" error={e("followers")}>
                  <Input inputMode="numeric" value={c.followers} onChange={set("followers")} aria-invalid={!!e("followers")} />
                </Field>
                <Field label="Publ./sem." error={e("posts_per_week")}>
                  <Input inputMode="decimal" value={c.posts_per_week} onChange={set("posts_per_week")} aria-invalid={!!e("posts_per_week")} />
                </Field>
                <Field label="Engag. %" error={e("engagement_rate")} help="Interacciones por publicación / seguidores × 100, si lo conoces.">
                  <Input inputMode="decimal" value={c.engagement_rate} onChange={set("engagement_rate")} aria-invalid={!!e("engagement_rate")} />
                </Field>
              </div>
              <div className="md:col-span-2">
                <p className="mb-1.5 text-[13px] font-medium text-ink">Formatos que utiliza</p>
                <div className="flex flex-wrap gap-1.5">
                  {POST_FORMATS.map((f) => {
                    const on = c.formats.includes(f);
                    return (
                      <button
                        key={f}
                        type="button"
                        aria-pressed={on}
                        onClick={() => update((d) => void (d.competitors[i].formats = on ? c.formats.filter((x) => x !== f) : [...c.formats, f]))}
                        className={cn("rounded-full border px-3 py-1 text-[12px] font-medium transition-colors", on ? "border-ink bg-ink text-white" : "border-line text-ink-soft hover:border-ink/30")}
                      >
                        {FORMAT_LABELS[f]}
                      </button>
                    );
                  })}
                </div>
              </div>
              <Field label="Pilares de contenido" className="md:col-span-2" hint="Separados por comas">
                <Input value={c.pillars} onChange={set("pillars")} />
              </Field>
              <Field label="Fortalezas" hint="Separadas por punto y coma">
                <Textarea value={c.strengths} onChange={set("strengths")} rows={2} />
              </Field>
              <Field label="Debilidades" hint="Separadas por punto y coma">
                <Textarea value={c.weaknesses} onChange={set("weaknesses")} rows={2} />
              </Field>
            </CardContent>
          </Card>
        );
      })}
      <Button variant="outline" disabled={w.competitors.length >= 5} onClick={() => update((d) => void d.competitors.push({ ...emptyCompetitor(), sector: d.brand.sector }))}>
        <Plus />
        Añadir competidor ({w.competitors.length}/5)
      </Button>
    </div>
  );
}

// ------------------------------------------------------------------ Paso 4
function MetricsStep({ w, update, errors }: StepProps) {
  const enabled = NETWORKS.filter((n) => w.profiles[n].enabled);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const [report, setReport] = React.useState<{ ok: string[]; errors: string[] } | null>(null);

  const onFile = async (file: File) => {
    const text = await file.text();
    const { rows, errors: errs, ignoredColumns } = parseMetricsCsv(text);
    const ok: string[] = [];
    const skipped: string[] = [...errs];
    if (ignoredColumns.length) skipped.push(`Columnas ignoradas: ${ignoredColumns.join(", ")}.`);
    update((d) => {
      rows.forEach((r) => {
        if (!d.profiles[r.network].enabled) {
          skipped.push(`${NETWORK_LABELS[r.network]}: la red no está seleccionada en el paso 2.`);
          return;
        }
        METRIC_FIELDS.forEach(([k]) => {
          const v = r[k];
          if (v !== undefined) d.metrics[r.network][k] = v === null ? "" : String(v);
        });
        d.metricSource[r.network] = "csv";
        ok.push(NETWORK_LABELS[r.network]);
      });
    });
    setReport({ ok, errors: skipped });
    if (ok.length) toast.success(`Métricas importadas: ${ok.join(", ")}`);
    else toast.error("No se ha importado ninguna fila.");
  };

  const downloadTemplate = () => {
    const blob = new Blob([CSV_TEMPLATE], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "plantilla-metricas.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <CardTitle>Métricas del periodo</CardTitle>
            <CardDescription>
              Introduce las métricas de cada red para el periodo {fmtDate(w.audit.period_start)} – {fmtDate(w.audit.period_end)}, o impórtalas desde un CSV exportado de las estadísticas nativas. Todas son opcionales: sin ellas, engagement y comunidad no se podrán puntuar.
            </CardDescription>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button variant="ghost" size="sm" onClick={downloadTemplate}>
              <Download />
              Plantilla CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
              <Upload />
              Importar CSV
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onFile(f);
                e.target.value = "";
              }}
            />
          </div>
        </CardHeader>
        {report && (
          <CardContent>
            <Notice tone={report.errors.length ? "warn" : "lime"} icon={FileSpreadsheet}>
              {report.ok.length ? <p>Importado: {report.ok.join(", ")}.</p> : <p>No se importó ninguna fila.</p>}
              {report.errors.map((e, i) => (
                <p key={i}>{e}</p>
              ))}
            </Notice>
          </CardContent>
        )}
      </Card>

      {enabled.map((n) => (
        <Card key={n}>
          <CardHeader className="flex-row items-center gap-3">
            <NetworkIcon network={n} />
            <CardTitle>{NETWORK_LABELS[n]}</CardTitle>
            {hasMetrics(w, n) && <SourceBadge source={w.metricSource[n]} />}
            {hasMetrics(w, n) && (
              <Button
                variant="ghost"
                size="sm"
                className="ml-auto"
                onClick={() =>
                  update((d) => {
                    METRIC_FIELDS.forEach(([k]) => (d.metrics[n][k] = ""));
                    d.metricSource[n] = "manual";
                  })
                }
              >
                Vaciar
              </Button>
            )}
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {METRIC_FIELDS.map(([k, label, help]) => (
              <Field key={k} label={label} help={help || undefined} error={errors[`metrics.${n}.${k}`]}>
                <Input
                  inputMode="numeric"
                  value={w.metrics[n][k]}
                  aria-invalid={!!errors[`metrics.${n}.${k}`]}
                  onChange={(e) =>
                    update((d) => {
                      d.metrics[n][k] = e.target.value;
                      if (d.metricSource[n] === "csv") d.metricSource[n] = "manual";
                    })
                  }
                />
              </Field>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ Paso 5
function ReviewStep({ w, onEdit }: { w: WizardState; onEdit: (s: number) => void }) {
  const enabled = NETWORKS.filter((n) => w.profiles[n].enabled);
  const withMetrics = enabled.filter((n) => hasMetrics(w, n));
  const Section = ({ title, step, children }: { title: string; step: number; children: React.ReactNode }) => (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>{title}</CardTitle>
        <Button variant="ghost" size="sm" onClick={() => onEdit(step)}>
          Editar
        </Button>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
  const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (
    <div className="grid grid-cols-3 gap-3 border-b border-line py-2 text-[13px] last:border-0">
      <span className="text-muted">{k}</span>
      <span className="col-span-2 text-ink">{v || <span className="text-muted">—</span>}</span>
    </div>
  );
  const coverage = [
    { label: "Perfiles", ok: enabled.length > 0, text: `${enabled.length} redes` },
    { label: "Biografías", ok: enabled.every((n) => w.profiles[n].bio.trim()), text: `${enabled.filter((n) => w.profiles[n].bio.trim()).length}/${enabled.length}` },
    { label: "Métricas", ok: withMetrics.length === enabled.length && enabled.length > 0, text: `${withMetrics.length}/${enabled.length} redes` },
    { label: "Competidores", ok: w.competitors.length > 0, text: `${w.competitors.length}` },
  ];
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Cobertura de datos</CardTitle>
          <CardDescription>
            Las categorías sin datos suficientes se mostrarán como «Datos insuficientes» y no contarán en la puntuación global. Las publicaciones se gestionan en la sección Contenido y se incluyen automáticamente.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {coverage.map((c) => (
            <div key={c.label} className="rounded-md border border-line p-3">
              <div className="flex items-center gap-1.5 text-[12px] text-muted">
                <span className={cn("h-1.5 w-1.5 rounded-full", c.ok ? "bg-lime-strong" : "bg-warn")} />
                {c.label}
              </div>
              <p className="mt-1 text-[15px] font-semibold text-ink">{c.text}</p>
            </div>
          ))}
        </CardContent>
      </Card>
      <Section title="Marca" step={0}>
        <Row k="Empresa" v={w.brand.name} />
        <Row k="Sector" v={w.brand.sector} />
        <Row k="Web" v={w.brand.website} />
        <Row k="Ubicación" v={w.brand.location} />
        <Row k="Objetivo" v={w.brand.goal} />
        <Row k="Descripción" v={w.brand.description} />
        <Row k="Público" v={w.brand.audience} />
        <Row k="Auditoría" v={`${w.audit.title} · ${fmtDate(w.audit.period_start)} – ${fmtDate(w.audit.period_end)}`} />
      </Section>
      <Section title="Redes sociales" step={1}>
        <div className="grid gap-2 md:grid-cols-2">
          {enabled.map((n) => {
            const p = w.profiles[n];
            return (
              <div key={n} className="flex items-center gap-3 rounded-md border border-line p-3">
                <NetworkIcon network={n} />
                <div className="min-w-0 flex-1 text-[13px]">
                  <p className="truncate font-medium text-ink">{p.username}</p>
                  <p className="text-muted">
                    {fmtNumber(parseNumber(p.followers))} seguidores · {p.posts_per_week || "—"} publ./sem.
                  </p>
                </div>
                {hasMetrics(w, n) ? <Badge variant="lime">Con métricas</Badge> : <Badge variant="outline">Sin métricas</Badge>}
              </div>
            );
          })}
        </div>
      </Section>
      <Section title="Competencia" step={2}>
        {w.competitors.length ? (
          <ul className="space-y-1.5 text-[13px]">
            {w.competitors.map((c) => (
              <li key={c.key} className="flex items-center gap-2">
                <NetworkIcon network={c.network} size="sm" />
                <span className="font-medium text-ink">{c.name}</span>
                <span className="text-muted">{c.followers ? `${fmtNumber(parseNumber(c.followers))} seguidores` : "seguidores sin informar"}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[13px] text-muted">Sin competidores.</p>
        )}
      </Section>
      <Notice tone="lime" icon={Sparkles}>
        Al iniciar la auditoría se calculan las puntuaciones con los criterios de la <a className="underline" href="/metodologia" target="_blank">metodología</a> y, si la IA está disponible, se generan los análisis cualitativos, el resumen y el plan de 30 días.
        <HelpTip className="ml-1 align-middle" content="Si la IA no está configurada, los textos se generan con el motor de reglas y se indica así en los resultados." />
      </Notice>
    </div>
  );
}
