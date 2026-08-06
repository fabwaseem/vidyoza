"use client";

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionStyle,
} from "motion/react";
import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type TiltCardProps = {
  children: ReactNode;
  className?: string;
  /** Maximum rotation in degrees at the card's edges. */
  max?: number;
  /** Adds a moving specular sheen across the surface. */
  glare?: boolean;
  /** Corner radius of the surface, so the sheen is clipped to its shape. */
  glareRadius?: string;
};

/**
 * Pointer-reactive 3D card. Rotation is driven by springs so the card settles
 * rather than snapping, and the whole thing is transform-only — it stays on
 * the compositor. Children can lift themselves off the surface with
 * `translateZ(...)`; the card establishes the 3D context for them.
 *
 * Falls back to a plain container when the user prefers reduced motion.
 */
export function TiltCard({
  children,
  className,
  max = 9,
  glare = true,
  glareRadius = "rounded-2xl",
}: TiltCardProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [hovering, setHovering] = useState(false);

  // Normalized pointer position over the card, 0..1 on both axes.
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);

  const spring = { stiffness: 240, damping: 24, mass: 0.6 };
  const sx = useSpring(px, spring);
  const sy = useSpring(py, spring);

  const rotateY = useTransform(sx, [0, 1], [-max, max]);
  const rotateX = useTransform(sy, [0, 1], [max, -max]);
  const glareX = useTransform(sx, [0, 1], ["-60%", "160%"]);

  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    px.set((event.clientX - rect.left) / rect.width);
    py.set((event.clientY - rect.top) / rect.height);
  };

  const recenter = () => {
    setHovering(false);
    px.set(0.5);
    py.set(0.5);
  };

  if (reduce) {
    return <div className={cn("relative", className)}>{children}</div>;
  }

  return (
    <div
      ref={ref}
      onPointerEnter={() => setHovering(true)}
      onPointerMove={handleMove}
      onPointerLeave={recenter}
      style={{ perspective: 1200 }}
      className={cn("relative", className)}
    >
      <motion.div
        style={
          {
            rotateX,
            rotateY,
            transformStyle: "preserve-3d",
          } as MotionStyle
        }
        className="relative h-full w-full"
      >
        {children}

        {/*
          The sheen lives in its own clipped layer: unclipped it spilled past
          the artwork's rounded corners and sat there at rest as a pale wedge.
          It now fades in only while the pointer is over the card.
        */}
        {glare && (
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute inset-0 overflow-hidden",
              "transition-opacity duration-500 ease-[var(--ease-out-quint)]",
              glareRadius,
              hovering ? "opacity-100" : "opacity-0",
            )}
          >
            <motion.span
              style={{ x: glareX }}
              className="absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent"
            />
          </span>
        )}
      </motion.div>
    </div>
  );
}
