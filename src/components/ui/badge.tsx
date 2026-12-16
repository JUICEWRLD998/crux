import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-[4px] border px-2 py-0.5 text-[11px] font-medium leading-4 whitespace-nowrap transition-colors",
  {
    variants: {
      variant: {
        default: "border-white/[0.1] bg-white/[0.05] text-[#e4e4e7]",
        secondary: "border-white/[0.07] bg-white/[0.03] text-[#a1a1aa]",
        outline: "border-white/[0.1] bg-transparent text-[#a1a1aa]",
        cobalt: "border-[#38bdf8]/25 bg-[#38bdf8]/[0.08] text-[#7dd3fc]",
        emerald: "border-[#34d399]/25 bg-[#34d399]/[0.08] text-[#6ee7b7]",
        crimson: "border-[#fb7185]/25 bg-[#fb7185]/[0.08] text-[#fda4af]",
        amber: "border-[#fbbf24]/25 bg-[#fbbf24]/[0.08] text-[#fcd34d]",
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
