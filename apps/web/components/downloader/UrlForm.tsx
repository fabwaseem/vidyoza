"use client";

import { CircleNotch, ClipboardText, LinkSimple, WarningCircle } from "@phosphor-icons/react";
import { detectPlatform, isValidHttpUrl } from "@vidyoza/shared";
import { useEffect, useId, useState, type FormEvent } from "react";
import { RollButton } from "@/components/ui/RollButton";
import { cn } from "@/lib/utils";

type UrlFormProps = {
  onSubmit: (url: string) => void;
  loading?: boolean;
  /** Verb shown on the button while `loading` — name the action in progress. */
  loadingLabel?: string;
  initialUrl?: string;
  /** Externally fill the field (e.g. when resuming a download after sign-in). */
  presetUrl?: string;
  className?: string;
};

export function UrlForm({
  onSubmit,
  loading,
  loadingLabel = "Reading media",
  initialUrl = "",
  presetUrl,
  className,
}: UrlFormProps) {
  const [url, setUrl] = useState(initialUrl);
  const [focused, setFocused] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();

  useEffect(() => {
    if (presetUrl) setUrl(presetUrl);
  }, [presetUrl]);

  const validate = (value: string): string | null => {
    if (!value) return "Paste a video link to get started.";
    if (!isValidHttpUrl(value)) return "That isn't a valid link. Check for typos.";
    if (!detectPlatform(value)) {
      return "We don't support that site yet. Try YouTube, TikTok, Instagram, X or Facebook.";
    }
    return null;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const value = url.trim();
    const problem = validate(value);
    setError(problem);
    if (problem) return;
    onSubmit(value);
  };

  /* One tap to fill the field — the whole reason anyone opens this page. */
  const handlePasteFromClipboard = async () => {
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (!text) {
        setError("Your clipboard is empty. Copy a video link first.");
        return;
      }
      setUrl(text);
      setError(null);
    } catch {
      setError("The browser blocked clipboard access. Paste with Ctrl+V instead.");
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className={cn("w-full", className)}>
      <div
        className={cn(
          "glass flex flex-col gap-2 rounded-[28px] p-2.5 text-left sm:flex-row sm:items-center sm:rounded-full sm:p-3",
          "transition-[box-shadow,outline-color,transform] duration-300 ease-[var(--ease-out-quint)]",
          error
            ? "outline outline-2 outline-danger/50"
            : "outline outline-2 outline-transparent focus-within:-translate-y-0.5 focus-within:outline-accent/40",
        )}
      >
        <div className="flex flex-1 items-center gap-3 pl-4 pr-1">
          <LinkSimple
            size={22}
            weight="bold"
            className={cn(
              "shrink-0 transition-colors duration-300",
              focused || url ? "text-accent" : "text-muted",
            )}
          />
          <input
            type="url"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            aria-label="Video link"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            placeholder="Paste a video link here"
            value={url}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => {
              setUrl(e.target.value);
              if (error) setError(null);
            }}
            className="h-14 w-full min-w-0 bg-transparent text-base text-fg outline-none placeholder:text-muted/70 sm:h-16 sm:text-[17px]"
          />

          {!url && (
            <button
              type="button"
              onClick={handlePasteFromClipboard}
              className="hidden shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-medium text-muted transition-colors duration-300 hover:bg-fg/[0.06] hover:text-fg sm:flex"
            >
              <ClipboardText size={15} weight="bold" />
              Paste
            </button>
          )}
        </div>

        <RollButton
          type="submit"
          size="lg"
          disabled={loading}
          className="w-full justify-between sm:w-auto"
          icon={
            loading ? (
              <CircleNotch size={17} weight="bold" className="animate-spin text-accent" />
            ) : undefined
          }
        >
          {loading ? loadingLabel : "Download"}
        </RollButton>
      </div>

      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-3 flex items-start justify-center gap-2 px-2 text-[13px] leading-relaxed text-danger"
        >
          <WarningCircle size={15} weight="fill" className="mt-px shrink-0" />
          {error}
        </p>
      )}
    </form>
  );
}
