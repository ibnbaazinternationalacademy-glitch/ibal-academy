"use client";

import { useEffect, useState } from "react";
import { BookOpenCheck, Trash2 } from "lucide-react";
import { useIBAL } from "@/lib/store";
import { isServerId } from "@/lib/cloud";
import { EmptyState } from "@/components/app/kit";

/* ============================================================
   THE QUIZ BANK — the teacher's own desk for pouring questions.

   One question at a time, on the course's own real lesson. The
   correct answer and the explanation are written straight to the
   bank (RLS checks the teach hand); the students' fetch_quiz
   strips the key before it ever crosses the wire (0011).
   ============================================================ */

type BankRow = { id: string; q: string; options: string[]; correctIdx: number; why: string | null };

export default function QuizBank({ lessons }: { lessons: { id: string; n: number; title: string }[] }) {
  const { toast, pullQuizBank, pourQuizQuestion, removeQuizQuestion } = useIBAL();
  const [lessonId, setLessonId] = useState<string>("");
  const [bank, setBank] = useState<BankRow[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [qText, setQText] = useState("");
  const [opts, setOpts] = useState(["", "", "", ""]);
  const [correct, setCorrect] = useState(0);
  const [why, setWhy] = useState("");

  useEffect(() => {
    if (!lessonId && lessons.length > 0) {
      const first = lessons.find((l) => isServerId(l.id));
      if (first) setLessonId(first.id);
    }
  }, [lessons, lessonId]);

  useEffect(() => {
    if (!isServerId(lessonId)) { setBank(null); return; }
    let alive = true;
    void (async () => {
      const r = await pullQuizBank(lessonId);
      if (alive) setBank(r.ok ? r.questions : []);
    })();
    return () => { alive = false; };
  }, [lessonId, pullQuizBank]);

  if (lessons.length === 0) {
    return (
      <EmptyState
        icon={BookOpenCheck}
        title="Pour the lessons first."
        hint="The bank attaches to a real lesson — publish the course's lessons, then return to pour the questions."
      />
    );
  }

  const serverLessons = lessons.filter((l) => isServerId(l.id));

  const pour = async () => {
    if (!qText.trim()) { toast("The question needs its words", "ok"); return; }
    const clean = opts.map((o) => o.trim());
    if (clean.filter(Boolean).length < 2) { toast("A question carries at least two answers", "ok"); return; }
    if (!clean[correct]) { toast("The marked answer is empty — mark one that holds words", "ok"); return; }
    setBusy(true);
    const kept = clean.map((o, i) => ({ o, i })).filter((x) => x.o);
    const r = await pourQuizQuestion(lessonId, {
      q: qText.trim(),
      options: kept.map((x) => x.o),
      correctIdx: kept.findIndex((x) => x.i === correct) >= 0 ? kept.findIndex((x) => x.i === correct) : 0,
      why: why.trim() || undefined,
    });
    setBusy(false);
    if (!r.ok) {
      toast(`The bank refused it — ${r.error ?? "unknown"}`, "live");
      return;
    }
    toast("The question stands in the bank", "noor");
    setQText(""); setOpts(["", "", "", ""]); setCorrect(0); setWhy("");
    const refreshed = await pullQuizBank(lessonId);
    if (refreshed.ok) setBank(refreshed.questions);
  };

  const remove = async (questionId: string) => {
    const ok = await removeQuizQuestion(questionId);
    if (!ok) { toast("The question could not be removed — the bank refused", "live"); return; }
    setBank((b) => (b ?? []).filter((x) => x.id !== questionId));
    toast("The question left the bank", "ok");
  };

  return (
    <div className="flex flex-col gap-4">
      {/* lesson picker */}
      <div className="flex flex-wrap gap-2">
        {serverLessons.map((l) => (
          <button
            key={l.id}
            onClick={() => setLessonId(l.id)}
            className={`mono rounded-full px-4 py-2 text-[0.56rem] tracking-[0.12em] transition-all duration-300 ${lessonId === l.id ? "text-[var(--s-2)]" : "text-[var(--l-40)] hover:text-[var(--l-80)]"}`}
            style={lessonId === l.id
              ? { background: "var(--l-100)" }
              : { boxShadow: "inset 0 0 0 1px var(--l-10)" }}
          >
            LESSON {l.n}
          </button>
        ))}
      </div>

      {serverLessons.length === 0 && (
        <p className="mono text-[0.56rem] tracking-[0.12em] text-[var(--l-20)]">THE LESSONS ON THIS SHELF ARE NOT SERVER ROWS YET</p>
      )}

      {/* the current bank */}
      {bank !== null && (
        <div className="flex flex-col gap-2.5">
          <p className="mono text-[0.54rem] tracking-[0.14em] text-[var(--l-40)]">
            THE BANK · {bank.length} {bank.length === 1 ? "QUESTION" : "QUESTIONS"} · THE KEY NEVER CROSSES THE WIRE
          </p>
          {bank.map((b) => (
            <div key={b.id} className="glass glass--veil flex items-start justify-between gap-4 rounded-[var(--r-md)] px-5 py-4">
              <div className="min-w-0 flex-1">
                <p className="text-[0.86rem] leading-[1.6] text-[var(--l-80)]">{b.q}</p>
                <p className="mono mt-2 text-[0.54rem] tracking-[0.1em] text-[var(--l-20)]">
                  KEY · {String.fromCharCode(65 + b.correctIdx)} · {b.options[b.correctIdx]?.toUpperCase()}
                </p>
              </div>
              <button
                onClick={() => void remove(b.id)}
                aria-label="Remove this question"
                className="mt-1 shrink-0 text-[var(--l-20)] transition-colors hover:text-[var(--warn)]"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          {bank.length === 0 && (
            <p className="text-[0.82rem] leading-[1.7] text-[var(--l-40)]">The bank is empty — pour the first question below.</p>
          )}
        </div>
      )}

      {/* the composer */}
      <div className="flex flex-col gap-3 rounded-[var(--r-md)] p-5" style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.14)" }}>
        <input
          value={qText}
          onChange={(e) => setQText(e.target.value)}
          placeholder="The question itself — one clear asking"
          className="rounded-[var(--r-sm)] bg-[rgba(255,255,255,0.04)] px-4 py-3 text-[0.9rem] text-[var(--l-100)] outline-none"
          style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}
        />
        <div className="flex flex-col gap-2">
          {opts.map((o, i) => (
            <div key={i} className="flex items-center gap-3">
              <button
                onClick={() => setCorrect(i)}
                aria-label={`Mark answer ${String.fromCharCode(65 + i)} correct`}
                aria-pressed={correct === i}
                className={`mono flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[0.6rem] transition-all duration-300 ${correct === i ? "text-[var(--s-2)]" : "text-[var(--l-20)]"}`}
                style={correct === i ? { background: "var(--noor)" } : { boxShadow: "inset 0 0 0 1px var(--l-10)" }}
              >
                {String.fromCharCode(65 + i)}
              </button>
              <input
                value={o}
                onChange={(e) => setOpts((os) => os.map((x, xi) => (xi === i ? e.target.value : x)))}
                placeholder={`Answer ${String.fromCharCode(65 + i)}${correct === i ? " — the marked truth" : ""}`}
                className="w-full rounded-[var(--r-sm)] bg-[rgba(255,255,255,0.04)] px-4 py-2.5 text-[0.86rem] text-[var(--l-100)] outline-none"
                style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}
              />
            </div>
          ))}
        </div>
        <input
          value={why}
          onChange={(e) => setWhy(e.target.value)}
          placeholder="Why this is the truth — kept with the bank (optional)"
          className="rounded-[var(--r-sm)] bg-[rgba(255,255,255,0.04)] px-4 py-2.5 text-[0.84rem] text-[var(--l-80)] outline-none"
          style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}
        />
        <button
          onClick={() => void pour()}
          disabled={busy || !isServerId(lessonId)}
          className="min-h-[48px] w-full rounded-full text-[0.84rem] font-medium text-black disabled:opacity-60"
          style={{ background: "var(--l-100)" }}
        >
          {busy ? "POURING…" : "POUR THIS QUESTION"}
        </button>
      </div>
    </div>
  );
}
