"use client";

import { AnimatePresence, motion, useScroll, useMotionValueEvent } from "framer-motion";
import { Download, History, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { PLATFORMS, PLATFORM_META } from "@vidyoza/shared";
import { PlatformIcon } from "@/components/ui/PlatformIcon";
import { cn } from "@/lib/utils";

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 24));

  const links = [
    ...PLATFORMS.map((p) => ({
      href: `/${PLATFORM_META[p].slug}`,
      label: PLATFORM_META[p].name,
      icon: <PlatformIcon platform={p} className="size-4" />,
    })),
    { href: "/downloads", label: "History", icon: <History className="size-4" /> },
  ];

  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-x-0 top-0 z-50"
    >
      <div
        className={cn(
          "shell transition-all duration-500",
          scrolled ? "py-2.5" : "py-5",
        )}
      >
        <nav
          className={cn(
            "flex items-center justify-between rounded-2xl px-4 py-2.5 transition-all duration-500",
            scrolled ? "glass shadow-[0_12px_40px_-12px_rgba(0,0,0,0.6)]" : "bg-transparent",
          )}
        >
          <Link href="/" className="group flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-primary-strong to-accent text-white shadow-[0_6px_24px_-6px_oklch(0.62_0.24_300/70%)] transition-transform duration-300 group-hover:rotate-[-8deg] group-hover:scale-105">
              <Download className="size-4.5" strokeWidth={2.5} />
            </span>
            <span className="heading text-lg font-bold tracking-tight">
              Vidyoza<span className="text-gradient">.</span>
            </span>
          </Link>

          {/* Desktop */}
          <div className="hidden items-center gap-1 md:flex">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-200",
                  pathname === link.href
                    ? "bg-[oklch(1_0_0/8%)] text-foreground"
                    : "text-muted-foreground hover:bg-[oklch(1_0_0/5%)] hover:text-foreground",
                )}
              >
                {link.icon}
                {link.label}
              </Link>
            ))}
          </div>

          {/* Mobile toggle */}
          <button
            className="grid size-10 place-items-center rounded-xl text-foreground md:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </nav>

        {/* Mobile menu */}
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="glass mt-2 flex flex-col gap-1 rounded-2xl p-2 md:hidden"
            >
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-medium transition-colors",
                    pathname === link.href
                      ? "bg-[oklch(1_0_0/8%)] text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {link.icon}
                  {link.label}
                </Link>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.header>
  );
}
