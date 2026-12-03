"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Toaster } from "sonner";
import type { User } from "@supabase/supabase-js";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LocalStore } from "@/lib/data/local-store";
import { SupabaseStore } from "@/lib/data/supabase-store";
import type { DataStore } from "@/lib/data/store";
import { fetchAiStatus, type AiStatus } from "@/lib/ai/pipeline";
import { getSupabaseBrowser } from "@/lib/supabase/client";
import { DEMO_COOKIE, isSupabaseConfigured } from "@/lib/supabase/config";

type Mode = "demo" | "supabase";

interface DataContextValue {
  store: DataStore;
  mode: Mode;
  user: User | null;
  displayName: string;
  ai: AiStatus | null;
  version: number;
  ready: boolean;
  refresh: () => void;
  enterDemo: () => void;
  signOut: () => Promise<void>;
}

const DataContext = React.createContext<DataContextValue | null>(null);

function readDemoCookie() {
  if (typeof document === "undefined") return false;
  return document.cookie.split("; ").some((c) => c === `${DEMO_COOKIE}=demo`);
}

export function Providers({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = React.useState<User | null>(null);
  const [mode, setMode] = React.useState<Mode>("demo");
  const [ready, setReady] = React.useState(false);
  const [version, setVersion] = React.useState(0);
  const [ai, setAi] = React.useState<AiStatus | null>(null);
  const local = React.useMemo(() => new LocalStore(), []);
  const remote = React.useMemo(() => {
    const sb = getSupabaseBrowser();
    return sb ? new SupabaseStore(sb) : null;
  }, []);

  // Service worker para que la app sea instalable (PWA). Solo en producción.
  React.useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  React.useEffect(() => {
    const sb = getSupabaseBrowser();
    if (!sb || !isSupabaseConfigured) {
      setMode("demo");
      setReady(true);
      return;
    }
    sb.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setMode(data.user && !readDemoCookie() ? "supabase" : "demo");
      setReady(true);
    });
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
      if (session?.user && !readDemoCookie()) setMode("supabase");
      setVersion((v) => v + 1);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  React.useEffect(() => {
    fetchAiStatus().then(setAi);
  }, [user]);

  const value = React.useMemo<DataContextValue>(
    () => ({
      store: mode === "supabase" && remote ? remote : local,
      mode,
      user,
      displayName: mode === "demo" ? "Invitado" : ((user?.user_metadata?.full_name as string) || user?.email?.split("@")[0] || ""),
      ai,
      version,
      ready,
      refresh: () => setVersion((v) => v + 1),
      enterDemo: () => {
        document.cookie = `${DEMO_COOKIE}=demo; path=/; samesite=lax; max-age=${60 * 60 * 24 * 30}`;
        setMode("demo");
        setVersion((v) => v + 1);
      },
      signOut: async () => {
        document.cookie = `${DEMO_COOKIE}=; path=/; max-age=0`;
        await getSupabaseBrowser()?.auth.signOut();
        setUser(null);
        router.push("/");
        router.refresh();
      },
    }),
    [mode, remote, local, user, ai, version, ready, router],
  );

  return (
    <DataContext.Provider value={value}>
      <TooltipProvider>
        {children}
        <Toaster position="top-right" offset={56} mobileOffset={64} toastOptions={{ classNames: { toast: "!rounded-lg !border-line !shadow-pop !font-sans !text-ink" } }} />
      </TooltipProvider>
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = React.useContext(DataContext);
  if (!ctx) throw new Error("useData debe usarse dentro de <Providers>");
  return ctx;
}

/** Carga asíncrona con estado de carga/error que se repite al refrescar los datos. */
export function useQuery<T>(fn: (store: DataStore) => Promise<T>, deps: React.DependencyList = []) {
  const { store, version, ready } = useData();
  const [state, setState] = React.useState<{ data: T | undefined; loading: boolean; error: string | null }>({ data: undefined, loading: true, error: null });
  React.useEffect(() => {
    if (!ready) return;
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    fn(store)
      .then((data) => alive && setState({ data, loading: false, error: null }))
      .catch((e: unknown) => alive && setState({ data: undefined, loading: false, error: e instanceof Error ? e.message : "Error al cargar los datos" }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, version, ready, ...deps]);
  return state;
}
