"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Activity, BadgeCheck, BookOpen, MessageCircle, Radio, ScrollText, UserX } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { Avatar } from "@/components/ui/controls";
import { BackButton, EmptyState, StatNum, Tabs } from "@/components/app/kit";
import { COURSES, LIVE, PEOPLE, POSTS, type Person } from "@/lib/data";
import PostCard from "./PostCard";

/* ============================================================
   CREATOR & SCHOLAR PROFILE — a person presented like a place:
   calm, lit, exact. Posts, lessons, about.
   ============================================================ */

export default function CreatorProfile({ id }: { id: string }) {
  const { go, follows, toggleFollow, setNoorOpen, toast, people, feedPosts } = useIBAL();
  const [tab, setTab] = useState("Posts");
  /* a profile exists for the people the platform actually knows —
     the server's roster — not for an invented faculty */
  const serverPerson = people[id]
    ? { id, name: people[id].name, ar: "", initials: people[id].initials, title: "A hand on the platform", verified: false } as Person
    : undefined;
  const person = PEOPLE[id] ?? serverPerson;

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
  const serverPosts = feedPosts.filter((p) => (p as typeof POSTS[number] & { authorId?: string }).authorId === id);
  const allMyPosts = [...posts, ...serverPosts];
  const live = LIVE.filter((l) => l.teacher === person.id);
  const lessonsTotal = courses.reduce((sum, c) => sum + c.lessonsCount, 0);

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
            {/* counted from the work itself — students and audience are
                the room's own record, never a number claimed here */}
            <StatNum n={courses.length ? String(courses.length) : "—"} l={courses.length === 1 ? "COURSE" : courses.length ? "COURSES" : "TEACHING SOON"} border={false} />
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
          {allMyPosts.length > 0 ? allMyPosts.map((p) => <PostCard key={p.id} post={p} />) : (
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
                <span className="mono mt-1 block text-[0.58rem] tracking-[0.14em] text-[var(--l-40)]">{c.lessonsCount} LESSONS · {c.level.toUpperCase()}</span>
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
          {/* the studio, in facts — counts of the work itself */}
          <div className="glass grain rounded-[var(--r-lg)] p-6">
            <p className="mono text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">THE STUDIO, IN FACTS</p>
            <div className="mt-5 flex items-center">
              <StatNum n={String(courses.length)} l={courses.length === 1 ? "COURSE" : "COURSES"} border={false} />
              <StatNum n={String(lessonsTotal)} l="LESSONS" />
              <StatNum n={live.length ? String(live.length) : "—"} l={live.length === 1 ? "GATHERING SEATED" : "GATHERINGS SEATED"} />
            </div>
            <p className="mono mt-6 text-[0.5rem] tracking-[0.14em] text-[var(--l-20)]">
              COUNTS OF THE WORK ITSELF — STUDENTS AND AUDIENCE BELONG TO EACH ROOM&apos;S OWN RECORD
            </p>
          </div>

          {/* live presence */}
          {live.length > 0 && (
            <div className="flex flex-col gap-2.5">
              <p className="mono flex items-center gap-2.5 text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">
                <Radio size={12} color="var(--live)" /> GATHERINGS HOSTED HERE
              </p>
              {live.map((l) => (
                <button key={l.id} onClick={() => go("live/waiting")} className="glass glass--veil flex min-h-[60px] items-center gap-4 rounded-[var(--r-md)] px-5 py-4 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)]">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.9rem] font-medium text-[var(--l-100)]">{l.title}</span>
                    <span className="mono mt-1 block text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">{l.when.toUpperCase()} · {l.room.toUpperCase()}</span>
                  </span>
                  {l.status === "soon" && <span className="mono shrink-0 text-[0.58rem] tracking-[0.14em]" style={{ color: "var(--live)" }}>SOON</span>}
                </button>
              ))}
            </div>
          )}

          {/* a word from this voice — shown, not ranked */}
          {posts.length > 0 && (
            <div>
              <p className="mono mb-3 flex items-center gap-2.5 text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">
                <Activity size={12} color="var(--noor)" /> A WORD FROM THIS VOICE
              </p>
              <PostCard post={posts[0]} onProfile={() => {}} />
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
