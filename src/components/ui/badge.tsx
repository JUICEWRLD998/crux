import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/*
 * Quiet badge: neutral chip with a 6px status dot carrying the colour.
 * Colour on a dot reads as signal; colour on a whole box reads as noise.
 */
const badgeVariants = cva(
  "inline-flex min-h-5 max-w-full items-center gap-1.5 rounded-[5px] border border-white/[0.08] bg-white/[0.03] px-1.5 py-[3px] text-[11.5px] font-medium leading-snug whitespace-normal text-[#bcc4d8] sm:h-5 sm:py-0 sm:leading-none sm:whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "",
        secondary: "text-[#97a2bc]",
        outline: "bg-transparent text-[#97a2bc]",
        cobalt: "",
        emerald: "",
        crimson: "",
        amber: "",
      },
    },
    defaultVariants: {
      variant: "secondary",
    },
  }
);

const DOT: Record<string, string> = {
  cobalt: "bg-[#6e8eff]",
  emerald: "bg-[#34d399]",
  crimson: "bg-[#fb7185]",
  amber: "bg-[#fbbf24]",
};

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean;
}

export function Badge({ className, variant, dot = true, children, ...props }: BadgeProps) {
  // Direction labels are data, not status: plain coloured text keeps rows quiet.
  if (children === "Long" || children === "Short") {
    return (
      <span
        className={cn(
          "text-[11.5px] font-medium",
          children === "Long" ? "text-[#34d399]" : "text-[#fb7185]",
          className
        )}
        {...props}
      >
        {children}
      </span>
    );
  }
  const dotClass = variant ? DOT[variant] : undefined;
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {dot && dotClass && (
        <span aria-hidden className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dotClass)} />
      )}
      {children}
    </span>
  );
}

/** Strong verdict chip: the only badge allowed a coloured fill. */
export function VerdictChip({
  verdict,
  className,
}: {
  verdict: "PASS" | "CAUTION" | "BLOCK" | "WARN" | "FAIL";
  className?: string;
}) {
  const tone =
    verdict === "PASS"
      ? "bg-[#34d399]/12 text-[#6ee7b7] border-[#34d399]/25"
      : verdict === "BLOCK" || verdict === "FAIL"
        ? "bg-[#fb7185]/12 text-[#fda4af] border-[#fb7185]/25"
        : "bg-[#fbbf24]/12 text-[#fcd34d] border-[#fbbf24]/25";
  return (
    <span
      className={cn(
        "num inline-flex h-5 items-center rounded-[5px] border px-1.5 text-[11px] font-semibold tracking-wide",
        tone,
        className
      )}
    >
      {verdict}
    </span>
  );
}
