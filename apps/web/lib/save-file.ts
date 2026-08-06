/**
 * Hands a finished file to the browser's downloader.
 *
 * Two things make this less trivial than clicking a link. Jobs are polled, so
 * the same completion is observed repeatedly and must only ever save once —
 * hence the key set. And browsers quietly drop programmatic downloads fired in
 * the same tick, so a batch is played out one at a time with a small gap.
 *
 * The visible Save button stays on every finished row regardless: an automatic
 * save can still be blocked by the browser, and people re-save files.
 */
const alreadySaved = new Set<string>();
let queue: Promise<void> = Promise.resolve();

const GAP_MS = 350;

function trigger(href: string, filename?: string | null): void {
  const link = document.createElement("a");
  link.href = href;
  // Same-origin (the file is proxied through /api), so `download` is honoured
  // and the browser saves instead of navigating.
  link.download = filename ?? "";
  link.rel = "noopener";
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/** Saves once per `key`. Repeat calls for the same key do nothing. */
export function autoSave(key: string, href: string, filename?: string | null): void {
  if (!href || alreadySaved.has(key)) return;
  alreadySaved.add(key);

  queue = queue.then(
    () =>
      new Promise<void>((resolve) => {
        trigger(href, filename);
        setTimeout(resolve, GAP_MS);
      }),
  );
}
