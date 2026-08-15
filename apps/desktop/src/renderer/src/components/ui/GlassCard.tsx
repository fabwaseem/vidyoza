import { forwardRef, type HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  glow?: boolean;
}

export const GlassCard = forwardRef<HTMLDivElement, GlassCardProps>(function GlassCard(
  { className, interactive = false, glow = false, children, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(
        "relative rounded-xl p-4 transition-all duration-300",
        interactive ? "glass-panel-interactive cursor-pointer" : "glass-panel",
        glow && "glass-card-glow",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
});
