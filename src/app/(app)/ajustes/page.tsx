"use client";

import { toast } from "sonner";
import { Bot, Database, FlaskConical, RotateCcw, ShieldCheck } from "lucide-react";
import { useData } from "@/components/providers";
import { PageHeader } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { isSupabaseConfigured } from "@/lib/supabase/config";

function Status({ ok, label }: { ok: boolean; label: string }) {
  return <Badge variant={ok ? "lime" : "outline"}>{label}</Badge>;
}

const Code = ({ children }: { children: string }) => <code className="rounded bg-muted-bg px-1.5 py-0.5 text-[12px] text-ink">{children}</code>;

export default function SettingsPage() {
  const { mode, user, ai, store, refresh } = useData();
  return (
    <>
      <PageHeader title="Ajustes" description="Estado de las integraciones y gestión de los datos." crumbs={[{ label: "Inicio", href: "/dashboard" }, { label: "Ajustes" }]} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-3">
            <div className="flex items-center gap-2"><Bot className="h-4 w-4" /><CardTitle>Inteligencia artificial (Claude)</CardTitle></div>
            {ai === null ? <Badge>Comprobando…</Badge> : <Status ok={ai.available} label={ai.available ? "Activa" : ai.configured ? "Configurada, no disponible en este modo" : "No configurada"} />}
          </CardHeader>
          <CardContent className="space-y-2 text-[13px] leading-relaxed text-ink-soft">
            {ai?.model && <p>Modelo: <Code>{ai.model}</Code></p>}
            {ai?.reason && <p className="text-muted">{ai.reason}</p>}
            <p>
              Para activarla, añade <Code>ANTHROPIC_API_KEY</Code> a las variables de entorno del servidor (archivo <Code>.env.local</Code> o panel de Vercel) y reinicia. La clave solo se usa en las rutas <Code>/api/ai/*</Code>; nunca llega al navegador.
            </p>
            <p className="text-muted">Sin IA, la aplicación sigue funcionando: las puntuaciones son idénticas y los textos se generan con el motor de reglas.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-start justify-between gap-3">
            <div className="flex items-center gap-2"><Database className="h-4 w-4" /><CardTitle>Base de datos y autenticación (Supabase)</CardTitle></div>
            <Status ok={isSupabaseConfigured} label={isSupabaseConfigured ? "Configurado" : "No configurado"} />
          </CardHeader>
          <CardContent className="space-y-2 text-[13px] leading-relaxed text-ink-soft">
            <p>Modo actual: <strong className="text-ink">{mode === "supabase" ? `Cuenta (${user?.email})` : "Demostración (datos en este navegador)"}</strong></p>
            <p>
              Define <Code>NEXT_PUBLIC_SUPABASE_URL</Code> y <Code>NEXT_PUBLIC_SUPABASE_ANON_KEY</Code> y ejecuta la migración <Code>supabase/migrations/0001_init.sql</Code>. Las políticas RLS garantizan que cada usuario solo accede a sus datos.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4" /><CardTitle>Integraciones con redes sociales</CardTitle></div>
            <CardDescription>APIs de Instagram, TikTok, LinkedIn, etc.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-[13px] leading-relaxed text-ink-soft">
            <Badge variant="outline">No conectadas</Badge>
            <p>Esta versión no se conecta a las APIs de las plataformas: los datos se introducen manualmente o se importan por CSV desde las estadísticas nativas. El modelo de datos ya contempla el origen «Integración» para futuras conexiones.</p>
          </CardContent>
        </Card>

        {mode === "demo" && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2"><FlaskConical className="h-4 w-4" /><CardTitle>Datos de demostración</CardTitle></div>
              <CardDescription>Restaura NOVA Studio y elimina los cambios hechos en el modo demo.</CardDescription>
            </CardHeader>
            <CardContent>
              <ConfirmDialog
                trigger={<Button variant="outline"><RotateCcw />Restablecer datos demo</Button>}
                title="¿Restablecer los datos de demostración?"
                description="Se eliminarán las auditorías, publicaciones e informes creados en el modo demo y se restaurará NOVA Studio."
                confirmLabel="Restablecer"
                destructive
                onConfirm={async () => {
                  await store.reset?.();
                  refresh();
                  toast.success("Datos de demostración restablecidos");
                }}
              />
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}
