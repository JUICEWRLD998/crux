"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function TabsList({
  className,
  variant = "light",
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { variant?: "light" | "dark" }) {
  return (
    <div
      role="tablist"
      className={cn(
        "inline-flex items-center gap-1 rounded-[7px] p-1",
        variant === "dark"
          ? "border border-white/10 bg-white/[0.04]"
          : "border border-[var(--color-rule)] bg-[var(--color-paper-2)]",
        className
      )}
      {...props}
    />
  );
}

export function TabsTrigger({
  className,
  active,
  variant = "light",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  active?: boolean;
  variant?: "light" | "dark";
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      className={cn(
        "inline-flex h-7 items-center justify-center whitespace-nowrap rounded-[5px] px-2.5 text-[12px] font-medium transition-all cursor-pointer",
        variant === "dark"
          ? active
            ? "bg-white text-[var(--color-graphite)] shadow-xs"
            : "text-slate-300 hover:text-white"
          : active
            ? "bg-white text-[var(--color-ink)] shadow-xs"
            : "text-[#475569] hover:text-[var(--color-ink)]",
        className
      )}
      {...props}
    />
  );
}
