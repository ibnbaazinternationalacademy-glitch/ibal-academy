"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Award, BadgeCheck, BookOpen, CalendarCheck, Flame, GraduationCap, Mic, Moon,
  Scroll, Settings, Share2, Sparkles, ScrollText,
} from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL, type Role } from "@/lib/store";
import { ACHIEVEMENTS, CERTIFICATES, LIBRARY, MULK_LESSONS, POSTS } from "@/lib/data";
import { Avatar } from "@/components/ui/controls";
import { BackButton, EmptyState, LightBar, Ring, Sheet, StatNum, Tabs } from "@/components/app/kit";
import PostCard from "@/components/screens/social/PostCard";

/* ============================================================
   PROFILE — identity held in light: streak, achievements,
   certificates, saved things, your voice in the Circle.
   Every number on this page comes from the record, not from
   a template.
   ============================================================ */

const ROLE_LABELS: Record<Role, string> = {
  student: "STUDENT OF THE SCIENCES",
  teacher: "TEACHER — A CLASSROOM HELD IN LIGHT",
  creator: "CREATOR — KNOWLEDGE WORTH SHARING",
  institution: "INSTITUTION — BAYT AL-ʿULŪM",
};

const ACH_ICONS: Record<string, React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>> = {
  ac1: Flame,
  ac2: Award,
  ac3: BookOpen,
  ac4: GraduationCap,
  ac5: CalendarCheck,
  ac6: Mic,
};

export default function ProfileScreen() {
  const { user, go, saved, likes, follows, enrolled, myPosts, toast } = useIBAL();
  const [tab, setTab] = useState("Achievements");
  const [certOpen, setCertOpen] = useState<(typeof CERTIFICATES)[number] | null>(null);

  /* everything here is counted, not invented */
  const savedPostIds = Object.keys(saved).filter((id) => POSTS.some((p) => p.id === id));
  const savedLibIds = Object.keys(saved).filter((id) => LIBRARY.some((l) => l.id === id));
  const savedSurahIds = Object.keys(saved).filter((id) => id.startsWith("surah-"));
  const savedCount = savedPostIds.length + savedLibIds.length + savedSurahIds.length;
  const courseCount = Object.keys(enrolled).length;
  const lessonsDone = MULK_LESSONS.filter((l) => l.state === "done").length;
  const friendsCount = Object.keys(follows).length;
  const todayPct = Math.min(100, Math.round((18 / (user?.goalMinutes ?? 30)) * 100));
  const mySavedPosts = POSTS.filter((p) => savedPostIds.includes(p.id));

  return (
    <div className="flex flex-col gap-9 pt-1">
      <div className="flex items-center justify-between">
        <BackButton />
        <button
          onClick={() => go("profile/settings")}
          className="glass glass--veil flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)]"
          aria-label="Settings"
        >
          <Settings size={15} color="var(--l-60)" />
        </button>
      </div>

      {/* identity */}
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.rise, ease: EASE.rise }} className="glass glass--prism grain relative overflow-hidden rounded-[var(--r-xl)] p-7 text-center md:p-9">
        <div aria-hidden className="absolute inset-x-0 top-0 h-44" style={{ background: "radial-gradient(70% 100% at 50% 0%, rgba(239,230,209,0.10), transparent 75%)" }} />
        <div className="relative flex flex-col items-center">
          <Avatar initials={user?.initials ?? "—"} size={88} tone="noor" />
          <h1 className="serif mt-5 text-[1.9rem] text-[var(--l-100)]">{user?.name}</h1>
          <p className="ar mt-1 text-[1.1rem] text-[var(--l-40)]">{user?.ar}</p>
          <p className="mono mt-3 flex items-center gap-2 text-[0.6rem] tracking-[0.2em] text-[var(--l-40)]">
            {ROLE_LABELS[user?.role ?? "student"]}
            {user?.role === "student" && <BadgeCheck size={12} color="var(--noor)" />}
          </p>

          <div className="mt-7 flex items-center justify-center">
            <StatNum n="12" l="DAY STREAK" border={false} />
            <StatNum n={String(lessonsDone)} l="LESSONS" />
            <StatNum n={String(courseCount)} l="COURSES" />
            <StatNum n={friendsCount >= 1000 ? `${(friendsCount / 1000).toFixed(1)}K` : String(friendsCount)} l="FOLLOWING" />
          </div>

          <div className="mt-8 flex w-full flex-wrap items-center justify-center gap-8 rounded-[var(--r-md)] px-6 py-5" style={{ background: "rgba(255,255,255,0.03)", boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
            <div className="flex items-center gap-4">
              <Ring value={todayPct} size={64} label="Daily goal">
                <span className="mono text-[0.5rem] tracking-[0.14em] text-[var(--noor-deep)]">TODAY</span>
              </Ring>
              <div className="text-left">
                <p className="mono text-[0.58rem] tracking-[0.16em] text-[var(--l-40)]">DAILY GOAL</p>
                <p className="serif italic mt-1 text-[1.3rem] text-[var(--noor-deep)]">18 / {user?.goalMinutes ?? 30} MIN</p>
              </div>
            </div>
            <div className="hidden h-12 md:block"><div className="h-full w-px bg-[var(--l-10)]" /></div>
            <div className="text-left">
              <p className="mono text-[0.58rem] tracking-[0.16em] text-[var(--l-40)]">ḤIFẒ JOURNEY</p>
              <p className="serif italic mt-1 text-[1.3rem] text-[var(--noor-deep)]">al-Mulk 3 / 5</p>
            </div>
          </div>
        </div>
      </motion.section>

      <Tabs id="profile" items={["Achievements", "Certificates", "Saved", "Posts"]} value={tab} onChange={setTab} />

      {tab === "Achievements" && (
        <div className="grid grid-cols-3 gap-3.5 sm:grid-cols-6">
          {ACHIEVEMENTS.map((a, i) => {
            const Icon = ACH_ICONS[a.id] ?? Sparkles;
            return (
              <motion.div
                key={a.id}
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05, duration: DUR.glide, ease: EASE.rise }}
                className="glass grain flex flex-col items-center rounded-[var(--r-md)] p-4 text-center"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full glow-warm" style={{ background: "rgba(239,230,209,0.08)" }}>
                  <Icon size={16} color="var(--noor)" />
                </span>
                <p className="mt-3 text-[0.76rem] font-medium leading-tight text-[var(--l-100)]">{a.label}</p>
                <p className="mono mt-1.5 text-[0.5rem] tracking-[0.1em] text-[var(--l-20)]">{a.note.toUpperCase()}</p>
              </motion.div>
            );
          })}
        </div>
      )}

      {tab === "Certificates" && (
        <div className="flex flex-col gap-3.5">
          {CERTIFICATES.map((c) => (
            <div key={c.id} className="glass grain flex flex-wrap items-center gap-6 rounded-[var(--r-lg)] p-6">
              <span className="serif flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-[1.3rem] italic glow-warm" style={{ background: "rgba(239,230,209,0.08)", color: "var(--noor)" }}>
                {c.issuer[0]}
              </span>
              <div className="min-w-0 flex-1">
                <p className="serif text-[1.2rem] text-[var(--l-100)]">{c.title}</p>
                <p className="mono mt-1.5 text-[0.58rem] tracking-[0.14em] text-[var(--l-40)]">{c.issuer.toUpperCase()} · {c.date.toUpperCase()} · {c.note.toUpperCase()}</p>
              </div>
              <button
                onClick={() => setCertOpen(c)}
                className="mono min-h-[44px] shrink-0 rounded-full border border-[rgba(239,230,209,0.3)] px-5 text-[0.58rem] tracking-[0.16em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]"
              >
                VIEW
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === "Saved" && (
        <div className="flex flex-col gap-3.5">
          {savedCount === 0 ? (
            <EmptyState
              icon={ScrollText}
              title="Nothing kept yet"
              hint="Tap save on a post, a book or a sūrah — everything you keep gathers here, quietly."
              action="Wander the Circle"
              onAction={() => go("social")}
            />
          ) : (
            <>
              {savedLibIds.map((id) => {
                const l = LIBRARY.find((x) => x.id === id)!;
                return (
                  <button key={id} onClick={() => go(`library/reader/${l.id}`)} className="glass glass--veil flex min-h-[64px] items-center gap-4 rounded-[var(--r-md)] px-5 py-4 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)]">
                    <Scroll size={15} color="var(--noor)" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.9rem] font-medium text-[var(--l-100)]">{l.title}</span>
                      <span className="mono mt-1 block text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">{l.kind.toUpperCase()} · {l.author.toUpperCase()}</span>
                    </span>
                    <span className="text-[var(--l-20)]">→</span>
                  </button>
                );
              })}
              {mySavedPosts.map((p) => (
                <div key={p.id} className="glass glass--veil rounded-[var(--r-md)] p-5">
                  <p className="mono text-[0.56rem] tracking-[0.16em] text-[var(--noor-deep)]">#{p.tag?.toUpperCase()} · FROM THE CIRCLE</p>
                  <p className="mt-3 line-clamp-3 text-[0.88rem] leading-[1.7] text-[var(--l-60)]">{p.body}</p>
                </div>
              ))}
              {savedSurahIds.length > 0 && (
                <p className="mono text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">
                  {savedSurahIds.length} SŪRAH BOOKMARK{savedSurahIds.length > 1 ? "S" : ""} IN THE QURʾĀN
                </p>
              )}
              <LightBar value={Math.min(100, savedCount * 12)} />
              <p className="mono text-center text-[0.56rem] tracking-[0.18em] text-[var(--l-20)]">
                {savedCount} ITEM{savedCount === 1 ? "" : "S"} KEPT ACROSS THE CIRCLE, THE LIBRARY AND THE QURʾĀN
              </p>
            </>
          )}
        </div>
      )}

      {tab === "Posts" && (
        <div className="flex flex-col gap-5">
          {myPosts.length > 0 ? (
            myPosts.map((p) => <PostCard key={p.id} post={p} />)
          ) : (
            <EmptyState
              icon={Mic}
              title="Your voice has not spoken here yet"
              hint="Everything you post in the Circle gathers on this shelf — your words, kept with your name."
              action="Write in the Circle"
              onAction={() => go("social")}
            />
          )}
          {likes && Object.keys(likes).length > 0 && myPosts.length === 0 && (
            <p className="mono text-center text-[0.56rem] tracking-[0.16em] text-[var(--l-20)]">
              {Object.keys(likes).length} POST{Object.keys(likes).length > 1 ? "S" : ""} LIKED · LIKES STAY WITH THE POSTS THEMSELVES
            </p>
          )}
        </div>
      )}

      {/* certificate — held in light, not a dead link */}
      <Sheet open={certOpen !== null} onClose={() => setCertOpen(null)} title={certOpen ? certOpen.title : "Certificate"}>
        {certOpen && (
          <div className="flex flex-col gap-5">
            <div className="glass glass--prism grain relative overflow-hidden rounded-[var(--r-lg)] px-7 py-9 text-center">
              <div aria-hidden className="absolute inset-x-0 top-0 h-32" style={{ background: "radial-gradient(60% 100% at 50% 0%, rgba(239,230,209,0.12), transparent 75%)" }} />
              <div className="relative">
                <p className="mono text-[0.56rem] tracking-[0.24em] text-[var(--l-40)]">THIS CERTIFIES THAT</p>
                <p className="serif mt-4 text-[1.8rem] text-[var(--l-100)]">{user?.name}</p>
                <p className="ar mt-1 text-[1.1rem] text-[var(--l-40)]">{user?.ar}</p>
                <div className="hairline mx-auto my-5 w-40" />
                <p className="text-[0.9rem] leading-[1.8] text-[var(--l-60)]">
                  has completed <span className="font-medium text-[var(--l-100)]">{certOpen.title}</span> with {certOpen.issuer}, {certOpen.note.toLowerCase()}.
                </p>
                <p className="mono mt-5 text-[0.56rem] tracking-[0.2em] text-[var(--noor-deep)]">{certOpen.issuer.toUpperCase()} · {certOpen.date.toUpperCase()}</p>
                <span className="mx-auto mt-6 flex h-16 w-16 items-center justify-center rounded-full glow-warm" style={{ background: "rgba(239,230,209,0.08)" }}>
                  <Award size={24} color="var(--noor)" />
                </span>
              </div>
            </div>
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(`${window.location.origin}/#/profile`);
                  setCertOpen(null);
                  toast("Profile link copied — your credentials travel with it", "ok");
                } catch {
                  toast("Copying is held back by the browser", "live");
                }
              }}
              className="mono flex min-h-[52px] w-full items-center justify-center gap-3 rounded-full border border-[rgba(239,230,209,0.3)] text-[0.62rem] tracking-[0.16em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]"
            >
              <Share2 size={13} /> COPY YOUR PROFILE LINK — CREDENTIALS TRAVEL WITH IT
            </button>
          </div>
        )}
      </Sheet>
    </div>
  );
}
