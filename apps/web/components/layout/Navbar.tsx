"use client";

import { List, X } from "@phosphor-icons/react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Logo } from "@/components/ui/Logo";
import { RollLink } from "@/components/ui/RollButton";
import { signOut, useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

/*
  One landing page, so the nav points at bands rather than routes. `watch` is the
  element the scroll spy tracks — for the hero that is the whole section, while
  the link itself aims at the paste box sitting inside it.
*/
const SECTIONS = [
  { id: "platforms", watch: "platforms", label: "Platforms" },
  { id: "features", watch: "features", label: "Features" },
  { id: "how", watch: "how", label: "How it works" },
  { id: "faq", watch: "faq", label: "FAQ" },
];

export function Navbar() {
  const pathname = usePathname();
  const home = pathname === "/";
  const [open, setOpen] = useState(false);
  const [lifted, setLifted] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const { scrollY } = useScroll();
  const { data: session } = useSession();

  useMotionValueEvent(scrollY, "change", (y) => setLifted(y > 16));

  // The sheet takes over the viewport; the page underneath must not scroll.
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => setOpen(false), [pathname]);

  /*
    Scroll spy: the band crossing the viewport's midline is the current one. The
    symmetric -50% inset collapses the root to that single line, so exactly one
    section can intersect at a time.
  */
  useEffect(() => {
    if (!home) {
      setActive(null);
      return;
    }
    const targets = SECTIONS.map((s) => document.getElementById(s.watch)).filter(
      (el): el is HTMLElement => el !== null,
    );
    if (targets.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [home]);

  return (
    <header className="fixed inset-x-0 top-0 z-40">
      {/* .shell so the pill's edges line up with the content column below it. */}
      <div className="shell pt-2 sm:pt-3">
        <nav
          aria-label="Main"
          className={cn(
            "flex items-center justify-between rounded-full bg-surface/80 p-1.5 backdrop-blur-xl transition-shadow duration-500",
            lifted ? "shadow-[var(--shadow-md)]" : "shadow-[var(--shadow-sm)]",
          )}
        >
          {/* Mark + section links. The mark is the way back to the box. */}
          <div className="flex items-center gap-2 lg:gap-5">
            <SectionLink
              id="downloader"
              home={home}
              aria-label="Vidyoza downloader"
              className="group/mark flex items-center gap-2.5 rounded-full"
            >
              <Logo className="size-9 transition-transform duration-500 ease-[var(--ease-out-quint)] group-hover/mark:-rotate-6 sm:size-10" />
              <span className="display-sm hidden pr-1 text-[15px] text-fg sm:block lg:hidden xl:block">
                Vidyoza
              </span>
            </SectionLink>

            <ul className="hidden items-center gap-1 lg:flex">
              {SECTIONS.map((section) => {
                const current = home && active === section.watch;
                return (
                  <li key={section.id}>
                    <SectionLink
                      id={section.id}
                      home={home}
                      aria-current={current ? "true" : undefined}
                      className={cn(
                        "block rounded-full px-3 py-1.5 text-sm transition-colors duration-300",
                        current
                          ? "bg-accent-soft font-medium text-accent"
                          : "text-fg hover:text-muted",
                      )}
                    >
                      {section.label}
                    </SectionLink>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* One action. Signed in, it becomes the account control. */}
          <div className="hidden items-center md:flex">
            {session ? (
              <button
                onClick={() => void signOut()}
                title={`Signed in as ${session.user.email}. Sign out.`}
                className={cn(
                  "group/acct flex items-center gap-2.5 rounded-full bg-fg py-1.5 pl-4 pr-1.5 text-[13px] font-medium text-bg",
                  "transition-[transform,box-shadow] duration-300 ease-[var(--ease-out-quint)]",
                  "hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)] active:translate-y-0 active:scale-[0.98]",
                )}
              >
                Sign out
                <span className="grid size-7 place-items-center rounded-full bg-bg text-[11px] font-semibold text-fg transition-transform duration-500 ease-[var(--ease-out-quint)] group-hover/acct:rotate-12">
                  {(session.user.name || session.user.email).slice(0, 1).toUpperCase()}
                </span>
              </button>
            ) : (
              <RollLink href="/login" variant="ink" size="sm">
                Sign in
              </RollLink>
            )}
          </div>

          {/* Mobile trigger */}
          <button
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            aria-expanded={open}
            className="flex items-center gap-2 rounded-full bg-fg px-4 py-2 text-[13px] font-medium text-bg md:hidden"
          >
            Menu
            <List size={15} weight="bold" />
          </button>
        </nav>
      </div>

      {/* Mobile sheet */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 flex flex-col justify-end md:hidden"
            initial="closed"
            animate="open"
            exit="closed"
          >
            <motion.button
              aria-label="Close menu"
              onClick={() => setOpen(false)}
              variants={{ open: { opacity: 1 }, closed: { opacity: 0 } }}
              transition={{ duration: 0.3 }}
              className="absolute inset-0 bg-ink/60 backdrop-blur-sm"
            />
            <motion.div
              variants={{ open: { y: 0 }, closed: { y: "100%" } }}
              transition={{ duration: 0.5, ease: [0.32, 0.72, 0, 1] }}
              className="relative mx-3 mb-3 rounded-3xl bg-surface p-5 shadow-[var(--shadow-lg)]"
            >
              <div className="flex items-center justify-between">
                <SectionLink
                  id="downloader"
                  home={home}
                  onClick={() => setOpen(false)}
                  aria-label="Vidyoza downloader"
                  className="flex items-center gap-2.5"
                >
                  <Logo className="size-9" />
                  <span className="display-sm text-[15px] text-fg">Vidyoza</span>
                </SectionLink>
                <button
                  onClick={() => setOpen(false)}
                  aria-label="Close menu"
                  className="grid size-9 place-items-center rounded-full bg-fg text-bg"
                >
                  <X size={16} weight="bold" />
                </button>
              </div>

              <ul className="mt-6 flex flex-col gap-1">
                {SECTIONS.map((section) => (
                  <li key={section.id}>
                    <SectionLink
                      id={section.id}
                      home={home}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "display-sm block py-1.5 text-[28px] transition-colors",
                        home && active === section.watch ? "text-accent" : "text-fg",
                      )}
                    >
                      {section.label}
                    </SectionLink>
                  </li>
                ))}
                <li>
                  <Link
                    href="/downloads"
                    className={cn(
                      "display-sm block py-1.5 text-[28px] transition-colors",
                      pathname === "/downloads" ? "text-accent" : "text-fg",
                    )}
                  >
                    History
                  </Link>
                </li>
              </ul>

              {session ? (
                <button
                  onClick={() => {
                    setOpen(false);
                    void signOut();
                  }}
                  className={cn(
                    "mt-7 flex h-14 w-full items-center justify-between rounded-full bg-fg pl-7 pr-2 text-[15px] font-medium text-bg",
                    "transition-transform duration-300 ease-[var(--ease-out-quint)] active:scale-[0.99]",
                  )}
                >
                  Sign out
                  <span className="grid size-10 place-items-center rounded-full bg-bg text-sm font-semibold text-fg">
                    {(session.user.name || session.user.email).slice(0, 1).toUpperCase()}
                  </span>
                </button>
              ) : (
                <RollLink
                  href="/login"
                  variant="ember"
                  className="mt-7 w-full justify-between"
                >
                  Sign in
                </RollLink>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

/*
  On the landing page a bare anchor lets Lenis run the smooth scroll itself; from
  /downloads the router has to take us home first, so it becomes a Link.
*/
function SectionLink({
  id,
  home,
  children,
  ...props
}: { id: string; home: boolean; children: ReactNode } & Omit<
  React.ComponentProps<"a">,
  "href" | "children"
>) {
  if (home) {
    return (
      <a href={`#${id}`} {...props}>
        {children}
      </a>
    );
  }
  return (
    <Link href={`/#${id}`} {...props}>
      {children}
    </Link>
  );
}
