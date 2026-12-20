"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, RotateCcw, Sparkles } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { QUIZ } from "@/lib/data";
import { BackButton, LightBar, Ring } from "@/components/app/kit";

/* ============================================================
   QUIZ — understanding, measured gently.
   One question at a time; the answer explains itself; the score
   is held in light, never in red ink.
   ============================================================ */

export default function QuizScreen() {
  const { go, toast, setNoorOpen } = useIBAL();
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [done, setDone] = useState(false);

  const q = QUIZ[idx];
  const score = answers.reduce((acc, a, i) => acc + (a === QUIZ[i].correct ? 1 : 0), 0);
  const pct = Math.round((score / QUIZ.length) * 100);

  const choose = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
  };

  const next = () => {
    const nextAnswers = [...answers, picked ?? 0];
    setAnswers(nextAnswers);
    setPicked(null);
    if (idx + 1 >= QUIZ.length) {
      setDone(true);
      const s = nextAnswers.reduce((acc, a, i) => acc + (a === QUIZ[i].correct ? 1 : 0), 0);
      toast(`${s} of ${QUIZ.length} — kept in your record`, "noor");
    } else {
      setIdx(idx + 1);
    }
  };

  const retry = () => { setIdx(0); setPicked(null); setAnswers([]); setDone(false); };

  return (
    <div className="flex min-h-[70vh] flex-col pt-1">
      <div className="flex items-center justify-between">
        <BackButton to="learn" />
        <span className="kicker">QUIZ · LESSON 12 · 4 QUESTIONS</span>
      </div>

      <AnimatePresence mode="wait">
        {!done ? (
          <motion.div key={`q${idx}`} initial={{ opacity: 0, x: 30, filter: "blur(8px)" }} animate={{ opacity: 1, x: 0, filter: "blur(0px)" }} exit={{ opacity: 0, x: -24, filter: "blur(6px)", transition: { duration: 0.2, ease: EASE.swift } }} transition={{ duration: DUR.glide, ease: EASE.rise }} className="mt-10 flex flex-1 flex-col">
            <div className="mb-8"><LightBar value={(idx / QUIZ.length) * 100} /></div>
            <span className="mono text-[0.6rem] tracking-[0.2em] text-[var(--l-20)]">QUESTION {idx + 1} OF {QUIZ.length}</span>
            <h1 className="serif mt-4 max-w-[24em] text-[length:var(--t-h3)] leading-[1.35] text-[var(--l-100)] md:text-[1.65rem]">{q.q}</h1>

            <div className="mt-9 flex flex-col gap-3">
              {q.options.map((opt, i) => {
                const isCorrect = i === q.correct;
                const chosen = picked === i;
                const reveal = picked !== null;
                return (
                  <motion.button
                    key={opt}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.08 * i, duration: DUR.glide, ease: EASE.rise }}
                    onClick={() => choose(i)}
                    className={`flex items-center justify-between rounded-[var(--r-md)] px-5.5 py-4 text-left transition-all duration-300 ${reveal && isCorrect ? "glow-warm" : ""}`}
                    style={{
                      boxShadow: "inset 0 0 0 1px var(--l-10)",
                      background: reveal && isCorrect
                        ? "linear-gradient(180deg, rgba(239,230,209,0.09), rgba(239,230,209,0.03))"
                        : chosen
                          ? "linear-gradient(180deg, var(--s-4), var(--s-3))"
                          : "rgba(255,255,255,0.015)",
                    }}
                  >
                    <span className="flex items-center gap-4">
                      <span className="mono text-[0.62rem]" style={{ color: reveal && isCorrect ? "var(--noor)" : "var(--l-20)" }}>{String.fromCharCode(65 + i)}</span>
                      <span className="text-[0.92rem]" style={{ color: reveal && isCorrect ? "var(--l-100)" : "var(--l-60)" }}>{opt}</span>
                    </span>
                    {reveal && isCorrect && <Check size={15} color="var(--noor)" />}
                  </motion.button>
                );
              })}
            </div>

            <AnimatePresence>
              {picked !== null && (
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: DUR.glide, ease: EASE.rise }} className="mt-7 flex items-start gap-3.5 rounded-[var(--r-md)] px-5 py-4" style={{ background: "linear-gradient(180deg, rgba(239,230,209,0.05), transparent)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.14)" }}>
                  <Sparkles size={13} color="var(--noor)" className="mt-1 shrink-0" />
                  <p className="text-[0.86rem] leading-[1.7] text-[var(--l-60)]">{q.why}</p>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-auto pt-10">
              <button
                onClick={next}
                disabled={picked === null}
                className="flex w-full items-center justify-center gap-3 rounded-full py-3.5 text-[0.9rem] font-medium text-black transition-all duration-300 disabled:opacity-30"
                style={{ background: "var(--l-100)", boxShadow: picked !== null ? "0 0 30px -8px rgba(239,230,209,0.5)" : "none" }}
              >
                {idx + 1 >= QUIZ.length ? "Finish" : "Next"} <ArrowRight size={15} />
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div key="result" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.cinematic, ease: EASE.rise }} className="flex flex-1 flex-col items-center justify-center py-14 text-center">
            <Ring value={pct} size={140}>
              <span className="serif italic text-[2rem] text-[var(--noor-deep)]">{score}/{QUIZ.length}</span>
              <span className="mono mt-1 text-[0.52rem] tracking-[0.2em] text-[var(--l-20)]">UNDERSTOOD</span>
            </Ring>
            <h1 className="serif mt-9 text-[1.9rem] text-[var(--l-100)]">
              {pct >= 75 ? "The verse is yours now." : "Close — one more reading."}
            </h1>
            <p className="mt-3 max-w-[44ch] text-[0.9rem] leading-[1.75] text-[var(--l-40)]">
              {pct >= 75
                ? "Noor has logged the quiz to your record and kept the explanations beside each answer."
                : "Noor suggests re-reading the transcript from 04:53 — the two registers are explained there slowly."}
            </p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <button onClick={retry} className="glass glass--veil flex items-center gap-2.5 rounded-full px-6 py-2.5 text-[0.84rem] text-[var(--l-100)]">
                <RotateCcw size={13} /> Try again
              </button>
              <button onClick={() => go("learn/lesson/mulk")} className="glass glass--veil flex min-h-[44px] items-center rounded-full px-6 text-[0.84rem] text-[var(--l-100)]">Back to lesson</button>
              <button onClick={() => setNoorOpen(true)} className="flex items-center gap-2.5 rounded-full border border-[rgba(239,230,209,0.3)] px-6 py-2.5 text-[0.84rem] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.1)]">
                <Sparkles size={13} /> Review with Noor
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button onClick={() => go("learn")} className="mono mx-auto mt-6 flex items-center gap-2 text-[0.62rem] tracking-[0.16em] text-[var(--l-20)] transition-colors hover:text-[var(--l-60)]">
        <ArrowLeft size={12} /> BACK TO MY COURSES
      </button>
    </div>
  );
}
