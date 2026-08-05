"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Plus } from "lucide-react";
import { useState } from "react";
import { AnimatedText } from "@/components/motion/AnimatedText";
import { FadeIn } from "@/components/motion/FadeIn";
import { cn } from "@/lib/utils";

const FAQS = [
  {
    q: "Is Vidyoza free?",
    a: "Yes — completely free, with no accounts, sign-ups or hidden limits for personal use.",
  },
  {
    q: "Which platforms are supported?",
    a: "YouTube (including Shorts), Instagram reels and posts, TikTok, X/Twitter and Facebook videos. More platforms are on the roadmap.",
  },
  {
    q: "What qualities and formats can I download?",
    a: "Video up to 4K in MP4, MKV or WebM, and audio as MP3, M4A, OPUS, WAV or FLAC with embedded cover art.",
  },
  {
    q: "How long are my files kept?",
    a: "Finished files are stored for two hours so you can save them, then they're deleted automatically. Nothing is kept afterwards.",
  },
  {
    q: "Is it legal to download videos?",
    a: "Downloading is fine for content you own, content in the public domain or content whose license allows it. Always respect creators' rights and each platform's terms of service.",
  },
  {
    q: "Why did my download fail?",
    a: "The most common causes are private/age-restricted videos, geo-restrictions or live streams that haven't finished. The error message will tell you which one hit you.",
  },
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="faq" className="relative py-28">
      <div className="shell max-w-3xl">
        <div className="text-center">
          <FadeIn>
            <p className="text-xs font-semibold tracking-[0.3em] text-accent uppercase">FAQ</p>
          </FadeIn>
          <h2 className="heading mt-4 text-4xl font-bold uppercase tracking-tight sm:text-5xl">
            <AnimatedText text="Good questions." />
          </h2>
        </div>

        <div className="mt-14 space-y-3">
          {FAQS.map((faq, i) => {
            const isOpen = open === i;
            return (
              <FadeIn key={faq.q} delay={i * 0.06} y={20}>
                <div
                  className={cn(
                    "glass overflow-hidden rounded-2xl transition-colors duration-300",
                    isOpen && "bg-[oklch(0.24_0.018_270/60%)]",
                  )}
                >
                  <button
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                    aria-expanded={isOpen}
                  >
                    <span className="font-semibold">{faq.q}</span>
                    <motion.span
                      animate={{ rotate: isOpen ? 45 : 0 }}
                      transition={{ duration: 0.25 }}
                      className="grid size-8 shrink-0 place-items-center rounded-full bg-[oklch(1_0_0/7%)] text-accent"
                    >
                      <Plus className="size-4" />
                    </motion.span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <p className="px-6 pb-5 text-sm leading-relaxed text-muted-foreground">
                          {faq.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </FadeIn>
            );
          })}
        </div>
      </div>
    </section>
  );
}
