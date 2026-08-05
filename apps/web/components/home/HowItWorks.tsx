"use client";

import { motion } from "motion/react";
import { AnimatedText } from "@/components/motion/AnimatedText";
import { SectionBadge } from "@/components/ui/SectionBadge";

const STEPS = [
  {
    index: "01",
    verb: "Paste.",
    body: "Drop any supported link into the box. The engine reads the media in a couple of seconds and shows you what it found.",
  },
  {
    index: "02",
    verb: "Pick.",
    body: "Video or audio, any quality from 4K down, and the exact container you want to end up with.",
  },
  {
    index: "03",
    verb: "Save.",
    body: "Watch the progress stream in, then pull the finished file straight onto your device.",
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-24 pt-20 sm:pt-28 lg:pt-36">
      <div className="shell">
        <SectionBadge number={3} label="How it goes" />

        <h2 className="display mt-6 max-w-[16ch] text-[clamp(1.75rem,6vw,3.4rem)] text-fg sm:mt-8 sm:text-[clamp(2.25rem,4.4vw,3.4rem)]">
          <AnimatedText text="Ten seconds," />{" "}
          <AnimatedText text="start to finish." delay={0.08} />
        </h2>

        <ol className="mt-12 border-t border-line lg:mt-16">
          {STEPS.map((step, i) => (
            <motion.li
              key={step.verb}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ delay: i * 0.08, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="grid grid-cols-1 items-baseline gap-x-10 gap-y-3 border-b border-line py-9 md:grid-cols-12 lg:py-12"
            >
              <span className="tabular font-mono text-[13px] text-accent md:col-span-1">
                {step.index}
              </span>
              <p className="display text-[clamp(2.5rem,9vw,5rem)] text-fg md:col-span-5">
                {step.verb}
              </p>
              <p className="max-w-md text-[15px] leading-relaxed text-muted md:col-span-6 lg:text-[17px]">
                {step.body}
              </p>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}
