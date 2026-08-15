import { cn } from "@/lib/utils";

interface OutputSpecProps {
  kind: "video" | "audio";
  quality: string;
  format: string;
  className?: string;
}

export function OutputSpec({ kind, quality, format, className }: OutputSpecProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-xl bg-surface-sunk px-3 py-1.5 text-xs text-muted border border-line select-none",
        className,
      )}
    >
      <span className="font-semibold text-fg uppercase">{kind}</span>
      <span className="h-3 w-px bg-line" />
      <span className="font-mono text-fg font-medium">{quality}</span>
      <span className="h-3 w-px bg-line" />
      <span className="font-mono uppercase text-accent font-semibold">{format}</span>
    </div>
  );
}
