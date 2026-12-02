"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BarChart3, FileText, ListChecks, ShieldCheck, Sparkles, Swords } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { useData } from "@/components/providers";
import { isSupabaseConfigured } from "@/lib/supabase/config";

const FEATURES = [
  { icon: BarChart3, title: "Puntuación por criterios", text: "8 categorías evaluadas con reglas documentadas y reproducibles. Sin cifras inventadas." },
  { icon: Sparkles, title: "Análisis con IA", text: "Claude interpreta los datos en análisis separados: marca, rendimiento, competencia y contenido." },
  { icon: Swords, title: "Comparativa competitiva", text: "Posicionamiento frente a hasta cinco competidores con los datos que tú aportas." },
  { icon: ListChecks, title: "Plan de 30 días", text: "Acciones priorizadas por semana, con estado y resultados esperados." },
  { icon: FileText, title: "Informe PDF editorial", text: "Un documento listo para entregar al cliente, con histórico y comparativas." },
  { icon: ShieldCheck, title: "Datos trazables", text: "Cada dato indica su origen: manual, CSV, integración, estimación o IA." },
];

export default function Home() {
  const { enterDemo, user, mode } = useData();
  const router = useRouter();
  const startDemo = () => {
    enterDemo();
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-8">
        <Logo />
        <div className="flex items-center gap-2">
          {isSupabaseConfigured && !user && (
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Iniciar sesión</Link>
            </Button>
          )}
          {user && mode === "supabase" ? (
            <Button asChild size="sm">
              <Link href="/dashboard">Ir al dashboard</Link>
            </Button>
          ) : (
            <Button size="sm" onClick={startDemo}>
              Explorar demo
            </Button>
          )}
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-4 pb-16 pt-14 md:px-8 md:pt-24">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-[12px] text-ink-soft">
            <span className="h-1.5 w-1.5 rounded-full bg-lime-strong" />
            Auditoría estratégica de redes sociales
          </span>
          <h1 className="mt-6 text-4xl font-semibold leading-[1.08] tracking-tight text-ink md:text-[56px]">
            Evalúa la presencia digital de cualquier marca con criterio profesional.
          </h1>
          <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-muted">
            Introduce los datos de una empresa, sus perfiles, competidores y métricas. Obtén una auditoría puntuada, un análisis cualitativo con IA, un plan de acción de 30 días y un informe PDF listo para el cliente.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" variant="accent" onClick={startDemo}>
              Explorar con NOVA Studio (demo)
              <ArrowRight />
            </Button>
            {isSupabaseConfigured ? (
              <Button asChild size="lg" variant="outline">
                <Link href="/registro">Crear cuenta</Link>
              </Button>
            ) : (
              <Button asChild size="lg" variant="outline">
                <Link href="/metodologia">Ver metodología</Link>
              </Button>
            )}
          </div>
          <p className="mt-4 text-[12.5px] text-muted">
            El modo demo no requiere cuenta ni API keys. Los datos de demostración son ficticios y se guardan solo en tu navegador.
          </p>
        </div>

        <div className="mt-16 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="bg-surface p-6">
              <f.icon className="h-5 w-5 text-ink" />
              <h3 className="mt-4 text-[15px] font-semibold text-ink">{f.title}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{f.text}</p>
            </div>
          ))}
        </div>
      </section>
      <footer className="border-t border-line py-6 text-center text-[12px] text-muted">Social Media Auditor · Herramienta de auditoría estratégica</footer>
    </div>
  );
}
