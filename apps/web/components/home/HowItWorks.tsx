"use client";

import { motion } from "framer-motion";
import { ClipboardPaste, Settings2, Download } from "lucide-react";
import { AnimatedText } from "@/components/motion/AnimatedText";
import { FadeIn } from "@/components/motion/FadeIn";

const STEPS = [
  {
    icon: ClipboardPaste,
    step: "01",
    title: "Paste the link",
    body: "Copy a video URL from any supported platform and drop it into the box.",
  },
  {
    icon: Settings2,
    step: "02",
    title: "Pick your flavor",
    body: "Video or audio, 4K to 144p, MP4 to FLAC — configure exactly what you want.",
  },
  {
    icon: Download,
    step: "03",
    title: "Save the file",
    body: "Watch live progress, then save the finished file straight to your device.",
  },
];

export function HowItWorks() {
  return (
    <section className="relative py-28">
      <div className="shell">
        <div className="mx-auto max-w-2xl text-center">
          <FadeIn>
            <p className="text-xs font-semibold tracking-[0.3em] text-accent uppercase">
              How it works
            </p>
          </FadeIn>
          <h2 className="heading mt-4 text-4xl font-bold uppercase tracking-tight sm:text-5xl">
            <AnimatedText text="Three steps. Done." />
          </h2>
        </div>

        <div className="relative mt-16 grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Connecting line */}
          <div className="absolute left-0 right-0 top-14 hidden h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent md:block" />

          {STEPS.map((step, i) => (
            <motion.div
              key={step.step}
              initial={{ opacity: 0, y: 36 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "60px" }}
              transition={{ delay: i * 0.15, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex flex-col items-center px-4 text-center"
            >
              <span className="glass relative z-10 grid size-16 place-items-center rounded-2xl">
                <step.icon className="size-6 text-accent" />
              </span>
              <span className="heading mt-6 text-sm font-bold tracking-[0.3em] text-primary">
                {step.step}
              </span>
              <h3 className="heading mt-2 text-xl font-bold">{step.title}</h3>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
                {step.body}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
