"use client";

import { ArrowRight } from "@phosphor-icons/react";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variant = "ember" | "ink" | "paper";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, { shell: string; disc: string; arrow: string }> = {
  ember: {
    shell: "bg-accent text-accent-fg hover:bg-accent-hover",
    disc: "bg-accent-fg",
    arrow: "text-accent",
  },
  ink: {
    shell: "bg-fg text-bg hover:bg-fg/90",
    disc: "bg-bg",
    arrow: "text-fg",
  },
  paper: {
    shell:
      "bg-surface text-fg border border-line-strong hover:border-fg shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-md)]",
    disc: "bg-fg",
    arrow: "text-bg",
  },
};

const sizes: Record<Size, { shell: string; disc: string; roll: string; icon: number }> = {
  sm: { shell: "py-1.5 pl-4 pr-1.5 text-[13px]", disc: "size-7", roll: "h-5", icon: 13 },
  md: { shell: "py-2 pl-6 pr-2 text-sm", disc: "size-9", roll: "h-6", icon: 15 },
  lg: { shell: "py-2 pl-7 pr-2 text-[15px]", disc: "size-11", roll: "h-7", icon: 17 },
};

type RollProps = {
  children: string;
  variant?: Variant;
  size?: Size;
  className?: string;
  /** Replaces the arrow disc, e.g. with a spinner while submitting. */
  icon?: ReactNode;
};

/*
  The label sits in a clipped window above a duplicate of itself. On hover the
  stack slides exactly one line, so the word rolls over rather than fading, and
  the arrow disc swings to point out of the button.
*/
function RollInner({
  children,
  variant = "ember",
  size = "md",
  icon,
}: Omit<RollProps, "className">) {
  const v = variants[variant];
  const s = sizes[size];

  return (
    <>
      <span className={cn("relative block overflow-hidden", s.roll)}>
        <span
          className={cn(
            "flex flex-col transition-transform duration-500 ease-[var(--ease-glide)] group-hover:-translate-y-1/2",
          )}
        >
          <span className={cn("flex shrink-0 items-center", s.roll)}>{children}</span>
          <span className={cn("flex shrink-0 items-center", s.roll)} aria-hidden>
            {children}
          </span>
        </span>
      </span>
      <span
        className={cn(
          "grid shrink-0 place-items-center rounded-full transition-transform duration-500 ease-[var(--ease-glide)] group-hover:-rotate-45",
          s.disc,
          v.disc,
        )}
      >
        {icon ?? <ArrowRight size={s.icon} weight="bold" className={v.arrow} />}
      </span>
    </>
  );
}

const shellBase = [
  "group inline-flex items-center gap-3 whitespace-nowrap rounded-full font-medium",
  "transition-[background-color,border-color,box-shadow,transform]",
  "duration-300 ease-[var(--ease-out-quint)]",
  "hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)]",
  "active:translate-y-0 active:scale-[0.98]",
  "disabled:pointer-events-none disabled:opacity-60",
].join(" ");

export function RollButton({
  children,
  variant = "ember",
  size = "md",
  className,
  icon,
  ...props
}: RollProps & Omit<ComponentProps<"button">, "children">) {
  return (
    <button
      className={cn(shellBase, variants[variant].shell, sizes[size].shell, className)}
      {...props}
    >
      <RollInner variant={variant} size={size} icon={icon}>
        {children}
      </RollInner>
    </button>
  );
}

/** Plain anchor variant — for downloads and external targets, where the
 *  client-side router must not intercept the click. */
export function RollAnchor({
  children,
  variant = "ember",
  size = "md",
  className,
  icon,
  ...props
}: RollProps & Omit<ComponentProps<"a">, "children">) {
  return (
    <a
      className={cn(shellBase, variants[variant].shell, sizes[size].shell, className)}
      {...props}
    >
      <RollInner variant={variant} size={size} icon={icon}>
        {children}
      </RollInner>
    </a>
  );
}

export function RollLink({
  children,
  variant = "ember",
  size = "md",
  className,
  icon,
  ...props
}: RollProps & Omit<ComponentProps<typeof Link>, "children">) {
  return (
    <Link
      className={cn(shellBase, variants[variant].shell, sizes[size].shell, className)}
      {...props}
    >
      <RollInner variant={variant} size={size} icon={icon}>
        {children}
      </RollInner>
    </Link>
  );
}
