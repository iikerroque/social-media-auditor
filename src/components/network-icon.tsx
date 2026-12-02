import { cn } from "@/lib/utils";
import { NETWORK_LABELS } from "@/lib/labels";
import type { Network } from "@/lib/types";

const GLYPH: Record<Network, string> = { instagram: "IG", tiktok: "TT", facebook: "FB", linkedin: "in", youtube: "YT", x: "X" };

/** Distintivo monocromo de red social (sin logotipos de terceros). */
export function NetworkIcon({ network, className, size = "md" }: { network: Network; className?: string; size?: "sm" | "md" | "lg" }) {
  return (
    <span
      title={NETWORK_LABELS[network]}
      aria-label={NETWORK_LABELS[network]}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-[6px] border border-line bg-surface font-semibold text-ink",
        size === "sm" && "h-5 w-5 text-[9px]",
        size === "md" && "h-7 w-7 text-[10.5px]",
        size === "lg" && "h-9 w-9 text-xs",
        className,
      )}
    >
      {GLYPH[network]}
    </span>
  );
}
