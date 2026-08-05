"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type MagnetProps = {
  children: ReactNode;
  /** Extra hit radius around the element (px). */
  padding?: number;
  /** Higher = subtler pull (distance / strength). */
  strength?: number;
  /** Hard cap on translation. */
  maxPull?: number;
  className?: string;
  style?: CSSProperties;
};

/** Magnetic pull toward the cursor (desktop pointers only). */
export function Magnet({
  children,
  padding = 48,
  strength = 4,
  maxPull = 14,
  className,
  style,
}: MagnetProps) {
  const ref = useRef<HTMLDivElement>(null);
  const raf = useRef(0);
  const target = useRef({ x: 0, y: 0, active: false });
  const current = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fine = window.matchMedia("(pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || reduce.matches) return;

    const tick = () => {
      const t = target.current;
      const c = current.current;
      const ease = t.active ? 0.22 : 0.12;
      c.x += (t.x - c.x) * ease;
      c.y += (t.y - c.y) * ease;
      if (Math.abs(c.x) < 0.05 && Math.abs(c.y) < 0.05 && !t.active) {
        c.x = 0;
        c.y = 0;
        el.style.transform = "translate3d(0,0,0)";
        raf.current = 0;
        return;
      }
      el.style.transform = `translate3d(${c.x.toFixed(2)}px, ${c.y.toFixed(2)}px, 0)`;
      raf.current = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);
      const radius = Math.hypot(rect.width, rect.height) / 2 + padding;

      if (dist <= radius) {
        const t = 1 - Math.min(1, dist / Math.max(radius, 1));
        const falloff = t * t * (3 - 2 * t);
        const rawX = (dx / strength) * falloff;
        const rawY = (dy / strength) * falloff;
        const pull = Math.hypot(rawX, rawY);
        const scale = pull > maxPull && pull > 0 ? maxPull / pull : 1;
        target.current = { x: rawX * scale, y: rawY * scale, active: true };
      } else {
        target.current = { x: 0, y: 0, active: false };
      }
      if (!raf.current) raf.current = requestAnimationFrame(tick);
    };

    const onLeave = () => {
      target.current = { x: 0, y: 0, active: false };
      if (!raf.current) raf.current = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("blur", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("blur", onLeave);
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [padding, strength, maxPull]);

  return (
    <div
      ref={ref}
      className={cn("inline-block will-change-transform", className)}
      style={style}
    >
      {children}
    </div>
  );
}
