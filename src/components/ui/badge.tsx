import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11.5px] font-medium leading-4 whitespace-nowrap transition-colors",
  {
    variants: {
      variant: {
        default: "border-slate-700 bg-slate-800/90 text-slate-200",
        secondary: "border-slate-800 bg-slate-900/90 text-slate-300",
        outline: "border-slate-700/80 bg-transparent text-slate-300",
        cobalt: "border-blue-500/30 bg-blue-500/12 text-blue-300",
        emerald: "border-emerald-500/30 bg-emerald-500/12 text-emerald-300",
        crimson: "border-rose-500/30 bg-rose-500/12 text-rose-300",
        amber: "border-amber-500/30 bg-amber-500/12 text-amber-300",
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
