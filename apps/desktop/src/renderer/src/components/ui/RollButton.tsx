import { type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface RollButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: string;
  icon?: ReactNode;
  loading?: boolean;
}

export function RollButton({
  children,
  icon,
  loading,
  className,
  disabled,
  ...props
}: RollButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={cn(
        "group relative inline-flex h-11 items-center justify-center overflow-hidden rounded-full bg-accent px-6 font-semibold text-accent-fg shadow-md transition-all duration-200 hover:opacity-95 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
        className,
      )}
      {...props}
    >
      <span className="relative flex items-center gap-2 overflow-hidden">
        {loading ? (
          <span className="inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : icon ? (
          <span className="shrink-0 transition-transform duration-300 group-hover:scale-110">
            {icon}
          </span>
        ) : null}

        <span className="relative inline-block overflow-hidden">
          <span className="inline-block transition-transform duration-300 ease-out group-hover:-translate-y-full">
            {children}
          </span>
          <span
            aria-hidden
            className="absolute left-0 top-full inline-block transition-transform duration-300 ease-out group-hover:-translate-y-full"
          >
            {children}
          </span>
        </span>
      </span>
    </button>
  );
}
