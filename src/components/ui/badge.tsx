import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center gap-1 rounded-[5px] border px-1.5 py-0.5 text-[11px] font-medium leading-none whitespace-nowrap [&_svg]:size-3", {
  variants: {
    variant: {
      default: "border-line bg-muted-bg text-ink-soft",
      lime: "border-lime/60 bg-lime-soft text-lime-ink",
      danger: "border-danger/20 bg-danger-soft text-danger",
      warn: "border-warn/25 bg-warn-soft text-warn",
      info: "border-info/20 bg-info-soft text-info",
      outline: "border-line bg-surface text-muted",
      dark: "border-ink bg-ink text-white",
    },
  },
  defaultVariants: { variant: "default" },
});

export function Badge({ className, variant, ...props }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
