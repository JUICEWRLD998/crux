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
        "scroll-quiet inline-flex max-w-full items-center gap-1 overflow-x-auto border-b border-white/[0.08]",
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
          ? "border-[#6e8eff] text-[#e6eaf5]"
          : "border-transparent text-[#7a86a3] hover:text-[#bcc4d8]",
        className
      )}
      {...props}
    />
  );
}
