import { cn } from "@/lib/utils";

interface NeonBadgeProps {
  children: React.ReactNode;
  variant?: "accent" | "emerald" | "amber" | "rose" | "cyan" | "violet";
  pulse?: boolean;
  className?: string;
  icon?: React.ReactNode;
}

export function NeonBadge({
  children,
  variant = "accent",
  pulse = false,
  className,
  icon,
}: NeonBadgeProps) {
  const styles = {
    accent: "bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/30",
    emerald: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
    amber: "bg-amber-500/10 text-amber-400 border-amber-500/30",
    rose: "bg-rose-500/10 text-rose-400 border-rose-500/30",
    cyan: "bg-cyan-500/10 text-cyan-400 border-cyan-500/30",
    violet: "bg-purple-500/10 text-purple-400 border-purple-500/30",
  };

  const dotColors = {
    accent: "bg-[var(--accent)]",
    emerald: "bg-emerald-400",
    amber: "bg-amber-400",
    rose: "bg-rose-400",
    cyan: "bg-cyan-400",
    violet: "bg-purple-400",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold tracking-wider uppercase border backdrop-blur-md select-none",
        styles[variant],
        className,
      )}
    >
      {pulse && (
        <span className="relative flex size-2">
          <span
            className={cn(
              "absolute inline-flex size-full animate-ping rounded-full opacity-75",
              dotColors[variant],
            )}
          />
          <span className={cn("relative inline-flex size-2 rounded-full", dotColors[variant])} />
        </span>
      )}
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}
