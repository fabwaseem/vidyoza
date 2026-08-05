import { ArrowUp } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";

/* Landing-page bands, in the order they appear above. */
const SECTIONS = [
  { href: "/#paste", label: "Downloader" },
  { href: "/#platforms", label: "Platforms" },
  { href: "/#features", label: "Features" },
  { href: "/#how", label: "How it works" },
  { href: "/#faq", label: "FAQ" },
];

/* The single ink band that closes every page. Styles itself for that surface. */
export function Footer() {
  return (
    <footer className="bg-ink text-ink-fg">
      <div className="shell flex flex-col gap-12 py-16 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-full bg-ink-fg text-[11px] font-bold tracking-tight text-ink">
              VZ
            </span>
            <span className="display-sm text-lg text-ink-fg">Vidyoza</span>
          </Link>
          <p className="mt-5 text-sm leading-relaxed text-ink-fg/55">
            Save video and audio from the platforms you use every day. Free, private, and
            gone from our servers two hours later.
          </p>
        </div>

        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-14 gap-y-4 text-sm">
          <div className="flex flex-col gap-3.5">
            <p className="text-xs tracking-wide text-ink-fg/35">Sections</p>
            {SECTIONS.map((section) => (
              <Link
                key={section.href}
                href={section.href}
                className="w-fit text-ink-fg/60 transition-colors duration-300 hover:text-ink-fg"
              >
                {section.label}
              </Link>
            ))}
          </div>
          <div className="flex flex-col gap-3.5">
            <p className="text-xs tracking-wide text-ink-fg/35">Site</p>
            <Link
              href="/downloads"
              className="w-fit text-ink-fg/60 transition-colors duration-300 hover:text-ink-fg"
            >
              History
            </Link>
            <a
              href="#top"
              className="flex w-fit items-center gap-1.5 text-ink-fg/60 transition-colors duration-300 hover:text-ink-fg"
            >
              <ArrowUp size={13} weight="bold" />
              Back to top
            </a>
          </div>
        </nav>
      </div>

      <div className="shell flex flex-col justify-between gap-3 border-t border-ink-fg/10 py-7 text-[13px] text-ink-fg/40 sm:flex-row">
        <p>© {new Date().getFullYear()} Vidyoza</p>
        <p>Only download content you have the right to save.</p>
      </div>
    </footer>
  );
}
