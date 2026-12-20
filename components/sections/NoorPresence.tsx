"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Reveal, Section, Plinth, EASE } from "@/lib/motion";
import NoorOrb, { NoorDot, type NoorState } from "@/components/noor/NoorOrb";

const STATES: { id: NoorState; label: string; body: string; spec: string }[] = [
  {
    id: "idle",
    label: "At rest",
    body: "A quiet presence. It breathes slowly, holds a gentle glow, and asks for nothing. Noor at rest is a companion waiting, not a button waiting.",
    spec: "BREATH 5.6S · GLOW 55% · PARTICLES DIM",
  },
  {
    id: "thinking",
    label: "Thinking",
    body: "Light gathers. The breath quickens and particles flow within the aura — comprehension forming, visible but calm. The learner watches thought take shape.",
    spec: "BREATH 3.2S · FLOW 42 PARTICLES · AURA RISES",
  },
  {
    id: "responding",
    label: "Speaking",
    body: "Light leaves in waves. Rings expand with each arrival, and words cross the surface with a shimmer. The answer feels given, not printed.",
    spec: "RINGS ×3 · WAVE 2.1S · TEXT SHIMMER ON",
  },
];

const LAWS = [
  "Noor is a presence woven through every surface — never a chatbot window.",
  "Noor never interrupts. It accompanies, suggests, and waits its turn.",
  "The spectral range belongs to Noor alone. No other element may wear it.",
  "Every screen can host Noor; no screen requires it.",
  "Noor's motion is always organic: breathing, flowing, radiating. Never mechanical.",
];

export default function NoorPresence() {
  const [state, setState] = useState<NoorState>("idle");
  const active = STATES.find((s) => s.id === state)!;

  return (
    <Section
      id="noor"
      index="07"
      kicker="AI Presence"
      title={
        <>
          A presence, <span className="italic text-[var(--noor)]">not a feature.</span>
        </>
      }
      lede="Noor is the AI of IBAL — not a page, not a chatbot, a calm luminous companion woven through the entire platform. Its body is light: it breathes when idle, gathers light when thinking, and releases it in waves when speaking."
    >
      {/* the stage */}
      <Plinth label="Noor — the living core" note="SELECT A STATE">
        <div className="relative overflow-hidden rounded-[var(--r-md)] bg-[var(--s-void)]">
          {/* aurora environment */}
          <div
            aria-hidden
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(60% 90% at 50% 0%, rgba(239,230,209,0.07), transparent 60%), radial-gradient(50% 70% at 85% 100%, rgba(183,169,216,0.07), transparent 65%), radial-gradient(50% 70% at 10% 90%, rgba(170,195,216,0.06), transparent 65%)",
            }}
          />
          <div className="relative flex flex-col items-center px-6 pb-12 pt-16 md:pt-20">
            <NoorOrb size={236} state={state} />

            {/* state switcher */}
            <div className="glass glass--veil mt-16 flex rounded-full p-1.5">
              {STATES.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setState(s.id)}
                  className={`relative rounded-full px-6 py-2.5 text-[0.78rem] transition-colors duration-400 ${
                    state === s.id ? "text-black" : "text-[var(--l-40)] hover:text-[var(--l-100)]"
                  }`}
                >
                  {state === s.id && (
                    <motion.span
                      layoutId="noor-state-pill"
                      className="absolute inset-0 rounded-full"
                      style={{ background: "var(--l-100)", boxShadow: "0 0 26px -4px rgba(239,230,209,0.55)" }}
                      transition={{ duration: 0.42, ease: EASE.rise }}
                    />
                  )}
                  <span className="relative">{s.label}</span>
                </button>
              ))}
            </div>

            {/* state narrative */}
            <div className="mt-10 min-h-[132px] max-w-[64ch] text-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={state}
                  initial={{ opacity: 0, y: 14, filter: "blur(8px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -10, filter: "blur(8px)", transition: { duration: 0.24, ease: EASE.swift } }}
                  transition={{ duration: 0.5, ease: EASE.rise }}
                >
                  <p className="text-[0.98rem] leading-[1.8] text-[var(--l-60)]">{active.body}</p>
                  <p className="mono mt-5 text-[0.64rem] tracking-[0.2em] text-[var(--noor-deep)]">{active.spec}</p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </Plinth>

      {/* Noor in situ — three contexts */}
      <div className="mt-14 grid grid-cols-1 gap-10 md:grid-cols-3">
        <Reveal y={18}>
          <Plinth label="In the lesson" pad="p-6">
            <div className="rounded-[var(--r-sm)] bg-[var(--s-2)] p-5" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.10)" }}>
              <div className="flex items-center gap-3">
                <NoorOrb size={34} state="idle" />
                <div>
                  <p className="text-[0.82rem] font-medium text-[var(--l-100)]">Noor is reading with you</p>
                  <p className="mono mt-0.5 text-[0.6rem] tracking-[0.14em] text-[var(--l-20)]">AYAH 12 · PAUSED 04:31</p>
                </div>
              </div>
              <div className="mt-4 rounded-[var(--r-xs)] border border-[var(--l-06)] px-4 py-2.5 text-[0.76rem] text-[var(--l-40)]">
                “Ask about this āyah” — tap to open Noor
              </div>
            </div>
          </Plinth>
        </Reveal>

        <Reveal y={18} delay={0.08}>
          <Plinth label="In conversation" pad="p-6">
            <div className="rounded-[var(--r-sm)] bg-[var(--s-2)] p-5" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.10)" }}>
              <div className="flex items-end justify-between gap-3">
                <div className="max-w-[70%] rounded-2xl rounded-bl-md bg-[var(--s-4)] px-4 py-2.5 text-[0.8rem] text-[var(--l-80)]">
                  Summarise tonight’s halaqah in three lines.
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2.5">
                <NoorDot size={7} />
                <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md bg-[var(--s-3)] px-4 py-3">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="anim-breathe h-1.5 w-1.5 rounded-full bg-[var(--noor)]"
                      style={{ animationDelay: `${i * 0.28}s`, boxShadow: "0 0 8px rgba(239,230,209,0.7)" }}
                    />
                  ))}
                </div>
              </div>
              <p className="mono mt-4 text-[0.6rem] tracking-[0.14em] text-[var(--l-20)]">
                PRESENCE BEFORE WORDS — THE BODY SPEAKS FIRST
              </p>
            </div>
          </Plinth>
        </Reveal>

        <Reveal y={18} delay={0.16}>
          <Plinth label="In the corner of everything" pad="p-6">
            <div className="flex h-full flex-col justify-center gap-4 rounded-[var(--r-sm)] bg-[var(--s-2)] p-5" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.10)" }}>
              <div className="glass glass--prism flex w-fit items-center gap-3 rounded-full py-2 pl-3 pr-5">
                <NoorDot size={9} />
                <span className="text-[0.78rem] text-[var(--l-80)]">Noor</span>
                <span className="mono text-[0.58rem] tracking-[0.16em] text-[var(--l-40)]">ALWAYS WITHIN REACH</span>
              </div>
              <p className="text-[0.8rem] leading-[1.7] text-[var(--l-40)]">
                A fixed point of light in every shell — lessons, community,
                messages, live rooms. One gesture away, never in the way.
              </p>
            </div>
          </Plinth>
        </Reveal>
      </div>

      {/* laws */}
      <Reveal className="mt-14" y={20}>
        <Plinth label="Laws of presence" pad="p-8 md:p-10">
          <ul className="grid grid-cols-1 gap-x-14 gap-y-4 md:grid-cols-2">
            {LAWS.map((l, i) => (
              <li key={l} className="flex gap-4 text-[0.88rem] leading-[1.7] text-[var(--l-60)]">
                <span className="serif shrink-0 italic text-[var(--noor-deep)]">{`0${i + 1}`}</span>
                {l}
              </li>
            ))}
          </ul>
        </Plinth>
      </Reveal>
    </Section>
  );
}
