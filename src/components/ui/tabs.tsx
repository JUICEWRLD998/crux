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
        "inline-flex items-center gap-1 border-b border-white/[0.08]",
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
        "relative inline-flex h-9 items-center justify-center whitespace-nowrap px-3.5 text-[13px] font-medium transition-colors cursor-pointer -mb-px border-b-2",
        active
          ? "border-[#38bdf8] text-[#f4f5f7]"
          : "border-transparent text-[#71717a] hover:text-[#d4d4d8]",
        className
      )}
      {...props}
    />
  );
}
