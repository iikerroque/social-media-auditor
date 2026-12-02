"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,

  ClipboardList,
  FileText,
  FlaskConical,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  Swords,
  ListChecks,
} from "lucide-react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useData } from "@/components/providers";
import { Logo } from "./logo";
import { Button } from "@/components/ui/button";
import { SheetContent } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown";
import { cn, initials } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/auditorias", label: "Auditorías", icon: ClipboardList },
  { href: "/contenido", label: "Contenido", icon: ImageIcon },
  { href: "/competencia", label: "Competencia", icon: Swords },
  { href: "/plan", label: "Plan de acción", icon: ListChecks },
  { href: "/informes", label: "Informes", icon: FileText },
];
const NAV_SECONDARY = [
  { href: "/metodologia", label: "Metodología", icon: BookOpen },
  { href: "/ajustes", label: "Ajustes", icon: Settings },
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const item = (n: (typeof NAV)[number]) => {
    const active = pathname === n.href || pathname.startsWith(`${n.href}/`);
    return (
      <Link
        key={n.href}
        href={n.href}
        onClick={onNavigate}
        className={cn(
          "group flex items-center gap-2.5 rounded-md px-2.5 py-[7px] text-[13.5px] font-medium transition-colors",
          active ? "bg-muted-bg text-ink" : "text-ink-soft hover:bg-muted-bg/70 hover:text-ink",
        )}
      >
        <n.icon className={cn("h-4 w-4", active ? "text-ink" : "text-muted group-hover:text-ink-soft")} />
        {n.label}
        {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-lime-strong" />}
      </Link>
    );
  };
  return (
    <div className="flex flex-1 flex-col">
      <Button asChild variant="accent" className="mb-5 w-full justify-start">
        <Link href="/auditorias/nueva" onClick={onNavigate}>
          <Plus />
          Nueva auditoría
        </Link>
      </Button>
      <p className="mb-1.5 px-2.5 text-[11px] font-medium uppercase tracking-wider text-muted/80">Análisis</p>
      <nav className="flex flex-col gap-0.5">{NAV.map(item)}</nav>
      <p className="mb-1.5 mt-6 px-2.5 text-[11px] font-medium uppercase tracking-wider text-muted/80">Recursos</p>
      <nav className="flex flex-col gap-0.5">{NAV_SECONDARY.map(item)}</nav>
    </div>
  );
}

function UserMenu() {
  const { mode, displayName, user, signOut } = useData();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex w-full items-center gap-2.5 rounded-md p-2 text-left transition-colors hover:bg-muted-bg">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-[12px] font-semibold text-lime">{initials(displayName || "U")}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-medium text-ink">{displayName}</span>
            <span className="block truncate text-[11.5px] text-muted">{mode === "demo" ? "Modo demostración" : user?.email}</span>
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuLabel>{mode === "demo" ? "Datos guardados en este navegador" : "Cuenta"}</DropdownMenuLabel>
        <DropdownMenuItem asChild>
          <Link href="/ajustes">
            <Settings />
            Ajustes
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => signOut()}>
          <LogOut />
          {mode === "demo" ? "Salir del modo demo" : "Cerrar sesión"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { mode } = useData();
  const [open, setOpen] = React.useState(false);
  return (
    <div className="min-h-screen">
      {/* Barra lateral escritorio */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-line bg-surface px-3 py-4 lg:flex">
        <Link href="/dashboard" className="mb-6 px-2">
          <Logo />
        </Link>
        <NavLinks />
        <UserMenu />
      </aside>

      {/* Barra superior móvil */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface/90 px-4 backdrop-blur lg:hidden">
        <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
          <DialogPrimitive.Trigger asChild>
            <Button variant="ghost" size="icon" aria-label="Abrir menú">
              <Menu />
            </Button>
          </DialogPrimitive.Trigger>
          <SheetContent className="flex flex-col px-3 py-4">
            <DialogPrimitive.Title className="sr-only">Navegación</DialogPrimitive.Title>
            <div className="mb-6 px-2">
              <Logo />
            </div>
            <NavLinks onNavigate={() => setOpen(false)} />
            <UserMenu />
          </SheetContent>
        </DialogPrimitive.Root>
        <Link href="/dashboard">
          <Logo />
        </Link>
        <Button asChild size="icon" variant="accent" aria-label="Nueva auditoría">
          <Link href="/auditorias/nueva">
            <Plus />
          </Link>
        </Button>
      </header>

      <div className="lg:pl-[248px]">
        {mode === "demo" && (
          <div className="flex items-center justify-center gap-2 border-b border-warn/20 bg-warn-soft px-4 py-1.5 text-center text-[12px] text-ink-soft">
            <FlaskConical className="h-3.5 w-3.5 shrink-0 text-warn" />
            <span>
              Modo demostración: los datos de <strong>NOVA Studio</strong> y sus competidores son ficticios y se guardan solo en este navegador.
            </span>
          </div>
        )}
        <main className="mx-auto w-full max-w-[1180px] px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}

