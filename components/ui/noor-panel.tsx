"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUp, BookOpen, ListChecks, Languages } from "lucide-react";
import { EASE } from "@/lib/motion";
import NoorOrb, { NoorDot } from "@/components/noor/NoorOrb";

/* ============================================================
   NOOR PANEL — the AI surface. It does not look like a chatbot;
   it looks like a room where light answers.
   ============================================================ */

const ANSWER =
  "In verse 12, the sūrah gives water as the sign of life — classical mufassirūn read it as both literal mercy and the light of revelation. Three sources cited: al-Ṭabarī, al-Qurṭubī, Ibn Kathīr.";

const SUGGESTIONS = [
  { icon: BookOpen, label: "Summarise this lesson" },
  { icon: ListChecks, label: "Generate a 5-question quiz" },
  { icon: Languages, label: "Explain āyah 34 in Arabic" },
];

export default function NoorPanel() {
  const [phase, setPhase] = useState<"idle" | "thinking" | "answered">("idle");
  const [query, setQuery] = useState("");

  const ask = (q: string) => {
    setQuery(q);
    setPhase("thinking");
    setTimeout(() => setPhase("answered"), 2100);
  };

  return (
    <div className="glass glass--prism grain relative overflow-hidden rounded-[var(--r-xl)]">
      {/* header */}
      <div className="flex items-center justify-between border-b border-[var(--l-06)] px-7 py-5">
        <div className="flex items-center gap-4">
          <NoorOrb size={40} state={phase === "thinking" ? "thinking" : phase === "answered" ? "responding" : "idle"} />
          <div>
            <p className="flex items-center gap-2.5 text-[1.02rem] font-medium text-[var(--l-100)]">
              Noor
              <span className="mono rounded-md border border-[var(--l-10)] px-2 py-0.5 text-[0.52rem] tracking-[0.18em] text-[var(--l-40)]">
                IBAL INTELLIGENCE
              </span>
            </p>
            <p className="mono mt-1 text-[0.58rem] tracking-[0.16em] text-[var(--l-20)]">
              {phase === "idle" ? "AT REST · BREATHING" : phase === "thinking" ? "GATHERING LIGHT · 3 SOURCES" : "SPEAKING · WAVES 2.1S"}
            </p>
          </div>
        </div>
        <span className="mono hidden text-[0.58rem] tracking-[0.18em] text-[var(--l-20)] sm:block">
          SOURCES ALWAYS CITED
        </span>
      </div>

      {/* conversation field */}
      <div className="flex min-h-[380px] flex-col justify-between gap-6 px-7 pb-7 pt-6">
        <div className="flex flex-1 flex-col justify-end gap-5">
          <AnimatePresence mode="wait">
            {phase === "idle" && (
              <motion.p
                key="idle"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8, transition: { duration: 0.2, ease: EASE.swift } }}
                className="mx-auto max-w-[44ch] text-center text-[0.92rem] leading-[1.8] text-[var(--l-40)]"
              >
                I am reading the lesson beside you. Ask anything — I answer with
                sources, never with noise.
              </motion.p>
            )}

            {phase === "thinking" && (
              <motion.div
                key="thinking"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8, transition: { duration: 0.2, ease: EASE.swift } }}
                className="flex items-center gap-3.5"
              >
                <NoorDot size={8} />
                <span className="shimmer-text text-[0.92rem] font-medium">
                  Gathering light from three classical sources…
                </span>
              </motion.div>
            )}

            {phase === "answered" && (
              <motion.div
                key="answered"
                initial={{ opacity: 0, y: 14, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.6, ease: EASE.rise }}
                className="flex flex-col gap-4"
              >
                <div className="flex justify-end">
                  <div
                    className="max-w-[70%] rounded-[18px] px-4.5 py-3 text-[0.86rem] text-[var(--l-100)]"
                    style={{
                      background: "linear-gradient(180deg, var(--s-5), var(--s-4))",
                      boxShadow: "inset 0 1px 0 rgba(255,255,255,0.16)",
                      borderTopRightRadius: 6,
                    }}
                  >
                    {query}
                  </div>
                </div>
                <div className="max-w-[92%]">
                  <p className="text-[0.94rem] leading-[1.85] text-[var(--l-80)]">{ANSWER}</p>
                  <div className="mono mt-4 flex flex-wrap gap-2">
                    {["AL-ṬABARĪ", "AL-QURṬUBĪ", "IBN KATHĪR"].map((s) => (
                      <span key={s} className="rounded-full border border-[rgba(239,230,209,0.22)] px-3 py-1 text-[0.56rem] tracking-[0.16em] text-[var(--noor-deep)]">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* suggestions + composer */}
        <div className="flex flex-col gap-3.5">
          <div className="flex flex-wrap gap-2.5">
            {SUGGESTIONS.map((s) => (
              <button
                key={s.label}
                onClick={() => ask(s.label)}
                className="glass glass--veil flex items-center gap-2.5 rounded-full px-4.5 py-2.5 text-[0.78rem] text-[var(--l-60)] transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)] hover:text-[var(--l-100)]"
              >
                <s.icon size={13} strokeWidth={1.6} color="var(--noor)" />
                {s.label}
              </button>
            ))}
          </div>
          <div
            className="flex items-center gap-3.5 rounded-full border border-[var(--l-06)] bg-[var(--s-2)] px-5 py-3 transition-colors duration-300 focus-within:border-[rgba(239,230,209,0.3)] focus-within:shadow-[0_0_36px_-12px_rgba(239,230,209,0.4)]"
            style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06)" }}
          >
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && query.trim() && ask(query)}
              placeholder="Ask Noor about anything in this lesson…"
              className="min-w-0 flex-1 bg-transparent text-[0.9rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
            />
            <button
              onClick={() => query.trim() && ask(query)}
              className="flex h-9 w-9 items-center justify-center rounded-full transition-transform duration-300 hover:scale-105"
              style={{ background: "var(--noor)", boxShadow: "0 0 22px -4px rgba(239,230,209,0.55)" }}
              aria-label="Ask Noor"
            >
              <ArrowUp size={15} color="#0a0a0e" strokeWidth={2.2} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
