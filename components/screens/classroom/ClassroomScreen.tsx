"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Award, FileText, Megaphone, Plus } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { can } from "@/lib/roles";
import { MULK_LESSONS, STUDENT_TASKS } from "@/lib/data";
import { pullCourseRoster, teacherIssueCertificate, isServerId, type RosterRow } from "@/lib/cloud";
import { LightBar, SectionTitle, Sheet, StatNum, Tabs } from "@/components/app/kit";

/* ============================================================
   CLASSROOM — the school inside IBAL.
   Teacher: the vessels you have really created, the words you
   have really sent. Student: tasks marked done only when your
   own record says so — light, not red ink.
   ============================================================ */

export default function ClassroomScreen() {
  const { user } = useIBAL();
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

      {view === "Teacher" ? <TeacherView /> : <StudentView />}
    </div>
  );
}

/* ---- teacher --------------------------------------------------- */

function TeacherView() {
  const { toast, teacherCourses, createCourse, announcements, announce } = useIBAL();
  const [announceOpen, setAnnounceOpen] = useState(false);

  /* the shell's create sheet can raise these flows directly */
  useEffect(() => {
    const onCreate = (e: Event) => {
      const kind = (e as CustomEvent).detail?.kind;
      if (kind === "course") setComposeOpen(true);
      if (kind === "announce") setAnnounceOpen(true);
    };
    window.addEventListener("ibal:create", onCreate);
    return () => window.removeEventListener("ibal:create", onCreate);
  }, []);
  const [draft, setDraft] = useState("");
  const [audiences, setAudiences] = useState<string[]>(["ALL COURSES"]);
  const [composeOpen, setComposeOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");

  const AUDIENCES = ["ALL COURSES"];

  /* an announcement — written once, kept with the account */
  const send = () => {
    if (!draft.trim()) return;
    announce(draft.trim(), audiences);
    setDraft("");
    setAnnounceOpen(false);
    toast(`Announcement sent to ${audiences.length === 1 ? audiences[0].toLowerCase() : `${audiences.length} audiences`}`, "noor");
  };

  /* the teacher's real vessel — created in the store, kept */
  const create = () => {
    if (!newTitle.trim()) return;
    createCourse(newTitle.trim());
    setNewTitle("");
    setComposeOpen(false);
  };

  return (
    <div className="flex flex-col gap-11">
      {/* the roster — the course's real seats, the platform's own count */}
      <section className="glass glass--prism grain relative overflow-hidden rounded-[var(--r-lg)] p-6.5">
        <div aria-hidden className="absolute inset-x-0 top-0 h-32" style={{ background: "radial-gradient(60% 100% at 50% 0%, rgba(239,230,209,0.08), transparent 75%)" }} />
        <div className="relative">
          <span className="kicker">{`THE ROSTER · ${new Date().toLocaleDateString("en", { weekday: "long" }).toUpperCase()}`}</span>
          <TeacherRoster />
        </div>
      </section>

      {/* on a desk: teaching holds the centre, numbers keep the rail */}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-12">
      <div className="flex min-w-0 flex-col gap-11">

      {/* courses + assignments + announcements live here */}

      {/* courses — the vessels the account has really created */}
      <section>
        <SectionTitle kicker="WHAT YOU TEACH" title="Courses" />
        <div className="flex flex-col gap-3.5">
          {teacherCourses.length === 0 ? (
            <div className="glass glass--veil rounded-[var(--r-md)] p-5">
              <p className="text-[0.88rem] leading-[1.7] text-[var(--l-40)]">
                Your vessels gather here as you create them — none has been composed yet.
              </p>
            </div>
          ) : (
            teacherCourses.map((c) => (
              <div key={c.id} className="glass glass--veil rounded-[var(--r-md)] p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[0.94rem] font-medium text-[var(--l-100)]">{c.title}</p>
                  <span className="mono text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">CREATED {new Date(c.createdAt).toLocaleDateString("en", { day: "numeric", month: "short" }).toUpperCase()}</span>
                </div>
                <p className="mono mt-3 text-[0.58rem] tracking-[0.14em] text-[var(--noor-deep)]">{c.note.toUpperCase()}</p>
              </div>
            ))
          )}
          <button
            onClick={() => setComposeOpen(true)}
            className="flex min-h-[56px] items-center justify-center gap-3 rounded-[var(--r-md)] border border-dashed border-[var(--l-10)] text-[0.86rem] text-[var(--l-40)] transition-colors hover:border-[rgba(239,230,209,0.3)] hover:text-[var(--noor)]"
          >
            <Plus size={14} /> Compose a new course
          </button>
        </div>
      </section>

      {/* assignments — the curriculum's own work; submissions are
          counted only when real hands hand them in */}
      <section>
        <SectionTitle kicker="WORK GIVEN & RETURNED" title="Assignments" />
        <div className="flex flex-col gap-3.5">
          {STUDENT_TASKS.length === 0 && (
            <p className="glass glass--veil rounded-[var(--r-md)] px-5 py-6 text-[0.88rem] leading-[1.8] text-[var(--l-40)]">
              No assignment has been given yet. When a real teacher sets real work, it appears here — counted only as real hands hand it in.
            </p>
          )}
          {STUDENT_TASKS.map((a) => (
            <div key={a.id} className="glass glass--veil rounded-[var(--r-md)] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[0.92rem] font-medium text-[var(--l-100)]">{a.label}</p>
                <span className="mono rounded-full border border-[var(--l-10)] px-3.5 py-1.5 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">DUE {a.due.toUpperCase()}</span>
              </div>
              <p className="mono mt-3 text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">{a.meta.toUpperCase()} · SUBMISSIONS APPEAR AS THEY ARE HANDED IN</p>
            </div>
          ))}
        </div>
      </section>

      {/* announcements */}
      <section>
        <SectionTitle kicker="SPEAK TO EVERY COHORT AT ONCE" title="Announcements" />
        <button onClick={() => setAnnounceOpen(true)} className="glass glass--veil flex min-h-[60px] w-full items-center gap-4 rounded-full px-6 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)]">
          <Megaphone size={15} color="var(--noor)" />
          <span className="flex-1 text-[0.88rem] text-[var(--l-40)]">Write an announcement — kept with your classroom on this account</span>
          <span className="mono text-[0.58rem] tracking-[0.16em] text-[var(--noor)]">COMPOSE</span>
        </button>
        {announcements.length > 0 && (
          <div className="mt-4 flex flex-col gap-2.5">
            {announcements.map((a) => (
              <motion.div key={a.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.glide, ease: EASE.rise }} className="glass glass--veil rounded-[var(--r-md)] px-5 py-4">
                <p className="text-[0.88rem] leading-[1.7] text-[var(--l-80)]">{a.text}</p>
                <p className="mono mt-2 text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">SENT · {new Date(a.at).toLocaleDateString("en", { day: "numeric", month: "short" }).toUpperCase()} · {a.to.join(" · ")}</p>
              </motion.div>
            ))}
          </div>
        )}
      </section>
      </div>

      {/* the rail of record — only what the account has actually done */}
      <aside className="lg:sticky lg:top-6">
        <section>
          <SectionTitle kicker="THE ROOM IN NUMBERS" title="On the record" />
          <div className="glass grain rounded-[var(--r-lg)] p-6.5">
            <div className="flex flex-col gap-6">
              <div className="flex items-center">
                <StatNum n={String(teacherCourses.length)} l="COURSE VESSELS" border={false} />
                <StatNum n={String(announcements.length)} l="ANNOUNCEMENTS SENT" />
              </div>
              <p className="mono text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">THE ROOM&apos;S RECORD GROWS AS YOU TEACH — NOTHING HERE IS PROJECTED</p>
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
          onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) create(); }}
          placeholder="Give the course its name…"
          aria-label="Course title"
          className="w-full rounded-[var(--r-sm)] border border-[var(--l-06)] bg-[var(--s-2)] px-4.5 py-3.5 text-[1rem] text-[var(--l-100)] outline-none transition-colors placeholder:text-[var(--l-20)] focus:border-[rgba(239,230,209,0.3)]"
        />
        <p className="mt-4 text-[0.86rem] leading-[1.7] text-[var(--l-40)]">
          The vessel is created empty on purpose. Lessons, cohorts and Noor notes attach themselves as you teach.
        </p>
        <button
          onClick={create}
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
    </div>
  );
}

/* ---- the teacher's roster — the platform's own count ------------- */

function TeacherRoster() {
  const { toast, courses } = useIBAL();
  const mine = courses.filter((c) => c.mine && isServerId(c.id));
  const [courseId, setCourseId] = useState("");
  const [rows, setRows] = useState<RosterRow[] | null>(null);
  const [pulling, setPulling] = useState(false);
  const [issuing, setIssuing] = useState<string | null>(null);

  useEffect(() => {
    if (!courseId && mine.length > 0) setCourseId(mine[0].id);
  }, [mine, courseId]);

  useEffect(() => {
    if (!isServerId(courseId)) { setRows(null); return; }
    let alive = true;
    setPulling(true);
    void (async () => {
      const r = await pullCourseRoster(courseId);
      if (!alive) return;
      setRows(r.ok ? r.rows : []);
      setPulling(false);
    })();
    return () => { alive = false; };
  }, [courseId]);

  if (mine.length === 0) {
    return (
      <p className="mt-4 text-[0.88rem] leading-[1.8] text-[var(--l-40)]">
        The roster opens with your first published course — every seat it lists will be a real hand that truly enrolled.
      </p>
    );
  }

  const issue = async (userId: string) => {
    if (!isServerId(courseId)) return;
    setIssuing(userId);
    const r = await teacherIssueCertificate(userId, courseId);
    setIssuing(null);
    if (!r.ok) {
      toast(r.error === "already-issued" ? "The serial for this seat is already minted" : `The desk refused — ${r.error}`, "live");
      return;
    }
    toast(`Serial minted — ${r.serial}`, "noor");
  };

  return (
    <div className="mt-4 flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {mine.map((c) => (
          <button
            key={c.id}
            onClick={() => setCourseId(c.id)}
            className={`mono max-w-[240px] truncate rounded-full px-4 py-2 text-[0.56rem] tracking-[0.12em] transition-all duration-300 ${courseId === c.id ? "text-[var(--s-2)]" : "text-[var(--l-40)] hover:text-[var(--l-80)]"}`}
            style={courseId === c.id ? { background: "var(--l-100)" } : { boxShadow: "inset 0 0 0 1px var(--l-10)" }}
          >
            {c.title.toUpperCase()}
          </button>
        ))}
      </div>
      {pulling && <p className="mono text-[0.58rem] tracking-[0.16em] text-[var(--l-20)]">COUNTING THE SEATS…</p>}
      {rows !== null && rows.length === 0 && !pulling && (
        <p className="text-[0.88rem] leading-[1.8] text-[var(--l-40)]">
          No hand has taken a seat in this course yet — the roster holds its silence until one truly does.
        </p>
      )}
      {rows?.map((r) => (
        <div key={r.userId} className="flex items-center gap-4.5 rounded-[var(--r-md)] px-4.5 py-3.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.9rem] text-[var(--l-100)]">{r.name}</p>
            <p className="mono mt-1 text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">
              {r.pct}% OF THE COURSE · ON LESSON {r.currentN}
            </p>
          </div>
          {r.pct >= 100 ? (
            <button
              onClick={() => void issue(r.userId)}
              disabled={issuing === r.userId}
              className="mono flex min-h-[38px] shrink-0 items-center gap-2 rounded-full px-4 text-[0.56rem] tracking-[0.14em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)] disabled:opacity-60"
              style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.3)" }}
            >
              <Award size={12} /> {issuing === r.userId ? "MINTING…" : "ISSUE SERIAL"}
            </button>
          ) : (
            <span className="mono shrink-0 text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">IN PROGRESS</span>
          )}
        </div>
      ))}
    </div>
  );
}

/* ---- student ---------------------------------------------------- */

function StudentView() {
  const { quizBest, lessonDone } = useIBAL();

  /* honest derivations — a task is done only when the record says
     so; where no record can decide it, no state is claimed */
  const doneFor: Record<string, boolean> = {
    st1: !!quizBest["l12"],
    st3: MULK_LESSONS.some((l) => lessonDone[l.id]),
  };
  const mulkDone = MULK_LESSONS.filter((l) => lessonDone[l.id]).length;
  const mulkPct = MULK_LESSONS.length ? Math.round((mulkDone / MULK_LESSONS.length) * 100) : 0;

  /* the marks you actually earned — kept, best score per quiz */
  const earned = Object.entries(quizBest ?? {}).map(([id, score]) => {
    const lesson = MULK_LESSONS.find((l) => l.id === id);
    return { key: id, label: lesson ? `Quiz — Lesson ${lesson.n} (al-Mulk)` : `Quiz — ${id}`, score };
  });

  return (
    <div className="flex flex-col gap-11">
      {/* classes — the seats this hand really holds; no invented timetable */}
      <section>
        <SectionTitle kicker="WHERE YOU SIT" title="Classes" />
        <div className="flex flex-col gap-3">
          <p className="glass glass--veil rounded-[var(--r-md)] px-5 py-6 text-[0.88rem] leading-[1.8] text-[var(--l-40)]">
            No timetable is invented here. A class appears the moment you take a real seat in a course — and a live halaqah appears the moment its host opens the door.
          </p>
        </div>
      </section>

      {/* tasks — checked only when your own record says so */}
      <section>
        <SectionTitle kicker="WHAT ASKS FOR YOU" title="Tasks" />
        <div className="flex flex-col gap-3">
          {STUDENT_TASKS.map((t) => {
            const done = doneFor[t.id] ?? false;
            return (
              <div key={t.id} className="glass glass--veil flex items-center gap-4.5 rounded-[var(--r-md)] px-5 py-4">
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-all duration-300 ${done ? "glow-warm" : ""}`} style={{ boxShadow: "inset 0 0 0 1px var(--l-20)" }}>
                  {done && <span className="h-2.5 w-2.5 rounded-full" style={{ background: "var(--noor)", boxShadow: "0 0 10px rgba(239,230,209,0.8)" }} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`truncate text-[0.9rem] ${done ? "text-[var(--l-40)] line-through decoration-[rgba(255,255,255,0.2)]" : "text-[var(--l-100)]"}`}>{t.label}</p>
                  <p className="mono mt-1 text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">{t.meta.toUpperCase()}</p>
                </div>
                <span className="mono shrink-0 rounded-full border px-3.5 py-1.5 text-[0.56rem] tracking-[0.14em]" style={{ borderColor: t.due === "Today" ? "rgba(226,138,118,0.4)" : "var(--l-10)", color: t.due === "Today" ? "var(--live)" : "var(--l-40)" }}>
                  {t.due.toUpperCase()}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* grades — only what was actually earned, kept by the account */}
      <section>
        <SectionTitle kicker="HELD WITHOUT RED INK" title="Grades" />
        <div className="glass grain rounded-[var(--r-lg)] p-6">
          {earned.length === 0 ? (
            <p className="text-[0.86rem] leading-[1.7] text-[var(--l-40)]">
              Your marks gather here as you finish quizzes — nothing is held for you that you did not earn.
            </p>
          ) : (
            earned.map((g) => (
              <div key={g.key} className="flex items-center gap-5 border-b border-[var(--l-06)] py-4 first:pt-0 last:border-0 last:pb-0">
                <FileText size={14} color="var(--l-40)" className="shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.88rem] text-[var(--l-100)]">{g.label}</p>
                  <p className="mono mt-1 text-[0.56rem] tracking-[0.14em] text-[var(--noor-deep)]">BEST SCORE · KEPT</p>
                </div>
                <span className="serif italic shrink-0 text-[1.25rem] text-[var(--noor-deep)]">{g.score}</span>
              </div>
            ))
          )}
        </div>
      </section>

      {/* progress — derived from the lessons you have actually marked done */}
      <section>
        <SectionTitle kicker="THE WHOLE CLIMB" title="Progress" />
        <div className="glass glass--veil rounded-[var(--r-lg)] p-6">
          <div>
            <div className="mb-2.5 flex items-baseline justify-between">
              <span className="text-[0.86rem] text-[var(--l-80)]">The Night Sūrah: Light in al-Mulk</span>
              <span className="serif italic text-[1.05rem] text-[var(--noor-deep)]">{mulkPct}%</span>
            </div>
            <LightBar value={mulkPct} />
            <p className="mono mt-2.5 text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">{mulkDone} OF {MULK_LESSONS.length} LESSONS · FROM YOUR OWN RECORD</p>
          </div>
        </div>
      </section>
    </div>
  );
}
