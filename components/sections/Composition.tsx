"use client";

import { Reveal, Section, Plinth } from "@/lib/motion";
import { NoorDot } from "@/components/noor/NoorOrb";
import { Button } from "@/components/ui/controls";

const SPACING = [
  ["4", "Hairlines, icon gaps"],
  ["8", "The base rhythm"],
  ["12", "Within components"],
  ["16", "Between related elements"],
  ["24", "Minimum gutter, everywhere"],
  ["32", "Component to component"],
  ["48", "Within a screen block"],
  ["64", "Block separation"],
  ["96", "Section rests"],
  ["160", "Chapter breaths"],
];

const ANATOMY = [
  "One purpose per screen — declared in the first pixel of hierarchy.",
  "One ambient field — every screen lives inside light, never on flat black.",
  "One action of light — a single luminous primary element, at most.",
  "Glass appears at most twice in one view.",
  "Gutters ≥ 24 px. Section rests ≥ 96 px. Chapters breathe ≥ 160 px.",
  "Hierarchy always resolves in this order: stratum → glass → typography → glow.",
];

export default function Composition() {
  return (
    <Section
      id="composition"
      index="09"
      kicker="Composition"
      title={
        <>
          Screens are <span className="italic text-[var(--noor)]">rooms,</span> not grids.
        </>
      }
      lede="A screen in IBAL is composed like a room: one ambient field, one purpose, one source of light doing the important work. These laws turn eight principles and four systems into pages that feel inevitable."
    >
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.15fr_1fr]">
        {/* spacing rhythm */}
        <Plinth label="Spacing — the 8pt rhythm, extended to breaths" note="10 STEPS">
          <div className="flex flex-col gap-1.5">
            {SPACING.map(([px, use], i) => (
              <Reveal key={px} delay={i * 0.03} y={8}>
                <div className="group flex items-center gap-5">
                  <span className="mono w-10 shrink-0 text-right text-[0.64rem] text-[var(--l-40)]">{px}</span>
                  <div
                    className="h-[7px] rounded-full transition-all duration-500 group-hover:brightness-125"
                    style={{
                      width: `${Math.min(parseInt(px) * 1.05, 78)}%`,
                      background: "linear-gradient(90deg, rgba(239,230,209,0.10), rgba(239,230,209,0.55))",
                      boxShadow: parseInt(px) >= 48 ? "0 0 14px rgba(239,230,209,0.25)" : "none",
                    }}
                  />
                  <span className="truncate text-[0.76rem] text-[var(--l-20)] transition-colors duration-500 group-hover:text-[var(--l-40)]">{use}</span>
                </div>
              </Reveal>
            ))}
          </div>
        </Plinth>

        {/* anatomy laws */}
        <Plinth label="Anatomy of every screen" pad="p-8">
          <ul className="flex flex-col gap-4">
            {ANATOMY.map((l, i) => (
              <li key={l} className="flex gap-4 text-[0.88rem] leading-[1.7] text-[var(--l-60)]">
                <span className="serif shrink-0 italic text-[var(--noor-deep)]">{`0${i + 1}`}</span>
                {l}
              </li>
            ))}
          </ul>
          <div className="hairline my-7" />
          <p className="text-[0.84rem] leading-[1.7] text-[var(--l-40)]">
            If two elements compete for first attention, the screen has two
            purposes — split it, or silence one.
          </p>
        </Plinth>
      </div>

      {/* empty state specimen */}
      <Reveal className="mt-14" y={22}>
        <Plinth label="The empty state — a designed room, never an apology" note="PREMIUM WHEN EMPTY">
          <div className="relative overflow-hidden rounded-[var(--r-md)] bg-[var(--s-void)]">
            <div
              aria-hidden
              className="absolute inset-0"
              style={{ background: "radial-gradient(50% 80% at 50% 30%, rgba(239,230,209,0.06), transparent 70%)" }}
            />
            <div className="relative flex flex-col items-center px-8 py-20 text-center">
              <NoorDot size={14} />
              <h3 className="serif mt-8 text-[2rem] text-[var(--l-100)]">
                Nothing here yet — <span className="italic text-[var(--l-60)]">and it still feels considered.</span>
              </h3>
              <p className="mt-4 max-w-[48ch] text-[0.92rem] leading-[1.75] text-[var(--l-40)]">
                Empty states hold the same typography, the same light and the
                same dignity as full ones. Emptiness is possibility, quietly lit.
              </p>
              <div className="mt-9">
                <Button variant="noor" size="sm">Invite the first circle</Button>
              </div>
            </div>
          </div>
        </Plinth>
      </Reveal>
    </Section>
  );
}
