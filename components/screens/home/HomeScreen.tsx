"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Bookmark, GraduationCap, Landmark, Play, Radio, ScrollText, Sparkles, TrendingUp, Users,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { COURSES, LIVE, PEOPLE, POSTS, greetingFor, MULK_LESSONS } from "@/lib/data";
import { Avatar, Chip } from "@/components/ui/controls";
import { CoverArt, LightBar, LoadingRows, NoorHint, Ring, SectionTitle } from "@/components/app/kit";

/* ============================================================
   HOME — the intelligent morning room of IBAL.
   It knows the hour, the goal, the lesson left mid-breath.
   ============================================================ */

const PORTALS = [
  { id: "library", icon: Bookmark, label: "Library", note: "Books & research" },
  { id: "live", icon: Radio, label: "Live", note: "Halaqahs tonight" },
  { id: "groups", icon: Users, label: "Groups", note: "Your circles" },
  { id: "classroom", icon: GraduationCap, label: "Classroom", note: "Tasks & grades" },
  { id: "institution", icon: Landmark, label: "Institution", note: "Bayt al-ʿUlūm" },
  { id: "social/reels", icon: Play, label: "Shorts", note: "Knowledge in 30s" },
];

export default function HomeScreen() {
  const { user, go, enrolled, setNoorOpen } = useIBAL();
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 900);
    return () => clearTimeout(t);
  }, []);

  const hours = now.getHours();
  const greeting = greetingFor(hours);
  const firstName = user?.name.split(" ")[0] ?? "friend";
  const course = COURSES.find((c) => c.enrolled && c.progress) ?? COURSES[0];
  const lesson = MULK_LESSONS.find((l) => l.state === "current") ?? MULK_LESSONS[0];
  const minutesDone = 18;
  const goalPct = Math.round((minutesDone / (user?.goalMinutes ?? 30)) * 100);
  const liveNow = LIVE.find((l) => l.status === "live");
  const highlight = POSTS[0];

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

  return (
    <div className="flex flex-col gap-12">
      {/* greeting + goal */}
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.rise, ease: EASE.rise }} className="glass glass--prism grain relative overflow-hidden rounded-[var(--r-xl)] p-6 md:p-8">
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 h-40"
          style={{ background: "radial-gradient(70% 100% at 50% 0%, rgba(239,230,209,0.09), transparent 75%)" }}
        />
        <div className="relative flex flex-wrap items-center justify-between gap-8">
          <div className="min-w-0">
            <span className="kicker">{now.toLocaleDateString("en", { weekday: "long", day: "numeric", month: "long" }).toUpperCase()}</span>
            <h1 className="serif mt-2.5 text-[length:var(--t-h2)] leading-tight text-[var(--l-100)]">
              {greeting}, {firstName}.
            </h1>
            <p className="mono mt-3 text-[0.62rem] tracking-[0.18em] text-[var(--l-40)]">
              12-DAY STREAK · {minutesDone} OF {user?.goalMinutes ?? 30} MINUTES TODAY
            </p>
          </div>
          <Ring value={goalPct} size={92}>
            <span className="serif italic text-[1.3rem] text-[var(--noor-deep)]">{goalPct}%</span>
            <span className="mono mt-0.5 text-[0.5rem] tracking-[0.18em] text-[var(--l-20)]">OF TODAY</span>
          </Ring>
        </div>
      </motion.section>

      {/* continue learning */}
      <section>
        <SectionTitle kicker="LEFT MID-VERSE" title="Continue learning" action="My courses" onAction={() => go("learn")} />
        <motion.button
          whileHover={{ y: -3 }}
          transition={{ duration: DUR.swift, ease: EASE.glide }}
          onClick={() => go(`learn/lesson/${course.id}`)}
          className="glass grain group relative block w-full overflow-hidden rounded-[var(--r-lg)] p-6 text-left md:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Chip tone="noor">{course.category.toUpperCase()} · LESSON {lesson.n}</Chip>
            <span className="mono text-[0.6rem] tracking-[0.16em] text-[var(--l-20)]">{course.progress}% · {lesson.min} MIN</span>
          </div>
          <h3 className="serif mt-4 max-w-[26em] text-[1.55rem] leading-[1.2] text-[var(--l-100)]">{lesson.title}</h3>
          <p className="mono mt-1.5 text-[0.62rem] tracking-[0.16em] text-[var(--l-40)]">{course.title.toUpperCase()}</p>
          <div className="mt-5"><LightBar value={course.progress ?? 0} /></div>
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

      {/* live now */}
      {liveNow && (
      <section>
        <SectionTitle kicker="THE ROOM IS OPEN" title="Live now" action="All sessions" onAction={() => go("live")} />
        <motion.button
          whileHover={{ y: -3 }}
          transition={{ duration: DUR.swift, ease: EASE.glide }}
          onClick={() => go("live/waiting")}
          className="glass glass--veil grain flex min-h-[72px] w-full items-center gap-5 rounded-[var(--r-lg)] p-5.5 text-left"
        >
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="absolute inline-flex h-full w-full rounded-full opacity-60" style={{ background: "var(--live)", animation: "pulse-ring 1.6s ease-out infinite" }} />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full" style={{ background: "var(--live)", boxShadow: "0 0 12px rgba(226,138,118,0.8)" }} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="serif truncate text-[1.15rem] text-[var(--l-100)]">{liveNow.title}</p>
            <p className="mono mt-1.5 text-[0.6rem] tracking-[0.14em] text-[var(--l-40)]">
              {PEOPLE[liveNow.teacher]?.name?.toUpperCase() ?? ""} · {liveNow.room.toUpperCase()} · {liveNow.registered.toUpperCase()}
            </p>
          </div>
          <span className="mono shrink-0 rounded-full border border-[rgba(226,138,118,0.4)] px-4 py-2 text-[0.58rem] tracking-[0.16em] text-[var(--live)]">JOIN</span>
        </motion.button>
      </section>
      )}

      {/* noor suggestion */}
      <section>
        <SectionTitle kicker="NOOR, QUIETLY" title="While you were away" />
        <NoorHint text="You left a note at āyah 2 of al-Mulk unfinished — 'mercy precedes the rain it…'. Shall we close the thought?" />
      </section>

      {/* portals */}
      <section>
        <SectionTitle kicker="THE WHOLE OF IBAL" title="Rooms of the house" />
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
          {PORTALS.map((p, i) => (
            <motion.button
              key={p.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 * i, duration: DUR.glide, ease: EASE.rise }}
              whileHover={{ y: -3 }}
              onClick={() => go(p.id)}
              className="glass glass--veil grain group rounded-[var(--r-md)] p-5 text-left transition-colors duration-300 hover:bg-[rgba(255,255,255,0.05)]"
            >
              <p.icon size={17} strokeWidth={1.5} color="var(--noor)" />
              <p className="mt-3.5 text-[0.92rem] font-medium text-[var(--l-100)]">{p.label}</p>
              <p className="mono mt-1 text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">{p.note.toUpperCase()}</p>
            </motion.button>
          ))}
        </div>
      </section>

      {/* trending knowledge */}
      <section>
        <SectionTitle kicker="GATHERED LAST NIGHT" title="Knowledge, still warm" />
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: DUR.rise, ease: EASE.rise }}
          className="glass grain relative overflow-hidden rounded-[var(--r-lg)]"
        >
          <CoverArt seed="trending-dawn" className="h-40 w-full" />
          <div className="p-6">
            <Chip tone="noor">TRENDING IN TAFSĪR</Chip>
            <h3 className="serif mt-4 text-[1.3rem] leading-snug text-[var(--l-100)]">
              Why al-Ṭabarī declines to choose between two readings
            </h3>
            <p className="mt-2.5 max-w-[52ch] text-[0.88rem] leading-[1.7] text-[var(--l-40)]">
              A short essay on restraint in exegesis — the most-saved piece on IBAL this week.
            </p>
            <div className="mono mt-4 flex items-center gap-2 text-[0.6rem] tracking-[0.14em] text-[var(--l-40)]">
              <TrendingUp size={12} /> 1,204 SAVES · 6 MIN READ
            </div>
          </div>
        </motion.div>
      </section>

      {/* community highlight */}
      <section>
        <SectionTitle kicker="FROM THE CIRCLE" title="Voices today" action="Open Circle" onAction={() => go("social")} />
        <motion.button
          whileHover={{ y: -3 }}
          transition={{ duration: DUR.swift, ease: EASE.glide }}
          onClick={() => go("social")}
          className="glass glass--veil grain w-full rounded-[var(--r-lg)] p-6 text-left"
        >
          <div className="flex items-center gap-3.5">
            <Avatar initials={PEOPLE[highlight.author].initials} size={40} tone="noor" />
            <div>
              <p className="text-[0.9rem] font-medium text-[var(--l-100)]">{PEOPLE[highlight.author].name}</p>
              <p className="mono mt-0.5 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">{highlight.time === "NOW" ? "JUST NOW" : `${highlight.time} AGO`} · #{highlight.tag?.toUpperCase()}</p>
            </div>
          </div>
          <p className="mt-4 line-clamp-3 max-w-[62ch] text-[0.9rem] leading-[1.75] text-[var(--l-60)]">{highlight.body}</p>
        </motion.button>
      </section>

      {/* recommended */}
      <section>
        <SectionTitle kicker="SET BESIDE YOUR PATH" title="Recommended next" action="Discover" onAction={() => go("learn")} />
        <div className="flex snap-x gap-4 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-4" style={{ scrollbarWidth: "none" }}>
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
                  {PEOPLE[c.teacher]?.name?.toUpperCase() ?? ""} · {c.rating} RATING
                </p>
              </div>
            </motion.button>
          ))}
        </div>
      </section>

      {/* open noor */}
      <button
        onClick={() => setNoorOpen(true)}
        className="glass glass--veil flex min-h-[60px] w-full items-center gap-4 rounded-full px-6 text-left transition-all duration-300 hover:bg-[rgba(255,255,255,0.05)] active:scale-[0.99]"
        style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.18)" }}
      >
        <Sparkles size={16} color="var(--noor)" />
        <span className="flex-1 text-[0.88rem] text-[var(--l-60)]">Anything on your mind before the day ends?</span>
        <span className="mono text-[0.58rem] tracking-[0.16em] text-[var(--noor)]">ASK NOOR</span>
      </button>
    </div>
  );
}
