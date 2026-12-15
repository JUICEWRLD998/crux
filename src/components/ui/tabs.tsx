"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function TabsList({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      role="tablist"
      className={cn(
        "inline-flex items-center gap-1 rounded-lg border border-slate-800/90 bg-[#090d16] p-1",
        className
      )}
      {...props}
    />
  );
}

export function TabsTrigger({
  className,
  active,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  active?: boolean;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      className={cn(
        "inline-flex h-7 items-center justify-center whitespace-nowrap rounded-md px-3 text-[12.5px] font-medium transition-all cursor-pointer",
        active
          ? "bg-slate-800 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
          : "text-slate-400 hover:text-slate-200",
        className
      )}
      {...props}
    />
  );
}
