"use client";

import { motion } from "framer-motion";
import {
  Activity,
  FileAudio,
  Gauge,
  Layers,
  ShieldCheck,
  Wand2,
} from "lucide-react";
import { AnimatedText } from "@/components/motion/AnimatedText";
import { FadeIn } from "@/components/motion/FadeIn";

const FEATURES = [
  {
    icon: Gauge,
    title: "Blazing engine",
    body: "A rebuilt v2 pipeline with concurrent workers, smart format selection and instant remuxing.",
  },
  {
    icon: Activity,
    title: "Live progress",
    body: "Real-time speed, ETA and percentage streamed over SSE — watch every byte arrive.",
  },
  {
    icon: Layers,
    title: "Every quality",
    body: "From 4K Ultra HD down to data-saver 144p, plus MP4, MKV and WebM containers.",
  },
  {
    icon: FileAudio,
    title: "Audio extraction",
    body: "Rip MP3, M4A, OPUS, WAV or FLAC with embedded cover art and metadata.",
  },
  {
    icon: ShieldCheck,
    title: "Private by design",
    body: "No accounts, no tracking. Files auto-delete from the server after two hours.",
  },
  {
    icon: Wand2,
    title: "Clean output",
    body: "No watermarks, sane filenames and correct containers — files that just work everywhere.",
  },
];

export function Features() {
  return (
    <section id="features" className="relative py-28">
      <div className="shell">
        <div className="mx-auto max-w-2xl text-center">
          <FadeIn>
            <p className="text-xs font-semibold tracking-[0.3em] text-accent uppercase">
              Why Vidyoza
            </p>
          </FadeIn>
          <h2 className="heading mt-4 text-4xl font-bold uppercase tracking-tight sm:text-5xl">
            <AnimatedText text="Built like a pro tool." />
          </h2>
          <FadeIn delay={0.2}>
            <p className="mt-4 text-muted-foreground">
              Everything the v1 downloader did — rebuilt, hardened and dressed for 2026.
            </p>
          </FadeIn>
        </div>

        <div className="mt-16 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 32 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "60px" }}
              transition={{ delay: (i % 3) * 0.12, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -6 }}
              className="card-glow glass group rounded-3xl p-6 transition-shadow duration-300 hover:shadow-[0_24px_64px_-24px_oklch(0.62_0.24_300/35%)]"
            >
              <span className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-primary-strong/25 to-accent/20 text-accent transition-transform duration-300 group-hover:scale-110 group-hover:rotate-[-6deg]">
                <feature.icon className="size-5.5" />
              </span>
              <h3 className="heading mt-5 text-lg font-bold">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feature.body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
