"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { BarChart3, CalendarDays, ClipboardList, FileText, Megaphone, Plus, Users } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { can } from "@/lib/roles";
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
  const isTeacher = can(user?.role, "teach");
  const [view, setView] = useState(isTeacher ? "Teacher" : "Student");

  /* the school knows its roles: students are not handed the
     teacher's desk, and the view toggle only appears to those
     who may hold both */
  return (
    <div className="flex flex-col gap-10 pt-2">
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div>
          <span className="kicker">THE SCHOOL WITHIN</span>
          <h1 className="serif mt-2 text-[length:var(--t-h2)] text-[var(--l-100)]">Classroom</h1>
        </div>
        {isTeacher && (
          <Tabs id="classroom-view" items={["Teacher", "Student"]} value={view} onChange={setView} />
        )}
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
  const [audiences, setAudiences] = useState<string[]>(["ALL COURSES"]);
  const [sent, setSent] = useState<{ id: string; text: string; to: string[] }[]>([]);
  const [composeOpen, setComposeOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [courses, setCourses] = useState(TEACHER_COURSES);

  /* the grading desk — one assignment at a time, one student at a time */
  const [gradingFor, setGradingFor] = useState<string | null>(null);
  const [gradedIds, setGradedIds] = useState<Record<string, { pct: number; note: string }>>({});
  const [gradingStudent, setGradingStudent] = useState<string | null>(null);
  const [gradePct, setGradePct] = useState(90);
  const [gradeNote, setGradeNote] = useState("");
  const extraGraded = gradingFor ? Object.keys(gradedIds).filter((k) => k.startsWith(gradingFor)).length : 0;

  const SUBMISSIONS = [
    { id: "s1", who: "Sara O.", at: "YESTERDAY · 22:14", words: 812, states: "SUBMITTED" },
    { id: "s2", who: "Zayd M.", at: "TODAY · 07:41", words: 934, states: "SUBMITTED" },
    { id: "s3", who: "Lina T.", at: "TWO DAYS AGO · 18:03", words: 769, states: "SUBMITTED" },
    { id: "s4", who: "Omar D.", at: "TODAY · 09:12", words: 1041, states: "SUBMITTED" },
    { id: "s5", who: "Yusuf A.", at: "—", words: 0, states: "NOT YET" },
  ];

  const openGrade = (sid: string) => {
    setGradingStudent(sid);
    setGradePct(90);
    setGradeNote("");
  };

  const saveGrade = () => {
    if (!gradingStudent || !gradingFor) return;
    setGradedIds((g) => ({ ...g, [`${gradingFor}:${gradingStudent}`]: { pct: gradePct, note: gradeNote.trim() } }));
    toast(`Graded — the light, not the red ink`, "noor");
    setGradingStudent(null);
  };

  const grading = ASSIGNMENTS.find((a) => a.id === gradingFor) ?? null;

  const AUDIENCES = ["ALL COURSES", "MORPHOLOGY — COHORT 7", "WEEKEND FOUNDATIONS"];

  const send = () => {
    if (!draft.trim()) return;
    setSent((s) => [{ id: `a-${Date.now()}`, text: draft.trim(), to: audiences }, ...s]);
    setDraft("");
    setAnnounceOpen(false);
    toast(`Announcement sent to ${audiences.length === 1 ? audiences[0].toLowerCase() : `${audiences.length} audiences`}`, "noor");
  };

  const createCourse = () => {
    if (!newTitle.trim()) return;
    setCourses((c) => [
      ...c,
      { id: `new-${Date.now()}`, title: newTitle.trim(), students: 0, progress: 0, next: "First lesson awaits its first draft" },
    ]);
    setNewTitle("");
    setComposeOpen(false);
    toast("A new course vessel — the first lesson is yours to pour", "noor");
  };

  return (
    <div className="flex flex-col gap-11">
      {/* today */}
      <section className="glass glass--prism grain relative overflow-hidden rounded-[var(--r-lg)] p-6.5">
        <div aria-hidden className="absolute inset-x-0 top-0 h-32" style={{ background: "radial-gradient(60% 100% at 50% 0%, rgba(239,230,209,0.08), transparent 75%)" }} />
        <div className="relative">
          <span className="kicker">{`TODAY · ${new Date().toLocaleDateString("en", { weekday: "long" }).toUpperCase()}`}</span>
          <div className="mt-4 flex flex-col gap-3">
            {[
              { t: "09:00", label: "Arabic Morphology — live halaqah", meta: "86 INVITED · ROOM OPEN" },
              { t: "14:30", label: "Office hours", meta: "TWO QUESTIONS WAITING" },
            ].map((row) => (
              <div key={row.t} className="flex items-center gap-4.5 rounded-[var(--r-md)] px-4.5 py-3.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
                <span className="mono w-12 shrink-0 text-[0.66rem] text-[var(--noor-deep)]">{row.t}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[0.9rem] leading-[1.45] text-[var(--l-100)]">{row.label}</p>
                  <p className="mono mt-1 text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">{row.meta}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* on a desk: teaching holds the centre, numbers keep the rail */}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-12">
      <div className="flex min-w-0 flex-col gap-11">

      {/* courses + assignments + announcements live here */}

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
          <button
            onClick={() => setComposeOpen(true)}
            className="flex min-h-[56px] items-center justify-center gap-3 rounded-[var(--r-md)] border border-dashed border-[var(--l-10)] text-[0.86rem] text-[var(--l-40)] transition-colors hover:border-[rgba(239,230,209,0.3)] hover:text-[var(--noor)]"
          >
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
                <span className="mono text-[0.6rem] tracking-[0.14em] text-[var(--l-40)]">{a.submitted + (a.id === gradingFor ? extraGraded : 0)} / {a.of} SUBMITTED</span>
                <span className="mono text-[0.6rem] tracking-[0.14em] text-[var(--l-40)]">{a.graded + (a.id === gradingFor ? extraGraded : 0)} GRADED</span>
                <button onClick={() => setGradingFor(a.id)} className="mono min-h-[36px] text-[0.6rem] tracking-[0.14em] text-[var(--noor)]">OPEN SUBMISSIONS →</button>
              </div>
              <div className="mt-3.5"><LightBar value={Math.round(((a.submitted + (a.id === gradingFor ? extraGraded : 0)) / a.of) * 100)} /></div>
            </div>
          ))}
        </div>
      </section>

      {/* announcements */}
      <section>
        <SectionTitle kicker="SPEAK TO EVERY COHORT AT ONCE" title="Announcements" />
        <button onClick={() => setAnnounceOpen(true)} className="glass glass--veil flex min-h-[60px] w-full items-center gap-4 rounded-full px-6 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)]">
          <Megaphone size={15} color="var(--noor)" />
          <span className="flex-1 text-[0.88rem] text-[var(--l-40)]">Write an announcement — Noor will carry it to each class</span>
          <span className="mono text-[0.58rem] tracking-[0.16em] text-[var(--noor)]">COMPOSE</span>
        </button>
        {sent.length > 0 && (
          <div className="mt-4 flex flex-col gap-2.5">
            {sent.map((a) => (
              <motion.div key={a.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.glide, ease: EASE.rise }} className="glass glass--veil rounded-[var(--r-md)] px-5 py-4">
                <p className="text-[0.88rem] leading-[1.7] text-[var(--l-80)]">{a.text}</p>
                <p className="mono mt-2 text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">SENT · JUST NOW · {a.to.join(" · ")}</p>
              </motion.div>
            ))}
          </div>
        )}
      </section>
      </div>

      {/* the room in numbers — the rail of record */}
      <aside className="lg:sticky lg:top-6">
        <section>
          <SectionTitle kicker="THE ROOM IN NUMBERS" title="Analytics" />
          <div className="glass grain rounded-[var(--r-lg)] p-6.5">
            <div className="flex flex-col gap-6">
              <div className="flex items-center">
                <StatNum n="78%" l="COMPLETION" border={false} />
                <StatNum n="91%" l="ATTENDANCE" />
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
              <p className="mono text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">ATTENDANCE · TWELVE WEEKS · THE TREND IS YOURS</p>
            </div>
          </div>
        </section>
      </aside>
      </div>

      <Sheet open={composeOpen} onClose={() => setComposeOpen(false)} title="A new course">
        <input
          data-autofocus
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) createCourse(); }}
          placeholder="Give the course its name…"
          aria-label="Course title"
          className="w-full rounded-[var(--r-sm)] border border-[var(--l-06)] bg-[var(--s-2)] px-4.5 py-3.5 text-[1rem] text-[var(--l-100)] outline-none transition-colors placeholder:text-[var(--l-20)] focus:border-[rgba(239,230,209,0.3)]"
        />
        <p className="mt-4 text-[0.86rem] leading-[1.7] text-[var(--l-40)]">
          The vessel is created empty on purpose. Lessons, cohorts and Noor notes attach themselves as you teach.
        </p>
        <button
          onClick={createCourse}
          disabled={!newTitle.trim()}
          className="mt-6 min-h-[52px] w-full rounded-full text-[0.88rem] font-medium text-black transition-all disabled:opacity-30"
          style={{ background: "var(--l-100)", boxShadow: "0 0 30px -8px rgba(239,230,209,0.55)" }}
        >
          Create the vessel
        </button>
      </Sheet>

      <Sheet open={announceOpen} onClose={() => setAnnounceOpen(false)} title="Announcement">
        <textarea
          data-autofocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={5}
          aria-label="Announcement text"
          placeholder="Tonight's halaqah moves to 20:30 — the room holds everyone's seat…"
          className="w-full resize-none rounded-[var(--r-sm)] border border-[var(--l-06)] bg-[var(--s-2)] px-4.5 py-3.5 text-[1rem] leading-[1.7] text-[var(--l-100)] outline-none transition-colors placeholder:text-[var(--l-20)] focus:border-[rgba(239,230,209,0.3)]"
          style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06)" }}
        />
        <p className="mono mt-5 mb-2.5 text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">CARRIED TO</p>
        <div className="flex flex-wrap gap-2.5">
          {AUDIENCES.map((a) => {
            const on = audiences.includes(a);
            return (
              <button
                key={a}
                onClick={() => setAudiences((cur) => (on ? cur.filter((x) => x !== a) : [...cur.filter((x) => x !== "ALL COURSES"), a]))}
                aria-pressed={on}
                className={`mono flex min-h-[40px] items-center rounded-full border px-3.5 text-[0.56rem] tracking-[0.14em] transition-all ${on ? "border-[rgba(239,230,209,0.45)] bg-[rgba(239,230,209,0.1)] text-[var(--noor)] glow-warm" : "border-[var(--l-10)] text-[var(--l-40)] hover:text-[var(--l-100)]"}`}
              >
                {a}
              </button>
            );
          })}
        </div>
        <button
          onClick={send}
          disabled={!draft.trim() || audiences.length === 0}
          className="mt-6 min-h-[52px] w-full rounded-full text-[0.88rem] font-medium text-black transition-all disabled:opacity-30"
          style={{ background: "var(--l-100)", boxShadow: "0 0 30px -8px rgba(239,230,209,0.55)" }}
        >
          Send quietly
        </button>
      </Sheet>

      {/* the grading desk — work given, work returned, no red ink */}
      <Sheet open={!!grading} onClose={() => { setGradingFor(null); setGradingStudent(null); }} title={grading ? `Submissions · ${grading.title}` : "Submissions"}>
        {gradingStudent === null ? (
          <div className="flex flex-col gap-2.5">
            {grading && <p className="mono mb-1 text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">{grading.submitted + extraGraded} OF {grading.of} IN · {grading.graded + extraGraded} GRADED</p>}
            {SUBMISSIONS.map((s) => {
              const done = gradingFor ? gradedIds[`${gradingFor}:${s.id}`] : undefined;
              return (
                <button
                  key={s.id}
                  onClick={() => openGrade(s.id)}
                  disabled={s.states !== "SUBMITTED"}
                  className="flex min-h-[64px] items-center gap-4 rounded-[var(--r-md)] px-4.5 py-3.5 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)] disabled:opacity-40"
                  style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
                >
                  <span className="mono w-14 shrink-0 text-[0.6rem]" style={{ color: done ? "var(--noor)" : "var(--l-40)" }}>
                    {done ? `${done.pct}` : s.states === "SUBMITTED" ? "OPEN" : "WAIT"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.9rem] text-[var(--l-100)]">{s.who}</span>
                    <span className="mono mt-1 block text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">
                      {s.states === "SUBMITTED" ? `${s.at} · ${s.words} WORDS` : "NOT SUBMITTED — QUIETLY REMINDED"}
                    </span>
                  </span>
                  <span className="mono shrink-0 text-[0.56rem] tracking-[0.14em]" style={{ color: done ? "var(--noor-deep)" : "var(--noor)" }}>
                    {done ? "GRADED" : s.states === "SUBMITTED" ? "GRADE →" : "—"}
                  </span>
                </button>
              );
            })}
            <p className="mt-3 text-[0.84rem] leading-[1.7] text-[var(--l-40)]">
              Grade with a number and a sentence. Noor can draft the kind sentence — you keep the final word.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <p className="mono text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">
              {SUBMISSIONS.find((s) => s.id === gradingStudent)?.who.toUpperCase()} · {SUBMISSIONS.find((s) => s.id === gradingStudent)?.words} WORDS
            </p>
            <div>
              <p className="mono mb-2.5 text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">THE MARK</p>
              <div className="flex items-center gap-5">
                <input
                  type="range" min={50} max={100} step={1} value={gradePct}
                  onChange={(e) => setGradePct(Number(e.target.value))}
                  aria-label="Grade percentage"
                  className="h-1 w-full cursor-pointer appearance-none rounded-full"
                  style={{ background: "rgba(255,255,255,0.1)" }}
                />
                <span className="serif w-16 shrink-0 text-right text-[2rem] italic leading-none text-[var(--noor-deep)]">{gradePct}</span>
              </div>
            </div>
            <div>
              <p className="mono mb-2.5 text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">THE SENTENCE</p>
              <textarea
                data-autofocus
                value={gradeNote}
                onChange={(e) => setGradeNote(e.target.value)}
                rows={3}
                aria-label="Feedback sentence"
                placeholder="One honest sentence — what shone, and what to carry next…"
                className="w-full resize-none rounded-[var(--r-sm)] border border-[var(--l-06)] bg-[var(--s-2)] px-4.5 py-3.5 text-[1rem] leading-[1.7] text-[var(--l-100)] outline-none transition-colors placeholder:text-[var(--l-20)] focus:border-[rgba(239,230,209,0.3)]"
              />
            </div>
            <div className="flex gap-2.5">
              <button
                onClick={saveGrade}
                className="min-h-[52px] flex-1 rounded-full text-[0.88rem] font-medium text-black transition-all active:scale-[0.99]"
                style={{ background: "var(--l-100)", boxShadow: "0 0 30px -8px rgba(239,230,209,0.55)" }}
              >
                Return with light
              </button>
              <button
                onClick={() => setGradingStudent(null)}
                className="glass glass--veil min-h-[52px] rounded-full px-6 text-[0.84rem] text-[var(--l-60)] transition-colors hover:bg-[rgba(255,255,255,0.07)]"
              >
                Not yet
              </button>
            </div>
          </div>
        )}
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
