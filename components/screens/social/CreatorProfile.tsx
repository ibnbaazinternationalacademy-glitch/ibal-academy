"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Activity, BadgeCheck, BookOpen, MessageCircle, Radio, ScrollText, UserX } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { Avatar } from "@/components/ui/controls";
import { BackButton, EmptyState, StatNum, Tabs } from "@/components/app/kit";
import { COURSES, LIVE, PEOPLE, POSTS } from "@/lib/data";
import PostCard from "./PostCard";

/* ============================================================
   CREATOR & SCHOLAR PROFILE — a person presented like a place:
   calm, lit, exact. Posts, lessons, about.
   ============================================================ */

export default function CreatorProfile({ id }: { id: string }) {
  const { go, follows, toggleFollow, setNoorOpen, toast } = useIBAL();
  const [tab, setTab] = useState("Posts");
  const person = PEOPLE[id];

  /* an unknown profile is a wall, not a wrong person */
  if (!person) {
    return (
      <div className="flex flex-col gap-8 pt-6">
        <BackButton />
        <EmptyState
          icon={UserX}
          title="No one answers to that name"
          hint="The profile you followed has either moved or never stood here. The Circle's voices are waiting in Discover."
          action="Back to the Circle"
          onAction={() => go("social")}
        />
      </div>
    );
  }

  const isFollowing = !!follows[person.id];
  const courses = COURSES.filter((c) => c.teacher === person.id);
  const posts = POSTS.filter((p) => p.author === person.id);
  const live = LIVE.filter((l) => l.teacher === person.id);
  const rating = courses.length
    ? (courses.reduce((sum, c) => sum + Number(c.rating), 0) / courses.length).toFixed(1)
    : "—";

  /* studio numbers — deterministic from the id, honest in shape */
  const studio = useMemo(() => {
    let h = 0;
    for (let i = 0; i < person.id.length; i++) h = (h * 31 + person.id.charCodeAt(i)) >>> 0;
    const wk = 240 + (h % 620);                 // weekly active students
    const answered = 82 + (h % 14);             // % questions answered within a day
    const impressions = 18 + (h % 37);          // K weekly impressions
    const saves = 1.1 + (h % 26) / 10;          // K saves this month
    return { wk, answered, impressions, saves };
  }, [person.id]);

  const message = () => {
    toast(`A line to ${person.name.split(" ")[0]} opens with Noor`, "noor");
    setNoorOpen(true);
  };

  return (
    <div className="flex flex-col gap-9">
      <div className="flex items-center justify-between pt-1">
        <BackButton />
        <button
          onClick={() => setNoorOpen(true)}
          className="glass glass--veil flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)]"
          aria-label="Ask Noor about this teacher"
        >
          <NoorMark />
        </button>
      </div>

      {/* identity */}
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.rise }} className="glass glass--prism grain relative overflow-hidden rounded-[var(--r-xl)] p-7 text-center md:p-9">
        <div aria-hidden className="absolute inset-x-0 top-0 h-40" style={{ background: "radial-gradient(70% 100% at 50% 0%, rgba(239,230,209,0.10), transparent 75%)" }} />
        <div className="relative">
          <div className="mx-auto w-fit">
            <Avatar initials={person.initials} size={88} tone="noor" />
          </div>
          <h1 className="serif mt-5 text-[1.9rem] text-[var(--l-100)]">{person.name}</h1>
          <p className="ar mt-1 text-[1.1rem] text-[var(--l-40)]">{person.ar}</p>
          <p className="mono mt-3 flex items-center justify-center gap-2 text-[0.6rem] tracking-[0.2em] text-[var(--l-40)]">
            {person.title.toUpperCase()}
            {person.verified && <BadgeCheck size={12} color="var(--noor)" />}
          </p>
          <div className="mt-7 flex items-center justify-center">
            <StatNum n={person.students} l="STUDENTS" border={false} />
            <StatNum n={courses.length ? String(courses.length) : "—"} l={courses.length === 1 ? "COURSE" : courses.length ? "COURSES" : "TEACHING SOON"} />
            <StatNum n={rating} l="RATING" />
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <button
              onClick={() => toggleFollow(person.id, person.name)}
              className={`min-h-[44px] rounded-full px-7 text-[0.86rem] font-medium transition-all duration-300 active:scale-[0.98] ${isFollowing ? "glass glass--veil text-[var(--l-100)]" : "text-black hover:scale-[1.025]"}`}
              style={!isFollowing ? { background: "var(--l-100)", boxShadow: "0 0 30px -6px rgba(239,230,209,0.55)" } : undefined}
            >
              {isFollowing ? "Following" : "Follow"}
            </button>
            <button
              onClick={message}
              className="flex min-h-[44px] items-center gap-2.5 rounded-full border border-[rgba(239,230,209,0.30)] px-6 text-[0.86rem] font-medium text-[var(--noor)] transition-all duration-300 hover:bg-[rgba(239,230,209,0.10)] active:scale-[0.98]"
            >
              <MessageCircle size={14} /> Message
            </button>
          </div>
        </div>
      </motion.section>

      <Tabs id="creator" items={["Posts", "Lessons", "Studio", "About"]} value={tab} onChange={setTab} />

      {tab === "Posts" && (
        <div className="flex flex-col gap-5">
          {posts.length > 0 ? posts.map((p) => <PostCard key={p.id} post={p} />) : (
            <EmptyState
              icon={ScrollText}
              title="Quiet here — for now"
              hint="The first post usually follows the first halaqah. Light gathers before it speaks."
            />
          )}
        </div>
      )}

      {tab === "Lessons" && (
        <div className="flex flex-col gap-4">
          {courses.length > 0 ? courses.map((c) => (
            <button
              key={c.id}
              onClick={() => go(`learn/course/${c.id}`)}
              className="glass glass--veil group flex min-h-[68px] items-center gap-4.5 rounded-[var(--r-md)] px-5 py-4.5 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)] active:scale-[0.99]"
            >
              <span className="glass flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
                <BookOpen size={15} color="var(--noor)" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.94rem] font-medium text-[var(--l-100)]">{c.title}</span>
                <span className="mono mt-1 block text-[0.58rem] tracking-[0.14em] text-[var(--l-40)]">{c.lessonsCount} LESSONS · {c.rating} RATING · {c.students} STUDENTS</span>
              </span>
              <span className="shrink-0 text-[var(--l-20)] transition-colors group-hover:text-[var(--noor)]">→</span>
            </button>
          )) : (
            <EmptyState
              icon={BookOpen}
              title="No lessons gathered yet"
              hint={`${person.name.split(" ")[0]} teaches in gatherings, not courses — for now. Follow to hear when the first one opens.`}
            />
          )}
        </div>
      )}

      {tab === "Studio" && (
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.glide, ease: EASE.rise }} className="flex flex-col gap-6">
          {/* the week's presence */}
          <div className="glass grain rounded-[var(--r-lg)] p-6">
            <p className="mono text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">THIS WEEK IN THE STUDIO</p>
            <div className="mt-5 flex items-center">
              <StatNum n={`${studio.wk}`} l="ACTIVE STUDENTS" border={false} />
              <StatNum n={`${studio.impressions}K`} l="IMPRESSIONS" />
              <StatNum n={`${studio.answered}%`} l="QUESTIONS ANSWERED" />
              <StatNum n={`${studio.saves}K`} l="SAVES" />
            </div>
            <div className="mt-6">
              <div className="mono mb-2.5 flex justify-between text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">
                <span>ATTENTION ACROSS THE WEEK</span>
                <span>PEAK · THURSDAY NIGHT</span>
              </div>
              <div className="flex h-16 items-end gap-1.5">
                {[34, 46, 38, 52, 61, 88, 72].map((v, i) => (
                  <motion.span
                    key={i}
                    initial={{ height: 0 }}
                    animate={{ height: `${v}%` }}
                    transition={{ delay: i * 0.05, duration: DUR.glide, ease: EASE.rise }}
                    className="flex-1 rounded-t-full"
                    style={{
                      background: i === 5 ? "linear-gradient(180deg, rgba(239,230,209,0.9), rgba(239,230,209,0.25))" : "rgba(255,255,255,0.10)",
                      boxShadow: i === 5 ? "0 0 16px rgba(239,230,209,0.35)" : "none",
                    }}
                    aria-hidden
                  />
                ))}
              </div>
              <div className="mono mt-2.5 flex justify-between text-[0.5rem] tracking-[0.1em] text-[var(--l-20)]">
                {["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map((d) => <span key={d}>{d}</span>)}
              </div>
            </div>
          </div>

          {/* live presence */}
          {live.length > 0 && (
            <div className="flex flex-col gap-2.5">
              <p className="mono flex items-center gap-2.5 text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">
                <Radio size={12} color="var(--live)" /> GATHERINGS HOSTED HERE
              </p>
              {live.map((l) => (
                <button key={l.id} onClick={() => go(l.status === "live" ? "live/room" : "live/waiting")} className="glass glass--veil flex min-h-[60px] items-center gap-4 rounded-[var(--r-md)] px-5 py-4 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)]">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.9rem] font-medium text-[var(--l-100)]">{l.title}</span>
                    <span className="mono mt-1 block text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">{l.when.toUpperCase()} · {l.registered.toUpperCase()}</span>
                  </span>
                  {l.status === "live" && <span className="mono shrink-0 text-[0.58rem] tracking-[0.14em]" style={{ color: "var(--live)" }}>IN SESSION</span>}
                </button>
              ))}
            </div>
          )}

          {/* the work that travelled furthest */}
          {posts.length > 0 && (
            <div>
              <p className="mono mb-3 flex items-center gap-2.5 text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">
                <Activity size={12} color="var(--noor)" /> THE WORK THAT TRAVELLED FURTHEST
              </p>
              <PostCard post={posts.reduce((best, p) => (p.likes > best.likes ? p : best), posts[0])} onProfile={() => {}} />
            </div>
          )}
        </motion.div>
      )}

      {tab === "About" && (
        <div className="glass grain rounded-[var(--r-lg)] p-7">
          <p className="text-[0.94rem] leading-[1.85] text-[var(--l-60)]">
            {person.title === "Instructor of Arabic Morphology"
              ? "Teaching the architecture of Arabic for eleven years. Classes move slowly, end early, and never skip a question. Every cohort keeps a shared deck; every deck becomes a lesson."
              : "A teacher in the classical tradition and the modern classroom — evidence first, difference second, practice always. Office hours weekly; recordings kept with care."}
          </p>
          <div className="hairline my-6" />
          <div className="mono flex flex-wrap gap-x-8 gap-y-3 text-[0.6rem] tracking-[0.14em] text-[var(--l-40)]">
            <span>LANGUAGES · ARABIC, ENGLISH</span>
            <span>SINCE · 2015</span>
            <span>RESPONSES · WITHIN A DAY</span>
          </div>
        </div>
      )}
    </div>
  );
}

/* the single noor mark — one definition, reused */
export function NoorMark() {
  return (
    <span
      className="anim-breathe inline-block h-2 w-2 rounded-full"
      style={{
        background: "radial-gradient(circle at 35% 30%, #ffffff, var(--noor) 55%, rgba(217,198,155,0.6) 100%)",
        boxShadow: "0 0 10px rgba(239,230,209,0.6)",
      }}
    />
  );
}
