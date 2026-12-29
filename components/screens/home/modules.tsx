"use client";

/* ============================================================
   THE DASHBOARD MODULES — Lumen v2's command centre parts.
   One module = one section with one job, reading the store's
   REAL shelves (the server's own truth) — never a demo array.
   The composer (HomeScreen) decides which modules a role sees
   and in what order; a module never asks who is looking.
   Laws:
   - every number is real (streak, minutes, counts, shelves)
   - an empty shelf is a written sentence, not a blank panel
   - nothing renders a control the role cannot exercise
   ============================================================ */

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  BookOpen, CalendarDays, GraduationCap, Library, MessagesSquare, Radio,
  ScrollText, ShieldCheck, Sparkles, TrendingUp, Users, UsersRound, Bookmark, Clock, Play, Compass,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { Avatar, Chip } from "@/components/ui/controls";
import {
  ActionTile, BarSeries, EmptyState, Meter, NotifRow, Ring, SectionTitle, StatusDot,
} from "@/components/app/kit";

/* the day-of-week slice the activity heatmap's week asks for */
const DAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];

/* ------------------------------------------------------------
   1 · THE MORNING LIGHT — greeting, goal ring, streak, actions
   ------------------------------------------------------------ */
export function MorningLight() {
  const { user, streak, activityDays, setNoorOpen, go } = useIBAL();
  const [now] = useState(new Date());
  const firstName = user?.name && user.name !== "Guest" ? user.name.split(" ")[0] : "friend";
  const todayKey = now.toISOString().slice(0, 10);
  const goal = user?.goalMinutes ?? 30;
  const minutesDone = Math.min(activityDays[todayKey] ?? 0, goal);
  const goalPct = Math.round((minutesDone / goal) * 100);
  const hour = now.getHours();
  const greeting = hour < 5 ? "A quiet night" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : hour < 20 ? "Good evening" : "A blessed night";

  /* the week behind the streak — seven honest columns */
  const week = useMemo(() => {
    const days: number[] = [];
    const labels: string[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86400000);
      const k = d.toISOString().slice(0, 10);
      days.push(activityDays[k] ?? 0);
      labels.push(DAY_LETTERS[d.getDay()]);
    }
    return { days, labels };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activityDays]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-6">
        <div className="min-w-0">
          <h1 className="serif text-[length:var(--t-h2)] leading-tight text-[var(--l-100)]">
            {greeting}, {firstName}.
          </h1>
          <p className="mono mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.62rem] tracking-[0.18em] text-[var(--l-40)]">
            <span>{now.toLocaleDateString("en", { weekday: "long", day: "numeric", month: "long" }).toUpperCase()}</span>
            <span className="inline-flex items-center gap-1.5">
              <StatusDot tone={streak.current > 0 ? "ok" : "quiet"} />
              {streak.current > 0 ? `${streak.current}-DAY STREAK · BEST ${streak.best}` : "THE STREAK STARTS TODAY"}
            </span>
            <span>{minutesDone} OF {goal} MINUTES TODAY</span>
          </p>
        </div>
        <Ring value={goalPct} size={84}>
          <span className="serif italic text-[1.2rem] text-[var(--noor-deep)]">{goalPct}%</span>
          <span className="mono mt-0.5 text-[0.48rem] tracking-[0.18em] text-[var(--l-20)]">OF TODAY</span>
        </Ring>
      </div>

      <div className="glass glass--veil grain flex flex-wrap items-center gap-6 rounded-[var(--r-lg)] p-5">
        <div className="min-w-[180px] flex-1">
          <Meter value={minutesDone} max={goal} label="Today's goal" sublabel={`${minutesDone} / ${goal} min`} tone={goalPct >= 100 ? "ok" : "noor"} />
        </div>
        <div className="flex items-center gap-4">
          <div>
            <span className="mono block text-[0.56rem] tracking-[0.16em] text-[var(--l-40)] uppercase">This week</span>
            <div className="mt-1.5"><BarSeries values={week.days} labels={week.labels} ariaLabel="Minutes studied each day this week" /></div>
          </div>
        </div>
        <div className="ml-auto flex gap-2.5">
          <ActionTile icon={<Sparkles size={16} />} label="Ask Noor" sub="AI · cited" onClick={() => setNoorOpen(true)} tone="ai" />
          <ActionTile icon={<Compass size={16} />} label="Discover" sub="courses" onClick={() => go("learn")} />
          <ActionTile icon={<BookOpen size={16} />} label="Qurʾān" sub="read & memorise" onClick={() => go("quran")} />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------
   2 · CONTINUE LEARNING — the real shelf, the real place
   ------------------------------------------------------------ */
export function ContinueLearning() {
  const { courses, enrolled, studies, go, studyLoaded } = useIBAL();
  const myCourses = courses.filter((c) => enrolled[c.id] || studies.enrolled[c.id]);
  const current = myCourses.length ? myCourses[0] : null;

  if (!current) {
    return (
      <section>
        <SectionTitle kicker="THE SHELF WAITS" title="Continue learning" action="Discover" onAction={() => go("learn")} />
        {studyLoaded ? (
          <EmptyState
            icon={GraduationCap}
            title="No course is yours yet."
            hint="When you enrol in a course, it opens from here — your place, your pace, your record."
            action="Find a course" onAction={() => go("learn")}
          />
        ) : (
          <div className="glass glass--veil rounded-[var(--r-lg)] p-6"><span className="kicker">GATHERING YOUR SHELF…</span></div>
        )}
      </section>
    );
  }

  const pct = studies.enrolled[current.id]?.pct ?? (enrolled[current.id] ? 0 : 0);
  const currentN = studies.enrolled[current.id]?.currentN ?? 1;
  return (
    <section>
      <SectionTitle kicker="LEFT MID-VERSE" title="Continue learning" action="My courses" onAction={() => go("learn")} />
      <motion.button
        whileHover={{ y: -3 }}
        transition={{ duration: DUR.swift, ease: EASE.glide }}
        onClick={() => go(`learn/course/${current.id}`)}
        className="glass grain group relative block w-full overflow-hidden rounded-[var(--r-lg)] p-6 text-left md:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Chip tone="noor">{(current.category ?? "COURSE").toUpperCase()} · LESSON {currentN}</Chip>
          <span className="mono text-[0.6rem] tracking-[0.16em] text-[var(--l-20)]">{pct}% COMPLETE</span>
        </div>
        <h3 className="serif mt-4 max-w-[26em] text-[1.55rem] leading-[1.2] text-[var(--l-100)]">{current.title}</h3>
        <p className="mono mt-1.5 text-[0.62rem] tracking-[0.16em] text-[var(--l-40)]">{current.lessonMin} MIN LESSONS · {current.lang.toUpperCase()}</p>
        <div className="mt-5"><Meter value={pct} label="Course progress" sublabel={`${pct}%`} tone="noor" /></div>
        <div className="mt-5 flex items-center justify-between">
          <span className="mono text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">
            {Object.values(studies.completions).filter(Boolean).length} LESSONS KEPT SO FAR
          </span>
          <span className="flex h-11 w-11 items-center justify-center rounded-full transition-transform duration-300 group-hover:scale-105" style={{ background: "var(--l-100)", boxShadow: "0 0 24px -4px rgba(239,230,209,0.55)" }}>
            <Play size={16} color="var(--s-2)" fill="var(--s-2)" className="ml-0.5" />
          </span>
        </div>
      </motion.button>
    </section>
  );
}

/* ------------------------------------------------------------
   3 · THE LIVE HOUSE — real sessions from the platform's ledger
   ------------------------------------------------------------ */
export function LiveHouse() {
  const { liveSessions, go } = useIBAL();
  const live = liveSessions.filter((s) => s.status === "live");
  const soon = liveSessions.filter((s) => s.status === "soon").slice(0, 2);

  return (
    <section>
      <SectionTitle kicker={live.length ? "ON AIR NOW" : "THE NEXT GATHERINGS"} title="The live house" action="All sessions" onAction={() => go("live")} />
      {live.length === 0 && soon.length === 0 ? (
        <EmptyState
          icon={Radio}
          title="No gathering is scheduled yet."
          hint="When a teacher opens a hall — a halaqah, a seminar, a reading — it stands here, and the seat is yours to hold."
          action="Visit the live hall" onAction={() => go("live")}
        />
      ) : (
        <div className="flex flex-col gap-3">
          {live.map((s) => (
            <motion.button key={s.id} whileHover={{ y: -2 }} transition={{ duration: DUR.swift, ease: EASE.glide }}
              onClick={() => go("live/waiting/" + s.id)}
              className="glass grain flex min-h-[72px] w-full items-center gap-5 rounded-[var(--r-lg)] p-5 text-left"
            >
              <span className="flex shrink-0 items-center gap-2"><StatusDot tone="live" pulse /><span className="mono text-[0.6rem] tracking-[0.16em]" style={{ color: "var(--live)" }}>LIVE</span></span>
              <div className="min-w-0 flex-1">
                <p className="serif truncate text-[1.12rem] text-[var(--l-100)]">{s.title}</p>
                <p className="mono mt-1.5 text-[0.6rem] tracking-[0.14em] text-[var(--l-40)]">{s.hostName.toUpperCase()} · OPEN NOW</p>
              </div>
              <span className="mono shrink-0 rounded-full border px-4 py-2 text-[0.58rem] tracking-[0.16em]" style={{ borderColor: "color-mix(in srgb, var(--live) 40%, transparent)", color: "var(--live)" }}>JOIN</span>
            </motion.button>
          ))}
          {soon.map((s) => (
            <motion.button key={s.id} whileHover={{ y: -2 }} transition={{ duration: DUR.swift, ease: EASE.glide }}
              onClick={() => go("live/waiting/" + s.id)}
              className="glass glass--veil grain flex min-h-[72px] w-full items-center gap-5 rounded-[var(--r-lg)] p-5 text-left"
            >
              <Clock size={16} strokeWidth={1.6} className="shrink-0 text-[var(--l-40)]" />
              <div className="min-w-0 flex-1">
                <p className="serif truncate text-[1.12rem] text-[var(--l-100)]">{s.title}</p>
                <p className="mono mt-1.5 text-[0.6rem] tracking-[0.14em] text-[var(--l-40)]">
                  {s.hostName.toUpperCase()} · {new Date(s.startsAt).toLocaleString("en", { weekday: "short", hour: "2-digit", minute: "2-digit" }).toUpperCase()}
                </p>
              </div>
              <span className="mono shrink-0 rounded-full border border-[rgba(239,230,209,0.3)] px-4 py-2 text-[0.58rem] tracking-[0.16em] text-[var(--noor)]">HOLD A SEAT</span>
            </motion.button>
          ))}
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------
   4 · THE QURʾĀN DOOR — reading and memorisation, really kept
   ------------------------------------------------------------ */
export function QuranDoor() {
  const { go } = useIBAL();
  /* the reader's own recents — the last surah this hand opened */
  const [lastRead, setLastRead] = useState<{ n: number; name: string } | null>(null);
  useEffect(() => {
    try {
      const raw = localStorage.getItem("ibal.quran.recents.v1");
      if (raw) {
        const arr = JSON.parse(raw) as { n: number; name: string }[];
        if (Array.isArray(arr) && arr.length) setLastRead(arr[0]);
      }
    } catch { /* first visit */ }
  }, []);

  return (
    <section>
      <SectionTitle kicker="THE BOOK" title="The Qurʾān door" action="Open the reader" onAction={() => go("quran")} />
      <motion.button whileHover={{ y: -3 }} transition={{ duration: DUR.swift, ease: EASE.glide }}
        onClick={() => go(lastRead ? `quran/surah/${lastRead.n}` : "quran")}
        className="glass glass--veil grain w-full rounded-[var(--r-lg)] p-6 text-left"
      >
        <div dir="rtl" className="arabic text-[length:var(--t-ayah)] leading-[2.05] text-[var(--noor)]">نُورٌ عَلَىٰ نُورٍ</div>
        <p className="mono mt-3 text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">LIGHT UPON LIGHT · AN-NŪR 24:40</p>
        <div className="mt-4">
          {lastRead ? (
            <p className="text-[0.9rem] text-[var(--l-80)]">
              You were reading <span className="text-[var(--l-100)]">Sūrah {lastRead.name}</span> — the page opens where you left it.
            </p>
          ) : (
            <p className="text-[0.9rem] leading-[1.8] text-[var(--l-60)]">
              114 surahs wait, typeset with care, with translations, tafsīr doors and a memorisation plan the account keeps.
            </p>
          )}
        </div>
      </motion.button>
    </section>
  );
}

/* ------------------------------------------------------------
   5 · KEPT IN THE LIGHT — saved content across the platform
   ------------------------------------------------------------ */
export function SavedShelf() {
  const { saved, courses, library, reels, go } = useIBAL();
  const savedCourses = courses.filter((c) => saved["course:" + c.id] || saved[c.id]);
  const savedLib = library.filter((l) => saved["library_item:" + l.id] || saved[l.id]);
  const savedReels = reels.filter((r) => saved["reel:" + r.id] || saved[r.id]);
  const total = savedCourses.length + savedLib.length + savedReels.length;

  return (
    <section>
      <SectionTitle kicker="YOUR MARKS" title="Kept in the light" />
      {total === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="Nothing is kept yet."
          hint="The keep-mark rides every course, library shelf, reel and lesson — what you save stands here, on your account, on every device."
        />
      ) : (
        <div className="flex snap-x gap-4 overflow-x-auto pb-2" style={{ scrollbarWidth: "none" }}>
          {savedCourses.slice(0, 6).map((c) => (
            <button key={c.id} onClick={() => go(`learn/course/${c.id}`)} className="glass glass--veil w-[200px] shrink-0 snap-start rounded-[var(--r-md)] p-5 text-left">
              <GraduationCap size={15} color="var(--noor)" />
              <p className="serif mt-3 line-clamp-2 text-[1rem] text-[var(--l-100)]">{c.title}</p>
              <p className="mono mt-2 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">COURSE</p>
            </button>
          ))}
          {savedLib.slice(0, 6).map((l) => (
            <button key={l.id} onClick={() => go(`library/reader/${l.id}`)} className="glass glass--veil w-[200px] shrink-0 snap-start rounded-[var(--r-md)] p-5 text-left">
              <Library size={15} color="var(--noor)" />
              <p className="serif mt-3 line-clamp-2 text-[1rem] text-[var(--l-100)]">{l.title}</p>
              <p className="mono mt-2 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">{l.kind.toUpperCase()}</p>
            </button>
          ))}
          {savedReels.slice(0, 6).map((r) => (
            <button key={r.id} onClick={() => go(`social/reel/${r.id}`)} className="glass glass--veil w-[200px] shrink-0 snap-start rounded-[var(--r-md)] p-5 text-left">
              <TrendingUp size={15} color="var(--noor)" />
              <p className="serif mt-3 line-clamp-2 text-[1rem] text-[var(--l-100)]">{r.caption || "A reel"}</p>
              <p className="mono mt-2 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">REEL</p>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------
   6 · FROM THE CIRCLE — community pulse (real posts only)
   ------------------------------------------------------------ */
export function CommunityPulse() {
  const { feedPosts, people, go } = useIBAL();
  return (
    <section>
      <SectionTitle kicker="FROM THE CIRCLE" title="Voices today" action="Open the Circle" onAction={() => go("social")} />
      {feedPosts.length === 0 ? (
        <EmptyState
          icon={Users}
          title="The Circle is quiet."
          hint="No voice has written yet. The first word belongs to a real hand — none is invented in its place."
          action="Raise your voice" onAction={() => go("social")}
        />
      ) : (
        <div className="flex flex-col gap-3">
          {feedPosts.slice(0, 3).map((p) => {
            const person = people[p.author];
            return (
              <button key={p.id} onClick={() => go("social")}
                className="glass glass--veil grain w-full rounded-[var(--r-md)] p-5 text-left transition-colors hover:bg-[rgba(255,255,255,0.04)]">
                <div className="flex items-center gap-3.5">
                  <Avatar initials={person?.initials ?? p.author.slice(0, 2).toUpperCase()} size={36} tone="noor" />
                  <div className="min-w-0">
                    <p className="truncate text-[0.86rem] font-medium text-[var(--l-100)]">{person?.name ?? p.author}</p>
                    <p className="mono mt-0.5 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">{p.day.toUpperCase()}{p.tag ? ` · #${p.tag.toUpperCase()}` : ""}</p>
                  </div>
                </div>
                <p className="mt-3 line-clamp-3 max-w-[62ch] text-[0.88rem] leading-[1.7] text-[var(--l-60)]">{p.body}</p>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------
   7 · THE ANNOUNCEMENTS BOARD — words kept by teachers
   ------------------------------------------------------------ */
export function Announcements() {
  const { announcements, user } = useIBAL();
  const mine = announcements.filter((a) => a.to.includes(user?.role ?? "student")).slice(0, 3);
  if (mine.length === 0) return null; /* the board stays private when it has nothing to say */
  return (
    <section>
      <SectionTitle kicker="THE BOARD" title="Announcements" />
      <div className="flex flex-col gap-3">
        {mine.map((a) => (
          <div key={a.id} className="glass glass--veil grain rounded-[var(--r-md)] p-5">
            <p className="text-[0.9rem] leading-[1.7] text-[var(--l-80)]">{a.text}</p>
            <p className="mono mt-2.5 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">{new Date(a.at).toLocaleDateString("en", { day: "numeric", month: "short" }).toUpperCase()}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------
   8 · THE NOTIFICATION DIGEST — what the platform kept for you
   ------------------------------------------------------------ */
export function NotifDigest() {
  const { notifItems, unreadNotifs, markNotifsRead, go } = useIBAL();
  if (notifItems.length === 0) return null;
  const top = notifItems.slice(0, 4);
  return (
    <section>
      <SectionTitle
        kicker={unreadNotifs ? `${unreadNotifs} UNREAD` : "ALL READ"}
        title="Kept for you"
        action={unreadNotifs ? "Mark read" : undefined}
        onAction={unreadNotifs ? (() => markNotifsRead()) : undefined}
      />
      <div className="glass glass--veil overflow-hidden rounded-[var(--r-lg)]">
        {top.map((n) => (
          <NotifRow
            key={n.id}
            title={n.title}
            body={n.body}
            ts={new Date(n.ts).toLocaleDateString("en", { day: "numeric", month: "short" })}
            unread={!n.read}
            onClick={() => { if (n.link) go(n.link); }}
          />
        )).flatMap((row, i) => (i < top.length - 1 ? [row, <div key={"h" + String(i)} className="hairline mx-4" />] : [row]))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------
   9 · THE TEACHER'S DESK — teaching activity, honestly counted
   ------------------------------------------------------------ */
export function TeacherDesk() {
  const { user, courses, liveSessions, go } = useIBAL();
  const myCourses = courses.filter((c) => c.teacherId === user?.id || c.mine);
  const mySessions = liveSessions.filter((s) => s.mine || s.hostId === user?.id);
  const liveNow = mySessions.filter((s) => s.status === "live");

  return (
    <section>
      <SectionTitle kicker="YOUR TEACHING" title="The teacher's desk" action="Open the Studio" onAction={() => go("tools")} />
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <div className="glass glass--veil rounded-[var(--r-md)] p-5">
          <span className="serif text-[1.9rem] text-[var(--noor-deep)]">{myCourses.length}</span>
          <p className="mono mt-1 text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">COURSES</p>
        </div>
        <div className="glass glass--veil rounded-[var(--r-md)] p-5">
          <span className="serif text-[1.9rem] text-[var(--noor-deep)]">{liveNow.length}</span>
          <p className="mono mt-1 text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">ON AIR</p>
        </div>
        <div className="glass glass--veil rounded-[var(--r-md)] p-5">
          <span className="serif text-[1.9rem] text-[var(--noor-deep)]">{mySessions.length}</span>
          <p className="mono mt-1 text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">SESSIONS HELD</p>
        </div>
        <div className="glass glass--veil rounded-[var(--r-md)] p-5">
          <span className="serif text-[1.9rem] text-[var(--noor-deep)]">{myCourses.reduce((a, c) => a + c.lessonsCount, 0)}</span>
          <p className="mono mt-1 text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">LESSONS</p>
        </div>
      </div>
      {myCourses.length === 0 ? (
        <div className="glass glass--veil mt-3.5 rounded-[var(--r-md)] p-5">
          <p className="text-[0.9rem] leading-[1.8] text-[var(--l-60)]">
            No course carries your name yet. The desk is ready — the first course is yours to open when you are.
          </p>
        </div>
      ) : (
        <div className="mt-3.5 flex flex-col gap-2.5">
          {myCourses.slice(0, 3).map((c) => (
            <button key={c.id} onClick={() => go(`learn/course/${c.id}`)}
              className="glass glass--veil flex min-h-[56px] items-center justify-between rounded-[var(--r-md)] p-4 text-left transition-colors hover:bg-[rgba(255,255,255,0.04)]">
              <span className="serif truncate text-[1.05rem] text-[var(--l-100)]">{c.title}</span>
              <span className="mono shrink-0 text-[0.58rem] tracking-[0.14em] text-[var(--l-40)]">{c.lessonsCount} LESSONS</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------
   10 · THE OPERATIONS BRIEF — what the house looks like today
   ------------------------------------------------------------ */
export function OpsBrief() {
  const { platformCounts, go, user } = useIBAL();
  const counts = platformCounts;
  return (
    <section>
      <SectionTitle kicker="THE HOUSE TODAY" title="Operations brief" action="Open Ops" onAction={() => go("ops")} />
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <div className="glass glass--veil rounded-[var(--r-md)] p-5">
          <span className="serif text-[1.9rem] text-[var(--noor-deep)]">{counts?.hands ?? "—"}</span>
          <p className="mono mt-1 text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">HANDS</p>
        </div>
        <div className="glass glass--veil rounded-[var(--r-md)] p-5">
          <span className="serif text-[1.9rem] text-[var(--noor-deep)]">{counts?.courses ?? "—"}</span>
          <p className="mono mt-1 text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">COURSES</p>
        </div>
        <div className="glass glass--veil rounded-[var(--r-md)] p-5">
          <span className="serif text-[1.9rem] text-[var(--noor-deep)]">{counts?.circles ?? "—"}</span>
          <p className="mono mt-1 text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">CIRCLES</p>
        </div>
        <div className="glass glass--veil rounded-[var(--r-md)] p-5">
          <span className="serif text-[1.9rem] text-[var(--noor-deep)]">{counts?.shorts ?? "—"}</span>
          <p className="mono mt-1 text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">REELS</p>
        </div>
      </div>
      <div className="glass glass--veil mt-3.5 rounded-[var(--r-md)] p-5">
        <p className="mono flex items-center gap-2 text-[0.62rem] tracking-[0.14em] text-[var(--l-40)]">
          <ShieldCheck size={13} /> SIGNED IN AS {user?.role?.toUpperCase() ?? "GUEST"} · EVERY ADMIN ACTION IS AUTHORIZED SERVER-SIDE
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------
   11 · THE WEEK AHEAD — the learning calendar
   ------------------------------------------------------------ */
export function WeekAhead() {
  const { liveSessions, go } = useIBAL();
  const upcoming = liveSessions
    .filter((s) => s.status === "soon" || (s.status === "live"))
    .sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt))
    .slice(0, 4);
  if (upcoming.length === 0) return null;
  return (
    <section>
      <SectionTitle kicker="THE WEEK AHEAD" title="Your calendar" />
      <div className="glass glass--veil grain rounded-[var(--r-lg)] p-5">
        <div className="flex flex-col gap-3">
          {upcoming.map((s) => {
            const d = new Date(s.startsAt);
            return (
              <button key={s.id} onClick={() => go("live/waiting/" + s.id)} className="flex min-h-[44px] items-center gap-4 text-left">
                <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-[var(--r-sm)] border border-[var(--l-10)]">
                  <span className="mono text-[0.52rem] text-[var(--l-40)]">{d.toLocaleDateString("en", { month: "short" }).toUpperCase()}</span>
                  <span className="serif text-[1rem] leading-none text-[var(--l-100)]">{d.getDate()}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.9rem] text-[var(--l-100)]">{s.title}</span>
                  <span className="mono block text-[0.58rem] tracking-[0.14em] text-[var(--l-40)]">
                    {d.toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" })} · {s.hostName.toUpperCase()}
                  </span>
                </span>
                <CalendarDays size={15} className="shrink-0 text-[var(--l-20)]" />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------
   12 · DISCOVER THE SHELVES — real courses worth meeting
   ------------------------------------------------------------ */
export function DiscoverShelf() {
  const { enrolled, studies, courses: shelfCourses, people, go } = useIBAL();
  const fresh = shelfCourses.filter((c) => !enrolled[c.id] && !studies.enrolled[c.id]).slice(0, 4);
  return (
    <section>
      <SectionTitle kicker="SET BESIDE YOUR PATH" title="Worth meeting" action="All courses" onAction={() => go("learn")} />
      {fresh.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title="The shelves are bare — for now."
          hint="No course is published yet. When the platform's first real teacher opens a course, it stands here first."
        />
      ) : (
        <div className="flex snap-x gap-4 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-2" style={{ scrollbarWidth: "none" }}>
          {fresh.map((c) => (
            <motion.button key={c.id} whileHover={{ y: -3 }} transition={{ duration: DUR.swift, ease: EASE.glide }}
              onClick={() => go(`learn/course/${c.id}`)}
              className="glass grain w-[250px] shrink-0 snap-start overflow-hidden rounded-[var(--r-md)] text-left sm:w-auto">
              <div className="h-1.5 w-full" style={{ background: "linear-gradient(90deg, var(--noor-glow), transparent)" }} />
              <div className="p-5">
                <span className="mono text-[0.56rem] tracking-[0.16em] text-[var(--noor-deep)]">{(c.category ?? "COURSE").toUpperCase()}</span>
                <h3 className="serif mt-2 line-clamp-2 text-[1.05rem] leading-snug text-[var(--l-100)]">{c.title}</h3>
                <p className="mono mt-2.5 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">
                  {(people[c.teacherId]?.name ?? "IBAL").toUpperCase()} · {(c.level ?? "ALL LEVELS").toUpperCase()}
                </p>
              </div>
            </motion.button>
          ))}
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------
   13 · FROM THE LIBRARY — the platform's own shelves
   ------------------------------------------------------------ */
export function LibraryShelf() {
  const { library, go } = useIBAL();
  const latest = library.slice(0, 3);
  return (
    <section>
      <SectionTitle kicker="FROM THE LIBRARY" title="Kept on the shelves" action="The Library" onAction={() => go("library")} />
      {latest.length === 0 ? (
        <EmptyState
          icon={Library}
          title="The shelves hold nothing yet."
          hint="Books, research and essays arrive when real hands publish them — the reader is ready for the first one."
        />
      ) : (
        <div className="flex flex-col gap-3">
          {latest.map((l) => (
            <button key={l.id} onClick={() => go(`library/reader/${l.id}`)}
              className="glass glass--veil grain flex min-h-[64px] items-center justify-between rounded-[var(--r-md)] p-5 text-left transition-colors hover:bg-[rgba(255,255,255,0.04)]">
              <div className="min-w-0">
                <p className="serif truncate text-[1.05rem] text-[var(--l-100)]">{l.title}</p>
                <p className="mono mt-1 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">{l.kind.toUpperCase()}{l.meta ? ` · ${l.meta.toUpperCase()}` : ""}</p>
              </div>
              <BookOpen size={15} className="shrink-0 text-[var(--l-20)]" />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------
   14 · THE NOOR DOOR — the companion's daily word
   ------------------------------------------------------------ */
export function NoorDoor() {
  const { setNoorOpen, go, streak } = useIBAL();
  const text = streak.current > 2
    ? `A ${streak.current}-night chain stands behind you. Ask me what to revisit before it grows — or what to read tonight.`
    : "I keep your notes, cite my sources and answer from the record you build here. The first question is yours.";
  return (
    <section>
      <SectionTitle kicker="NOOR, QUIETLY" title="While you were away" />
      <button onClick={() => setNoorOpen(true)}
        className="group flex min-h-[64px] w-full items-center gap-3.5 rounded-[var(--r-md)] px-5 py-4 text-left transition-colors hover:bg-[rgba(255,255,255,0.03)]">
        <Sparkles size={16} color="var(--aura-ice)" className="shrink-0" />
        <span className="min-w-0 flex-1 text-[0.9rem] leading-[1.65] text-[var(--l-80)]">{text}</span>
        <span className="mono shrink-0 text-[0.58rem] tracking-[0.16em] text-[var(--aura-ice)] opacity-70 transition-opacity group-hover:opacity-100">OPEN</span>
      </button>
      <button onClick={() => go("noor")}
        className="mono mt-2 w-full rounded-[var(--r-md)] border border-[var(--l-06)] px-5 py-3 text-[0.6rem] tracking-[0.18em] text-[var(--l-40)] uppercase transition-colors hover:text-[var(--l-80)]">
        OPEN THE FULL WORKSPACE
      </button>
    </section>
  );
}

/* ------------------------------------------------------------
   15 · ROOMS OF THE HOUSE — the portals grid
   ------------------------------------------------------------ */
const PORTAL_ICONS: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>> = {
  Bookmark, Radio, Users, UsersRound, GraduationCap, Clock, Play, MessagesSquare, BookOpen, ShieldCheck, Library, Sparkles,
};
export function RoomsGrid({ portals }: { portals: { id: string; icon: string; label: string; note: string }[] }) {
  const { go } = useIBAL();
  return (
    <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
      {portals.map((p, i) => {
        const PIcon = PORTAL_ICONS[p.icon] ?? Bookmark;
        return (
          <motion.button key={p.id}
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.04 * i, duration: DUR.glide, ease: EASE.rise }}
            whileHover={{ y: -3 }}
            onClick={() => go(p.id)}
            className="glass glass--veil grain group rounded-[var(--r-md)] text-left transition-colors duration-300 hover:bg-[rgba(255,255,255,0.05)] p-5">
            <PIcon size={17} strokeWidth={1.5} color="var(--noor)" />
            <p className="mt-3 font-medium text-[0.92rem] text-[var(--l-100)]">{p.label}</p>
            <p className="mono mt-1 truncate text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">{p.note.toUpperCase()}</p>
          </motion.button>
        );
      })}
    </div>
  );
}
