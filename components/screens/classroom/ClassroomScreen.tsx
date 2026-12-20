"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { BarChart3, CalendarDays, ClipboardList, FileText, Megaphone, Plus, Users } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { ASSIGNMENTS, STUDENT_TASKS, TEACHER_COURSES } from "@/lib/data";
import { Sheet } from "@/components/app/kit";
import { LightBar, SectionTitle, StatNum, Tabs } from "@/components/app/kit";

/* ============================================================
   CLASSROOM — the school inside IBAL.
   Teacher: courses, students, assignments, analytics, voice.
   Student: classes, tasks, grades — light, not red ink.
   ============================================================ */

export default function ClassroomScreen() {
  const { user, toast } = useIBAL();
  const isTeacher = user?.role === "teacher";
  const [view, setView] = useState(isTeacher ? "Teacher" : "Student");

  return (
    <div className="flex flex-col gap-10 pt-2">
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div>
          <span className="kicker">THE SCHOOL WITHIN</span>
          <h1 className="serif mt-2 text-[length:var(--t-h2)] text-[var(--l-100)]">Classroom</h1>
        </div>
        <Tabs id="classroom-view" items={["Teacher", "Student"]} value={view} onChange={setView} />
      </div>

      {view === "Teacher" ? <TeacherView /> : <StudentView toast={toast} />}
    </div>
  );
}

/* ---- teacher --------------------------------------------------- */

function TeacherView() {
  const { toast } = useIBAL();
  const [announceOpen, setAnnounceOpen] = useState(false);
  const [draft, setDraft] = useState("");

  return (
    <div className="flex flex-col gap-11">
      {/* today */}
      <section className="glass glass--prism grain relative overflow-hidden rounded-[var(--r-lg)] p-6.5">
        <div aria-hidden className="absolute inset-x-0 top-0 h-32" style={{ background: "radial-gradient(60% 100% at 50% 0%, rgba(239,230,209,0.08), transparent 75%)" }} />
        <div className="relative">
          <span className="kicker">TODAY · THURSDAY</span>
          <div className="mt-4 flex flex-col gap-3">
            {[
              { t: "09:00", label: "Arabic Morphology — live halaqah", meta: "86 INVITED · ROOM OPEN" },
              { t: "14:30", label: "Office hours", meta: "TWO QUESTIONS WAITING" },
            ].map((row) => (
              <div key={row.t} className="flex items-center gap-4.5 rounded-[var(--r-md)] px-4.5 py-3.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
                <span className="mono w-12 shrink-0 text-[0.66rem] text-[var(--noor-deep)]">{row.t}</span>
                <span className="flex-1 text-[0.9rem] text-[var(--l-100)]">{row.label}</span>
                <span className="mono shrink-0 text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">{row.meta}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* analytics */}
      <section>
        <SectionTitle kicker="THE ROOM IN NUMBERS" title="Analytics" />
        <div className="glass grain rounded-[var(--r-lg)] p-6.5">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="flex items-center">
              <StatNum n="78%" l="COMPLETION" border={false} />
              <StatNum n="91%" l="ATTENDANCE" />
              <StatNum n="12" l="DAY STREAK AVG" />
            </div>
            <div className="flex h-24 items-end gap-1.5">
              {[42, 55, 48, 63, 58, 72, 66, 78, 71, 84, 79, 91].map((h, i) => (
                <motion.span
                  key={i}
                  initial={{ height: 0 }}
                  animate={{ height: `${h}%` }}
                  transition={{ delay: i * 0.04, duration: 0.8, ease: EASE.rise }}
                  className="w-2.5 rounded-full"
                  style={{ background: i === 11 ? "linear-gradient(180deg, rgba(239,230,209,0.9), rgba(239,230,209,0.3))" : "rgba(255,255,255,0.14)", boxShadow: i === 11 ? "0 0 12px rgba(239,230,209,0.4)" : "none" }}
                />
              ))}
            </div>
          </div>
          <p className="mono mt-5 text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">ATTENDANCE · TWELVE WEEKS · THE TREND IS YOURS</p>
        </div>
      </section>

      {/* courses */}
      <section>
        <SectionTitle kicker="WHAT YOU TEACH" title="Courses" />
        <div className="flex flex-col gap-3.5">
          {TEACHER_COURSES.map((c) => (
            <div key={c.id} className="glass glass--veil rounded-[var(--r-md)] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[0.94rem] font-medium text-[var(--l-100)]">{c.title}</p>
                <span className="mono text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">{c.students} STUDENTS · {c.progress}% MEAN PROGRESS</span>
              </div>
              <div className="mt-3.5"><LightBar value={c.progress} /></div>
              <p className="mono mt-3 text-[0.58rem] tracking-[0.14em] text-[var(--noor-deep)]">{c.next.toUpperCase()}</p>
            </div>
          ))}
          <button className="flex items-center justify-center gap-3 rounded-[var(--r-md)] border border-dashed border-[var(--l-10)] py-4 text-[0.86rem] text-[var(--l-40)] transition-colors hover:border-[rgba(239,230,209,0.3)] hover:text-[var(--noor)]">
            <Plus size={14} /> Compose a new course
          </button>
        </div>
      </section>

      {/* assignments */}
      <section>
        <SectionTitle kicker="WORK GIVEN & RETURNED" title="Assignments" />
        <div className="flex flex-col gap-3.5">
          {ASSIGNMENTS.map((a) => (
            <div key={a.id} className="glass glass--veil rounded-[var(--r-md)] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[0.92rem] font-medium text-[var(--l-100)]">{a.title}</p>
                <span className="mono rounded-full border border-[var(--l-10)] px-3.5 py-1.5 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">DUE {a.due.toUpperCase()}</span>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-2">
                <span className="mono text-[0.6rem] tracking-[0.14em] text-[var(--l-40)]">{a.submitted} / {a.of} SUBMITTED</span>
                <span className="mono text-[0.6rem] tracking-[0.14em] text-[var(--l-40)]">{a.graded} GRADED</span>
                <button onClick={() => toast("Rubric opened — grading stays with you", "ok")} className="mono text-[0.6rem] tracking-[0.14em] text-[var(--noor)]">OPEN SUBMISSIONS →</button>
              </div>
              <div className="mt-3.5"><LightBar value={Math.round((a.submitted / a.of) * 100)} /></div>
            </div>
          ))}
        </div>
      </section>

      {/* announcements */}
      <section>
        <SectionTitle kicker="SPEAK TO EVERY COHORT AT ONCE" title="Announcements" />
        <button onClick={() => setAnnounceOpen(true)} className="glass glass--veil flex w-full items-center gap-4 rounded-full px-6 py-4 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)]">
          <Megaphone size={15} color="var(--noor)" />
          <span className="flex-1 text-[0.88rem] text-[var(--l-40)]">Write an announcement — Noor will carry it to each class</span>
          <span className="mono text-[0.58rem] tracking-[0.16em] text-[var(--noor)]">COMPOSE</span>
        </button>
      </section>

      <Sheet open={announceOpen} onClose={() => setAnnounceOpen(false)} title="Announcement">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={5}
          placeholder="Tonight's halaqah moves to 20:30 — the room holds everyone's seat…"
          className="w-full resize-none rounded-[var(--r-sm)] border border-[var(--l-06)] bg-[var(--s-2)] px-4.5 py-3.5 text-[0.9rem] leading-[1.7] text-[var(--l-100)] outline-none transition-colors placeholder:text-[var(--l-20)] focus:border-[rgba(239,230,209,0.3)]"
          style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06)" }}
        />
        <div className="mt-4 flex flex-wrap gap-2.5">
          {["ALL COURSES", "MORPHOLOGY — COHORT 7", "WEEKEND FOUNDATIONS"].map((a) => (
            <span key={a} className="mono rounded-full border border-[var(--l-10)] px-3.5 py-1.5 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">{a}</span>
          ))}
        </div>
        <button
          onClick={() => { setDraft(""); setAnnounceOpen(false); toast("Announcement sent to three cohorts", "noor"); }}
          className="mt-6 w-full rounded-full py-3.5 text-[0.88rem] font-medium text-black"
          style={{ background: "var(--l-100)", boxShadow: "0 0 30px -8px rgba(239,230,209,0.55)" }}
        >
          Send quietly
        </button>
      </Sheet>
    </div>
  );
}

/* ---- student ---------------------------------------------------- */

function StudentView({ toast }: { toast: (t: string, tone?: "ok" | "noor" | "live") => void }) {
  const [tasks, setTasks] = useState(STUDENT_TASKS);

  const toggleTask = (id: string) => {
    setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
    const task = tasks.find((t) => t.id === id);
    if (task && !task.done) toast(`"${task.label}" kept for tonight`, "ok");
  };

  return (
    <div className="flex flex-col gap-11">
      {/* classes today */}
      <section>
        <SectionTitle kicker="WHERE YOU SIT TODAY" title="Classes" />
        <div className="flex flex-col gap-3">
          {[
            { t: "09:00", label: "Arabic Morphology — live halaqah", meta: "MARYAM KHALIL · ROOM OPEN" },
            { t: "19:00", label: "Tafsīr of al-Mulk — lesson 13 releases", meta: "SELF-PACED · 44 MIN" },
          ].map((row) => (
            <div key={row.t} className="glass glass--veil flex items-center gap-4.5 rounded-[var(--r-md)] px-5 py-4">
              <CalendarDays size={15} color="var(--noor)" />
              <span className="mono w-12 shrink-0 text-[0.66rem] text-[var(--noor-deep)]">{row.t}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.9rem] text-[var(--l-100)]">{row.label}</p>
                <p className="mono mt-1 text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">{row.meta}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* tasks */}
      <section>
        <SectionTitle kicker="WHAT ASKS FOR YOU" title="Tasks" />
        <div className="flex flex-col gap-3">
          {tasks.map((t) => (
            <button
              key={t.id}
              onClick={() => toggleTask(t.id)}
              className="glass glass--veil flex items-center gap-4.5 rounded-[var(--r-md)] px-5 py-4 text-left transition-colors hover:bg-[rgba(255,255,255,0.045)]"
            >
              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-all duration-300 ${t.done ? "glow-warm" : ""}`} style={{ boxShadow: "inset 0 0 0 1px var(--l-20)" }}>
                {t.done && <span className="h-2.5 w-2.5 rounded-full" style={{ background: "var(--noor)", boxShadow: "0 0 10px rgba(239,230,209,0.8)" }} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className={`truncate text-[0.9rem] ${t.done ? "text-[var(--l-40)] line-through decoration-[rgba(255,255,255,0.2)]" : "text-[var(--l-100)]"}`}>{t.label}</p>
                <p className="mono mt-1 text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">{t.meta.toUpperCase()}</p>
              </div>
              <span className="mono shrink-0 rounded-full border px-3.5 py-1.5 text-[0.56rem] tracking-[0.14em]" style={{ borderColor: t.due === "Today" ? "rgba(226,138,118,0.4)" : "var(--l-10)", color: t.due === "Today" ? "var(--live)" : "var(--l-40)" }}>
                {t.due.toUpperCase()}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* grades */}
      <section>
        <SectionTitle kicker="HELD WITHOUT RED INK" title="Grades" />
        <div className="glass grain rounded-[var(--r-lg)] p-6">
          {[
            { label: "Morphology — Assignment 1", grade: "Excellent", pct: 94 },
            { label: "Tajwīd — Unit 3 assessment", grade: "Excellent", pct: 91 },
            { label: "Tafsīr — reflection essay", grade: "Good", pct: 82 },
          ].map((g) => (
            <div key={g.label} className="flex items-center gap-5 border-b border-[var(--l-06)] py-4 last:border-0">
              <FileText size={14} color="var(--l-40)" className="shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.88rem] text-[var(--l-100)]">{g.label}</p>
                <p className="mono mt-1 text-[0.56rem] tracking-[0.14em]" style={{ color: g.pct >= 90 ? "var(--noor-deep)" : "var(--l-40)" }}>{g.grade.toUpperCase()}</p>
              </div>
              <span className="serif italic shrink-0 text-[1.25rem] text-[var(--noor-deep)]">{g.pct}</span>
            </div>
          ))}
        </div>
      </section>

      {/* progress */}
      <section>
        <SectionTitle kicker="THE WHOLE CLIMB" title="Progress" />
        <div className="glass glass--veil rounded-[var(--r-lg)] p-6">
          {[
            { label: "The Night Sūrah: Light in al-Mulk", pct: 64 },
            { label: "Arabic Morphology", pct: 22 },
          ].map((c) => (
            <div key={c.label} className="py-3 first:pt-0 last:pb-0">
              <div className="mb-2.5 flex items-baseline justify-between">
                <span className="text-[0.86rem] text-[var(--l-80)]">{c.label}</span>
                <span className="serif italic text-[1.05rem] text-[var(--noor-deep)]">{c.pct}%</span>
              </div>
              <LightBar value={c.pct} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
