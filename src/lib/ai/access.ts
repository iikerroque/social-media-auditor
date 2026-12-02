import "server-only";
import { cookies } from "next/headers";
import { DEMO_COOKIE, isSupabaseConfigured } from "../supabase/config";
import { getSupabaseServer } from "../supabase/server";

/**
 * Decide si la petición puede usar la IA:
 * - Sin Supabase (instalación local / demo): permitido si hay API key.
 * - Con Supabase: requiere sesión iniciada. El modo demo solo usa la IA si
 *   ALLOW_AI_IN_DEMO=true, para evitar consumo anónimo en producción.
 */
export async function canUseAi(): Promise<{ allowed: boolean; reason?: string }> {
  if (!isSupabaseConfigured) return { allowed: true };
  const supabase = await getSupabaseServer();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  if (user) return { allowed: true };
  const demo = (await cookies()).get(DEMO_COOKIE)?.value === "demo";
  if (demo && process.env.ALLOW_AI_IN_DEMO === "true") return { allowed: true };
  return { allowed: false, reason: demo ? "En el modo demo el análisis se realiza con el motor de reglas." : "Inicia sesión para usar la IA." };
}
