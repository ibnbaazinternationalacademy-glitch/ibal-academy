"use client";

import { useState } from "react";
import { Reveal, Section, Plinth } from "@/lib/motion";
import { NoorDot } from "@/components/noor/NoorOrb";

const LAWS = [
  "Light enters from above. Every edge is brightest where light would strike first.",
  "Elevation is held light — the higher a surface sits, the more light it carries.",
  "Glow marks attention. Glow is never decoration.",
  "Shadow is the absence of light, drawn in true black — never painted gray.",
];

const SESSIONS = ["Tafsīr — Sūrah al-Mulk", "Arabic Morphology, Lesson 12", "Halaqah — Memory & Meaning"];

export default function LightSystem() {
  const [active, setActive] = useState(0);

  return (
    <Section
      id="light"
      index="03"
      kicker="Lighting System"
      title={
        <>
          Light is the <span className="italic text-[var(--noor)]">material.</span>
        </>
      }
      lede="The interface feels illuminated from within. Ambient fields, edge lighting, focus glow and reflection are the four ways light behaves — they replace borders, fills and heavy shadows across the entire ecosystem."
    >
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        {/* ambient field */}
        <Plinth label="Ambient field — soft environmental illumination" note="HOVER TO INTENSIFY">
          <div className="group relative flex h-64 items-center justify-center overflow-hidden rounded-[var(--r-md)] bg-[var(--s-void)]">
            <div
              className="absolute h-56 w-56 rounded-full transition-all duration-[1200ms] group-hover:scale-125"
              style={{
                background: "radial-gradient(circle, rgba(239,230,209,0.22) 0%, rgba(239,230,209,0.06) 45%, transparent 72%)",
                filter: "blur(6px)",
              }}
            />
            <div className="anim-breathe h-7 w-7 rounded-full" style={{ background: "radial-gradient(circle at 35% 30%, #fff, #efe6d1 60%, rgba(217,198,155,0.5))", boxShadow: "0 0 34px 6px rgba(239,230,209,0.35)" }} />
            <span className="mono absolute bottom-4 left-5 text-[0.62rem] tracking-[0.22em] text-[var(--l-20)]">
              ONE SOURCE · EVERYTHING ELSE RECEIVES IT
            </span>
          </div>
        </Plinth>

        {/* edge lighting */}
        <Plinth label="Edge lighting — surfaces catch light at the rim" note="TOP EDGE · 1PX">
          <div className="group relative flex h-64 items-end overflow-hidden rounded-[var(--r-md)] bg-[var(--s-void)] p-8">
            <div className="relative w-full">
              <div className="h-24 rounded-[var(--r-sm)] bg-[var(--s-2)] transition-all duration-[900ms] group-hover:bg-[var(--s-3)]" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.55), inset 0 14px 34px -18px rgba(239,230,209,0.28)" }}>
                <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-[rgba(239,230,209,0.8)] to-transparent transition-opacity duration-700" />
              </div>
              <div className="mt-3 h-10 rounded-[var(--r-sm)] bg-[var(--s-1)]" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.14)" }} />
            </div>
            <span className="mono absolute right-6 top-5 text-[0.62rem] tracking-[0.22em] text-[var(--l-20)]">
              HIGHER SURFACE · MORE LIGHT
            </span>
          </div>
        </Plinth>

        {/* focus glow */}
        <Plinth label="Focus glow — attention, held warmly" note="CLICK TO MOVE SELECTION">
          <div className="flex h-64 flex-col justify-center gap-2.5 rounded-[var(--r-md)] bg-[var(--s-void)] p-6">
            {SESSIONS.map((s, i) => (
              <button
                key={s}
                onClick={() => setActive(i)}
                className={`flex items-center gap-4 rounded-[var(--r-sm)] px-5 py-4 text-left transition-all duration-500 ${
                  active === i
                    ? "glow-warm bg-[var(--s-3)]"
                    : "bg-transparent hover:bg-[var(--l-03)]"
                }`}
              >
                <NoorDot size={8} active={active === i} />
                <span className={`text-[0.9rem] transition-colors duration-500 ${active === i ? "text-[var(--l-100)]" : "text-[var(--l-40)]"}`}>
                  {s}
                </span>
                <span className={`mono ml-auto text-[0.62rem] tracking-[0.14em] transition-opacity duration-500 ${active === i ? "text-[var(--noor-deep)] opacity-100" : "opacity-0"}`}>
                  IN SESSION
                </span>
              </button>
            ))}
          </div>
        </Plinth>

        {/* reflection */}
        <Plinth label="Reflection — a world beyond the surface" note="SHEEN · SLOW DRIFT">
          <div className="group relative flex h-64 items-center justify-center overflow-hidden rounded-[var(--r-md)] bg-[var(--s-void)]">
            <div
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(80% 120% at 20% 0%, rgba(170,195,216,0.10), transparent 55%), radial-gradient(70% 110% at 85% 100%, rgba(183,169,216,0.08), transparent 60%)",
              }}
            />
            <div
              className="absolute inset-0 opacity-70"
              style={{
                background:
                  "linear-gradient(105deg, transparent 38%, rgba(255,255,255,0.10) 50%, transparent 62%)",
                backgroundSize: "300% 100%",
                animation: "shimmer 8s var(--ease-glide) infinite",
              }}
            />
            <div className="glass relative flex h-28 w-52 items-center justify-center rounded-[var(--r-md)]">
              <span className="mono text-[0.62rem] tracking-[0.24em] text-[var(--l-40)]">PANEL FLOATS</span>
            </div>
          </div>
        </Plinth>
      </div>

      {/* depth stack + laws */}
      <div className="mt-14 grid grid-cols-1 gap-10 lg:grid-cols-[1.2fr_1fr]">
        <Plinth label="Depth without borders — nested strata" note="S-2 → S-3 → S-4">
          <div className="relative flex h-72 items-center justify-center overflow-hidden rounded-[var(--r-md)] bg-[var(--s-void)]">
            <div className="absolute h-56 w-[78%] rounded-[var(--r-lg)] bg-[var(--s-2)]" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.16)" }} />
            <div className="absolute h-40 w-[62%] rounded-[var(--r-lg)] bg-[var(--s-3)]" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.22)" }} />
            <div className="absolute h-26 w-[44%] rounded-[var(--r-lg)] bg-[var(--s-4)]" style={{ height: 104, boxShadow: "inset 0 1px 0 rgba(255,255,255,0.34), 0 0 40px -12px rgba(239,230,209,0.18)" }} />
            <span className="mono absolute bottom-5 left-5 text-[0.62rem] tracking-[0.22em] text-[var(--l-20)]">
              DEPTH IS HELD LIGHT — NO BORDER DRAWS THIS
            </span>
          </div>
        </Plinth>

        <Plinth label="Laws of light" pad="p-8">
          <ul className="flex flex-col gap-4">
            {LAWS.map((l, i) => (
              <li key={l} className="flex gap-4 text-[0.88rem] leading-[1.7] text-[var(--l-60)]">
                <span className="serif shrink-0 italic text-[var(--noor-deep)]">{`0${i + 1}`}</span>
                {l}
              </li>
            ))}
          </ul>
          <div className="hairline my-7" />
          <p className="text-[0.84rem] leading-[1.7] text-[var(--l-40)]">
            If a designer reaches for a border, they must first ask: which edge
            is the light falling on?
          </p>
        </Plinth>
      </div>
    </Section>
  );
}
