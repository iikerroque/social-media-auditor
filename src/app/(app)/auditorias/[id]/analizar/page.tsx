"use client";

import * as React from "react";
import { use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertTriangle, Bot, Calculator, Check, CircleDashed, Loader2, Minus } from "lucide-react";
import { useData } from "@/components/providers";
import { ErrorState, Notice, PageHeader } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { runAuditPipeline, type PipelineStep } from "@/lib/ai/pipeline";
import { cn } from "@/lib/utils";

export default function AnalyzePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { store, ai, ready, refresh, mode } = useData();
  const [steps, setSteps] = React.useState<PipelineStep[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [brand, setBrand] = React.useState("");
  const started = React.useRef(false);

  React.useEffect(() => {
    if (!ready || ai === null || started.current) return;
    started.current = true;
    (async () => {
      const bundle = await store.getAuditBundle(id);
      if (!bundle) {
        setError("No se ha encontrado la auditoría.");
        return;
      }
      setBrand(bundle.brand.name);
      try {
        const result = await runAuditPipeline({ store, bundle, useAi: ai.available, onStep: setSteps });
        refresh();
        toast.success("Auditoría completada", { description: result.global_score !== null ? `Puntuación global: ${result.global_score}/100` : "Datos insuficientes para la puntuación global" });
        setTimeout(() => router.push(`/auditorias/${id}`), 900);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Error durante el análisis");
      }
    })();
  }, [ready, ai, id, store, router, refresh]);

  const done = steps.filter((s) => s.state !== "pending" && s.state !== "running").length;
  const pct = steps.length ? Math.round((done / steps.length) * 100) : 4;

  return (
    <>
      <PageHeader title={brand ? `Analizando ${brand}` : "Preparando el análisis"} description="El motor de reglas calcula las puntuaciones; la IA redacta el análisis cualitativo en llamadas independientes." crumbs={[{ label: "Auditorías", href: "/auditorias" }, { label: "Análisis" }]} />
      <div className="mx-auto max-w-2xl space-y-4">
        {ai && !ai.available && (
          <Notice tone="warn" icon={Calculator}>
            {mode === "demo" && ai.configured ? ai.reason : "La IA no está configurada en el servidor."} Los textos se generarán con el motor de reglas a partir de los criterios. Consulta Ajustes para activar Claude.
          </Notice>
        )}
        <Card>
          <CardHeader>
            <CardTitle>Progreso</CardTitle>
            <CardDescription>{ai?.available ? `IA activa · ${ai.model}` : "Motor de reglas"}</CardDescription>
          </CardHeader>
          <CardContent>
            <Progress value={pct} indicatorClassName="bg-lime-strong" />
            <ol className="mt-5 space-y-1">
              {(steps.length ? steps : [{ id: "rules", label: "Preparando…", state: "running" } as PipelineStep]).map((s) => (
                <li key={s.id} className={cn("flex items-center gap-3 rounded-md px-2 py-2 text-[13.5px] transition-colors", s.state === "running" && "bg-muted-bg")}>
                  <StepIcon state={s.state} />
                  <span className={cn(s.state === "pending" ? "text-muted" : "text-ink")}>{s.label}</span>
                  {s.detail && (
                    <span className={cn("ml-auto max-w-[45%] truncate text-right text-[12px]", s.state === "fallback" ? "text-warn" : "text-muted")} title={s.detail}>
                      {s.state === "done" && s.detail === "IA" ? (
                        <span className="inline-flex items-center gap-1">
                          <Bot className="h-3.5 w-3.5" /> IA
                        </span>
                      ) : (
                        s.detail
                      )}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
        {error && (
          <>
            <ErrorState message={error} />
            <div className="flex gap-2">
              <Button asChild variant="outline">
                <Link href={`/auditorias/${id}/editar`}>Revisar datos</Link>
              </Button>
              <Button onClick={() => window.location.reload()}>Reintentar</Button>
            </div>
          </>
        )}
      </div>
    </>
  );
}

function StepIcon({ state }: { state: PipelineStep["state"] }) {
  if (state === "running") return <Loader2 className="h-4 w-4 animate-spin text-ink" />;
  if (state === "done") return <Check className="h-4 w-4 text-lime-strong" strokeWidth={3} />;
  if (state === "fallback") return <AlertTriangle className="h-4 w-4 text-warn" />;
  if (state === "skipped") return <Minus className="h-4 w-4 text-muted" />;
  return <CircleDashed className="h-4 w-4 text-muted/60" />;
}
