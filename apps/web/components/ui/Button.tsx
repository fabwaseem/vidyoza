"use client";

import { cn } from "@/lib/utils";
import { forwardRef, type ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "destructive";
type Size = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const variants: Record<Variant, string> = {
  primary:
    "bg-gradient-to-r from-primary-strong via-primary to-accent text-white shadow-[0_8px_32px_-8px_oklch(0.62_0.24_300/60%)] hover:brightness-110 active:brightness-95",
  secondary:
    "glass text-foreground hover:bg-[oklch(0.26_0.02_270/70%)] active:scale-[0.99]",
  ghost: "text-muted-foreground hover:text-foreground hover:bg-[oklch(1_0_0/6%)]",
  destructive:
    "bg-destructive/15 text-destructive border border-destructive/30 hover:bg-destructive/25",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-sm rounded-lg gap-1.5",
  md: "h-11 px-6 text-sm rounded-xl gap-2",
  lg: "h-14 px-8 text-base rounded-2xl gap-2.5",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "primary", size = "md", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center font-medium transition-all duration-300 outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
});
