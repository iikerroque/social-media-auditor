import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "flex h-9 w-full rounded-md border border-line bg-surface px-3 py-1 text-sm text-ink placeholder:text-muted/80 transition-colors focus-visible:border-ink/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime/60 disabled:opacity-50 aria-[invalid=true]:border-danger aria-[invalid=true]:ring-danger/20 file:border-0 file:bg-transparent file:text-sm file:font-medium",
      className,
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "flex min-h-[84px] w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted/80 transition-colors focus-visible:border-ink/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime/60 aria-[invalid=true]:border-danger",
      className,
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";
