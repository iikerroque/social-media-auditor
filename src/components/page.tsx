import * as React from "react";
import Link from "next/link";
import { ChevronRight, Info } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Migas de pan" className="flex items-center gap-1 text-[12.5px] text-muted">
      {items.map((c, i) => (
        <React.Fragment key={i}>
          {i > 0 && <ChevronRight className="h-3.5 w-3.5 text-muted/60" />}
          {c.href ? (
            <Link href={c.href} className="truncate transition-colors hover:text-ink">
              {c.label}
            </Link>
          ) : (
            <span className="truncate text-ink-soft">{c.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}

export function PageHeader({ title, description, crumbs, actions, meta }: { title: React.ReactNode; description?: React.ReactNode; crumbs?: Crumb[]; actions?: React.ReactNode; meta?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4">
      {crumbs && <Breadcrumbs items={crumbs} />}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="text-[22px] font-semibold tracking-tight text-ink md:text-2xl">{title}</h1>
          {description && <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>}
          {meta && <div className="mt-3 flex flex-wrap items-center gap-2">{meta}</div>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function HelpTip({ content, className }: { content: React.ReactNode; className?: string }) {
  return (
    <Tooltip content={content}>
      <button type="button" aria-label="Ayuda" className={cn("inline-flex text-muted/70 transition-colors hover:text-ink", className)}>
        <Info className="h-3.5 w-3.5" />
      </button>
    </Tooltip>
  );
}

export function EmptyState({ icon: Icon, title, description, action, className }: { icon: React.ElementType; title: string; description: string; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-lg border border-dashed border-line bg-surface px-6 py-14 text-center", className)}>
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-background">
        <Icon className="h-5 w-5 text-ink-soft" />
      </div>
      <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-lg border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger">
      {message}
      {onRetry && (
        <button onClick={onRetry} className="ml-2 font-medium underline underline-offset-2">
          Reintentar
        </button>
      )}
    </div>
  );
}

export function Notice({ tone = "info", children, icon: Icon = Info, className }: { tone?: "info" | "warn" | "lime"; children: React.ReactNode; icon?: React.ElementType; className?: string }) {
  return (
    <div
      className={cn(
        "flex gap-2.5 rounded-lg border px-3.5 py-2.5 text-[13px] leading-relaxed",
        tone === "info" && "border-info/15 bg-info-soft text-ink-soft",
        tone === "warn" && "border-warn/20 bg-warn-soft text-ink-soft",
        tone === "lime" && "border-lime/50 bg-lime-soft text-ink-soft",
        className,
      )}
    >
      <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", tone === "info" ? "text-info" : tone === "warn" ? "text-warn" : "text-lime-ink")} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function Field({ label, htmlFor, error, hint, help, required, children, className }: { label: string; htmlFor?: string; error?: string; hint?: string; help?: string; required?: boolean; children: React.ReactNode; className?: string }) {
  // Asocia la etiqueta al control aunque no se indique htmlFor (accesibilidad).
  const autoId = React.useId();
  const child = React.isValidElement<{ id?: string }>(children) ? children : null;
  const controlId = htmlFor ?? child?.props.id ?? autoId;
  if (child && !child.props.id) children = React.cloneElement(child, { id: controlId });
  htmlFor = controlId;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-center gap-1.5">
        <label htmlFor={htmlFor} className="text-[13px] font-medium text-ink">
          {label}
          {required && <span className="ml-0.5 text-danger">*</span>}
        </label>
        {help && <HelpTip content={help} />}
      </div>
      {children}
      {error ? <p className="text-[12px] text-danger">{error}</p> : hint ? <p className="text-[12px] text-muted">{hint}</p> : null}
    </div>
  );
}

export function StatCard({ label, value, sub, icon: Icon, help }: { label: string; value: React.ReactNode; sub?: React.ReactNode; icon?: React.ElementType; help?: string }) {
  return (
    <div className="rounded-lg border border-line bg-surface p-4 shadow-card">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[12.5px] text-muted">
          {label}
          {help && <HelpTip content={help} />}
        </div>
        {Icon && <Icon className="h-4 w-4 text-muted/70" />}
      </div>
      <div className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-ink">{value}</div>
      {sub && <div className="mt-1 text-[12px] text-muted">{sub}</div>}
    </div>
  );
}
