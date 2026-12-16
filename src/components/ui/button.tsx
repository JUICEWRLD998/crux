import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-[13px] font-medium transition-[color,background-color,border-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6e8eff]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070a12] disabled:pointer-events-none disabled:opacity-40 active:scale-[0.985] cursor-pointer",
  {
    variants: {
      variant: {
        // Unified monochrome titanium-white primary CTA across every screen (zero royal-blue clash)
        default:
          "bg-[#e6eaf5] text-[#070a12] hover:bg-white font-semibold",
        accent:
          "bg-[#e6eaf5] text-[#070a12] hover:bg-white font-semibold",
        primaryLight:
          "bg-[#e6eaf5] text-[#070a12] hover:bg-white font-semibold",
        outline:
          "border border-white/[0.11] bg-[#131a2b] text-[#e6eaf5] hover:border-white/[0.22] hover:bg-[#1a2236]",
        secondary:
          "border border-white/[0.07] bg-[#0d1220] text-[#97a2bc] hover:border-white/[0.14] hover:bg-[#131a2b] hover:text-[#e6eaf5]",
        ghost:
          "text-[#97a2bc] hover:bg-white/[0.05] hover:text-[#e6eaf5]",
        destructive:
          "bg-[#fb7185]/15 border border-[#fb7185]/35 text-[#fda4af] hover:bg-[#fb7185]/22",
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
