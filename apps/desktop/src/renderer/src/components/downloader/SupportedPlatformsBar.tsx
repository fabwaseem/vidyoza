import {
  YoutubeLogo,
  InstagramLogo,
  TiktokLogo,
  TwitterLogo,
  FacebookLogo,
  RedditLogo,
  TwitchLogo,
} from "@phosphor-icons/react";
import { Link01Icon } from "hugeicons-react";

interface SupportedPlatformsBarProps {
  compact?: boolean;
}

export function SupportedPlatformsBar({ compact = false }: SupportedPlatformsBarProps) {
  const platforms = [
    { name: "YouTube", icon: <YoutubeLogo size={18} weight="fill" className="text-[#ff0033]" /> },
    { name: "TikTok", icon: <TiktokLogo size={18} weight="fill" className="text-[#00f2fe]" /> },
    { name: "Instagram", icon: <InstagramLogo size={18} weight="fill" className="text-[#e1306c]" /> },
    { name: "X (Twitter)", icon: <TwitterLogo size={18} weight="fill" className="text-[#1d9bf0]" /> },
    { name: "Facebook", icon: <FacebookLogo size={18} weight="fill" className="text-[#1877f2]" /> },
    { name: "Reddit", icon: <RedditLogo size={18} weight="fill" className="text-[#ff4500]" /> },
    { name: "Twitch", icon: <TwitchLogo size={18} weight="fill" className="text-[#a970ff]" /> },
  ];

  if (compact) {
    return (
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-[var(--muted)] select-none">
        <span className="text-[11px] font-mono">Compatible with:</span>
        <div className="flex items-center gap-2">
          {platforms.slice(0, 5).map((p) => (
            <span key={p.name} title={p.name} className="opacity-75 hover:opacity-100 transition-opacity">
              {p.icon}
            </span>
          ))}
          <span className="text-[10px] font-mono font-bold text-[var(--accent)]">+1,000 more</span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-3 pt-3 select-none">
      <div className="flex items-center justify-center gap-2 text-xs font-mono text-[var(--muted)]">
        <Link01Icon size={13} className="text-[var(--accent)]" />
        <span>Universal extractor compatible with 1,000+ sources</span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {platforms.map((p) => (
          <div
            key={p.name}
            className="flex items-center gap-1.5 rounded-lg bg-[var(--surface)] px-2.5 py-1.5 border border-[var(--line)] shadow-2xs text-xs font-medium text-[var(--fg-secondary)]"
          >
            {p.icon}
            <span className="text-[11px] font-sans font-semibold">{p.name}</span>
          </div>
        ))}

        <div className="flex items-center gap-1 rounded-lg bg-[var(--accent-soft)] px-2.5 py-1.5 border border-[var(--accent)]/30 text-[11px] font-mono font-bold text-[var(--accent)]">
          <span>+1,000 More Sites</span>
        </div>
      </div>
    </div>
  );
}
