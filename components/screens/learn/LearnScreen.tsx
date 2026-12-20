"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { GraduationCap, Radio } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { CATEGORIES, COURSES, LIVE, PEOPLE } from "@/lib/data";
import { Avatar, Chip } from "@/components/ui/controls";
import { CoverArt, EmptyState, LightBar, SearchBar, SectionTitle } from "@/components/app/kit";

/* ============================================================
   LEARN — the global learning ecosystem's front door.
   Categories as rooms; every course a vessel waiting for light.
   ============================================================ */

export default function LearnScreen() {
  const { go, enrolled, toast } = useIBAL();
  const [cat, setCat] = useState("All");
  const [notified, setNotified] = useState<Record<string, boolean>>({});

  const list = cat === "All" ? COURSES : COURSES.filter((c) => c.category === cat);
  const myCourses = COURSES.filter((c) => enrolled[c.id]);
  const liveSoon = LIVE.filter((l) => l.status !== "live");

  return (
    <div className="flex flex-col gap-11 pt-2">
      <div>
        <span className="kicker">THE LEARNING ECOSYSTEM</span>
        <h1 className="serif mt-2 text-[length:var(--t-h2)] text-[var(--l-100)]">Learn</h1>
      </div>

      <SearchBar placeholder="Search the whole library of lessons…" onOpen={() => go("learn")} />

      {/* continue learning */}
      {myCourses.length > 0 && (
        <section>
          <SectionTitle kicker="YOUR PATH SO FAR" title="Continue" />
          <div className="flex flex-col gap-3">
            {myCourses.map((c) => (
              <motion.button
                key={c.id}
                whileHover={{ y: -2 }}
                transition={{ duration: DUR.swift, ease: EASE.glide }}
                onClick={() => go(`learn/lesson/${c.id}`)}
                className="glass grain flex items-center gap-5 rounded-[var(--r-md)] p-4.5 text-left"
              >
                <CoverArt seed={c.id} className="h-16 w-24 shrink-0 rounded-[var(--r-sm)]" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.94rem] font-medium text-[var(--l-100)]">{c.title}</p>
                  <p className="mono mt-1 text-[0.58rem] tracking-[0.14em] text-[var(--l-40)]">
                    LESSON {(c.currentLesson ?? 1) + 1} / {c.lessonsCount} · {PEOPLE[c.teacher]?.name?.toUpperCase() ?? ""}
                  </p>
                  <div className="mt-2.5 max-w-[240px]"><LightBar value={c.progress ?? 0} /></div>
                </div>
                <span className="serif italic shrink-0 text-[1.2rem] text-[var(--noor-deep)]">{c.progress}%</span>
              </motion.button>
            ))}
          </div>
        </section>
      )}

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
            title="This room is being lit"
            hint={`No ${cat} courses are open this season — new cohorts arrive monthly.`}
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
                  <CoverArt seed={c.id} className="h-32 w-full" />
                  <div className="absolute left-4 top-4"><Chip tone="noor">{c.category.toUpperCase()}</Chip></div>
                </div>
                <div className="p-5.5">
                  <h3 className="serif text-[1.15rem] leading-snug text-[var(--l-100)]">{c.title}</h3>
                  <div className="mt-4 flex items-center gap-3">
                    <Avatar initials={PEOPLE[c.teacher].initials} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.8rem] text-[var(--l-80)]">{PEOPLE[c.teacher]?.name}</p>
                      <p className="mono mt-0.5 text-[0.54rem] tracking-[0.14em] text-[var(--l-40)]">{c.lessonsCount} LESSONS · {c.lessonMin} MIN · {c.level.toUpperCase()}</p>
                    </div>
                    <span className="serif italic shrink-0 text-[1rem] text-[var(--noor-deep)]">{c.rating}</span>
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        )}
      </section>

      {/* upcoming live */}
      <section>
        <SectionTitle kicker="SEATS STILL OPEN" title="Upcoming halaqahs" action="All live" onAction={() => go("live")} />
        <div className="flex flex-col gap-3">
          {liveSoon.map((l) => (
            <button key={l.id} onClick={() => go("live/waiting")} className="glass glass--veil flex min-h-[64px] items-center gap-4.5 rounded-[var(--r-md)] px-5 py-4 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)] active:scale-[0.995]">
              <Radio size={15} color="var(--live)" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.9rem] font-medium text-[var(--l-100)]">{l.title}</p>
                <p className="mono mt-1 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">{l.when.toUpperCase()} · {l.registered.toUpperCase()}</p>
              </div>
              <span className="mono shrink-0 text-[0.58rem] tracking-[0.14em] text-[var(--noor)]">TAKE A SEAT</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
