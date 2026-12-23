"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Bell, Bookmark, CheckCircle2, ClipboardList, Clock as Clock_, GraduationCap, Landmark, Megaphone, MessagesSquare, PenSquare, Play, Radio, Search, ShieldCheck, Sparkles, TrendingUp, Users, UsersRound,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { greetingFor } from "@/lib/data";
import { PORTALS } from "@/lib/roles";
import { Avatar } from "@/components/ui/controls";
import { EmptyState, LoadingRows, NoorHint, SectionTitle, StatNum } from "@/components/app/kit";

/* ============================================================
   THE TEACHER'S MORNING ROOM — the studio's own home.
   A teacher arrives with a different question: not "what do
   I learn" but "who is waiting for me". The room answers
   with what is actually on the teacher's record — course
   vessels created, words sent, work handed in — and holds a
   quiet seat for everything that has not happened yet.
   ============================================================ */

/* portal icons resolve by name from the role registry */
const PORTAL_ICONS: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>> = {
  Bookmark, Radio, Users, UsersRound, GraduationCap, Clock: Clock_, Play, MessagesSquare, Landmark, ShieldCheck,
};

export default function TeacherHome() {
  const { user, go, setNoorOpen, setSearchOpen, unreadNotifs, toast, teacherCourses, announcements, streak, lessonDone } = useIBAL();
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 220);
    return () => clearTimeout(t);
  }, []);

  const firstName = user?.name.split(" ")[0] ?? "friend";
  const greeting = greetingFor(now.getHours());
  const portalList = PORTALS[user?.role ?? "teacher"];

  if (loading) {
    return (
      <div className="pt-4">
        <div className="glass glass--veil rounded-[var(--r-lg)] p-7">
          <div className="shimmer-text serif text-[1.6rem]">Opening your studio…</div>
        </div>
        <div className="mt-6"><LoadingRows n={3} /></div>
      </div>
    );
  }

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
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full" style={{ background: "var(--noor)", boxShadow: "0 0 8px 1px rgba(239,230,209,0.8)" }} />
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
          {greeting}, Ustadh {firstName}.
        </h1>
        <p className="mono mt-3 text-[0.62rem] tracking-[0.18em] text-[var(--l-40)]">
          THE STUDIO IS YOURS · {teacherCourses.length} COURSE VESSEL{teacherCourses.length === 1 ? "" : "S"} · {streak.current > 0 ? `DAY ${streak.current} OF YOUR STREAK` : "YOUR STREAK BEGINS WITH TODAY"}
        </p>
      </div>
    </div>
  );

  const quickActions = (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
      {[
        { id: "live/waiting", icon: Radio, label: "Host a session", note: "The room opens in one step" },
        { id: "classroom", icon: Megaphone, label: "Announce", note: "To a course or everyone" },
        { id: "classroom", icon: ClipboardList, label: "Grading desk", note: "The desk holds what is handed in" },
        { id: "learn", icon: PenSquare, label: "Create a lesson", note: "Draft with Noor beside you" },
      ].map((a, i) => (
        <motion.button
          key={a.label}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.04 * i, duration: DUR.glide, ease: EASE.rise }}
          whileHover={{ y: -3 }}
          onClick={() => go(a.id)}
          className="glass glass--veil grain rounded-[var(--r-md)] p-4.5 text-left transition-colors duration-300 hover:bg-[rgba(255,255,255,0.05)]"
        >
          <a.icon size={16} strokeWidth={1.5} color="var(--noor)" />
          <p className="mt-2.5 text-[0.86rem] font-medium text-[var(--l-100)]">{a.label}</p>
          <p className="mono mt-1 truncate text-[0.54rem] tracking-[0.12em] text-[var(--l-20)]">{a.note.toUpperCase()}</p>
        </motion.button>
      ))}
    </div>
  );

  const todayCard = (
    <section>
      <SectionTitle kicker="THE DAY'S TEACHING" title="Today's classes" action="All courses" onAction={() => go("classroom")} />
      {teacherCourses.length === 0 ? (
        <div className="glass glass--veil rounded-[var(--r-md)] p-5">
          <p className="text-[0.88rem] leading-[1.7] text-[var(--l-40)]">
            No course vessels yet — compose your first in the Classroom, and your classes gather here each morning.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {teacherCourses.slice(0, 3).map((c) => (
            <motion.button
              key={c.id}
              whileHover={{ y: -2 }}
              transition={{ duration: DUR.swift, ease: EASE.glide }}
              onClick={() => go("classroom")}
              className="glass glass--veil grain flex w-full items-center gap-5 rounded-[var(--r-md)] p-5 text-left"
            >
              <span className="glass flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
                <GraduationCap size={16} strokeWidth={1.6} color="var(--noor)" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.94rem] font-medium text-[var(--l-100)]">{c.title}</span>
                <span className="mono mt-1 block text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">
                  YOUR VESSEL · {c.note.toUpperCase()}
                </span>
              </span>
            </motion.button>
          ))}
        </div>
      )}
    </section>
  );

  const gradingCard = (
    <section>
      <SectionTitle kicker="THE DESK IS SET" title="Assignments to grade" action="Open classroom" onAction={() => go("classroom")} />
      <EmptyState
        icon={ClipboardList}
        title="The desk holds what is handed in"
        hint="Submissions gather here as your cohorts hand work in — nothing is counted before it exists."
      />
    </section>
  );

  const questionsCard = (
    <section>
      <SectionTitle kicker="ANSWER WITH PATIENCE" title="Student questions" />
      <div className="glass glass--veil rounded-[var(--r-md)] p-5">
        <p className="text-[0.88rem] leading-[1.7] text-[var(--l-40)]">
          The floor opens with the room — questions gather here when students raise their hands.
        </p>
      </div>
    </section>
  );

  const analyticsCard = (
    <section>
      <SectionTitle kicker="THE WEEK'S PULSE" title="Teaching, on the record" />
      <div className="glass grain rounded-[var(--r-lg)] p-6">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <StatNum n={String(teacherCourses.length)} l="COURSE VESSELS" />
          <StatNum n={String(announcements.length)} l="ANNOUNCEMENTS SENT" />
          <StatNum n={String(Object.keys(lessonDone ?? {}).length)} l="LESSONS MARKED DONE" />
        </div>
        <p className="mono mt-5 text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">EVERY NUMBER HERE IS YOUR OWN RECORD — NOTHING IS PROJECTED</p>
      </div>
    </section>
  );

  const announceCard = (
    <section>
      <SectionTitle kicker="THE VOICE YOU CARRY" title="Recent announcements" action="Compose" onAction={() => go("classroom")} />
      {announcements.length === 0 ? (
        <div className="glass glass--veil rounded-[var(--r-md)] p-5">
          <p className="text-[0.88rem] leading-[1.7] text-[var(--l-40)]">
            Nothing has been spoken to your cohorts yet — compose the first in the Classroom.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {announcements.slice(0, 3).map((a) => (
            <div key={a.id} className="glass glass--veil rounded-[var(--r-md)] p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="mono text-[0.54rem] tracking-[0.14em] text-[var(--noor-deep)]">{a.to.join(" · ")}</p>
                <p className="mono shrink-0 text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">{new Date(a.at).toLocaleDateString("en", { day: "numeric", month: "short" }).toUpperCase()}</p>
              </div>
              <p className="mt-2 text-[0.86rem] leading-[1.65] text-[var(--l-60)]">{a.text}</p>
            </div>
          ))}
        </div>
      )}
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

  const noorHintCard = (
    <section>
      <SectionTitle kicker="NOOR, QUIETLY" title="While you were away" />
      <NoorHint text="I keep your vessels, your words and your record — nothing more. Ask me to draft tonight's recap from what was actually taught." />
    </section>
  );

  const communityCard = (
    <section>
      <SectionTitle kicker="FROM YOUR CIRCLES" title="Morphology Circle" action="Open Circle" onAction={() => go("social")} />
      <motion.button
        whileHover={{ y: -3 }}
        transition={{ duration: DUR.swift, ease: EASE.glide }}
        onClick={() => go("social")}
        className="glass glass--veil grain w-full rounded-[var(--r-lg)] p-6 text-left"
      >
        <div className="flex items-center gap-3.5">
          <Avatar initials="ZM" size={40} />
          <div>
            <p className="text-[0.9rem] font-medium text-[var(--l-100)]">Zayd Mansour asked the circle</p>
            <p className="mono mt-0.5 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">A QUESTION FROM THE CIRCLE · #MORPHOLOGY</p>
          </div>
        </div>
        <p className="mt-4 line-clamp-2 max-w-[62ch] text-[0.9rem] leading-[1.75] text-[var(--l-60)]">
          Is the و in وَازَنَ doing the work of agency, or only of measurement? Three classmates disagree — beautifully.
        </p>
      </motion.button>
    </section>
  );

  const askNoor = (
    <button
      onClick={() => { setNoorOpen(true); toast("Noor keeps your drafts and sources close", "noor"); }}
      className="glass glass--veil flex min-h-[60px] w-full items-center gap-4 rounded-full px-6 text-left transition-all duration-300 hover:bg-[rgba(255,255,255,0.05)] active:scale-[0.99]"
      style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.18)" }}
    >
      <Sparkles size={16} color="var(--noor)" />
      <span className="flex-1 text-[0.88rem] text-[var(--l-60)]">Ask Noor to draft tonight's recap or plan next week</span>
      <span className="mono text-[0.58rem] tracking-[0.16em] text-[var(--noor)]">ASK NOOR</span>
    </button>
  );

  return (
    <div className="flex flex-col gap-10">
      {headerRow}
      {greetingBlock}
      {quickActions}

      <div className="lg:grid lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_340px] lg:gap-12 lg:items-start">
        <div className="flex min-w-0 flex-col gap-10">
          {todayCard}
          {gradingCard}
          {analyticsCard}
          <div className="lg:hidden flex flex-col gap-10">
            {questionsCard}
            {noorHintCard}
            <section>
              <SectionTitle kicker="THE STUDIO'S ROOMS" title="Your rooms" />
              {portalsGrid(false)}
            </section>
            {announceCard}
            {communityCard}
            {askNoor}
          </div>
        </div>

        <aside className="hidden flex-col gap-10 lg:flex">
          {questionsCard}
          {noorHintCard}
          <section>
            <SectionTitle kicker="THE STUDIO'S ROOMS" title="Your rooms" />
            {portalsGrid(true)}
          </section>
          {announceCard}
          {communityCard}
        </aside>
      </div>

      <div className="lg:hidden">{askNoor}</div>
      <div className="hidden lg:block">{askNoor}</div>
    </div>
  );
}
