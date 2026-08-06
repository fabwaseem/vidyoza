import { cn } from "@/lib/utils";

/*
  The Vidyoza mark, matching app/icon.svg: a download arrow landing on a
  baseline inside a rounded tile.

  The tile inverts with the theme the same way the rest of the UI does (ink
  tile on paper, paper tile on ink), while the arrow keeps the fixed brand
  ember so the mark reads identically in both. Logos are exempt from text
  contrast rules, and a mid-tone ember carries on either tile.
*/
export function Logo({
  className,
  tone = "auto",
}: {
  className?: string;
  /** "ink" for the dark footer band, where fg/bg would invert the wrong way. */
  tone?: "auto" | "ink";
}) {
  const tile = tone === "ink" ? "var(--ink-fg)" : "var(--fg)";
  const baseline = tone === "ink" ? "var(--ink)" : "var(--bg)";

  return (
    <svg
      viewBox="0 0 64 64"
      role="img"
      aria-label="Vidyoza"
      className={cn("shrink-0", className)}
    >
      {/* Fully round, matching the pill radius the rest of the UI uses. */}
      <rect width="64" height="64" rx="32" fill={tile} />
      <path
        d="M32 14v25m0 0-9.5-9.5M32 39l9.5-9.5"
        stroke="#f26522"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <path
        d="M18 48h28"
        stroke={baseline}
        strokeWidth="5.5"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
