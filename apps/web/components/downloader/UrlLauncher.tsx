"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { UrlForm } from "@/components/downloader/UrlForm";
import { downloadHref } from "@/lib/download-url";

/**
 * The hero's only job: take a link and hand off.
 *
 * Reading the media takes seconds, and spending them on the hero left the
 * visitor staring at a headline that had already done its work. We navigate
 * immediately instead — the workbench owns the wait, because that is where the
 * result is going to appear anyway.
 */
export function UrlLauncher() {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);

  // A browser back into the hero would otherwise restore the spinner state.
  useEffect(() => setLeaving(false), []);

  return (
    <UrlForm
      loading={leaving}
      loadingLabel="Opening"
      onSubmit={(url) => {
        setLeaving(true);
        router.push(downloadHref(url));
      }}
    />
  );
}
