"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, Notice } from "@/components/page";
import { useData } from "@/components/providers";
import { getSupabaseBrowser } from "@/lib/supabase/client";
import { DEMO_COOKIE, isSupabaseConfigured } from "@/lib/supabase/config";

const schema = z.object({
  name: z.string().optional(),
  email: z.string().email("Introduce un email válido"),
  password: z.string().min(8, "Mínimo 8 caracteres"),
});

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const params = useSearchParams();
  const { enterDemo } = useData();
  const [values, setValues] = React.useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    setErrors({});
    const sb = getSupabaseBrowser();
    if (!sb) return;
    setBusy(true);
    document.cookie = `${DEMO_COOKIE}=; path=/; max-age=0`;
    const res =
      mode === "login"
        ? await sb.auth.signInWithPassword({ email: values.email, password: values.password })
        : await sb.auth.signUp({ email: values.email, password: values.password, options: { data: { full_name: values.name } } });
    setBusy(false);
    if (res.error) {
      toast.error(res.error.message === "Invalid login credentials" ? "Email o contraseña incorrectos." : res.error.message);
      return;
    }
    if (mode === "signup" && !res.data.session) {
      toast.success("Cuenta creada. Revisa tu email para confirmarla.");
      router.push("/login");
      return;
    }
    toast.success(mode === "login" ? "Sesión iniciada" : "Cuenta creada");
    router.push(params.get("next") || "/dashboard");
    router.refresh();
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <Link href="/" className="mb-8">
        <Logo />
      </Link>
      <div className="w-full max-w-sm rounded-lg border border-line bg-surface p-6 shadow-card">
        <h1 className="text-lg font-semibold text-ink">{mode === "login" ? "Inicia sesión" : "Crea tu cuenta"}</h1>
        <p className="mt-1 text-sm text-muted">{mode === "login" ? "Accede a tus auditorías." : "Empieza a auditar marcas en minutos."}</p>
        {!isSupabaseConfigured ? (
          <Notice tone="warn" className="mt-5">
            La autenticación requiere configurar Supabase (variables <code>NEXT_PUBLIC_SUPABASE_URL</code> y <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>). Mientras tanto puedes usar el modo demo.
          </Notice>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
            {mode === "signup" && (
              <Field label="Nombre" htmlFor="name">
                <Input id="name" value={values.name} onChange={(e) => setValues({ ...values, name: e.target.value })} autoComplete="name" />
              </Field>
            )}
            <Field label="Email" htmlFor="email" error={errors.email} required>
              <Input id="email" type="email" aria-invalid={!!errors.email} value={values.email} onChange={(e) => setValues({ ...values, email: e.target.value })} autoComplete="email" />
            </Field>
            <Field label="Contraseña" htmlFor="password" error={errors.password} required>
              <Input id="password" type="password" aria-invalid={!!errors.password} value={values.password} onChange={(e) => setValues({ ...values, password: e.target.value })} autoComplete={mode === "login" ? "current-password" : "new-password"} />
            </Field>
            <Button className="w-full" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />}
              {mode === "login" ? "Entrar" : "Crear cuenta"}
            </Button>
          </form>
        )}
        <div className="my-5 flex items-center gap-3 text-[12px] text-muted">
          <span className="h-px flex-1 bg-line" />o<span className="h-px flex-1 bg-line" />
        </div>
        <Button
          variant="outline"
          className="w-full"
          onClick={() => {
            enterDemo();
            router.push("/dashboard");
          }}
        >
          Explorar el modo demo
        </Button>
      </div>
      {isSupabaseConfigured && (
        <p className="mt-6 text-sm text-muted">
          {mode === "login" ? "¿No tienes cuenta? " : "¿Ya tienes cuenta? "}
          <Link href={mode === "login" ? "/registro" : "/login"} className="font-medium text-ink underline-offset-4 hover:underline">
            {mode === "login" ? "Regístrate" : "Inicia sesión"}
          </Link>
        </p>
      )}
    </div>
  );
}
