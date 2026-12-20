"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { BadgeCheck, Settings, Sparkles } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL, type Role } from "@/lib/store";
import { ACHIEVEMENTS, CERTIFICATES, POSTS, PEOPLE } from "@/lib/data";
import { Avatar } from "@/components/ui/controls";
import { BackButton, Ring, SectionTitle, StatNum, Tabs } from "@/components/app/kit";
import PostCard from "@/components/screens/social/PostCard";

/* ============================================================
   PROFILE — identity held in light: streak, achievements,
   certificates, saved things, your voice in the Circle.
   ============================================================ */

const ROLE_LABELS: Record<Role, string> = {
  student: "STUDENT OF THE SCIENCES",
  teacher: "TEACHER — A CLASSROOM HELD IN LIGHT",
  creator: "CREATOR — KNOWLEDGE WORTH SHARING",
  institution: "INSTITUTION — BAYT AL-ʿULŪM",
};

export default function ProfileScreen() {
  const { user, go, saved } = useIBAL();
  void saved;
  const [tab, setTab] = useState("Achievements");
  const savedCount = POSTS.length + 2;

  return (
    <div className="flex flex-col gap-9 pt-1">
      <div className="flex items-center justify-between">
        <BackButton />
        <button
          onClick={() => go("profile/settings")}
          className="glass glass--veil flex h-10 w-10 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)]"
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
            <StatNum n="46" l="LESSONS" />
            <StatNum n="3" l="COURSES" />
            <StatNum n="1.2K" l="FRIENDS" />
          </div>

          <div className="mt-8 flex w-full flex-wrap items-center justify-center gap-8 rounded-[var(--r-md)] px-6 py-5" style={{ background: "rgba(255,255,255,0.03)", boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
            <div className="flex items-center gap-4">
              <Ring value={60} size={64}>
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
          {ACHIEVEMENTS.map((a, i) => (
            <motion.div
              key={a.id}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05, duration: DUR.glide, ease: EASE.rise }}
              className="glass grain flex flex-col items-center rounded-[var(--r-md)] p-4 text-center"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full glow-warm" style={{ background: "rgba(239,230,209,0.08)" }}>
                <Sparkles size={16} color="var(--noor)" />
              </span>
              <p className="mt-3 text-[0.76rem] font-medium leading-tight text-[var(--l-100)]">{a.label}</p>
              <p className="mono mt-1.5 text-[0.5rem] tracking-[0.1em] text-[var(--l-20)]">{a.note.toUpperCase()}</p>
            </motion.div>
          ))}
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
                <p className="mono mt-1.5 text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">{c.issuer.toUpperCase()} · {c.date.toUpperCase()} · {c.note.toUpperCase()}</p>
              </div>
              <button className="mono shrink-0 rounded-full border border-[rgba(239,230,209,0.3)] px-5 py-2.5 text-[0.58rem] tracking-[0.16em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]">
                OPEN PDF
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === "Saved" && (
        <div className="grid gap-3.5 sm:grid-cols-2">
          {POSTS.slice(2, 6).map((p) => (
            <div key={p.id} className="glass glass--veil rounded-[var(--r-md)] p-5">
              <p className="mono text-[0.56rem] tracking-[0.16em] text-[var(--noor-deep)]">#{p.tag?.toUpperCase()} · {PEOPLE[p.author].name.toUpperCase()}</p>
              <p className="mt-3 line-clamp-3 text-[0.88rem] leading-[1.7] text-[var(--l-60)]">{p.body}</p>
            </div>
          ))}
          <p className="mono col-span-full pt-2 text-center text-[0.56rem] tracking-[0.18em] text-[var(--l-20)]">
            {savedCount} ITEMS KEPT ACROSS LESSONS, POSTS AND THE LIBRARY
          </p>
        </div>
      )}

      {tab === "Posts" && (
        <div className="flex flex-col gap-5">
          {POSTS.slice(0, 2).map((p) => (
            <PostCard key={p.id} post={{ ...p, author: "zm" }} />
          ))}
        </div>
      )}
    </div>
  );
}
