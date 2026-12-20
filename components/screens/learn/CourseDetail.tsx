"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { BadgeCheck, Lock, Play, Star } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { COURSES, MULK_LESSONS, PEOPLE } from "@/lib/data";
import { Avatar, Chip } from "@/components/ui/controls";
import { BackButton, CoverArt, EmptyState, LightBar, StatNum, Tabs } from "@/components/app/kit";

/* ============================================================
   COURSE — a place where a season of study lives.
   Cover, teacher, curriculum as an accordion of light.
   ============================================================ */

export default function CourseDetail({ id }: { id: string }) {
  const { go, enrolled, enroll, saved, toggleSave, toast } = useIBAL();
  const course = COURSES.find((c) => c.id === id);
  const [tab, setTab] = useState("Overview");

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

  const teacher = PEOPLE[course.teacher];
  const isEnrolled = !!enrolled[course.id];
  const isSaved = !!saved[course.id];

  const lessons = course.id === "mulk" ? MULK_LESSONS : MULK_LESSONS.map((l, i) => ({ ...l, id: `${course.id}-l${l.n}`, state: (i < (course.currentLesson ?? 0) ? "done" : i === (course.currentLesson ?? 0) ? "current" : "locked") as "done" | "current" | "locked" }));

  return (
    <div className="flex flex-col gap-9">
      <div className="flex items-center justify-between pt-1">
        <BackButton />
        <button
          onClick={() => toggleSave(course.id, course.title)}
          className={`glass glass--veil rounded-full px-5 py-2.5 text-[0.78rem] transition-all duration-300 ${isSaved ? "text-[var(--noor)] glow-warm" : "text-[var(--l-60)] hover:text-[var(--l-100)]"}`}
        >
          {isSaved ? "Saved" : "Save"}
        </button>
      </div>

      {/* cover */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.rise, ease: EASE.rise }} className="relative overflow-hidden rounded-[var(--r-xl)]">
        <CoverArt seed={course.id} className="h-48 w-full md:h-56" />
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
              <p className="mono mt-1 text-[0.58rem] tracking-[0.14em] text-[var(--l-40)]">{teacher.title.toUpperCase()}</p>
            </div>
          </button>
          <div className="flex items-center">
            <StatNum n={course.rating} l="RATING" border={false} />
            <StatNum n={course.students} l="STUDENTS" />
            <StatNum n={`${course.lessonsCount}`} l="LESSONS" />
          </div>
        </div>
      )}

      <Tabs id="course" items={["Overview", "Curriculum", "Reviews"]} value={tab} onChange={setTab} />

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

      {tab === "Curriculum" && (
        <motion.div {...rise} className="flex flex-col gap-2.5">
          {lessons.map((l) => {
            const locked = l.state === "locked" && !isEnrolled;
            return (
              <button
                key={l.id}
                onClick={() => (locked ? toast("Finish the lesson before it to open this one", "ok") : go(`learn/lesson/${course.id}`))}
                aria-disabled={locked}
                className={`group flex min-h-[60px] items-center gap-4.5 rounded-[var(--r-md)] px-5 py-4 text-left transition-colors duration-300 ${locked ? "opacity-55" : "hover:bg-[rgba(255,255,255,0.045)] active:scale-[0.995]"}`}
                style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
              >
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${l.state === "current" ? "glow-warm" : ""}`} style={{ background: "var(--s-3)" }}>
                  {locked ? <Lock size={13} color="var(--l-20)" /> : l.state === "done" ? <span className="mono text-[0.6rem] text-[var(--ok)]">✓</span> : <Play size={12} color="var(--noor)" fill="var(--noor)" className="ml-0.5" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.9rem] font-medium text-[var(--l-100)]">{l.title}</span>
                  <span className="mono mt-1 block text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">LESSON {l.n} · {l.min} MIN {l.state === "current" ? "· WHERE YOU RESTED" : ""}</span>
                </span>
                {l.state === "done" && <span className="mono shrink-0 text-[0.6rem] text-[var(--ok)]">DONE</span>}
              </button>
            );
          })}
        </motion.div>
      )}

      {tab === "Reviews" && (
        <motion.div {...rise} className="flex flex-col gap-3.5">
          {[
            { who: "zm", stars: 5, text: "The pace is a mercy. I finished twelve lessons without ever feeling behind." },
            { who: "so", stars: 5, text: "Noor's notes between lessons carry the halaqah into the week. Worth it alone." },
            { who: "ya", stars: 4, text: "Would love more Arabic-only segments; the bilingual balance is already close." },
          ].map((r) => (
            <div key={r.who} className="glass glass--veil rounded-[var(--r-md)] p-5">
              <div className="flex items-center gap-3">
                <Avatar initials={PEOPLE[r.who].initials} size={34} />
                <p className="flex-1 text-[0.86rem] font-medium text-[var(--l-100)]">{PEOPLE[r.who].name}</p>
                <span className="flex gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={11} color={i < r.stars ? "var(--noor)" : "rgba(255,255,255,0.15)"} fill={i < r.stars ? "var(--noor)" : "none"} />
                  ))}
                </span>
              </div>
              <p className="mt-3.5 text-[0.88rem] leading-[1.7] text-[var(--l-60)]">{r.text}</p>
            </div>
          ))}
        </motion.div>
      )}

      {/* enroll / continue */}
      <div className="sticky bottom-24 z-30 lg:bottom-8">
        <div className="pointer-events-none absolute inset-x-[-20px] bottom-[-20px] top-[-40px] bg-gradient-to-t from-[rgba(2,2,3,0.92)] via-[rgba(2,2,3,0.55)] to-transparent md:inset-x-[-32px]" aria-hidden />
        {isEnrolled ? (
          <div className="glass glass--prism rounded-[var(--r-lg)] p-5">
            <div className="mb-3 flex items-baseline justify-between">
              <span className="mono text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">YOUR PROGRESS</span>
              <span className="serif italic text-[1.1rem] text-[var(--noor-deep)]">{course.progress ?? 0}%</span>
            </div>
            <LightBar value={course.progress ?? 0} />
            <button
              onClick={() => go(`learn/lesson/${course.id}`)}
              className="mt-4.5 min-h-[52px] w-full rounded-full text-[0.88rem] font-medium text-black transition-all duration-300 hover:scale-[1.01] active:scale-[0.99]"
              style={{ background: "var(--l-100)", boxShadow: "0 0 30px -8px rgba(239,230,209,0.55)" }}
            >
              {course.progress ? `Continue lesson ${course.currentLesson ?? 1}` : "Begin lesson 1"}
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
  );
}

const rise = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: DUR.glide, ease: EASE.rise },
};
