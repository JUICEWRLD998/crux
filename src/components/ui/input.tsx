import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      ref={ref}
      className={cn(
        "flex h-9 w-full rounded-md border border-white/[0.1] bg-[#060709] px-3 py-1.5 text-[13.5px] text-[#f4f5f7] transition-colors placeholder:text-[#71717a] focus-visible:border-[#38bdf8]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]/15 disabled:cursor-not-allowed disabled:opacity-45",
        className
      )}
      {...props}
    />
  );
});
Input.displayName = "Input";
