"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowUp, BookOpen, Calendar, FileText, Languages, ListChecks, Mic, Search, X,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import NoorOrb, { NoorDot } from "@/components/noor/NoorOrb";
import { NOOR_ANSWERS, NOOR_TOOLS } from "@/lib/data";

/* ============================================================
   NOOR — the AI of IBAL. Not a chatbot page: a room where
   light answers. Reached from the centre of the dock, from
   search, from hints — from everywhere. Same luminous identity.
   ============================================================ */

type Msg = { who: "you" | "noor"; text: string; sources?: string[] };

const ICONS: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>> = {
  book: BookOpen, calendar: Calendar, list: ListChecks, file: FileText, search: Search, lang: Languages,
};

export default function NoorOverlay() {
  const { noorOpen, setNoorOpen, user, noorState, setNoorState } = useIBAL();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [voice, setVoice] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, noorState]);

  const ask = (q: string, key?: string) => {
    if (!q.trim()) return;
    setMsgs((m) => [...m, { who: "you", text: q }]);
    setInput("");
    setNoorState("thinking");
    const answer = NOOR_ANSWERS[key ?? "default"] ?? NOOR_ANSWERS.default;
    timers.current.push(
      setTimeout(() => {
        setNoorState("responding");
        setMsgs((m) => [...m, { who: "noor", text: answer.text, sources: answer.sources }]);
        timers.current.push(setTimeout(() => setNoorState("idle"), 1800));
      }, 1600 + Math.random() * 800)
    );
  };

  const close = () => {
    setNoorOpen(false);
    setVoice(false);
  };

  return (
    <AnimatePresence>
      {noorOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.25, ease: EASE.swift } }}
          transition={{ duration: 0.4 }}
          className="fixed inset-0 z-[85] overflow-hidden"
        >
          <button className="absolute inset-0 bg-black/70 backdrop-blur-2xl" onClick={close} aria-label="Close Noor" />
          <motion.div
            initial={{ y: 40, scale: 0.985, opacity: 0, filter: "blur(14px)" }}
            animate={{ y: 0, scale: 1, opacity: 1, filter: "blur(0px)" }}
            exit={{ y: 30, scale: 0.99, opacity: 0, filter: "blur(8px)", transition: { duration: 0.26, ease: EASE.swift } }}
            transition={{ duration: DUR.cinematic, ease: EASE.rise }}
            className="absolute inset-x-0 bottom-0 top-0 mx-auto flex w-full max-w-[720px] flex-col px-4 pb-4 pt-4 md:px-6 md:pt-8"
          >
            <div className="glass glass--prism grain flex min-h-0 flex-1 flex-col overflow-hidden rounded-[var(--r-xl)]">
              {/* header — the presence */}
              <div className="flex items-center justify-between px-6 pb-4 pt-5">
                <div className="flex items-center gap-4">
                  <NoorOrb size={44} state={noorState} />
                  <div>
                    <p className="flex items-center gap-2.5 text-[1.05rem] font-medium text-[var(--l-100)]">
                      Noor
                      <span className="mono rounded-md border border-[var(--l-10)] px-2 py-0.5 text-[0.5rem] tracking-[0.18em] text-[var(--l-40)]">IBAL INTELLIGENCE</span>
                    </p>
                    <p className="mono mt-1 text-[0.56rem] tracking-[0.16em] text-[var(--l-20)]">
                      {noorState === "idle" ? "AT REST · BREATHING" : noorState === "thinking" ? "GATHERING LIGHT" : "SPEAKING"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={() => setVoice(!voice)}
                    className="glass glass--veil flex h-10 w-10 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)]"
                    aria-label="Voice mode"
                    style={voice ? { boxShadow: "0 0 0 1px rgba(239,230,209,0.35), 0 0 30px -8px rgba(239,230,209,0.4)" } : undefined}
                  >
                    <Mic size={15} color={voice ? "var(--noor)" : "var(--l-60)"} />
                  </button>
                  <button onClick={close} className="glass glass--veil flex h-10 w-10 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)]" aria-label="Close">
                    <X size={15} color="var(--l-60)" />
                  </button>
                </div>
              </div>
              <div className="hairline mx-6" />

              {/* conversation field */}
              <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
                {msgs.length === 0 && !voice && <NoorHome onAsk={ask} name={user?.name.split(" ")[0] ?? "friend"} />}
                {msgs.length === 0 && voice && <VoiceMode />}
                {msgs.length > 0 && (
                  <div className="flex flex-col gap-6">
                    {msgs.map((m, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 14, filter: "blur(8px)" }}
                        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                        transition={{ duration: DUR.glide, ease: EASE.rise }}
                        className={m.who === "you" ? "flex justify-end" : "flex flex-col gap-3.5"}
                      >
                        {m.who === "you" ? (
                          <div
                            className="max-w-[78%] rounded-[18px] px-4.5 py-3 text-[0.88rem] leading-[1.6] text-[var(--l-100)]"
                            style={{
                              background: "linear-gradient(180deg, var(--s-5), var(--s-4))",
                              boxShadow: "inset 0 1px 0 rgba(255,255,255,0.16)",
                              borderTopRightRadius: 6,
                            }}
                          >
                            {m.text}
                          </div>
                        ) : (
                          <>
                            <p className="max-w-[92%] whitespace-pre-line text-[0.94rem] leading-[1.85] text-[var(--l-80)]">{m.text}</p>
                            {m.sources && (
                              <div className="flex flex-wrap gap-2">
                                {m.sources.map((s) => (
                                  <span key={s} className="mono rounded-full border border-[rgba(239,230,209,0.22)] px-3 py-1 text-[0.54rem] tracking-[0.16em] text-[var(--noor-deep)]">{s}</span>
                                ))}
                              </div>
                            )}
                          </>
                        )}
                      </motion.div>
                    ))}
                    {noorState === "thinking" && (
                      <div className="flex items-center gap-3.5">
                        <NoorDot size={8} />
                        <span className="shimmer-text text-[0.9rem]">Gathering light from the sources…</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* composer */}
              <div className="px-6 pb-6">
                <div className="mb-3 flex flex-wrap gap-2">
                  {["Summarise my week", "Quiz me on al-Mulk", "Explain āyah 34"].map((s, i) => (
                    <button
                      key={s}
                      onClick={() => ask(s, ["summarize", "quiz", "ayah"][i])}
                      className="glass glass--veil rounded-full px-4 py-2 text-[0.74rem] text-[var(--l-60)] transition-all duration-300 hover:text-[var(--l-100)]"
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <div
                  className="flex items-center gap-3.5 rounded-full border border-[var(--l-06)] bg-[var(--s-2)] px-5 py-3 transition-all duration-300 focus-within:border-[rgba(239,230,209,0.3)] focus-within:shadow-[0_0_36px_-12px_rgba(239,230,209,0.4)]"
                  style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06)" }}
                >
                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && ask(input)}
                    placeholder="Ask Noor anything — I answer with sources…"
                    className="min-w-0 flex-1 bg-transparent text-[0.9rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
                  />
                  <button
                    onClick={() => ask(input)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-transform duration-300 hover:scale-105"
                    style={{ background: "var(--noor)", boxShadow: "0 0 22px -4px rgba(239,230,209,0.55)" }}
                    aria-label="Ask Noor"
                  >
                    <ArrowUp size={15} color="#0a0a0e" strokeWidth={2.2} />
                  </button>
                </div>
              </div>
            </div>
            <p className="mono pb-2 pt-3 text-center text-[0.54rem] tracking-[0.2em] text-[var(--l-20)]">
              NOOR SPEAKS WHERE LIGHT DOES · SOURCES ALWAYS CITED
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---- Noor home — capabilities before conversation ------------- */

function NoorHome({ onAsk, name }: { onAsk: (q: string, key?: string) => void; name: string }) {
  const [fade, setFade] = useState(false);
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: fade ? 0.35 : 1 }} transition={{ duration: 0.5 }} className="flex flex-col items-center">
      <NoorOrb size={148} state="idle" className="my-4" />
      <p className="serif mt-2 text-center text-[1.9rem] text-[var(--l-100)]">
        Good, {name}. I have been reading beside you.
      </p>
      <p className="mt-3 max-w-[46ch] text-center text-[0.92rem] leading-[1.8] text-[var(--l-40)]">
        Ask anything — a verse, a verb pattern, your week. I answer slowly, with sources, and never with noise.
      </p>
      <div className="mt-9 grid w-full grid-cols-2 gap-3 md:grid-cols-3">
        {NOOR_TOOLS.map((t, i) => {
          const Icon = ICONS[t.icon] ?? BookOpen;
          return (
            <motion.button
              key={t.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.05, duration: DUR.glide, ease: EASE.rise }}
              onClick={() => { setFade(true); setTimeout(() => onAsk(t.label, t.id), 260); }}
              className="glass glass--veil group flex items-center gap-3 rounded-[var(--r-md)] px-4 py-4 text-left transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)]"
            >
              <Icon size={15} strokeWidth={1.6} color="var(--noor)" />
              <span className="text-[0.8rem] leading-snug text-[var(--l-80)]">{t.label}</span>
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );
}

/* ---- voice mode — listening rendered as light ----------------- */

function VoiceMode() {
  const bars = [5, 9, 14, 20, 26, 22, 30, 24, 18, 26, 32, 24, 16, 22, 28, 18, 12, 18, 10, 7];
  return (
    <div className="flex h-full flex-col items-center justify-center pb-10">
      <motion.div animate={{ scale: [1, 1.03, 1] }} transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}>
        <NoorOrb size={190} state="responding" />
      </motion.div>
      <p className="shimmer-text mt-8 text-[1.05rem]">Listening — speak when ready</p>
      <div className="mt-8 flex h-16 items-end gap-[4px]">
        {bars.map((h, i) => (
          <motion.span
            key={i}
            animate={{ height: [h, h * 1.7, h] }}
            transition={{ duration: 1.1 + (i % 5) * 0.14, repeat: Infinity, ease: "easeInOut", delay: i * 0.04 }}
            className="w-[4px] rounded-full"
            style={{ background: "linear-gradient(180deg, rgba(239,230,209,0.9), rgba(239,230,209,0.25))", boxShadow: "0 0 8px rgba(239,230,209,0.3)" }}
          />
        ))}
      </div>
      <p className="mono mt-8 text-[0.58rem] tracking-[0.18em] text-[var(--l-20)]">ARABIC & ENGLISH · 14 LANGUAGES</p>
    </div>
  );
}
