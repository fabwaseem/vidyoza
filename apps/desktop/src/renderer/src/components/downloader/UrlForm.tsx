import { useState, useEffect, useRef } from "react";
import { Link01Icon, Cancel01Icon, Download01Icon, ClipboardIcon } from "hugeicons-react";
import { isValidHttpUrl } from "@vidyoza/shared";
import { readClipboard } from "@/lib/api";
import { cn } from "@/lib/utils";

interface UrlFormProps {
  initialUrl?: string;
  onSubmit: (url: string) => void;
  loading?: boolean;
  compact?: boolean;
}

export function UrlForm({
  initialUrl = "",
  onSubmit,
  loading = false,
  compact = false,
}: UrlFormProps) {
  const [url, setUrl] = useState(initialUrl);
  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialUrl) {
      setUrl(initialUrl);
    }
  }, [initialUrl]);

  const handleClear = () => {
    setUrl("");
    inputRef.current?.focus();
  };

  const handlePasteClipboard = async () => {
    try {
      const text = await readClipboard();
      const trimmed = text?.trim();
      if (trimmed) {
        setUrl(trimmed);
        if (isValidHttpUrl(trimmed)) {
          onSubmit(trimmed);
        }
      }
    } catch {
      // fallback
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = url.trim();
    if (trimmed && isValidHttpUrl(trimmed)) {
      onSubmit(trimmed);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const droppedText = e.dataTransfer.getData("text/plain") || e.dataTransfer.getData("text/uri-list");
    if (droppedText) {
      const trimmed = droppedText.trim();
      setUrl(trimmed);
      if (isValidHttpUrl(trimmed)) {
        onSubmit(trimmed);
      }
    }
  };

  return (
    <div className={cn("w-full select-none", !compact && "space-y-1.5")}>
      <form
        onSubmit={handleSubmit}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className="w-full"
      >
        <div
          className={cn(
            "relative flex items-center rounded-xl p-1 transition-all duration-200",
            "bg-[var(--surface)] border border-[var(--line)] shadow-xs",
            isDragOver && "ring-2 ring-[var(--accent)] border-[var(--accent)] bg-[var(--accent-soft)]",
            "focus-within:border-[var(--accent)] focus-within:ring-2 focus-within:ring-[var(--accent-glow)]",
          )}
        >
          {/* Left Link Icon */}
          <div className="flex size-9 shrink-0 items-center justify-center text-[var(--muted)] pl-2">
            <Link01Icon size={16} />
          </div>

          {/* Input */}
          <input
            ref={inputRef}
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={
              isDragOver
                ? "Drop video link here..."
                : compact
                  ? "Paste new video link..."
                  : "Insert or Paste URL Here"
            }
            disabled={loading}
            className={cn(
              "w-full min-w-0 bg-transparent px-3 py-1.5 font-sans text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none disabled:opacity-50 font-medium",
              compact ? "text-xs" : "text-sm",
            )}
          />

          {/* Clear Button */}
          {url ? (
            <button
              type="button"
              onClick={handleClear}
              title="Clear input"
              className="flex size-7 items-center justify-center rounded-md text-[var(--muted)] hover:text-[var(--fg)] transition-colors cursor-pointer mr-1.5 shrink-0"
            >
              <Cancel01Icon size={14} />
            </button>
          ) : (
            /* Quick Paste Button inside input when empty */
            <button
              type="button"
              onClick={handlePasteClipboard}
              title="Paste from clipboard"
              className={cn(
                "flex items-center gap-1.5 rounded-lg bg-[var(--surface-sunk)] py-1 text-xs font-semibold text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:border-[var(--accent)] transition-all border border-[var(--line)] cursor-pointer mr-1.5 shrink-0 shadow-2xs",
                compact ? "px-2 text-[11px]" : "px-2.5",
              )}
            >
              <ClipboardIcon size={12} className="text-[var(--accent)]" />
              <span className={compact ? "hidden sm:inline" : ""}>Paste</span>
            </button>
          )}

          {/* Primary Download Button */}
          <button
            type="submit"
            disabled={!url.trim() || loading}
            title="Download / Analyze URL"
            className={cn(
              "flex h-9 items-center justify-center rounded-lg font-sans font-bold text-xs btn-primary cursor-pointer shrink-0 transition-transform active:scale-95",
              compact ? "px-3" : "px-4.5 gap-1.5",
              "disabled:pointer-events-none disabled:opacity-40 disabled:shadow-none",
            )}
          >
            {loading ? (
              <span className="size-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : compact ? (
              <Download01Icon size={15} />
            ) : (
              <>
                <Download01Icon size={14} />
                <span>Download</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Subtext (Only in full/idle mode) */}
      {!compact && (
        <p className="text-[11px] text-[var(--muted)] px-1">
          Enter the url of a video and let the magic happen!
        </p>
      )}
    </div>
  );
}
