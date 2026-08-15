import { cn } from "@/lib/utils";

interface VidyozaLogoProps {
  variant?: "mark" | "symbol" | "full";
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
  className?: string;
  glow?: boolean;
}

const SIZE_MAP = {
  xs: "size-5",
  sm: "size-7",
  md: "size-9",
  lg: "size-12",
  xl: "size-16",
  "2xl": "size-20",
};

export function VidyozaLogo({
  variant = "mark",
  size = "md",
  className,
  glow = true,
}: VidyozaLogoProps) {
  const sizeClass = SIZE_MAP[size];

  if (variant === "symbol") {
    return (
      <div className={cn("relative inline-flex items-center justify-center shrink-0", sizeClass, className)}>
        <svg viewBox="0 0 512 512" fill="none" className="size-full">
          <defs>
            <linearGradient id="symEmeraldGradReact" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="50%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
            <linearGradient id="symCyanGradReact" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6ee7b7" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>
          </defs>
          <g>
            <path
              d="M128 140 C128 128 142 120 152 128 L256 220 L256 368 L142 168 C132 152 128 146 128 140 Z"
              fill="url(#symCyanGradReact)"
            />
            <path
              d="M384 140 C384 128 370 120 360 128 L256 220 L256 368 L370 168 C380 152 384 146 384 140 Z"
              fill="url(#symEmeraldGradReact)"
            />
            <path
              d="M208 190 L256 234 L304 190 L334 220 L256 300 L178 220 Z"
              fill="#ffffff"
              fillOpacity="0.95"
            />
            <path
              d="M228 290 L256 322 L284 290 L300 306 L256 352 L212 306 Z"
              fill="url(#symCyanGradReact)"
            />
          </g>
        </svg>
      </div>
    );
  }

  if (variant === "full") {
    return (
      <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
        <VidyozaLogo variant="mark" size={size} glow={glow} />
        <div className="flex flex-col justify-center">
          <div className="font-display font-black text-sm sm:text-base tracking-tight text-[var(--fg)] leading-none flex items-center gap-1">
            <span>Vidyoza</span>
            <span className="rounded bg-[var(--accent-soft)] text-[var(--accent)] px-1 py-0.2 font-mono text-[9px] font-bold uppercase tracking-wider">
              v2
            </span>
          </div>
          <span className="font-mono text-[9px] text-[var(--muted)] tracking-wider uppercase mt-0.5">
            Desktop Studio
          </span>
        </div>
      </div>
    );
  }

  // Default: "mark" squircle brand badge
  return (
    <div
      className={cn(
        "relative inline-flex items-center justify-center shrink-0 rounded-xl overflow-hidden shadow-xs select-none",
        sizeClass,
        glow && "shadow-[0_0_20px_rgba(16,185,129,0.25)]",
        className,
      )}
    >
      <svg viewBox="0 0 512 512" fill="none" className="size-full">
        <defs>
          <linearGradient id="bgGradReact" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
          <linearGradient id="cyanGradReact" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#d1fae5" />
          </linearGradient>
          <linearGradient id="emeraldGradReact" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#d1fae5" />
            <stop offset="100%" stopColor="#a7f3d0" />
          </linearGradient>
        </defs>

        {/* Squircle container background */}
        <rect width="512" height="512" rx="128" fill="url(#bgGradReact)" />
        <rect
          width="504"
          height="504"
          x="4"
          y="4"
          rx="124"
          stroke="#ffffff"
          strokeWidth="6"
          strokeOpacity="0.25"
        />

        {/* The Vidyoza "V" Stream Vector Mark */}
        <g>
          {/* Left Wing */}
          <path
            d="M128 140 C128 128 142 120 152 128 L256 220 L256 368 L142 168 C132 152 128 146 128 140 Z"
            fill="url(#cyanGradReact)"
            fillOpacity="0.9"
          />

          {/* Right Wing */}
          <path
            d="M384 140 C384 128 370 120 360 128 L256 220 L256 368 L370 168 C380 152 384 146 384 140 Z"
            fill="url(#emeraldGradReact)"
            fillOpacity="0.9"
          />

          {/* Central Down-Arrow / Play Apex */}
          <path
            d="M208 190 L256 234 L304 190 L334 220 L256 300 L178 220 Z"
            fill="#ffffff"
          />
          <path
            d="M228 290 L256 322 L284 290 L300 306 L256 352 L212 306 Z"
            fill="#ffffff"
            fillOpacity="0.9"
          />
        </g>
      </svg>
    </div>
  );
}
