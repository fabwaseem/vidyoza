"use client";

import { formatDuration } from "@/lib/utils";

/**
 * The file you are about to get, stated as a spec sheet rather than a sentence.
 *
 * Every other control on this page is a choice; this is the consequence of
 * those choices, in the utility face, updating as you change them. It is the
 * last thing you read before committing, so it names the three facts that
 * decide whether the file is the one you wanted.
 */
export function OutputSpec({
  container,
  quality,
  durationSeconds,
}: {
  container: string;
  quality: string;
  durationSeconds: number | null;
}) {
  const cells: Array<{ value: string; label: string }> = [
    { value: container.toUpperCase(), label: "container" },
    { value: quality, label: "quality" },
    {
      value: durationSeconds != null ? formatDuration(durationSeconds) : "—",
      label: "length",
    },
  ];

  return (
    <div className="rounded-2xl border border-line bg-surface-sunk/60 p-4">
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
        You get
      </p>
      <dl className="mt-3 grid grid-cols-3 gap-3">
        {cells.map((cell) => (
          <div key={cell.label} className="min-w-0">
            <dd className="tabular truncate font-mono text-[15px] leading-none text-fg">
              {cell.value}
            </dd>
            <dt className="mt-1.5 truncate text-[10px] uppercase tracking-[0.12em] text-muted">
              {cell.label}
            </dt>
          </div>
        ))}
      </dl>
    </div>
  );
}
