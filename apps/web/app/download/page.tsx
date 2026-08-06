import type { Metadata } from "next";
import { Suspense } from "react";
import { DownloadWorkbench } from "@/components/downloader/DownloadWorkbench";
import { WorkbenchSkeleton } from "@/components/downloader/WorkbenchSkeleton";

export const metadata: Metadata = {
  title: "Your download",
  description: "Pick a quality and format, then save the file.",
  // A working page, not an entry point — keep it out of search results.
  robots: { index: false, follow: true },
};

export default function DownloadPage() {
  return (
    <section className="relative isolate min-h-dvh overflow-hidden pt-28 pb-24 sm:pt-32">
      {/* A quiet wash of the brand warmth; the hero's shader field would
          compete with the poster this page is built around. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[32rem] bg-[radial-gradient(60%_100%_at_50%_0%,var(--accent-soft),transparent_70%)]"
      />
      <Suspense
        fallback={
          <div className="shell">
            <WorkbenchSkeleton />
          </div>
        }
      >
        <DownloadWorkbench />
      </Suspense>
    </section>
  );
}
