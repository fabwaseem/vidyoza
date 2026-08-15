import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "subtle" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "secondary", size = "md", loading, children, disabled, ...props },
  ref,
) {
  const base =
    "relative inline-flex items-center justify-center font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50 disabled:pointer-events-none rounded-full cursor-pointer select-none";

  const sizes = {
    sm: "h-8 px-3.5 text-xs gap-1.5",
    md: "h-10 px-5 text-sm gap-2",
    lg: "h-12 px-6 text-base gap-2.5",
  };

  const variants = {
    primary:
      "bg-accent text-accent-fg hover:opacity-95 active:scale-[0.98] shadow-sm font-semibold",
    secondary:
      "bg-surface text-fg border border-line hover:border-line-strong hover:bg-surface-sunk active:scale-[0.98] shadow-sm",
    subtle:
      "bg-line/40 text-fg hover:bg-line/70 active:scale-[0.98]",
    danger:
      "bg-danger/10 text-danger hover:bg-danger/20 active:scale-[0.98] border border-danger/20",
    ghost:
      "text-muted hover:text-fg hover:bg-line/30 active:scale-[0.98]",
  };

  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(base, sizes[size], variants[variant], className)}
      {...props}
    >
      {loading ? (
        <span className="inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : null}
      {children}
    </button>
  );
});
