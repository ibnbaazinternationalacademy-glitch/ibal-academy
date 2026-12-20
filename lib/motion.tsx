"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

/* ============================================================
   IBAL MOTION TOKENS
   Motion is not decoration. It is how the interface breathes,
   how objects keep their mass, how attention moves without
   being demanded.
   ============================================================ */

export const EASE = {
  glide: [0.25, 0.1, 0.25, 1],
  rise: [0.16, 1, 0.3, 1],
  breathe: [0.45, 0, 0.55, 0.95],
  swift: [0.4, 0, 0.2, 1],
} as const;

export const DUR = {
  instant: 0.12,  // state echoes — presses, toggles
  swift: 0.22,    // micro-transitions — hovers, focus
  glide: 0.42,    // navigation, panels, surfaces
  rise: 0.68,     // entrances — content materializing
  cinematic: 1.0, // hero moments, scene changes
} as const;

/* materialize — the signature entrance: light gathers, form sharpens */
export const materialize = (delay = 0, y = 22) => ({
  initial: { opacity: 0, y, filter: "blur(12px)" },
  whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
  viewport: { once: true, margin: "-70px" },
  transition: { duration: DUR.rise, delay, ease: EASE.rise },
});

export function Reveal({
  children,
  delay = 0,
  y = 22,
  className,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div {...materialize(delay, y)} className={className}>
      {children}
    </motion.div>
  );
}

/* stagger container — children surface in rhythm */
export const stagger = (staggerBy = 0.07, delayChildren = 0) => ({
  hidden: {},
  show: { transition: { staggerChildren: staggerBy, delayChildren } },
});

export const riseChild = {
  hidden: { opacity: 0, y: 18, filter: "blur(8px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: DUR.rise, ease: EASE.rise },
  },
};

/* ============================================================
   SECTION SHELL — every section opens the same way:
   a number, a breath, a statement.
   ============================================================ */

export function Section({
  id,
  index,
  kicker,
  title,
  lede,
  children,
  className = "",
}: {
  id: string;
  index: string;
  kicker: string;
  title: ReactNode;
  lede?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={`relative scroll-mt-24 ${className}`}>
      <div className="mx-auto w-full max-w-[1160px] px-6 py-24 md:px-10 md:py-36">
        <Reveal y={16}>
          <div className="flex items-baseline gap-5">
            <span className="serif text-[1.05rem] italic text-[var(--noor-deep)]">
              {index}
            </span>
            <span className="hairline-v h-4 self-center" />
            <span className="kicker">{kicker}</span>
          </div>
        </Reveal>
        <Reveal delay={0.08}>
          <h2 className="serif mt-7 max-w-[16em] text-[length:var(--t-h1)] leading-[1.08] tracking-[-0.01em] text-[var(--l-100)]">
            {title}
          </h2>
        </Reveal>
        {lede && (
          <Reveal delay={0.16}>
            <p className="mt-6 max-w-[62ch] text-[var(--t-body-lg)] leading-[1.75] text-[var(--l-60)]">
              {lede}
            </p>
          </Reveal>
        )}
        <div className="mt-16 md:mt-20">{children}</div>
      </div>
    </section>
  );
}

/* a labelled demonstration plinth — every specimen sits on one */
export function Plinth({
  label,
  note,
  children,
  className = "",
  pad = "p-8 md:p-10",
}: {
  label: string;
  note?: string;
  children: ReactNode;
  className?: string;
  pad?: string;
}) {
  return (
    <div className={`group/plinth relative ${className}`}>
      {(label || note) && (
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <span className="kicker !text-[0.64rem] text-[var(--l-40)]">{label}</span>
          {note && (
            <span className="mono text-[0.66rem] tracking-wide text-[var(--l-20)]">
              {note}
            </span>
          )}
        </div>
      )}
      <div
        className={`relative overflow-hidden rounded-[var(--r-lg)] border border-[var(--l-06)] bg-[var(--s-1)] ${pad}`}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
        {children}
      </div>
    </div>
  );
}
