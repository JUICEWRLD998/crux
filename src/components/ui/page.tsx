import * as React from "react";
import { cn } from "@/lib/utils";

/** One header shape for every app screen: title, one line of context, actions on the right. */
export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 md:flex-row md:items-end md:justify-between",
        className
      )}
    >
      <div className="min-w-0 max-w-2xl">
        <h1 className="text-[22px] font-semibold leading-tight tracking-[-0.02em] text-[#e6eaf5]">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#97a2bc]">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Inline KPI: label over a tabular number. Used in rows of 3-4, separated by hairlines. */
export function Stat({
  label,
  value,
  tone = "default",
  hint,
  className,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  tone?: "default" | "pos" | "neg" | "warn" | "muted";
  hint?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <div className="text-[12px] text-[#7a86a3]">{label}</div>
      <div
        className={cn(
          "num mt-1 text-[20px] font-medium leading-none tracking-[-0.02em]",
          tone === "pos" && "text-[#34d399]",
          tone === "neg" && "text-[#fb7185]",
          tone === "warn" && "text-[#fbbf24]",
          tone === "muted" && "text-[#97a2bc]",
          tone === "default" && "text-[#e6eaf5]"
        )}
      >
        {value}
      </div>
      {hint && <div className="mt-1.5 text-[11.5px] text-[#7a86a3]">{hint}</div>}
    </div>
  );
}

/** A bordered strip of Stats with hairline dividers. */
export function StatStrip({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-px overflow-hidden rounded-[10px] border border-white/[0.07] bg-white/[0.07] sm:grid-cols-4",
        "[&>*]:bg-[#0d1220] [&>*]:px-4 [&>*]:py-3.5",
        className
      )}
    >
      {children}
    </div>
  );
}

/** Panel: a surface with an optional header row. The only card shape in the app. */
export function Panel({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={cn(
        "overflow-hidden rounded-[10px] border border-white/[0.07] bg-[#0d1220]",
        className
      )}
    >
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-3">
          <div className="min-w-0">
            {title && (
              <h2 className="text-[13.5px] font-medium text-[#e6eaf5]">{title}</h2>
            )}
            {description && (
              <p className="mt-0.5 text-[12.5px] text-[#7a86a3]">{description}</p>
            )}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn("p-4", bodyClassName)}>{children}</div>
    </section>
  );
}

/** Segmented control: for switching views in place (not page tabs). */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  size = "sm",
}: {
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: React.ReactNode }>;
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <div
      role="tablist"
      className={cn(
        "inline-flex items-center gap-0.5 rounded-[8px] border border-white/[0.07] bg-[#0a0e19] p-0.5",
        className
      )}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "inline-flex cursor-pointer items-center justify-center whitespace-nowrap rounded-[6px] px-2.5 font-medium transition-colors duration-150",
              size === "sm" ? "h-7 text-[12.5px]" : "h-8 text-[13px]",
              active
                ? "bg-[#1a2236] text-[#e6eaf5] shadow-[0_1px_0_rgb(255_255_255/0.04)_inset]"
                : "text-[#7a86a3] hover:text-[#bcc4d8]"
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
