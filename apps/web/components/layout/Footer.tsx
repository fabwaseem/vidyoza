import { Download } from "lucide-react";
import Link from "next/link";
import { PLATFORMS, PLATFORM_META } from "@vidyoza/shared";
import { PlatformIcon } from "@/components/ui/PlatformIcon";

export function Footer() {
  return (
    <footer className="relative mt-32 border-t border-border">
      <div className="shell py-14">
        <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm space-y-4">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-primary-strong to-accent text-white">
                <Download className="size-4.5" strokeWidth={2.5} />
              </span>
              <span className="heading text-lg font-bold">Vidyoza.</span>
            </Link>
            <p className="text-sm leading-relaxed text-muted-foreground">
              The fastest way to save videos and audio from your favorite platforms — free,
              private and without watermarks.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            <div className="space-y-3">
              <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
                Downloaders
              </p>
              <ul className="space-y-2.5">
                {PLATFORMS.map((p) => (
                  <li key={p}>
                    <Link
                      href={`/${PLATFORM_META[p].slug}`}
                      className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <PlatformIcon platform={p} className="size-3.5" />
                      {PLATFORM_META[p].name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="space-y-3">
              <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
                Product
              </p>
              <ul className="space-y-2.5">
                <li>
                  <Link
                    href="/downloads"
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Download history
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#features"
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Features
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#faq"
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    FAQ
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border pt-8 text-xs text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} Vidyoza. All rights reserved.</p>
          <p>
            Please respect creators&apos; rights — only download content you are allowed to save.
          </p>
        </div>
      </div>
    </footer>
  );
}
