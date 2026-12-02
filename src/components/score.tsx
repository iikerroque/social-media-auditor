import { cn } from "@/lib/utils";
import { scoreLevel } from "@/lib/labels";

export function scoreColor(score: number | null) {
  const t = scoreLevel(score).tone;
  return t === "good" ? "#8FD43C" : t === "mid" ? "#E0A93B" : t === "low" ? "#D64545" : "#C9CED8";
}

/** Indicador circular de puntuación 0-100. */
export function ScoreRing({ score, size = 120, stroke = 9, label, className }: { score: number | null; size?: number; stroke?: number; label?: string; className?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = score === null ? 0 : Math.max(0, Math.min(100, score)) / 100;
  return (
    <div className={cn("relative inline-flex items-center justify-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#EEF0F4" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={scoreColor(score)}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: "stroke-dashoffset 900ms cubic-bezier(.2,.8,.2,1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-semibold tabular-nums tracking-tight text-ink" style={{ fontSize: size * 0.28 }}>
          {score === null ? "—" : score}
        </span>
        {label && <span className="text-[11px] text-muted">{label}</span>}
      </div>
    </div>
  );
}

export function ScoreBar({ score, className }: { score: number | null; className?: string }) {
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-muted-bg", className)}>
      <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${score ?? 0}%`, background: scoreColor(score) }} />
    </div>
  );
}

export function ScorePill({ score }: { score: number | null }) {
  const lvl = scoreLevel(score);
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-soft">
      <span className="h-2 w-2 rounded-full" style={{ background: scoreColor(score) }} />
      <span className="tabular-nums text-ink">{score ?? "—"}</span>
      <span className="text-muted">· {lvl.label}</span>
    </span>
  );
}
