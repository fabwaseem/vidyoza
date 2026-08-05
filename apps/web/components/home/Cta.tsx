"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { AnimatedText } from "@/components/motion/AnimatedText";
import { FadeIn } from "@/components/motion/FadeIn";
import { Magnet } from "@/components/motion/Magnet";
import { Button } from "@/components/ui/Button";

export function Cta() {
  return (
    <section className="relative py-28">
      <div className="shell">
        <div className="card-glow glass relative overflow-hidden rounded-[2rem] px-6 py-20 text-center sm:px-12">
          {/* Inner glow */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 60% 70% at 50% 0%, oklch(0.62 0.24 300 / 18%), transparent 70%)",
            }}
          />
          <h2 className="heading relative text-4xl font-bold uppercase tracking-tight sm:text-5xl">
            <AnimatedText text="Grab your first video" />
            <br />
            <span className="text-gradient">
              <AnimatedText text="in ten seconds." delay={0.2} />
            </span>
          </h2>
          <FadeIn delay={0.35}>
            <p className="mx-auto mt-5 max-w-xl text-muted-foreground">
              No sign-up. No watermark. Just paste a link and go.
            </p>
          </FadeIn>
          <FadeIn delay={0.5} className="mt-9 flex justify-center">
            <Magnet padding={60} strength={4}>
              <Link href="/#top">
                <Button size="lg" className="px-10">
                  Start downloading
                  <ArrowUpRight className="size-4.5" />
                </Button>
              </Link>
            </Magnet>
          </FadeIn>
        </div>
      </div>
    </section>
  );
}
