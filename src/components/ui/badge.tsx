import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-[5px] border px-2 py-0.5 text-[11px] font-medium leading-4 whitespace-nowrap transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-[var(--color-graphite)] text-white",
        secondary:
          "border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-ink-2)]",
        outline:
          "border-[var(--color-rule)] bg-white text-[var(--color-ink-2)]",
        cobalt:
          "border-[var(--color-accent)]/20 bg-[var(--color-accent-soft)] text-[var(--color-accent)]",
        emerald:
          "border-emerald-500/25 bg-emerald-50 text-emerald-700",
        emeraldDark:
          "border-emerald-400/25 bg-emerald-500/15 text-emerald-300",
        crimson:
          "border-rose-500/25 bg-rose-50 text-rose-700",
        crimsonDark:
          "border-rose-400/25 bg-rose-500/15 text-rose-300",
        amber:
          "border-amber-500/30 bg-amber-50 text-amber-800",
        amberDark:
          "border-amber-400/25 bg-amber-500/15 text-amber-300",
        slateDark:
          "border-white/12 bg-white/8 text-slate-300",
      },
    },
    defaultVariants: {
      variant: "secondary",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
