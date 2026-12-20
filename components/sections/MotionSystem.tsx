"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Reveal, Section, Plinth, EASE, DUR } from "@/lib/motion";
import { X } from "lucide-react";

const DURATIONS: [string, string, number][] = [
  ["Instant", "120 ms · state echoes", 0.12],
  ["Swift", "220 ms · hovers, focus", 0.22],
  ["Glide", "420 ms · panels, navigation", 0.42],
  ["Rise", "680 ms · entrances", 0.68],
  ["Cinematic", "1.0 s · hero moments", 1.0],
];

const EASINGS: [string, string, number[]][] = [
  ["glide", "The default. Polite, even, unhurried.", [0.25, 0.1, 0.25, 1]],
  ["rise", "Entrances. Fast start, long soft landing.", [0.16, 1, 0.3, 1]],
  ["breathe", "Ambient loops. The product at rest.", [0.45, 0, 0.55, 0.95]],
  ["swift", "Exits and reversals. Nothing lingers.", [0.4, 0, 0.2, 1]],
];

const LAWS = [
  "Entrance: rise 16–24 px, blur 12→0, 680 ms, rise-ease. Form sharpens out of light.",
  "Stagger: 60–90 ms between siblings. Rhythm, never delay.",
  "Exit is 0.6× entrance — leaving is always faster than arriving.",
  "Sheets rise 24 px minimum while the world dims to 40% black behind them.",
  "Buttons breathe on hover (+1.5% scale). They never jump.",
  "Motion is interruptible. Input is never blocked by animation.",
];

export default function MotionSystem() {
  const [hovered, setHovered] = useState<number | null>(null);
  const [easeHovered, setEaseHovered] = useState<number | null>(null);
  const [runId, setRunId] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <Section
      id="motion"
      index="06"
      kicker="Motion System"
      title={
        <>
          Nothing appears <span className="italic text-[var(--noor)]">instantly.</span>
        </>
      }
      lede="Motion is how IBAL keeps its physics believable: objects have mass, light has speed, attention moves without being grabbed. Five durations, four curves, six laws — every interaction in the ecosystem is built from them."
    >
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        {/* durations */}
        <Plinth label="Duration — hover a row to feel it" note="5 STEPS">
          <div className="flex flex-col">
            {DURATIONS.map(([name, note, d], i) => (
              <div
                key={name}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                className="group border-b border-[var(--l-06)] py-5 last:border-b-0"
              >
                <div className="flex items-baseline justify-between">
                  <span className="text-[0.92rem] font-medium text-[var(--l-100)]">{name}</span>
                  <span className="mono text-[0.66rem] text-[var(--l-20)]">{note}</span>
                </div>
                <div className="mt-3 h-[3px] w-full rounded-full bg-[var(--l-06)]">
                  <motion.div
                    className="h-full origin-left rounded-full"
                    style={{ background: "linear-gradient(90deg, rgba(239,230,209,0.4), rgba(239,230,209,0.95))", boxShadow: "0 0 12px rgba(239,230,209,0.4)" }}
                    animate={{ width: hovered === i ? "100%" : "0%", opacity: hovered === i ? 1 : 0.25 }}
                    transition={{ duration: d, ease: EASE.glide }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Plinth>

        {/* easings */}
        <Plinth label="Easing — four curves, four intentions" note="HOVER TO FEEL">
          <div className="flex flex-col">
            {EASINGS.map(([name, note, ease], i) => (
              <div
                key={name}
                onMouseEnter={() => setEaseHovered(i)}
                onMouseLeave={() => setEaseHovered(null)}
                className="group border-b border-[var(--l-06)] py-5 last:border-b-0"
              >
                <div className="flex items-baseline justify-between">
                  <span className="serif text-[1.15rem] italic text-[var(--noor-deep)]">{name}</span>
                  <span className="mono text-[0.66rem] text-[var(--l-20)]">{note}</span>
                </div>
                <div className="relative mt-4 h-10">
                  <div className="absolute inset-x-0 top-1/2 h-px bg-[var(--l-06)]" />
                  <motion.div
                    className="absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full"
                    style={{ background: "radial-gradient(circle at 35% 30%, #fff, #efe6d1 60%, rgba(217,198,155,0.5))", boxShadow: "0 0 16px 2px rgba(239,230,209,0.4)" }}
                    animate={{
                      left: easeHovered === i ? ["0%", "100%"] : "0%",
                      opacity: easeHovered === i ? 1 : 0.3,
                    }}
                    transition={{ duration: 0.95, ease: ease as unknown as [number, number, number, number] }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Plinth>
      </div>

      {/* materialize demo */}
      <div className="mt-14 grid grid-cols-1 gap-10 lg:grid-cols-[1fr_1.2fr]">
        <Plinth label="The recipe — every entrance obeys it" pad="p-8">
          <div className="mono flex flex-col gap-2.5 text-[0.72rem] leading-relaxed text-[var(--l-40)]">
            <span>opacity&nbsp;&nbsp;&nbsp;0 → 1</span>
            <span>y&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;16px → 0</span>
            <span>blur&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;12px → 0</span>
            <span>duration&nbsp;680 ms</span>
            <span>ease&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;rise — cubic-bezier(0.16, 1, 0.3, 1)</span>
            <span>stagger&nbsp;&nbsp;70 ms</span>
          </div>
          <p className="mt-6 text-[0.86rem] leading-[1.7] text-[var(--l-60)]">
            Content does not slide in. It <span className="serif italic text-[var(--noor)]">materialises</span> —
            light gathers, form sharpens. This one recipe governs every list,
            panel and section in IBAL.
          </p>
          <button
            onClick={() => setRunId((n) => n + 1)}
            className="mono mt-8 rounded-full border border-[var(--l-10)] px-6 py-2.5 text-[0.66rem] uppercase tracking-[0.2em] text-[var(--l-80)] transition-all duration-300 hover:border-[var(--noor)] hover:text-[var(--noor)]"
          >
            Replay → {String(runId % 100).padStart(2, "0")}
          </button>
        </Plinth>

        <Plinth label="Materialise — live" note="CLICK REPLAY">
          <div className="flex min-h-[280px] flex-col justify-center gap-5 rounded-[var(--r-md)] bg-[var(--s-void)] p-8">
            <div key={runId} className="flex flex-col gap-5">
              {["The lesson opens in stillness", "Light gathers before form arrives", "Motion carries understanding"].map((t, i) => (
                <motion.div
                  key={`${runId}-${i}`}
                  initial={{ opacity: 0, y: 18, filter: "blur(12px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{ duration: 0.68, delay: i * 0.09, ease: EASE.rise }}
                  className="glass glass--veil grain flex items-center gap-4 rounded-[var(--r-sm)] px-5 py-4"
                >
                  <span className="serif italic text-[var(--noor-deep)]">{`0${i + 1}`}</span>
                  <span className="text-[0.9rem] text-[var(--l-80)]">{t}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </Plinth>
      </div>

      {/* sheet rise + laws */}
      <div className="mt-14 grid grid-cols-1 gap-10 lg:grid-cols-[1.2fr_1fr]">
        <Plinth label="Sheets rise — the world dims behind them" note="CLICK TO OPEN">
          <div className="relative flex h-[300px] items-center justify-center overflow-hidden rounded-[var(--r-md)] bg-[var(--s-void)]">
            <button
              onClick={() => setSheetOpen(true)}
              className="luminous rounded-full bg-[var(--l-100)] px-8 py-3 text-[0.8rem] font-medium text-black transition-transform duration-300 hover:scale-[1.03]"
            >
              Open a sheet
            </button>
            <AnimatePresence>
              {sheetOpen && (
                <>
                  <motion.div
                    className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: { duration: 0.2, ease: EASE.swift } }}
                    onClick={() => setSheetOpen(false)}
                  />
                  <motion.div
                    className="glass glass--prism grain absolute inset-x-8 bottom-6 rounded-[var(--r-lg)] p-7"
                    initial={{ y: 220, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 180, opacity: 0, transition: { duration: 0.26, ease: EASE.swift } }}
                    transition={{ duration: 0.42, ease: EASE.rise }}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="kicker">SHEET · RISE 420MS</span>
                        <h4 className="serif mt-3 text-[1.5rem] text-[var(--l-100)]">
                          The world waits, quietly.
                        </h4>
                        <p className="mt-2 max-w-[52ch] text-[0.85rem] leading-[1.7] text-[var(--l-40)]">
                          A sheet never covers content abruptly — the surface dims,
                          the sheet rises with mass, and dismissal is faster than arrival.
                        </p>
                      </div>
                      <button
                        onClick={() => setSheetOpen(false)}
                        className="ml-4 rounded-full border border-[var(--l-10)] p-2.5 text-[var(--l-60)] transition-colors hover:border-[var(--l-40)] hover:text-[var(--l-100)]"
                        aria-label="Close sheet"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </Plinth>

        <Plinth label="Choreography laws" pad="p-8">
          <ul className="flex flex-col gap-4">
            {LAWS.map((l, i) => (
              <li key={l} className="flex gap-4 text-[0.86rem] leading-[1.65] text-[var(--l-60)]">
                <span className="serif shrink-0 italic text-[var(--noor-deep)]">{`0${i + 1}`}</span>
                {l}
              </li>
            ))}
          </ul>
        </Plinth>
      </div>
    </Section>
  );
}
