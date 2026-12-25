"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, RotateCcw, Sparkles } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { BackButton, Ring, EmptyState } from "@/components/app/kit";
import { celebrate } from "@/lib/celebrate";

/* ============================================================
   QUIZ — understanding, measured by the platform itself.

   The server's own law (migration 0011): fetch_quiz pours the
   bank WITHOUT the answer key, submit_quiz grades the attempt
   itself and writes the record. The key never crosses the wire,
   so the room asks honestly — no reveal, no answer on the glass
   until the server has spoken.

   Route: learn/quiz/:lessonId — a real lesson's own bank.
   ============================================================ */

type PublicQuestion = { id: string; q: string; options: string[] };

export default function QuizScreen({ lessonId }: { lessonId?: string }) {
  const { go, toast, setNoorOpen, fetchServerQuiz, submitServerQuiz } = useIBAL();
  const [questions, setQuestions] = useState<PublicQuestion[] | null>(null);
  const [refusal, setRefusal] = useState<{ title: string; hint: string } | null>(null);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ correct: number; total: number } | null>(null);

  /* the bank arrives from the server — or the refusal is honest */
  useEffect(() => {
    if (!lessonId) {
      setRefusal({
        title: "The quiz is not poured yet.",
        hint: "Questions arrive with the lesson that carries them — a teacher pours the bank, the room opens, and every answer is kept in your record.",
      });
      setQuestions([]);
      return;
    }
    let alive = true;
    void (async () => {
      const r = await fetchServerQuiz(lessonId);
      if (!alive) return;
      if (!r.ok) {
        const hint = /not-signed-in/.test(r.error ?? "")
          ? "The quiz desk opens for signed-in hands — the record must know whose answers it keeps."
          : /not-enrolled/.test(r.error ?? "")
            ? "Your seat in this course is not on the record yet — enroll first, then return."
            : /lesson-not-found/.test(r.error ?? "")
              ? "The lesson this quiz belongs to is not on the shelf."
              : /cloud-offline/.test(r.error ?? "")
                ? "The platform is not connected on this device — the quiz desk opens when the cloud answers."
                : "The bank could not be reached — the quiz desk will pour it when the platform answers.";
        setRefusal({ title: "The quiz cannot open.", hint });
        setQuestions([]);
        return;
      }
      if (r.questions.length === 0) {
        setRefusal({
          title: "The bank is not poured yet.",
          hint: "This lesson carries no questions yet — the teacher pours them, and the room opens the moment they land.",
        });
        setQuestions([]);
        return;
      }
      setQuestions(r.questions);
    })();
    return () => { alive = false; };
  }, [lessonId, fetchServerQuiz]);

  if (questions === null) {
    return (
      <div className="flex min-h-[70vh] flex-col pt-1">
        <div className="flex items-center justify-between">
          <BackButton to="learn" />
          <span className="kicker">QUIZ</span>
        </div>
        <div className="flex flex-1 items-center justify-center">
          <p className="mono text-[0.62rem] tracking-[0.18em] text-[var(--l-40)]">POURING THE BANK…</p>
        </div>
      </div>
    );
  }

  if (refusal || !questions || questions.length === 0) {
    return (
      <div className="flex min-h-[70vh] flex-col pt-1">
        <div className="flex items-center justify-between">
          <BackButton to="learn" />
          <span className="kicker">QUIZ</span>
        </div>
        <div className="flex flex-1 items-center justify-center">
          <EmptyState
            icon={Sparkles}
            title={refusal?.title ?? "The bank is not poured yet."}
            hint={refusal?.hint ?? "Questions arrive with the lesson that carries them."}
            action="BACK TO MY COURSES"
            onAction={() => go("learn")}
          />
        </div>
      </div>
    );
  }

  const total = questions.length;
  const q = questions[idx];

  /* the last answer closes the attempt — the server does the grading */
  const next = () => {
    if (picked === null) return;
    const nextAnswers = { ...answers, [q.id]: picked };
    setAnswers(nextAnswers);
    setPicked(null);
    if (idx + 1 >= total) {
      setSubmitting(true);
      void (async () => {
        const r = await submitServerQuiz(lessonId ?? "", nextAnswers);
        setSubmitting(false);
        if (!r.ok || typeof r.correct !== "number" || typeof r.total !== "number") {
          toast("The attempt could not be graded — the platform did not answer", "live");
          return;
        }
        setResult({ correct: r.correct, total: r.total });
        const pct = Math.round((r.correct / Math.max(1, r.total)) * 100);
        toast(`${r.correct} of ${r.total} — kept in your record`, "noor");
        if (pct >= 75) {
          celebrate({
            eyebrow: `QUIZ · ${r.correct} OF ${r.total} UNDERSTOOD`,
            title: pct >= 90 ? "The lesson reads you back now." : "The lesson is yours now.",
            lines: [
              "The platform graded the attempt itself — the record is the server's own, not a promise made on glass.",
            ],
            actions: [
              { label: "Back to the lesson", onClick: () => go("learn"), primary: true },
            ],
            share: {
              id: "quiz",
              eyebrow: "MASTERY, MEASURED GENTLY",
              title: pct >= 90 ? "The lesson reads you back now" : "The lesson is yours now",
              sub: "Graded by the platform itself — kept in the record, ready for revision night.",
              stat: `${pct}%`,
              statLabel: "UNDERSTOOD · SERVER-GRADED",
            },
          });
        }
      })();
    } else {
      setIdx(idx + 1);
    }
  };

  const retry = () => { setIdx(0); setPicked(null); setAnswers({}); setResult(null); };

  const pct = result ? Math.round((result.correct / Math.max(1, result.total)) * 100) : 0;

  return (
    <div className="flex min-h-[70vh] flex-col pt-1">
      <div className="flex items-center justify-between">
        <BackButton to="learn" />
        <span className="kicker">QUIZ · {total} {total === 1 ? "QUESTION" : "QUESTIONS"}</span>
      </div>

      <AnimatePresence mode="wait">
        {!result ? (
          <motion.div key={`q${idx}`} initial={{ opacity: 0, x: 30, filter: "blur(8px)" }} animate={{ opacity: 1, x: 0, filter: "blur(0px)" }} exit={{ opacity: 0, x: -24, filter: "blur(6px)", transition: { duration: 0.2, ease: EASE.swift } }} transition={{ duration: DUR.glide, ease: EASE.rise }} className="mt-10 flex flex-1 flex-col">
            <div className="mb-8 flex items-center gap-2" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={idx + 1} aria-label={`Question ${idx + 1} of ${total}`}>
              {questions.map((_, i) => (
                <span
                  key={i}
                  className="h-1 flex-1 rounded-full transition-all duration-500"
                  style={{
                    background: i < idx ? "var(--noor)" : i === idx ? "linear-gradient(90deg, rgba(239,230,209,0.4), rgba(239,230,209,0.95))" : "rgba(255,255,255,0.10)",
                    boxShadow: i <= idx ? "0 0 10px -2px rgba(239,230,209,0.5)" : "none",
                  }}
                />
              ))}
            </div>
            <span className="mono text-[0.6rem] tracking-[0.2em] text-[var(--l-20)]">QUESTION {idx + 1} OF {total}</span>
            <h1 className="serif mt-4 max-w-[24em] text-[length:var(--t-h3)] leading-[1.35] text-[var(--l-100)] md:text-[1.65rem]">{q.q}</h1>

            <div className="mt-9 flex flex-col gap-3">
              {q.options.map((opt, i) => {
                const chosen = picked === i;
                return (
                  <motion.button
                    key={opt}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.08 * i, duration: DUR.glide, ease: EASE.rise }}
                    onClick={() => setPicked(i)}
                    aria-pressed={chosen}
                    className="flex items-center justify-between rounded-[var(--r-md)] px-5.5 py-4 text-left transition-all duration-300"
                    style={{
                      boxShadow: "inset 0 0 0 1px var(--l-10)",
                      background: chosen
                        ? "linear-gradient(180deg, var(--s-4), var(--s-3))"
                        : "rgba(255,255,255,0.015)",
                    }}
                  >
                    <span className="flex items-center gap-4">
                      <span className="mono text-[0.62rem]" style={{ color: chosen ? "var(--noor)" : "var(--l-20)" }}>{String.fromCharCode(65 + i)}</span>
                      <span className="text-[0.92rem]" style={{ color: chosen ? "var(--l-100)" : "var(--l-60)" }}>{opt}</span>
                    </span>
                  </motion.button>
                );
              })}
            </div>

            <p className="mono mt-7 text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">
              THE KEY NEVER CROSSES THE WIRE — THE SERVER GRADES THE ATTEMPT ITSELF
            </p>

            <div className="mt-auto pt-10">
              <button
                onClick={next}
                disabled={picked === null || submitting}
                className="flex w-full items-center justify-center gap-3 rounded-full py-3.5 text-[0.9rem] font-medium transition-all duration-300 disabled:opacity-70"
                style={picked !== null
                  ? { background: "var(--l-100)", color: "var(--s-2)", boxShadow: "0 0 30px -8px rgba(239,230,209,0.5)" }
                  : { color: "var(--l-20)", boxShadow: "inset 0 0 0 1px var(--l-10)" }}
              >
                {submitting
                  ? "THE SERVER IS GRADING…"
                  : picked === null
                    ? "Choose an answer to continue"
                    : idx + 1 >= total ? "Finish — the server grades" : "Next"} <ArrowRight size={15} />
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div key="result" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.cinematic, ease: EASE.rise }} className="flex flex-1 flex-col items-center justify-center py-14 text-center">
            <Ring value={pct} size={140}>
              <span className="serif italic text-[2rem] text-[var(--noor-deep)]">{result.correct}/{result.total}</span>
              <span className="mono mt-1 text-[0.52rem] tracking-[0.2em] text-[var(--l-20)]">UNDERSTOOD</span>
            </Ring>
            <h1 className="serif mt-9 text-[1.9rem] text-[var(--l-100)]">
              {pct >= 75 ? "The lesson is yours now." : "Close — one more reading."}
            </h1>
            <p className="mt-3 max-w-[44ch] text-[0.9rem] leading-[1.75] text-[var(--l-40)]">
              {pct >= 75
                ? "The platform graded the attempt itself and kept the score in your record — the explanations live with the teacher's bank."
                : "The platform kept the honest count. One more reading of the lesson, then try again — the record keeps your best."}
            </p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <button onClick={retry} className="glass glass--veil flex items-center gap-2.5 rounded-full px-6 py-2.5 text-[0.84rem] text-[var(--l-100)]">
                <RotateCcw size={13} /> Try again
              </button>
              <button onClick={() => go("learn")} className="glass glass--veil flex min-h-[44px] items-center rounded-full px-6 text-[0.84rem] text-[var(--l-100)]">Back to courses</button>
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
