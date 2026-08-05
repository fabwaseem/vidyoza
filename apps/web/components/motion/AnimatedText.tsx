"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

type AnimatedTextProps = {
  text: string;
  className?: string;
  delay?: number;
  /** Seconds between each word. */
  stagger?: number;
  as?: "h1" | "h2" | "h3" | "p" | "span";
};

/** Word-by-word rise-and-reveal, in the style of high-end portfolio sites. */
export function AnimatedText({
  text,
  className,
  delay = 0,
  stagger = 0.06,
  as: Tag = "span",
}: AnimatedTextProps) {
  const words = text.split(" ");
  return (
    <Tag className={cn("inline-block", className)} aria-label={text}>
      {words.map((word, i) => (
        <span key={`${word}-${i}`} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <motion.span
            className="inline-block"
            initial={{ y: "110%", opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            viewport={{ once: true }}
            transition={{
              delay: delay + i * stagger,
              duration: 0.7,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {word}
            {i < words.length - 1 ? " " : ""}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}
