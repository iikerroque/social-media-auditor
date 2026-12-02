import { cn } from "@/lib/utils";

export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <svg viewBox="0 0 32 32" className="h-7 w-7 shrink-0" aria-hidden>
        <rect width="32" height="32" rx="7" fill="#172033" />
        <path d="M9 20.5 14 15l3.5 3.5L23 12" stroke="#B7F36B" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {!compact && (
        <span className="text-[14px] font-semibold leading-none tracking-tight text-ink">
          Social Media <span className="text-muted">Auditor</span>
        </span>
      )}
    </span>
  );
}
