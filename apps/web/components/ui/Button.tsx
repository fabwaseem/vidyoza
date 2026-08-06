"use client";

import { cn } from "@/lib/utils";
import { forwardRef, type ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "inverted";
type Size = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

/*
  Radius system: all interactive controls are pills. Filled variants lift on
  hover; ghost and danger stay flat so tertiary actions never compete with the
  primary one.
*/
const variants: Record<Variant, string> = {
  primary:
    "bg-accent text-accent-fg hover:bg-accent-hover hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)]",
  secondary:
    "bg-surface text-fg shadow-[var(--shadow-sm)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)]",
  ghost: "text-muted hover:text-fg hover:bg-fg/[0.05]",
  danger: "bg-transparent text-danger border border-danger/40 hover:bg-danger/10",
  inverted:
    "bg-fg text-bg hover:bg-fg/90 hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)]",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-sm gap-1.5",
  md: "h-11 px-6 text-[15px] gap-2",
  lg: "h-13 px-8 text-base gap-2.5",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "primary", size = "md", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap rounded-full font-medium",
        "transition-[background-color,border-color,box-shadow,color,opacity,transform]",
        "duration-300 ease-[var(--ease-out-quint)]",
        "active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
});
