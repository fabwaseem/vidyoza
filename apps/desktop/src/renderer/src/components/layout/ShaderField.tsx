import { motion } from "motion/react";

export function ShaderField() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none bg-[var(--bg)]"
    >
      {/* 1. Dynamic Ambient Glowing Light Masses */}
      <motion.div
        className="absolute -top-[25%] -left-[15%] size-[70vw] max-w-[900px] rounded-full blur-[140px]"
        style={{ background: "radial-gradient(circle, var(--orb-1) 0%, transparent 70%)" }}
        animate={{
          x: [0, 60, -40, 0],
          y: [0, -60, 40, 0],
          scale: [1, 1.15, 0.95, 1],
        }}
        transition={{
          duration: 20,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      <motion.div
        className="absolute -bottom-[25%] -right-[15%] size-[70vw] max-w-[850px] rounded-full blur-[150px]"
        style={{ background: "radial-gradient(circle, var(--orb-2) 0%, transparent 70%)" }}
        animate={{
          x: [0, -50, 40, 0],
          y: [0, 50, -40, 0],
          scale: [1, 0.92, 1.12, 1],
        }}
        transition={{
          duration: 24,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      <motion.div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-[50vw] max-w-[650px] rounded-full blur-[130px]"
        style={{ background: "radial-gradient(circle, var(--orb-3) 0%, transparent 75%)" }}
        animate={{
          opacity: [0.4, 0.8, 0.4],
          scale: [0.95, 1.05, 0.95],
        }}
        transition={{
          duration: 16,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      {/* 2. Cyber Grid */}
      <div className="absolute inset-0 cyber-grid opacity-60" />

      {/* 3. Subtle Vignette Depth */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 50% 30%, transparent 35%, var(--bg) 95%)",
          opacity: 0.85,
        }}
      />

      {/* 4. Top Horizon Glow Beam */}
      <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-[var(--accent)] to-transparent opacity-30" />
    </div>
  );
}
