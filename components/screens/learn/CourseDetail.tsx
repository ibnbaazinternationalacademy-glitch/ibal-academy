"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { BadgeCheck, Play, Star } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { COURSE_COVERS, MULK_LESSONS } from "@/lib/data";
import type { MappedLesson } from "@/lib/cloud";
import QuizBank from "@/components/screens/learn/QuizBank";
import { Avatar, Chip } from "@/components/ui/controls";
import { BackButton, CoverArt, EmptyState, LightBar, StatNum, Tabs } from "@/components/app/kit";

/* ============================================================
   COURSE — a place where a season of study lives.
   Cover, teacher, curriculum as an accordion of light.
   ============================================================ */

export default function CourseDetail({ id }: { id: string }) {
  const { go, enrolled, enroll, saved, toggleSave, toast, lessonDone, courses, people, pullLessonsFor, studies, cloudSaved, setSavedOn, addLessonToCourse, setLessonMediaFor, user } = useIBAL();
  const course = courses.find((c) => c.id === id);
  const isServerCourse = !!course;
  const [tab, setTab] = useState("Overview");
  const [wide, setWide] = useState(false);
  /* the curriculum is the course's own real lesson list — pulled from
     the server the moment the door opens */
  const [lessons, setLessons] = useState<MappedLesson[]>([]);
  useEffect(() => {
    if (!isServerCourse) return;
    let alive = true;
    pullLessonsFor(id).then((ls) => { if (alive) setLessons(ls); });
    return () => { alive = false; };
  }, [id, isServerCourse, pullLessonsFor]);
  /* the teacher's own desk — the course's lessons are authored here:
     a real row per lesson, and real bytes when a video is carried */
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonMin, setLessonMin] = useState("15");
  const [lessonFile, setLessonFile] = useState<File | null>(null);
  const [authoring, setAuthoring] = useState(false);

  /* the desk gets the curriculum as a permanent companion —
     Udemy/Notion's law: the outline never leaves the screen */
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  if (!course) {
    return (
      <div className="flex flex-col gap-8 pt-6">
        <BackButton to="learn" label="Courses" />
        <EmptyState
          title="This course is not yet taught"
          hint="The link arrived ahead of the course itself. Everything being taught now lives in Learn."
          action="Browse courses"
          onAction={() => go("learn")}
        />
      </div>
    );
  }

  const teacher = course ? people[course.teacherId] : undefined;
  const isEnrolled = course ? !!enrolled[course.id] || !!studies.enrolled[course.id] : false;
  const isSaved = course ? !!saved[course.id] || !!cloudSaved[`course:${course.id}`] : false;

  /* the curriculum keeps its keying convention: a server course's own
     real lessons; done-ness is the record's — the account's server
     completions first, the local ledger second */
  const doneOf = (lessonId: string) => !!(lessonDone[lessonId] || studies.completions[lessonId]);
  const base: { id: string; n: number; title: string; min: number }[] = isServerCourse
    ? lessons.map((l) => ({ id: l.id, n: l.n, title: l.title, min: l.min }))
    : MULK_LESSONS.map((l) => ({ ...l, id: `${id}-l${l.n}` }));
  const firstOpenIdx = base.findIndex((l) => !doneOf(l.id));
  const doneCount = base.filter((l) => doneOf(l.id)).length;
  const pct = base.length ? Math.round((doneCount / base.length) * 100) : (studies.enrolled[course?.id ?? ""]?.pct ?? 0);
  const lessonRows = base.map((l, i) => ({
    ...l,
    state: (doneOf(l.id) ? "done" : i === firstOpenIdx && isEnrolled ? "current" : "open") as "done" | "current" | "open",
  }));

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-12">
      <div className="flex min-w-0 flex-col gap-9">
      <div className="flex items-center justify-between pt-1">
        <BackButton />
        <button
          onClick={() => {
            toggleSave(course.id, course.title);
            if (isServerCourse) void setSavedOn("course", course.id, !isSaved);
          }}
          className={`glass glass--veil rounded-full px-5 py-2.5 text-[0.78rem] transition-all duration-300 ${isSaved ? "text-[var(--noor)] glow-warm" : "text-[var(--l-60)] hover:text-[var(--l-100)]"}`}
        >
          {isSaved ? "Saved" : "Save"}
        </button>
      </div>

      {/* cover */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.rise, ease: EASE.rise }} className="relative overflow-hidden rounded-[var(--r-xl)]">
        <CoverArt seed={course.id} src={COURSE_COVERS[course.id]} alt={course.title} className="h-48 w-full md:h-56" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-6 md:p-8">
          <Chip tone="noor">{course.category.toUpperCase()} · {course.level.toUpperCase()}</Chip>
          <h1 className="serif mt-3.5 max-w-[24em] text-[1.8rem] leading-[1.15] text-[var(--l-100)] md:text-[2.1rem]">{course.title}</h1>
          <p className="ar mt-2 text-[1.15rem] text-[var(--l-40)]">{course.ar}</p>
        </div>
      </motion.div>

      {/* teacher + stats */}
      {teacher && (
        <div className="flex flex-wrap items-center justify-between gap-6">
          <button onClick={() => go(`social/profile/${teacher.id}`)} className="flex items-center gap-3.5 text-left">
            <Avatar initials={teacher.initials} size={44} tone="noor" />
            <div>
              <p className="flex items-center gap-2 text-[0.92rem] font-medium text-[var(--l-100)]">
                {teacher.name} <BadgeCheck size={13} color="var(--noor)" />
              </p>
              <p className="mono mt-1 text-[0.58rem] tracking-[0.14em] text-[var(--l-40)]">TEACHER · {teacher.handle.toUpperCase()}</p>
            </div>
          </button>
          <div className="flex items-center">
            <StatNum n={course.level.toUpperCase()} l="LEVEL" border={false} />
            <StatNum n={`${course.lessonsCount}`} l="LESSONS" />
          </div>
        </div>
      )}

      <Tabs id="course" items={wide ? ["Overview", "Reviews"] : ["Overview", "Curriculum", "Reviews"]} value={tab} onChange={setTab} />

      {tab === "Overview" && (
        <motion.div {...rise} className="flex flex-col gap-6">
          <p className="max-w-[62ch] text-[0.95rem] leading-[1.85] text-[var(--l-60)]">{course.about}</p>
          <div className="mono flex flex-wrap gap-x-8 gap-y-3 text-[0.6rem] tracking-[0.14em] text-[var(--l-20)]">
            <span>LANGUAGE · {course.lang}</span>
            <span>LESSON LENGTH · {course.lessonMin} MIN</span>
            <span>NOOR NOTES · EVERY LESSON</span>
            <span>CERTIFICATE · ON COMPLETION</span>
          </div>
          <div className="glass glass--veil rounded-[var(--r-md)] p-5">
            <p className="mono mb-3 text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">WHAT YOU WILL HOLD AT THE END</p>
            <div className="flex flex-col gap-2.5 text-[0.88rem] leading-[1.7] text-[var(--l-60)]">
              <span>· A verse-by-verse reading you can defend from the sources</span>
              <span>· A personal notes archive, kept by Noor as you go</span>
              <span>· A certificate from the teacher and their institution</span>
            </div>
          </div>
        </motion.div>
      )}

      {tab === "Curriculum" && !wide && (
        <motion.div {...rise} className="flex flex-col gap-2.5">
          {lessonRows.map((l) => <LessonRow key={l.id} l={l} onOpen={() => go(`learn/lesson/${course.id}`)} />)}
        </motion.div>
      )}

      {tab === "Reviews" && (
        <motion.div {...rise} className="flex flex-col gap-3.5">
          {/* no review is invented on a reader's behalf — the words
              gather here only as real cohorts finish and write them */}
          <EmptyState
            icon={Star}
            title="No reviews kept yet"
            hint="Reviews are written by hands that finished the course. None are kept here yet — the words will gather as the cohorts complete it."
          />
        </motion.div>
      )}

      {/* the teacher's desk — lessons are poured here, one row at a time */}
      {course.mine && user && !user.guest && (
        <div className="glass glass--veil rounded-[var(--r-md)] p-5" style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.14)" }}>
          <p className="mono mb-3.5 text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">YOUR DESK — POUR THE LESSONS</p>
          <div className="flex flex-col gap-3">
            <input value={lessonTitle} onChange={(e) => setLessonTitle(e.target.value)} placeholder="The lesson's own title" className="rounded-[var(--r-sm)] bg-[rgba(255,255,255,0.04)] px-4 py-3 text-[0.9rem] text-[var(--l-100)] outline-none" style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }} />
            <div className="flex flex-wrap items-center gap-3">
              <input value={lessonMin} onChange={(e) => setLessonMin(e.target.value.replace(/[^0-9]/g, ""))} inputMode="numeric" className="w-[72px] rounded-[var(--r-sm)] bg-[rgba(255,255,255,0.04)] px-3 py-2.5 text-[0.85rem] text-[var(--l-100)] outline-none" style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }} aria-label="Minutes" />
              <span className="mono text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">MINUTES</span>
              <input type="file" accept="video/*,audio/*" onChange={(e) => setLessonFile(e.target.files?.[0] ?? null)} className="text-[0.78rem] text-[var(--l-60)]" aria-label="Lesson media" />
            </div>
            <button
              onClick={() => {
                if (!lessonTitle.trim()) { toast("The lesson needs a title", "ok"); return; }
                setAuthoring(true);
                void (async () => {
                  const created = await addLessonToCourse(course.id, lessonTitle.trim(), Math.max(1, parseInt(lessonMin || "15", 10)));
                  if (created && lessonFile) {
                    const { uploadFile } = await import("@/lib/storage");
                    const safe = lessonFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
                    const up = await uploadFile("lesson-videos", `${course.id}/${Date.now()}-${safe}`, lessonFile, undefined, { asGiven: true });
                    if (!up.ok) { toast(`The lesson stands, but the media did not travel — ${up.error}`, "live"); }
                    else if (!(await setLessonMediaFor(created.id, up.path))) { toast("The lesson stands, but its media could not be attached", "live"); }
                  }
                  if (created) {
                    setLessonTitle(""); setLessonMin("15"); setLessonFile(null);
                    pullLessonsFor(course.id).then(setLessons);
                  }
                  setAuthoring(false);
                })();
              }}
              disabled={authoring}
              className="min-h-[48px] w-full rounded-full text-[0.86rem] font-medium text-black disabled:opacity-60"
              style={{ background: "var(--l-100)" }}
            >
              {authoring ? "POURING…" : "ADD THIS LESSON"}
            </button>
            {course.mine && lessons.length > 0 && (
              <p className="mono text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">{lessons.length} LESSONS PUBLISHED — STUDENTS SEE THEM THE MOMENT THEY LAND</p>
            )}
          </div>
        </div>
      )}

      {/* the teacher's second desk — the quiz bank. Questions pour onto
          real lessons; the server grades the students' attempts and never
          shows the key to a hand that is learning. */}
      {course.mine && user && !user.guest && (
        <div className="glass glass--veil rounded-[var(--r-md)] p-5" style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.14)" }}>
          <p className="mono mb-3.5 text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">YOUR DESK — POUR THE QUIZ BANK</p>
          <QuizBank lessons={lessons.map((l) => ({ id: l.id, n: l.n, title: l.title }))} />
        </div>
      )}

      {/* enroll / continue — the fade bleeds by 20px; clip it (clip
          keeps sticky alive, unlike hidden) so it never widens the column.
          The card is opaque: content sliding beneath must never read
          through and muddle the primary action. */}
      <div className="sticky bottom-24 z-30 lg:bottom-8" style={{ overflowX: "clip" }}>
        <div className="pointer-events-none absolute inset-x-[-20px] bottom-[-20px] top-[-40px] bg-gradient-to-t from-[rgba(2,2,3,0.95)] via-[rgba(2,2,3,0.6)] to-transparent md:inset-x-[-32px]" aria-hidden />
        {isEnrolled ? (
          <div className="rounded-[var(--r-lg)] p-5" style={{ background: "rgba(10,10,12,0.96)", boxShadow: "0 0 0 1px rgba(239,230,209,0.10), 0 24px 60px -24px rgba(0,0,0,0.9)", backdropFilter: "blur(22px)" }}>
            <div className="mb-3 flex items-baseline justify-between">
              <span className="mono text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">YOUR PROGRESS · {doneCount} / {base.length} LESSONS</span>
              <span className="serif italic text-[1.1rem] text-[var(--noor-deep)]">{pct}%</span>
            </div>
            <LightBar value={pct} />
            <button
              onClick={() => go(`learn/lesson/${course.id}`)}
              className="mt-4.5 min-h-[52px] w-full rounded-full text-[0.88rem] font-medium text-black transition-all duration-300 hover:scale-[1.01] active:scale-[0.99]"
              style={{ background: "var(--l-100)", boxShadow: "0 0 30px -8px rgba(239,230,209,0.55)" }}
            >
              {doneCount === 0 ? "Begin lesson 1" : doneCount >= base.length ? "Review from lesson 1" : `Continue — lesson ${base[Math.max(0, firstOpenIdx)].n}`}
            </button>
          </div>
        ) : (
          <button
            onClick={() => enroll(course.id, course.title)}
            className="min-h-[56px] w-full rounded-full text-[0.92rem] font-medium text-black transition-all duration-300 hover:scale-[1.01] active:scale-[0.99]"
            style={{ background: "var(--l-100)", boxShadow: "0 0 44px -10px rgba(239,230,209,0.65)" }}
          >
            Begin this course — free, forever
          </button>
        )}
      </div>
      </div>

      {/* ---- the desk's companion: the curriculum never leaves the screen */}
      <aside
        className="sticky top-24 hidden max-h-[calc(100dvh-140px)] flex-col overflow-y-auto rounded-[var(--r-lg)] lg:flex"
        style={{ boxShadow: "inset 0 0 0 1px var(--l-06)", background: "rgba(255,255,255,0.015)" }}
        aria-label="Curriculum"
      >
        <div className="sticky top-0 z-10 flex items-baseline justify-between px-5 pb-3 pt-5" style={{ background: "linear-gradient(180deg, rgba(2,2,3,0.94), rgba(2,2,3,0.8) 72%, transparent)" }}>
          <p className="mono text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">CURRICULUM</p>
          <p className="mono text-[0.56rem] tracking-[0.12em] text-[var(--l-20)]">{course.lessonsCount} LESSONS</p>
        </div>
        <div className="flex flex-col gap-1 px-3 pb-4">
          {lessonRows.map((l) => (
            <LessonRow
              key={l.id}
              l={l}
              compact
              onOpen={() => go(`learn/lesson/${course.id}`)}
            />
          ))}
        </div>
      </aside>
    </div>
  );
}

/* ---- one lesson of the outline — shared by tab and desk rail.
   No locks: every lesson is open; done and next are the record's. ---- */

function LessonRow({
  l, onOpen, compact = false,
}: {
  l: { id: string; n: number; title: string; min: number; state: "done" | "current" | "open" };
  onOpen: () => void;
  compact?: boolean;
}) {
  return (
    <button
      onClick={onOpen}
      className={`group flex items-center gap-4 rounded-[var(--r-md)] text-left transition-colors duration-300 ${compact ? "min-h-[52px] px-3.5 py-2.5" : "min-h-[60px] px-5 py-4"} hover:bg-[rgba(255,255,255,0.045)] active:scale-[0.995]`}
      style={compact ? undefined : { boxShadow: "inset 0 0 0 1px var(--l-06)" }}
    >
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${l.state === "current" ? "glow-warm" : ""}`} style={{ background: "var(--s-3)" }}>
        {l.state === "done" ? <span className="mono text-[0.6rem] text-[var(--ok)]">✓</span> : <Play size={12} color="var(--noor)" fill="var(--noor)" className="ml-0.5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[0.9rem] font-medium text-[var(--l-100)]">{l.title}</span>
        <span className="mono mt-1 block text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">LESSON {l.n} · {l.min} MIN {l.state === "current" ? "· NEXT UP" : ""}</span>
      </span>
      {l.state === "done" && <span className="mono shrink-0 text-[0.6rem] text-[var(--ok)]">DONE</span>}
    </button>
  );
}

const rise = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: DUR.glide, ease: EASE.rise },
};
