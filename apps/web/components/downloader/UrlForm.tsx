"use client";

import { detectPlatform, isValidHttpUrl, PLATFORM_META, type Platform } from "@vidyoza/shared";
import { ArrowRight, Link2, Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type UrlFormProps = {
  onSubmit: (url: string) => void;
  loading?: boolean;
  /** When set, only URLs of this platform are accepted. */
  restrictTo?: Platform;
  initialUrl?: string;
  className?: string;
};

export function UrlForm({ onSubmit, loading, restrictTo, initialUrl = "", className }: UrlFormProps) {
  const [url, setUrl] = useState(initialUrl);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const value = url.trim();
    if (!value) {
      toast.error("Paste a video link first");
      return;
    }
    if (!isValidHttpUrl(value)) {
      toast.error("That doesn't look like a valid URL");
      return;
    }
    const platform = detectPlatform(value);
    if (!platform) {
      toast.error("This platform isn't supported yet");
      return;
    }
    if (restrictTo && platform !== restrictTo) {
      toast.error(
        `This is a ${PLATFORM_META[platform].name} link — use the ${PLATFORM_META[platform].name} downloader instead`,
      );
      return;
    }
    onSubmit(value);
  };

  return (
    <form onSubmit={handleSubmit} className={cn("group relative w-full", className)}>
      {/* Glow */}
      <div className="absolute -inset-1 rounded-[1.4rem] bg-gradient-to-r from-primary-strong/40 via-primary/25 to-accent/40 opacity-60 blur-lg transition-opacity duration-500 group-focus-within:opacity-100" />

      <div className="glass relative flex flex-col gap-2 rounded-[1.3rem] p-2 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center gap-3 px-3">
          <Link2 className="size-5 shrink-0 text-muted-foreground" />
          <input
            type="url"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            placeholder={
              restrictTo ? PLATFORM_META[restrictTo].example : "Paste a video link from any platform…"
            }
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="h-12 w-full bg-transparent text-[15px] text-foreground outline-none placeholder:text-muted-foreground/60"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className={cn(
            "inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl px-7 text-sm font-semibold text-white transition-all duration-300",
            "bg-gradient-to-r from-primary-strong via-primary to-accent shadow-[0_10px_36px_-10px_oklch(0.62_0.24_300/70%)]",
            "hover:brightness-110 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60",
          )}
        >
          {loading ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Fetching…
            </>
          ) : (
            <>
              Get media
              <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
