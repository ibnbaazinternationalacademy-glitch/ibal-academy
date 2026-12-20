"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { BadgeCheck, BookOpen, MessageCircle } from "lucide-react";
import { DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { Avatar } from "@/components/ui/controls";
import { BackButton, StatNum, Tabs } from "@/components/app/kit";
import { COURSES, PEOPLE, POSTS } from "@/lib/data";
import PostCard from "./PostCard";

/* ============================================================
   CREATOR & SCHOLAR PROFILE — a person presented like a place:
   calm, lit, exact. Posts, lessons, about.
   ============================================================ */

export default function CreatorProfile({ id }: { id: string }) {
  const { go, follows, toggleFollow, setNoorOpen } = useIBAL();
  const [tab, setTab] = useState("Posts");
  const person = PEOPLE[id] ?? PEOPLE.mk;
  const isFollowing = !!follows[person.id];
  const courses = COURSES.filter((c) => c.teacher === person.id);
  const posts = POSTS.filter((p) => p.author === person.id);

  return (
    <div className="flex flex-col gap-9">
      <div className="flex items-center justify-between pt-1">
        <BackButton />
        <button
          onClick={() => setNoorOpen(true)}
          className="glass glass--veil flex h-10 w-10 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)]"
          aria-label="Ask Noor about this teacher"
        >
          <span className="anim-breathe h-2 w-2 rounded-full" style={{ background: "radial-gradient(circle at 35% 30%, #fff, #efe6d1 60%, rgba(217,198,155,0.6))", boxShadow: "0 0 10px rgba(239,230,209,0.6)" }} />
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
            <StatNum n={String(courses.length || 8)} l="COURSES" />
            <StatNum n="4.9" l="RATING" />
          </div>
          <div className="mt-8 flex items-center justify-center gap-3.5">
            <button
              onClick={() => toggleFollow(person.id, person.name)}
              className={`rounded-full px-7 py-2.5 text-[0.86rem] font-medium transition-all duration-300 active:scale-[0.98] ${isFollowing ? "glass glass--veil text-[var(--l-100)]" : "text-black hover:scale-[1.025]"}`}
              style={!isFollowing ? { background: "var(--l-100)", boxShadow: "0 0 30px -6px rgba(239,230,209,0.55)" } : undefined}
            >
              {isFollowing ? "Following" : "Follow"}
            </button>
            <button className="flex items-center gap-2.5 rounded-full border border-[rgba(239,230,209,0.30)] px-6 py-2.5 text-[0.86rem] font-medium text-[var(--noor)] transition-all duration-300 hover:bg-[rgba(239,230,209,0.10)]">
              <MessageCircle size={14} /> Message
            </button>
          </div>
        </div>
      </motion.section>

      <Tabs id="creator" items={["Posts", "Lessons", "About"]} value={tab} onChange={setTab} />

      {tab === "Posts" && (
        <div className="flex flex-col gap-5">
          {posts.length > 0 ? posts.map((p) => <PostCard key={p.id} post={p} />) : (
            <EmptyQuiet />
          )}
        </div>
      )}

      {tab === "Lessons" && (
        <div className="flex flex-col gap-4">
          {(courses.length ? courses : COURSES.slice(0, 3)).map((c) => (
            <button
              key={c.id}
              onClick={() => go(`learn/course/${c.id}`)}
              className="glass glass--veil group flex items-center gap-4.5 rounded-[var(--r-md)] px-5 py-4.5 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)]"
            >
              <span className="glass flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
                <BookOpen size={15} color="var(--noor)" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.94rem] font-medium text-[var(--l-100)]">{c.title}</span>
                <span className="mono mt-1 block text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">{c.lessonsCount} LESSONS · {c.rating} RATING · {c.students} STUDENTS</span>
              </span>
              <span className="shrink-0 text-[var(--l-20)] transition-colors group-hover:text-[var(--noor)]">→</span>
            </button>
          ))}
        </div>
      )}

      {tab === "About" && (
        <div className="glass grain rounded-[var(--r-lg)] p-7">
          <p className="text-[0.94rem] leading-[1.85] text-[var(--l-60)]">
            {person.title === "Instructor of Arabic Morphology"
              ? "Teaching the architecture of Arabic for eleven years. Classes move slowly, end early, and never skip a question. Every cohort keeps a shared deck; every deck becomes a lesson."
              : "A teacher in the classical tradition and the modern classroom — evidence first, difference second, practice always. Office hours weekly; recordings kept with care."}
          </p>
          <div className="hairline my-6" />
          <div className="mono flex flex-wrap gap-x-8 gap-y-3 text-[0.6rem] tracking-[0.14em] text-[var(--l-20)]">
            <span>LANGUAGES · ARABIC, ENGLISH</span>
            <span>SINCE · 2015</span>
            <span>RESPONSES · WITHIN A DAY</span>
          </div>
        </div>
      )}
    </div>
  );
}

function EmptyQuiet() {
  return (
    <div className="glass glass--veil rounded-[var(--r-lg)] py-14 text-center">
      <p className="serif text-[1.2rem] text-[var(--l-80)]">Quiet here — for now</p>
      <p className="mx-auto mt-2.5 max-w-[38ch] text-[0.86rem] leading-[1.7] text-[var(--l-40)]">
        The first post usually follows the first halaqah. Light gathers before it speaks.
      </p>
    </div>
  );
}
