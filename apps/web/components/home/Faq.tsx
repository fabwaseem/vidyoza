"use client";

import { motion } from "motion/react";
import { AnimatedText } from "@/components/motion/AnimatedText";
import { RollAnchor } from "@/components/ui/RollButton";
import { SectionBadge } from "@/components/ui/SectionBadge";

/*
  Deliberately not an accordion. Six short answers cost less vertical space than
  the toggles would, and nobody has to click to find out whether we answered
  their question.
*/
const FAQS = [
  {
    q: "Is Vidyoza free?",
    a: "Yes. No account, no sign-up, no hidden cap on personal use.",
  },
  {
    q: "Which platforms are supported?",
    a: "YouTube including Shorts, Instagram reels and posts, TikTok, X and Facebook videos. More are on the roadmap.",
  },
  {
    q: "What qualities and formats can I get?",
    a: "Video up to 4K as MP4, MKV or WebM. Audio as MP3, M4A, OPUS, WAV or FLAC, with cover art embedded.",
  },
  {
    q: "How long are my files kept?",
    a: "Two hours. That is long enough to save them, and short enough that nothing lingers on the server.",
  },
  {
    q: "Is downloading videos legal?",
    a: "It is fine for content you own, public-domain work, or anything whose licence allows it. Respect creators' rights and each platform's terms.",
  },
  {
    q: "Why did my download fail?",
    a: "Usually a private or age-restricted video, a geo-block, or a live stream that has not ended. The error names the exact cause.",
  },
];

export function Faq() {
  return (
    <section
      id="faq"
      className="scroll-mt-24 pt-20 pb-20 sm:pt-28 sm:pb-24 lg:pt-36 lg:pb-32"
    >
      <div className="shell grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <SectionBadge number={4} label="Good to know" />
            <h2 className="display mt-6 max-w-[12ch] text-[clamp(1.75rem,6vw,3.4rem)] text-fg sm:mt-8 sm:text-[clamp(2.25rem,4.4vw,3.4rem)]">
              <AnimatedText text="Questions," />{" "}
              <AnimatedText text="answered." delay={0.08} />
            </h2>
            <RollAnchor href="#paste" variant="paper" size="sm" className="mt-8">
              Back to the box
            </RollAnchor>
          </div>
        </div>

        <dl className="grid grid-cols-1 gap-x-10 border-t border-line sm:grid-cols-2 lg:col-span-8">
          {FAQS.map((faq, i) => (
            <motion.div
              key={faq.q}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ delay: (i % 2) * 0.06, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="border-b border-line py-6"
            >
              <dt className="text-[15px] font-medium text-fg">{faq.q}</dt>
              <dd className="mt-2 max-w-sm text-[14px] leading-relaxed text-muted">
                {faq.a}
              </dd>
            </motion.div>
          ))}
        </dl>
      </div>
    </section>
  );
}
