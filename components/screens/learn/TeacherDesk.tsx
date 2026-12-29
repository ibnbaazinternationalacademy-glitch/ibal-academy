"use client";

/* ============================================================
   THE TEACHER'S DESK — where courses begin.
   The desk sits inside Learn for the hands allowed to teach:
   open a course (title, category, level, minutes, about) →
   the shelf carries it → the desk lists my courses with their
   roster doors. Creation rides createCourseFull (the server's
   own course row + slug + the teacher's name); the roster door
   reads the real seats (pullCourseRoster). A teacher without
   a course sees an honest desk, not a demo.
   ============================================================ */

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { BookOpen, Users } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { pullCourseRoster, type RosterRow } from "@/lib/cloud";
import { CATEGORIES } from "@/lib/data";
import { EmptyState, Meter, SectionTitle, Sheet } from "@/components/app/kit";

const LEVELS = ["Beginner", "Intermediate", "Advanced"];

export default function TeacherDesk() {
  const { user, courses, createCourseFull, refreshAcademy, toast, go } = useIBAL();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0] ?? "Tafsīr");
  const [level, setLevel] = useState(LEVELS[0]);
  const [lessonMinutes, setLessonMinutes] = useState("15");
  const [about, setAbout] = useState("");

  const mine = courses.filter((c) => c.mine || c.teacherId === user?.id);

  const create = async () => {
    if (!title.trim()) { toast("Give the course its name first", "ok"); return; }
    setBusy(true);
    const ok = await createCourseFull({
      title: title.trim(),
      category,
      level,
      lessonMinutes: Math.max(1, Math.min(180, parseInt(lessonMinutes || "15", 10))),
      about: about.trim(),
    });
    setBusy(false);
    if (!ok) {
      toast("The shelf refused the course — try again", "live");
      return;
    }
    setOpen(false);
    setTitle(""); setAbout(""); setLessonMinutes("15");
    toast("The course stands on the shelf — open it to add its lessons", "noor");
    await refreshAcademy();
  };

  return (
    <section>
      <SectionTitle
        kicker="YOUR TEACHING"
        title="The teacher's desk"
        action={mine.length ? "OPEN A COURSE" : "BEGIN"}
        onAction={() => setOpen(true)}
      />
      {mine.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No course carries your name yet."
          hint="Open the first one — a title, a category, the minutes a lesson asks. The lessons, the quiz bank and the roster follow on the course's own page."
          action="Open a course"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="flex flex-col gap-2.5">
          {mine.map((c) => (
            <motion.button
              key={c.id}
              whileHover={{ y: -2 }}
              transition={{ duration: DUR.swift, ease: EASE.glide }}
              onClick={() => go(`learn/course/${c.id}`)}
              className="glass glass--veil grain flex min-h-[64px] items-center justify-between rounded-[var(--r-md)] p-5 text-left transition-colors hover:bg-[rgba(255,255,255,0.04)]"
            >
              <div className="min-w-0">
                <p className="serif truncate text-[1.05rem] text-[var(--l-100)]">{c.title}</p>
                <p className="mono mt-1 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">
                  {(c.category ?? "COURSE").toUpperCase()} · {c.lessonsCount} LESSONS · {(c.level ?? "ALL LEVELS").toUpperCase()}
                </p>
              </div>
              <RosterSeat courseId={c.id} />
            </motion.button>
          ))}
        </div>
      )}

      <Sheet open={open} onClose={() => setOpen(false)} title="Open a course">
        <div className="flex flex-col gap-5">
          <label className="flex flex-col gap-2">
            <span className="kicker !text-[0.54rem]">THE COURSE'S NAME</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Welcome to IBAL — how the house works"
              className="min-h-[48px] rounded-[var(--r-sm)] border border-[var(--l-06)] bg-[var(--s-2)] px-4 text-[0.95rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-2">
              <span className="kicker !text-[0.54rem]">THE ROOM (CATEGORY)</span>
              <select value={category} onChange={(e) => setCategory(e.target.value)}
                className="min-h-[48px] rounded-[var(--r-sm)] border border-[var(--l-06)] bg-[var(--s-2)] px-3 text-[0.9rem] text-[var(--l-100)] outline-none">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-2">
              <span className="kicker !text-[0.54rem]">THE LEVEL</span>
              <select value={level} onChange={(e) => setLevel(e.target.value)}
                className="min-h-[48px] rounded-[var(--r-sm)] border border-[var(--l-06)] bg-[var(--s-2)] px-3 text-[0.9rem] text-[var(--l-100)] outline-none">
                {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </label>
          </div>
          <label className="flex flex-col gap-2">
            <span className="kicker !text-[0.54rem]">MINUTES A LESSON ASKS</span>
            <input
              value={lessonMinutes}
              onChange={(e) => setLessonMinutes(e.target.value.replace(/[^0-9]/g, ""))}
              inputMode="numeric"
              className="mono min-h-[48px] w-32 rounded-[var(--r-sm)] border border-[var(--l-06)] bg-[var(--s-2)] px-4 text-[0.9rem] text-[var(--l-100)] outline-none"
            />
          </label>
          <label className="flex flex-col gap-2">
            <span className="kicker !text-[0.54rem]">ABOUT (WHAT A STUDENT WILL MEET)</span>
            <textarea
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              rows={4}
              placeholder="The path, the promise, and what a learner leaves with…"
              className="rounded-[var(--r-sm)] border border-[var(--l-06)] bg-[var(--s-2)] px-4 py-3 text-[0.9rem] leading-[1.7] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
            />
          </label>
          <button
            onClick={() => void create()}
            disabled={busy || !title.trim()}
            className="mono min-h-[48px] rounded-full text-[0.62rem] tracking-[0.16em] text-black uppercase transition-all disabled:opacity-40"
            style={{ background: "var(--l-100)" }}
          >
            {busy ? "OPENING…" : "OPEN THE COURSE"}
          </button>
        </div>
      </Sheet>
    </section>
  );
}

/* the roster door — the real seats a course holds */
function RosterSeat({ courseId }: { courseId: string }) {
  const [rows, setRows] = useState<RosterRow[] | null>(null);
  const [open, setOpen] = useState(false);

  const pull = useCallback(async () => {
    const r = await pullCourseRoster(courseId);
    if (r.ok) setRows(r.rows);
  }, [courseId]);

  useEffect(() => {
    if (open) void pull();
  }, [open, pull]);

  return (
    <>
      <button
        onClick={(e) => { e.stopPropagation(); setOpen(true); }}
        aria-label="The roster"
        className="mono flex min-h-[40px] shrink-0 items-center gap-2 rounded-full border border-[var(--l-10)] px-3.5 text-[0.54rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
      >
        <Users size={12} /> ROSTER
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="The roster">
        {rows === null ? (
          <p className="kicker !text-[0.54rem]">GATHERING THE SEATS…</p>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No seat is taken yet."
            hint="Every hand that enrols takes a seat here — name, minutes kept, and the completions they earned."
          />
        ) : (
          <div className="flex flex-col gap-3">
            {rows.map((r) => (
              <div key={r.userId} className="glass glass--veil rounded-[var(--r-sm)] p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[0.9rem] text-[var(--l-100)]">{r.name || r.handle}</span>
                  <span className="mono text-[0.56rem] tracking-[0.12em] text-[var(--l-40)]">LESSON {r.currentN} · {r.pct}%</span>
                </div>
                <div className="mt-2.5">
                  <Meter value={r.pct} label="" tone="ok" />
                </div>
              </div>
            ))}
          </div>
        )}
      </Sheet>
    </>
  );
}
