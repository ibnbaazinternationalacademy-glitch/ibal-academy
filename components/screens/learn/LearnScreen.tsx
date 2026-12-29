"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { GraduationCap, Radio } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { usePullToRefresh } from "@/components/app/gestures";
import { CATEGORIES, COURSE_COVERS, MULK_LESSONS } from "@/lib/data";
import { Avatar, Chip } from "@/components/ui/controls";
import { CoverArt, EmptyState, LightBar, SearchBar, SectionTitle } from "@/components/app/kit";
import TeacherDesk from "./TeacherDesk";
import { can } from "@/lib/roles";

/* ============================================================
   LEARN — the global learning ecosystem's front door.
   Categories as rooms; every course a vessel waiting for light.
   ============================================================ */

export default function LearnScreen() {
  const { go, enrolled, lessonDone, activityDays, toast, user, courses, liveSessions, people, refreshAcademy } = useIBAL();
  const { indicator: pullHint } = usePullToRefresh(async () => {
    await refreshAcademy();
    toast("Your studies renewed — the shelves were dusted", "noor");
  });
  const [cat, setCat] = useState("All");
  const [notified, setNotified] = useState<Record<string, boolean>>({});

  /* the catalog is the server's own truth — plus the live record */
  const list = cat === "All" ? courses : courses.filter((c) => c.category === cat);
  /* my courses are the enrollments the account actually made —
     a fresh account gathers none, and the section says so */
  const myCourses = courses.filter((c) => enrolled[c.id]);
  /* the live rail: the launch seminar's own door + every real session */
  const liveSoon = liveSessions
    .filter((s) => s.status === "live" || s.status === "soon")
    .slice(0, 4)
    .map((s) => ({ id: s.id, title: s.title, when: s.status === "live" ? "LIVE NOW" : "Soon", teacher: s.hostId, room: "hall" }));

  /* the week as it stands — measured from the record of days, not
     from a template: a day glows only when minutes were kept in it */
  const goalMinutes = user?.goalMinutes ?? 30;
  const now = new Date();
  const todayIdx = (now.getDay() + 6) % 7; // Monday first
  const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const todayMinutes = activityDays[dayKey(now)] ?? 0;
  const todayPct = Math.min(100, Math.round((todayMinutes / goalMinutes) * 100));
  const DAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];
  const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const WEEK = DAY_LABELS.map((label, i) => {
    const d = new Date(now.getTime() - (todayIdx - i) * 86400000);
    const min = i <= todayIdx ? activityDays[dayKey(d)] ?? 0 : 0;
    return {
      label,
      day: DAY_NAMES[i],
      state: i > todayIdx ? "coming" : i === todayIdx ? "today" : min > 0 ? "done" : "rest",
    };
  });
  const nextMulk = MULK_LESSONS.find((l) => !lessonDone[l.id]);

  /* the teacher's desk stands at the door for hands allowed to teach —
      creation, my courses, rosters. Everyone else walks straight to the shelves. */
  const mayTeach = can(user?.role, "teach") || user?.role === "admin" || user?.role === "owner";

  return (
    <>
    {pullHint}
    <div className="flex flex-col gap-11 pt-2">
      <div>
        <span className="kicker">THE LEARNING ECOSYSTEM</span>
        <h1 className="serif mt-2 text-[length:var(--t-h2)] text-[var(--l-100)]">Learn</h1>
      </div>

      <SearchBar placeholder="Search the whole library of lessons…" onOpen={() => go("learn")} />

      {/* the week, measured in light — a plan you can see, not a promise in a drawer */}
      <section>
        <div className="glass glass--veil rounded-[var(--r-md)] px-5 py-4.5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              {WEEK.map((d, i) => (
                <div key={`${d.day}-${i}`} className="flex w-[38px] flex-col items-center gap-2">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-[0.62rem] font-medium transition-all ${
                      d.state === "done" ? "text-black" : d.state === "today" ? "text-[var(--noor)]" : "text-[var(--l-20)]"}`}
                    style={
                      d.state === "done"
                        ? { background: "var(--l-100)", boxShadow: "0 0 14px -2px rgba(239,230,209,0.4)" }
                        : d.state === "today"
                          ? { boxShadow: "inset 0 0 0 1.5px rgba(239,230,209,0.55), 0 0 18px -6px rgba(239,230,209,0.5)" }
                          : { boxShadow: "inset 0 0 0 1px var(--l-10)" }
                    }
                    aria-current={d.state === "today" ? "date" : undefined}
                  >
                    {d.state === "done" ? "✓" : d.label}
                  </span>
                  <span className={`mono text-[0.48rem] tracking-[0.1em] ${d.state === "today" ? "text-[var(--noor)]" : "text-[var(--l-20)]"}`}>
                    {d.state === "today" ? "TODAY" : d.day.toUpperCase()}
                  </span>
                </div>
              ))}
            </div>
            <div className="min-w-[180px] flex-1 sm:max-w-[240px]">
              <div className="mono mb-2 flex justify-between text-[0.54rem] tracking-[0.12em] text-[var(--l-40)]">
                <span>TODAY&apos;S PORTION</span>
                <span>{todayPct}%</span>
              </div>
              <LightBar value={todayPct} />
              <p className="mono mt-2.5 text-[0.54rem] tracking-[0.1em] text-[var(--l-20)]">
                {enrolled["mulk"] && nextMulk
                  ? `UP NEXT · LESSON ${nextMulk.n} — ${nextMulk.title.toUpperCase()}`
                  : "THE LESSONS LINE UP HERE AS YOU ENROLL AND STUDY"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* on a desk: your path and discovery hold the centre,
          the week's gatherings rest at hand in the rail */}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-12">
      <div className="flex min-w-0 flex-col gap-11">

      {/* continue learning — enrollment is real, so the shelf is too */}
      <section>
        <SectionTitle kicker="YOUR PATH SO FAR" title="Continue" />
        {myCourses.length === 0 ? (
          <p className="glass glass--veil rounded-[var(--r-md)] px-5 py-4.5 text-[0.88rem] leading-[1.7] text-[var(--l-40)]">
            Your courses gather here as you enroll.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {myCourses.map((c) => {
              /* a real percent exists only where a real lesson list exists:
                 al-Mulk's own curriculum, measured by the account's record */
              const isMulk = c.id === "mulk";
              const mulkDone = isMulk ? MULK_LESSONS.filter((l) => lessonDone[l.id]).length : 0;
              const pct = isMulk && MULK_LESSONS.length ? Math.round((mulkDone / MULK_LESSONS.length) * 100) : 0;
              const next = isMulk ? MULK_LESSONS.find((l) => !lessonDone[l.id]) : null;
              return (
                <motion.button
                  key={c.id}
                  whileHover={{ y: -2 }}
                  transition={{ duration: DUR.swift, ease: EASE.glide }}
                  onClick={() => go(`learn/lesson/${c.id}`)}
                  className="glass grain flex items-center gap-5 rounded-[var(--r-md)] p-4.5 text-left"
                >
                  <CoverArt seed={c.id} src={COURSE_COVERS[c.id]} alt={c.title} className="h-16 w-24 shrink-0 rounded-[var(--r-sm)]" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.94rem] font-medium text-[var(--l-100)]">{c.title}</p>
                    <p className="mono mt-1 text-[0.58rem] tracking-[0.14em] text-[var(--l-40)]">
                      {isMulk ? `LESSON ${next ? next.n : c.lessonsCount} / ${c.lessonsCount}` : `${c.lessonsCount} LESSONS`} · {people[c.teacherId]?.name?.toUpperCase() ?? ""}
                    </p>
                    {isMulk && <div className="mt-2.5 max-w-[240px]"><LightBar value={pct} /></div>}
                  </div>
                  {isMulk && <span className="serif italic shrink-0 text-[1.2rem] text-[var(--noor-deep)]">{pct}%</span>}
                </motion.button>
              );
            })}
          </div>
        )}
      </section>

      {/* my classes → classroom */}
      <button
        onClick={() => go("classroom")}
        className="glass glass--veil flex items-center gap-4 rounded-full px-6 py-4 text-left transition-all duration-300 hover:bg-[rgba(255,255,255,0.05)]"
        style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.16)" }}
      >
        <GraduationCap size={16} color="var(--noor)" />
        <span className="flex-1 text-[0.88rem] text-[var(--l-60)]">Your enrolled classes, tasks and grades</span>
        <span className="mono text-[0.58rem] tracking-[0.16em] text-[var(--noor)]">CLASSROOM →</span>
      </button>

      {/* categories */}
      <section>
        {mayTeach && (
          <div className="mb-2">
            <TeacherDesk />
          </div>
        )}

        <SectionTitle kicker="ROOMS OF KNOWLEDGE" title="Discover" />
        <div className="flex flex-wrap gap-2.5">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={`rounded-full border px-5 py-2.5 text-[0.82rem] transition-all duration-300 ${cat === c ? "border-[rgba(239,230,209,0.45)] bg-[rgba(239,230,209,0.10)] text-[var(--noor)] shadow-[0_0_26px_-8px_rgba(239,230,209,0.5)]" : "border-[var(--l-10)] text-[var(--l-60)] hover:border-[var(--l-20)] hover:text-[var(--l-100)]"}`}
            >
              {c}
            </button>
          ))}
        </div>

        {list.length === 0 ? (
          <EmptyState
            title={cat === "All" ? "The catalog opens with the first real course" : `No ${cat} courses are published yet`}
            hint={"When a real teacher publishes a real course on the platform, it appears here — nothing is seeded to fill the shelf."}
            action={notified[cat] ? "You will be told" : "Notify me"}
            onAction={() => {
              if (notified[cat]) {
                setNotified((n) => ({ ...n, [cat]: false }));
                toast("We will not trouble you about this room", "ok");
              } else {
                setNotified((n) => ({ ...n, [cat]: true }));
                toast(`Noted — when a ${cat} course opens, Noor will find you`, "noor");
              }
            }}
          />
        ) : (
          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            {list.map((c, i) => (
              <motion.button
                key={c.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05, duration: DUR.glide, ease: EASE.rise }}
                whileHover={{ y: -3 }}
                onClick={() => go(`learn/course/${c.id}`)}
                className="glass grain group overflow-hidden rounded-[var(--r-lg)] text-left"
              >
                <div className="relative">
                  <CoverArt seed={c.id} src={COURSE_COVERS[c.id]} alt={c.title} className="h-32 w-full" />
                  <div className="absolute left-4 top-4"><Chip tone="noor">{c.category.toUpperCase()}</Chip></div>
                </div>
                <div className="p-5.5">
                  <h3 className="serif text-[1.15rem] leading-snug text-[var(--l-100)]">{c.title}</h3>
                  <div className="mt-4 flex items-center gap-3">
                    <Avatar initials={people[c.teacherId]?.initials?.slice(0, 2) ?? c.title.slice(0, 2).toUpperCase()} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.8rem] text-[var(--l-80)]">{people[c.teacherId]?.name ?? c.teacher}</p>
                      <p className="mono mt-0.5 text-[0.54rem] tracking-[0.14em] text-[var(--l-40)]">{c.lessonsCount} LESSONS · {c.lessonMin} MIN · {c.level.toUpperCase()}</p>
                    </div>
                    <span className="serif italic shrink-0 text-[1rem] text-[var(--noor-deep)]">{c.level}</span>
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        )}
      </section>
      </div>

      {/* upcoming live — the rail of seats */}
      <aside className="lg:sticky lg:top-6">
      <section>
        <SectionTitle kicker="SEATS STILL OPEN" title="Upcoming halaqahs" action="All live" onAction={() => go("live")} />
        <div className="flex flex-col gap-3">
          {liveSoon.map((l) => (
            <button key={l.id} onClick={() => go("live/waiting")} className="glass glass--veil flex min-h-[64px] items-center gap-4.5 rounded-[var(--r-md)] px-5 py-4 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)] active:scale-[0.995]">
              <Radio size={15} color="var(--live)" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.9rem] font-medium text-[var(--l-100)]">{l.title}</p>
                <p className="mono mt-1 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">{l.when.toUpperCase()} · {people[l.teacher]?.name?.toUpperCase() ?? ""} · {l.room.toUpperCase()}</p>
              </div>
              <span className="mono shrink-0 text-[0.58rem] tracking-[0.14em] text-[var(--noor)]">TAKE A SEAT</span>
            </button>
          ))}
        </div>
      </section>
      </aside>
      </div>
    </div>
    </>
  );
}
