"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, CheckCircle2, EyeOff, Send } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";

/* ============================================================
   LIVE Q&A — every question waits its turn, in the light.
   Questions surface by how many in the room need them, not by
   who shouts first. Ask aloud or ask quietly (anonymous).
   The teacher's answers settle beneath the question they answer.
   ------------------------------------------------------------
   BORN IN /design (Live Laboratory) · PROMOTED TO PRODUCTION
   ============================================================ */

export type QAItem = {
  id: string;
  who: string;          // display name, or "A quiet hand" when anonymous
  self?: boolean;
  text: string;
  votes: number;
  mine?: boolean;       // I upvoted
  answered?: { by: string; text: string } | null;
  time: string;
};

/* THE LAB'S SPECIMEN QUEUE — four questions that demonstrate the
   component's rhythm in the design gallery. The product never
   mounts this seed: a real room's queue is born empty and carries
   only the words real hands raised (LiveClassroom's RoomQA). */
export const QA_SEED: QAItem[] = [
  { id: "q1", who: "Sara O.", text: "Could you show form VI with a doubled middle radical again? The ض barely changed.", votes: 12, answered: null, time: "8 MIN AGO" },
  { id: "q2", who: "Zayd M.", text: "Is there a difference in meaning between تَفَاعَلَ and تَفَاعُل as nouns?", votes: 7, answered: null, time: "5 MIN AGO" },
  { id: "q3", who: "A quiet hand", text: "I still mix up Form V and II when reciting fast — any gentle drill?", votes: 9, answered: null, time: "3 MIN AGO" },
  { id: "q4", who: "Lina T.", text: "Will the scales deck include the weak-root exceptions?", votes: 4, answered: { by: "Maryam K.", text: "Yes — week six is entirely weak roots. The deck ships Sunday evening." }, time: "12 MIN AGO" },
];

export default function LiveQA({
  questions: seed,
  elapsedLabel,
  compact = false,
  userName,
  isTeacher = false,
  onToast,
}: {
  questions?: QAItem[];
  elapsedLabel?: string; // e.g. "14:02" — stamped onto new questions
  compact?: boolean;
  /* store-free mode: the Lab renders without the app provider */
  userName?: string;
  isTeacher?: boolean;
  onToast?: (text: string, tone?: "ok" | "noor" | "live") => void;
}) {
  const name = userName ?? "You";
  const say = (t: string, tone: "ok" | "noor" | "live" = "ok") => onToast?.(t, tone);
  const [items, setItems] = useState<QAItem[]>(seed ?? QA_SEED);
  const [draft, setDraft] = useState("");
  const [anon, setAnon] = useState(false);
  const [focus, setFocus] = useState(false);
  /* the host's answer is written, never canned — the record keeps
     the words that were really said */
  const [answering, setAnswering] = useState<string | null>(null);
  const [answerDraft, setAnswerDraft] = useState("");

  const open = useMemo(
    () => items.filter((q) => !q.answered).sort((a, b) => (b.votes + (b.mine ? 1 : 0)) - (a.votes + (a.mine ? 1 : 0))),
    [items]
  );
  const settled = useMemo(() => items.filter((q) => q.answered), [items]);

  const upvote = (id: string) => {
    setItems((qs) => qs.map((q) => (q.id === id ? { ...q, mine: !q.mine, votes: q.votes + (q.mine ? -1 : 1) } : q)));
  };

  const submit = () => {
    const t = draft.trim();
    if (!t) return;
    setItems((qs) => [
      ...qs,
      { id: `q-me-${Date.now()}`, who: anon ? "A quiet hand" : name, self: true, text: t, votes: 1, mine: true, answered: null, time: "NOW" },
    ]);
    setDraft("");
    setAnon(false);
    say("Your question joined the queue", "noor");
  };

  const settle = (id: string) => {
    const text = answerDraft.trim() || "Settled in the room — no written record kept.";
    setItems((qs) => qs.map((q) => (q.id === id ? { ...q, answered: { by: name, text } } : q)));
    setAnswering(null);
    setAnswerDraft("");
    say(answerDraft.trim() ? "Your answer settled it" : "Settled — no written record was kept");
  };

  return (
    <div className="flex min-h-0 flex-col">
      {/* composer */}
      <div
        className="rounded-[var(--r-md)] px-4 pt-3.5 pb-3 transition-all duration-300"
        style={{ boxShadow: focus ? "inset 0 0 0 1px rgba(239,230,209,0.35), 0 0 26px -10px rgba(239,230,209,0.25)" : "inset 0 0 0 1px var(--l-06)" }}
      >
        <div className="flex items-center gap-2.5">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onFocus={() => setFocus(true)}
            onBlur={() => setFocus(false)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) submit(); }}
            placeholder="Ask the room…"
            aria-label="Ask a question"
            className="min-w-0 flex-1 bg-transparent text-[0.92rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
            data-autofocus={compact ? undefined : false}
          />
          <button
            onClick={submit}
            disabled={!draft.trim()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all disabled:opacity-30"
            style={{ background: draft.trim() ? "var(--noor)" : "transparent" }}
            aria-label="Send question"
          >
            <Send size={14} color={draft.trim() ? "var(--s-2)" : "var(--l-20)"} />
          </button>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <button
            onClick={() => setAnon((a) => !a)}
            aria-pressed={anon}
            className="mono flex min-h-[32px] items-center gap-2 text-[0.56rem] tracking-[0.16em] transition-colors"
            style={{ color: anon ? "var(--noor)" : "var(--l-40)" }}
          >
            <EyeOff size={12} color={anon ? "var(--noor)" : "var(--l-40)"} />
            {anon ? "ASKING QUIETLY — NO NAME" : "ASK QUIETLY (ANONYMOUS)"}
          </button>
          {elapsedLabel && <span className="mono text-[0.52rem] tracking-[0.14em] text-[var(--l-20)]">STAMPED {elapsedLabel}</span>}
        </div>
      </div>

      {/* queue */}
      <div className="mt-4 flex flex-col gap-2.5">
        <span className="kicker !text-[0.56rem]">THE QUEUE · BY NEED, NOT NOISE</span>
        <AnimatePresence initial={false}>
          {open.map((q) => {
            const votes = q.votes + (q.mine ? 1 : 0);
            return (
              <motion.div
                key={q.id}
                layout
                initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.2 } }}
                transition={{ duration: DUR.glide, ease: EASE.rise }}
                className="flex items-start gap-3 rounded-[var(--r-md)] px-4 py-3.5"
                style={{ boxShadow: "inset 0 0 0 1px var(--l-06)", background: q.self ? "rgba(239,230,209,0.04)" : undefined }}
              >
                <button
                  onClick={() => upvote(q.id)}
                  aria-label={q.mine ? "Remove your vote" : "I need this answered too"}
                  aria-pressed={!!q.mine}
                  className="flex w-10 shrink-0 flex-col items-center gap-0.5 rounded-[var(--r-sm)] py-1.5 transition-all active:scale-90"
                  style={{ background: q.mine ? "rgba(239,230,209,0.10)" : "rgba(255,255,255,0.03)", boxShadow: q.mine ? "inset 0 0 0 1px rgba(239,230,209,0.3)" : "inset 0 0 0 1px rgba(255,255,255,0.05)" }}
                >
                  <motion.span animate={q.mine ? { y: [-3, 0] } : { y: 0 }} transition={{ duration: 0.3, ease: EASE.rise }}>
                    <ArrowUp size={13} color={q.mine ? "var(--noor)" : "var(--l-40)"} />
                  </motion.span>
                  <span className="mono text-[0.6rem]" style={{ color: q.mine ? "var(--noor)" : "var(--l-40)" }}>{votes}</span>
                </button>
                <div className="min-w-0 flex-1">
                  <p className="mono flex flex-wrap items-center gap-2 text-[0.52rem] tracking-[0.14em] text-[var(--l-20)]">
                    <span className={q.self ? "!text-[var(--noor-deep)]" : ""}>{q.who.toUpperCase()}</span>
                    <span>· {q.time}</span>
                    {q.self && <span className="rounded-full px-2 py-0.5" style={{ background: "rgba(239,230,209,0.10)", color: "var(--noor)" }}>YOURS</span>}
                  </p>
                  <p className="mt-1.5 text-[0.86rem] leading-[1.65] text-[var(--l-80)]">{q.text}</p>
                  {isTeacher && !q.answered && (
                    answering === q.id ? (
                      <div className="mt-2.5 flex flex-col gap-2 rounded-[var(--r-sm)] p-3" style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.22)" }}>
                        <input
                          autoFocus
                          value={answerDraft}
                          onChange={(e) => setAnswerDraft(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) settle(q.id); }}
                          placeholder="Write the answer the room will keep…"
                          aria-label={`Your answer to ${q.who}'s question`}
                          className="w-full bg-transparent text-[0.86rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button onClick={() => { setAnswering(null); setAnswerDraft(""); }} className="mono min-h-[32px] rounded-full px-3 text-[0.52rem] tracking-[0.14em] text-[var(--l-40)] hover:text-[var(--l-80)]">
                            KEEP IT OPEN
                          </button>
                          <button onClick={() => settle(q.id)} className="mono flex min-h-[32px] items-center gap-1.5 rounded-full px-3.5 text-[0.54rem] tracking-[0.14em] text-[var(--ok)]" style={{ boxShadow: "inset 0 0 0 1px rgba(157,184,162,0.35)" }}>
                            <CheckCircle2 size={12} /> SETTLE IT
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setAnswering(q.id)}
                        className="mono mt-2.5 flex min-h-[30px] items-center gap-1.5 text-[0.54rem] tracking-[0.16em] text-[var(--ok)] transition-opacity hover:opacity-80"
                      >
                        <CheckCircle2 size={12} /> ANSWER &amp; SETTLE
                      </button>
                    )
                  )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {open.length === 0 && (
          <p className="py-6 text-center text-[0.84rem] text-[var(--l-40)]">The queue is clear — the floor is yours.</p>
        )}
      </div>

      {/* answered — settled light */}
      {settled.length > 0 && (
        <div className="mt-5 flex flex-col gap-2.5">
          <span className="kicker !text-[0.56rem]">SETTLED</span>
          {settled.map((q) => (
            <div key={q.id} className="rounded-[var(--r-md)] px-4 py-3.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-03)", opacity: 0.75 }}>
              <p className="text-[0.82rem] leading-[1.6] text-[var(--l-40)] line-through decoration-[rgba(255,255,255,0.15)]">{q.text}</p>
              <p className="mt-2 text-[0.8rem] leading-[1.6] text-[var(--l-60)]">
                <span className="mono text-[0.52rem] tracking-[0.14em] text-[var(--noor-deep)]">{q.answered!.by.toUpperCase()} · </span>
                {q.answered!.text}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
