"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Bell, Bookmark, Clock, GraduationCap, Landmark, MessagesSquare, Play, Radio, ScrollText, Search, ShieldCheck, Sparkles, TrendingUp, Users, UsersRound,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { celebrate } from "@/lib/celebrate";
import { COURSES, LIVE, PEOPLE, POSTS, greetingFor, MULK_LESSONS } from "@/lib/data-core";
import { Avatar, Chip } from "@/components/ui/controls";
import { PORTALS } from "@/lib/roles";
import { CoverArt, LightBar, LoadingRows, NoorHint, Ring, SectionTitle } from "@/components/app/kit";

/* ============================================================
   THE STUDENT'S MORNING ROOM — the learner's own home.
   It knows the hour, the goal, the lesson left mid-breath.
   Continue learning first; today's halaqah, tasks, progress,
   streaks and bookmarks follow — no distraction before the
   lesson. The portals are the rooms a student is offered.
   ============================================================ */

/* portal icons resolve by name from the role registry */
const PORTAL_ICONS: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>> = {
  Bookmark, Radio, Users, UsersRound, GraduationCap, Clock, Play, MessagesSquare, Landmark, ShieldCheck,
};

export default function StudentHome() {
  const { user, go, enrolled, setNoorOpen, setSearchOpen, unreadNotifs, streak, lessonDone, activityDays } = useIBAL();
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 220);
    return () => clearTimeout(t);
  }, []);

  const hours = now.getHours();
  const greeting = greetingFor(hours);
  const firstName = user?.name && user.name !== "Guest" ? user.name.split(" ")[0] : "friend";
  /* the account's real enrollment decides what "continue" means —
     a fresh account is enrolled in nothing, and no course exists
     until a real teacher publishes one */
  const enrolledCourse = COURSES.find((c) => enrolled[c.id]) ?? null;
  const course = enrolledCourse;
  const courseLessons: { id: string; n: number; title: string; min: number }[] = course
    ? (course.id === "mulk" ? MULK_LESSONS : MULK_LESSONS.map((l, i) => ({ ...l, id: `${course.id}-l${l.n}` })))
    : [];
  const doneInCourse = courseLessons.filter((l) => lessonDone[l.id]).length;
  const lesson = courseLessons.find((l) => !lessonDone[l.id]) ?? courseLessons[0];
  const coursePct = enrolledCourse && courseLessons.length ? Math.round((doneInCourse / courseLessons.length) * 100) : 0;
  /* the honest numbers — the streak the hand earned, the minutes truly given today */
  const streakDays = streak.current;
  const todayKey = now.toISOString().slice(0, 10);
  const minutesDone = Math.min(activityDays[todayKey] ?? 0, user?.goalMinutes ?? 30);
  const goalPct = Math.round((minutesDone / (user?.goalMinutes ?? 30)) * 100);

  /* the day's goal met is a moment worth one breath of light —
     once a day, never more (the engine keeps the key) */
  useEffect(() => {
    if (goalPct >= 100) {
      const day = new Date().toISOString().slice(0, 10);
      celebrate({
        key: `goal-${day}`,
        eyebrow: `TODAY'S GOAL · ${user?.goalMinutes ?? 30} MINUTES`,
        title: "The day's light is kept.",
        lines: ["Every minute you gave stands in the record now. The streak continues because you returned."],
        share: {
          id: "daily-goal",
          eyebrow: "THE STREAK CONTINUES",
          title: "Another day of light kept",
          sub: "The chain holds because today was kept too.",
          stat: String(Math.max(streakDays, 1)),
          statLabel: "NIGHTS IN A ROW",
        },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goalPct]);
  /* the next gathering is honest scheduling — a room is open only
     when a real host has opened it (Live, from the desk) */
  const nextGathering = LIVE[0];
  const highlight = POSTS[0];
  const portalList = PORTALS[user?.role ?? "student"];

  if (loading) {
    return (
      <div className="pt-4">
        <div className="glass glass--veil rounded-[var(--r-lg)] p-7">
          <div className="shimmer-text serif text-[1.6rem]">Gathering your morning…</div>
        </div>
        <div className="mt-6"><LoadingRows n={3} /></div>
      </div>
    );
  }

  /* ---- the pieces, so the phone and the desk can each compose them ---- */

  const headerRow = (
    <div className="flex items-center justify-between">
      <span className="kicker">{now.toLocaleDateString("en", { weekday: "long", day: "numeric", month: "long" }).toUpperCase()}</span>
      <div className="flex items-center gap-0.5 lg:hidden">
        <button
          onClick={() => setSearchOpen(true)}
          aria-label="Search"
          className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.06)] active:scale-95"
        >
          <Search size={18} strokeWidth={1.6} color="var(--l-60)" />
        </button>
        <button
          onClick={() => go("messages")}
          aria-label="Messages"
          className="relative flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.06)] active:scale-95"
        >
          <MessagesSquare size={18} strokeWidth={1.6} color="var(--l-60)" />
        </button>
        <button
          onClick={() => window.dispatchEvent(new CustomEvent("ibal:notifs"))}
          aria-label={unreadNotifs ? `Notifications — ${unreadNotifs} unread` : "Notifications"}
          className="relative flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.06)] active:scale-95"
        >
          <Bell size={18} strokeWidth={1.6} color="var(--l-60)" />
          {unreadNotifs > 0 && (
            <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full" style={{ background: "var(--noor)", boxShadow: "0 0 8px 1px rgba(239,230,209,0.8)" }} />
          )}
        </button>
        <button
          onClick={() => go("profile")}
          aria-label={`Profile — ${user?.name ?? "account"}`}
          className="ml-1 flex h-10 w-10 items-center justify-center rounded-full transition-transform hover:scale-105 active:scale-95"
        >
          <Avatar initials={user?.initials ?? "—"} size={34} tone="noor" />
        </button>
      </div>
    </div>
  );

  const greetingBlock = (
    <div className="flex items-end justify-between gap-6">
      <div className="min-w-0">
        <h1 className="serif text-[length:var(--t-h2)] leading-tight text-[var(--l-100)]">
          {greeting}, {firstName}.
        </h1>
        <p className="mono mt-3 text-[0.62rem] tracking-[0.18em] text-[var(--l-40)]">
          {streakDays > 1 ? `${streakDays}-DAY STREAK` : "DAY ONE — THE STREAK STARTS NOW"} · {minutesDone} OF {user?.goalMinutes ?? 30} MINUTES TODAY
        </p>
      </div>
      <Ring value={goalPct} size={84}>
        <span className="serif italic text-[1.2rem] text-[var(--noor-deep)]">{goalPct}%</span>
        <span className="mono mt-0.5 text-[0.48rem] tracking-[0.18em] text-[var(--l-20)]">OF TODAY</span>
      </Ring>
    </div>
  );

  const continueCard = course ? (
    <section>
      <SectionTitle kicker="LEFT MID-VERSE" title="Continue learning" action="My courses" onAction={() => go("learn")} />
      <motion.button
        whileHover={{ y: -3 }}
        transition={{ duration: DUR.swift, ease: EASE.glide }}
        onClick={() => go(enrolledCourse ? `learn/lesson/${course.id}` : `learn/course/${course.id}`)}
        className="glass grain group relative block w-full overflow-hidden rounded-[var(--r-lg)] p-6 text-left md:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Chip tone="noor">{course.category.toUpperCase()}{lesson ? ` · LESSON ${lesson.n}` : ""}</Chip>
          <span className="mono text-[0.6rem] tracking-[0.16em] text-[var(--l-20)]">{enrolledCourse ? `${coursePct}% · ` : ""}{lesson.min} MIN</span>
        </div>
        <h3 className="serif mt-4 max-w-[26em] text-[1.55rem] leading-[1.2] text-[var(--l-100)]">{lesson?.title ?? course.title}</h3>
        <p className="mono mt-1.5 text-[0.62rem] tracking-[0.16em] text-[var(--l-40)]">{course.title.toUpperCase()}</p>
        {enrolledCourse && <div className="mt-5"><LightBar value={coursePct} /></div>}
        <div className="mt-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Avatar initials={PEOPLE[course.teacher]?.initials ?? "IB"} size={36} />
            <div>
              <p className="text-[0.84rem] font-medium text-[var(--l-100)]">{PEOPLE[course.teacher]?.name ?? "Your teacher"}</p>
              <p className="mono mt-0.5 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">{course.lang} · WITH NOOR NOTES</p>
            </div>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-full transition-transform duration-300 group-hover:scale-105" style={{ background: "var(--l-100)", boxShadow: "0 0 24px -4px rgba(239,230,209,0.55)" }}>
            <Play size={16} color="var(--s-2)" fill="var(--s-2)" className="ml-0.5" />
          </span>
        </div>
      </motion.button>
    </section>
  ) : (
    <section>
      <SectionTitle kicker="THE SHELF WAITS" title="Continue learning" />
      <div className="glass glass--veil grain rounded-[var(--r-lg)] p-6">
        <p className="text-[0.92rem] leading-[1.8] text-[var(--l-60)]">
          No course is published yet. When the platform's first real teacher opens a course, the path continues from here — your record, your place, your pace.
        </p>
      </div>
    </section>
  );

  const liveNowCard = (
    <section>
      <SectionTitle kicker="THE NEXT GATHERING" title="The house's schedule" action="All sessions" onAction={() => go("live")} />
      <motion.button
        whileHover={{ y: -3 }}
        transition={{ duration: DUR.swift, ease: EASE.glide }}
        onClick={() => go(nextGathering.id === "seminar" ? "seminar" : "live/waiting")}
        className="glass glass--veil grain flex min-h-[72px] w-full items-center gap-5 rounded-[var(--r-lg)] p-5.5 text-left"
      >
        <span className="relative flex h-2.5 w-2.5 shrink-0">
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full" style={{ background: "var(--noor)", boxShadow: "0 0 12px rgba(239,230,209,0.6)" }} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="serif truncate text-[1.15rem] text-[var(--l-100)]">{nextGathering.title}</p>
          <p className="mono mt-1.5 text-[0.6rem] tracking-[0.14em] text-[var(--l-40)]">
            {PEOPLE[nextGathering.teacher]?.name?.toUpperCase() ?? ""} · {nextGathering.room.toUpperCase()} · {nextGathering.when.toUpperCase()}
          </p>
        </div>
        <span className="mono shrink-0 rounded-full border border-[rgba(239,230,209,0.3)] px-4 py-2 text-[0.58rem] tracking-[0.16em] text-[var(--noor)]">{nextGathering.status === "soon" ? "SOON" : "SCHEDULED"}</span>
      </motion.button>
    </section>
  );

  /* the hint is computed from the account's own record — Noor never
     invents a memory of something that did not happen */
  const noorHintText = enrolledCourse && lesson && doneInCourse > 0
    ? `You completed ${doneInCourse} ${doneInCourse === 1 ? "lesson" : "lessons"} of ${enrolledCourse.title} so far — the next one, “${lesson.title}”, opens when you are. Shall we close it?`
    : "Noor keeps your notes, cites its sources and answers with the ledger you build here. The first question is yours to ask.";
  const noorHintCard = (
    <section>
      <SectionTitle kicker="NOOR, QUIETLY" title="While you were away" />
      <NoorHint text={noorHintText} />
    </section>
  );

  const portalsGrid = (compact = false) => (
    <div className={`grid ${compact ? "grid-cols-2 gap-2.5" : "grid-cols-2 gap-3.5 sm:grid-cols-3"}`}>
      {portalList.map((p, i) => {
        const PIcon = PORTAL_ICONS[p.icon] ?? Bookmark;
        return (
          <motion.button
            key={p.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 * i, duration: DUR.glide, ease: EASE.rise }}
            whileHover={{ y: -3 }}
            onClick={() => go(p.id)}
            className={`glass glass--veil grain group rounded-[var(--r-md)] text-left transition-colors duration-300 hover:bg-[rgba(255,255,255,0.05)] ${compact ? "p-4" : "p-5"}`}
          >
            <PIcon size={compact ? 15 : 17} strokeWidth={1.5} color="var(--noor)" />
            <p className={`mt-3 font-medium text-[var(--l-100)] ${compact ? "text-[0.84rem]" : "text-[0.92rem]"}`}>{p.label}</p>
            <p className="mono mt-1 truncate text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">{p.note.toUpperCase()}</p>
          </motion.button>
        );
      })}
    </div>
  );

  const trendingCard = (
    <section>
      <SectionTitle kicker="FROM THE LIBRARY" title="Kept in the light" />
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: DUR.rise, ease: EASE.rise }}
        className="glass grain relative overflow-hidden rounded-[var(--r-lg)]"
      >
        <CoverArt seed="trending-dawn" className="h-40 w-full" />
        <div className="p-6">
          <Chip tone="noor">ESSAY · LIBRARY</Chip>
          <h3 className="serif mt-4 text-[1.3rem] leading-snug text-[var(--l-100)]">
            Why al-Ṭabarī declines to choose between two readings
          </h3>
          <p className="mt-2.5 max-w-[52ch] text-[0.88rem] leading-[1.7] text-[var(--l-40)]">
            A short essay on restraint in exegesis — restraint itself a way of reading.
          </p>
          <div className="mono mt-4 flex items-center gap-2 text-[0.6rem] tracking-[0.14em] text-[var(--l-40)]">
            <TrendingUp size={12} /> 6 MIN READ
          </div>
        </div>
      </motion.div>
    </section>
  );

  const voicesCard = highlight ? (
    <section>
      <SectionTitle kicker="FROM THE CIRCLE" title="Voices today" action="Open Circle" onAction={() => go("social")} />
      <motion.button
        whileHover={{ y: -3 }}
        transition={{ duration: DUR.swift, ease: EASE.glide }}
        onClick={() => go("social")}
        className="glass glass--veil grain w-full rounded-[var(--r-lg)] p-6 text-left"
      >
        <div className="flex items-center gap-3.5">
          <Avatar initials={PEOPLE[highlight.author]?.initials ?? highlight.author.slice(0, 2).toUpperCase()} size={40} tone="noor" />
          <div>
            <p className="text-[0.9rem] font-medium text-[var(--l-100)]">{PEOPLE[highlight.author]?.name ?? highlight.author}</p>
            <p className="mono mt-0.5 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">{highlight.day.toUpperCase()} · #{highlight.tag?.toUpperCase()}</p>
          </div>
        </div>
        <p className="mt-4 line-clamp-3 max-w-[62ch] text-[0.9rem] leading-[1.75] text-[var(--l-60)]">{highlight.body}</p>
      </motion.button>
    </section>
  ) : (
    <section>
      <SectionTitle kicker="FROM THE CIRCLE" title="Voices today" action="Open Circle" onAction={() => go("social")} />
      <div className="glass glass--veil grain rounded-[var(--r-lg)] p-6">
        <p className="text-[0.92rem] leading-[1.8] text-[var(--l-60)]">
          The Circle is quiet — no voice has written yet. The first word belongs to a real hand; none is invented in its place.
        </p>
      </div>
    </section>
  );

  const recommendedRow = (
    <section>
      <SectionTitle kicker="SET BESIDE YOUR PATH" title="Recommended next" action="Discover" onAction={() => go("learn")} />
      <div className="flex snap-x gap-4 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-2" style={{ scrollbarWidth: "none" }}>
        {COURSES.filter((c) => !enrolled[c.id]).slice(0, 4).map((c) => (
          <motion.button
            key={c.id}
            whileHover={{ y: -3 }}
            transition={{ duration: DUR.swift, ease: EASE.glide }}
            onClick={() => go(`learn/course/${c.id}`)}
            className="glass grain w-[250px] shrink-0 snap-start overflow-hidden rounded-[var(--r-md)] text-left sm:w-auto"
          >
            <CoverArt seed={c.id} className="h-28 w-full" />
            <div className="p-5">
              <span className="mono text-[0.56rem] tracking-[0.16em] text-[var(--noor-deep)]">{c.category.toUpperCase()}</span>
              <h3 className="serif mt-2 line-clamp-2 text-[1.05rem] leading-snug text-[var(--l-100)]">{c.title}</h3>
              <p className="mono mt-2.5 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">
                {PEOPLE[c.teacher]?.name?.toUpperCase() ?? ""} · {c.level.toUpperCase()}
              </p>
            </div>
          </motion.button>
        ))}
      </div>
    </section>
  );

  const askNoor = (
    <button
      onClick={() => setNoorOpen(true)}
      className="glass glass--veil flex min-h-[60px] w-full items-center gap-4 rounded-full px-6 text-left transition-all duration-300 hover:bg-[rgba(255,255,255,0.05)] active:scale-[0.99]"
      style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.18)" }}
    >
      <Sparkles size={16} color="var(--noor)" />
      <span className="flex-1 text-[0.88rem] text-[var(--l-60)]">Anything on your mind before the day ends?</span>
      <span className="mono text-[0.58rem] tracking-[0.16em] text-[var(--noor)]">ASK NOOR</span>
    </button>
  );

  return (
    <div className="flex flex-col gap-10">
      {headerRow}
      {greetingBlock}

      {/* ---- desktop: two panels — your path, and the house's pulse ---- */}
      <div className="lg:grid lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_340px] lg:gap-12 lg:items-start">
        <div className="flex min-w-0 flex-col gap-10">
          {continueCard}
          {liveNowCard}
          {recommendedRow}
          <div className="lg:hidden flex flex-col gap-10">
            {noorHintCard}
            <section>
              <SectionTitle kicker="THE WHOLE OF IBAL" title="Rooms of the house" />
              {portalsGrid(false)}
            </section>
            {trendingCard}
            {voicesCard}
            {askNoor}
          </div>
        </div>

        <aside className="hidden flex-col gap-10 lg:flex">
          {noorHintCard}
          <section>
            <SectionTitle kicker="THE WHOLE OF IBAL" title="Rooms of the house" />
            {portalsGrid(true)}
          </section>
          {voicesCard}
          {trendingCard}
        </aside>
      </div>

      <div className="lg:hidden">{askNoor}</div>
      <div className="hidden lg:block">{askNoor}</div>
    </div>
  );
}
