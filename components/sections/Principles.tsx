"use client";

import { Reveal, Section } from "@/lib/motion";

const PRINCIPLES: [string, string][] = [
  ["Calm by default", "Nothing shouts. Hierarchy guides quietly; the interface never demands attention."],
  ["Light is material", "Depth is built with illumination, never with borders and gray paint."],
  ["One purpose per screen", "A screen exists to do one thing, with total clarity, and nothing else."],
  ["Motion means something", "Nothing appears or vanishes instantly. Every movement carries intention."],
  ["Space is confidence", "Breathing room is not emptiness. It is the product standing at ease."],
  ["Presence, not interruption", "AI in IBAL accompanies the learner. It never interrupts them."],
  ["Restraint is the luxury", "One warm accent, measured like candlelight. Nothing competes with attention."],
  ["Premium when empty", "Even nothing looks considered. The empty state is a designed room."],
];

const REFUSALS = [
  "Generic educational app UI",
  "Dashboard layouts and template cards",
  "Material, Bootstrap and iOS clones",
  "Flat white interfaces",
  "Green Islamic clichés",
  "Mosques, crescents, stars and lanterns as decoration",
  "Ornament without meaning",
  "Visual noise of any kind",
];

export default function Principles() {
  return (
    <Section
      id="principles"
      index="01"
      kicker="The Philosophy"
      title={
        <>
          Design should disappear.{" "}
          <span className="italic text-[var(--l-60)]">Learning should remain.</span>
        </>
      }
      lede="IBAL is not a school app, a course catalogue or a social feed. It is an operating system for knowledge — and an operating system must feel inevitable. The eight principles below are law: every future screen, component and interaction is measured against them."
    >
      {/* principle cells — a spec sheet, not a card grid */}
      <div className="grid grid-cols-1 border-t border-[var(--l-06)] md:grid-cols-2 lg:grid-cols-4">
        {PRINCIPLES.map(([title, body], i) => (
          <Reveal
            key={title}
            delay={(i % 4) * 0.06 + Math.floor(i / 4) * 0.1}
            className="group border-b border-[var(--l-06)] px-1 py-9 md:border-r md:px-6 lg:[&:nth-child(4n)]:md:border-r-0 [&:nth-child(2n)]:md:border-r-0 lg:[&:nth-child(2n)]:md:border-r"
          >
            <span className="serif text-[1.4rem] italic text-[var(--noor-deep)]">
              {String(i + 1).padStart(2, "0")}
            </span>
            <h3 className="mt-4 text-[1.02rem] font-medium tracking-[0.01em] text-[var(--l-100)]">
              {title}
            </h3>
            <p className="mt-3 max-w-[34ch] text-[0.9rem] leading-[1.7] text-[var(--l-40)] transition-colors duration-500 group-hover:text-[var(--l-60)]">
              {body}
            </p>
          </Reveal>
        ))}
      </div>

      {/* rule zero — the refusals */}
      <Reveal className="mt-20" y={28}>
        <div className="glass glass--veil grain relative overflow-hidden rounded-[var(--r-lg)] px-7 py-10 md:px-12 md:py-14">
          <div className="flex flex-col gap-2 md:flex-row md:items-baseline md:gap-8">
            <span className="serif text-[1.4rem] italic text-[var(--live)]">Rule Zero</span>
            <h3 className="text-[1.05rem] font-medium text-[var(--l-100)]">
              What this language refuses — without exception, forever.
            </h3>
          </div>
          <div className="mt-9 grid grid-cols-1 gap-x-14 gap-y-0 sm:grid-cols-2">
            {REFUSALS.map((r) => (
              <div
                key={r}
                className="flex items-center gap-4 border-b border-[var(--l-06)] py-3.5 last:border-b-0 sm:[&:nth-last-child(2)]:border-b-0"
              >
                <span className="mono text-[0.7rem] text-[var(--live)]">✕</span>
                <span className="mono text-[0.76rem] uppercase tracking-[0.14em] text-[var(--l-40)] line-through decoration-[rgba(226,138,118,0.45)] decoration-1">
                  {r}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-9 max-w-[70ch] text-[0.92rem] leading-[1.75] text-[var(--l-40)]">
            IBAL establishes its own identity — recognisable before the logo is
            read. If a decision could be confused with any other product, it is
            not an IBAL decision.
          </p>
        </div>
      </Reveal>
    </Section>
  );
}
