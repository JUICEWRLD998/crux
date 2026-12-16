import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-[13px] font-medium transition-[color,background-color,border-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0d14] disabled:pointer-events-none disabled:opacity-45 active:scale-[0.98] cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#eef0f5] text-[#0b0d14] hover:bg-white shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]",
        accent:
          "bg-blue-600 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:bg-blue-500",
        primaryLight:
          "bg-[#eef0f5] text-[#0b0d14] hover:bg-white",
        outline:
          "border border-[#eef0f5]/12 bg-[#1a1e28] text-[#eef0f5] hover:border-[#eef0f5]/22 hover:bg-[#212633]",
        secondary:
          "border border-[#eef0f5]/10 bg-[#151923] text-[#a3a9b8] hover:bg-[#1a1e28] hover:text-[#eef0f5]",
        ghost:
          "text-[#a3a9b8] hover:bg-white/[0.06] hover:text-[#eef0f5]",
        destructive:
          "bg-[#e5484d] text-white hover:bg-[#dc3b40]",
      },
      size: {
        default: "h-9 px-4",
        sm: "h-8 px-3 text-[12.5px]",
        lg: "h-11 px-5 text-[14px]",
        icon: "h-8 w-8 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = "Button";

export { buttonVariants };
