"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Calendar, FileText, Pin, ShieldCheck, Users } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { GROUPS, GROUP_EVENTS, GROUP_RESOURCES, GROUP_THREADS, PEOPLE } from "@/lib/data";
import { Avatar } from "@/components/ui/controls";
import { BackButton, StatNum, Tabs } from "@/components/app/kit";

/* ============================================================
   GROUP PAGE — a small society: discussion, resources, events,
   members. Moderation rests quietly at the bottom for hosts.
   ============================================================ */

export default function GroupDetail({ id }: { id: string }) {
  const { toast } = useIBAL();
  const group = GROUPS.find((g) => g.id === id) ?? GROUPS[0];
  const [tab, setTab] = useState("Discussion");

  return (
    <div className="flex flex-col gap-8 pt-1">
      <div className="flex items-center justify-between">
        <BackButton to="groups" />
        <span className="mono rounded-full border border-[rgba(239,230,209,0.25)] px-4 py-2 text-[0.56rem] tracking-[0.16em] text-[var(--noor-deep)]">{group.kind.toUpperCase()}</span>
      </div>

      {/* cover */}
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.rise, ease: EASE.rise }} className="glass glass--prism grain relative overflow-hidden rounded-[var(--r-xl)] p-7 md:p-9">
        <div aria-hidden className="absolute inset-x-0 top-0 h-40" style={{ background: "radial-gradient(70% 100% at 50% 0%, rgba(239,230,209,0.09), transparent 75%)" }} />
        <div className="relative">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="min-w-0">
              <h1 className="serif text-[2rem] text-[var(--l-100)]">{group.name}</h1>
              <p className="ar mt-1.5 text-[1.2rem] text-[var(--l-40)]">{group.ar}</p>
            </div>
            <div className="flex items-center">
              <StatNum n={group.members} l="MEMBERS" border={false} />
              <StatNum n={group.posts.split(" ")[0]} l="POSTS / WEEK" />
            </div>
          </div>
          <p className="mt-5 max-w-[60ch] text-[0.9rem] leading-[1.75] text-[var(--l-60)]">{group.about}</p>
          <div className="mt-6 flex items-center gap-3.5">
            <Avatar initials={PEOPLE[group.host].initials} size={34} tone="noor" />
            <p className="text-[0.82rem] text-[var(--l-60)]">
              Kept by <span className="font-medium text-[var(--l-100)]">{PEOPLE[group.host].name}</span>
            </p>
          </div>
        </div>
      </motion.section>

      <Tabs id="group" items={["Discussion", "Resources", "Events", "Members"]} value={tab} onChange={setTab} />

      {tab === "Discussion" && (
        <div className="flex flex-col gap-3">
          {GROUP_THREADS.map((t, i) => (
            <motion.div key={t.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05, duration: DUR.glide, ease: EASE.rise }}>
              <button
                onClick={() => toast("Threads open in the Circle — coming into view", "ok")}
                className="group w-full rounded-[var(--r-md)] px-5 py-4.5 text-left transition-colors duration-300 hover:bg-[rgba(255,255,255,0.045)]"
                style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
              >
                <div className="flex items-center gap-3">
                  <Avatar initials={PEOPLE[t.author].initials} size={30} />
                  <span className="text-[0.82rem] font-medium text-[var(--l-100)]">{PEOPLE[t.author].name}</span>
                  <span className="mono text-[0.56rem] text-[var(--l-20)]">{t.time}</span>
                  {i === 0 && <Pin size={12} color="var(--noor)" />}
                </div>
                <p className="mt-3 text-[0.94rem] font-medium text-[var(--l-100)]">{t.title}</p>
                <p className="mt-1.5 max-w-[62ch] text-[0.86rem] leading-[1.7] text-[var(--l-40)]">{t.body}</p>
                <p className="mono mt-3 text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">{t.replies} REPLIES</p>
              </button>
            </motion.div>
          ))}
        </div>
      )}

      {tab === "Resources" && (
        <div className="flex flex-col gap-3">
          {GROUP_RESOURCES.map((r) => (
            <button
              key={r.id}
              onClick={() => toast("Saved to your library shelf", "noor")}
              className="group flex items-center gap-4.5 rounded-[var(--r-md)] px-5 py-4 text-left transition-colors duration-300 hover:bg-[rgba(255,255,255,0.045)]"
              style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
            >
              <span className="glass glass--veil flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
                <FileText size={14} color="var(--noor)" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.9rem] font-medium text-[var(--l-100)]">{r.title}</span>
                <span className="mono mt-1 block text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">{r.kind.toUpperCase()}</span>
              </span>
              <span className="shrink-0 text-[var(--l-20)] transition-colors group-hover:text-[var(--noor)]">→</span>
            </button>
          ))}
        </div>
      )}

      {tab === "Events" && (
        <div className="flex flex-col gap-3">
          {GROUP_EVENTS.map((e) => (
            <div key={e.id} className="glass glass--veil flex items-center gap-4.5 rounded-[var(--r-md)] px-5 py-4.5">
              <span className="glass flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
                <Calendar size={15} color="var(--noor)" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.92rem] font-medium text-[var(--l-100)]">{e.title}</p>
                <p className="mono mt-1 text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">{e.when.toUpperCase()} · {e.going.toUpperCase()}</p>
              </div>
              <button onClick={() => toast("You are counted among the going", "noor")} className="mono shrink-0 rounded-full border border-[rgba(239,230,209,0.3)] px-4.5 py-2.5 text-[0.6rem] tracking-[0.14em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]">
                ATTEND
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === "Members" && (
        <div className="grid grid-cols-3 gap-3.5 sm:grid-cols-4">
          {Object.values(PEOPLE).slice(0, 8).map((p) => (
            <div key={p.id} className="glass glass--veil flex flex-col items-center rounded-[var(--r-md)] p-4 text-center">
              <Avatar initials={p.initials} size={44} tone={p.verified ? "noor" : "default"} />
              <p className="mt-3 truncate text-[0.78rem] font-medium text-[var(--l-100)]">{p.name}</p>
              <p className="mono mt-1 truncate text-[0.52rem] tracking-[0.12em] text-[var(--l-20)]">{p.title.toUpperCase()}</p>
            </div>
          ))}
        </div>
      )}

      {/* moderation — visible to hosts, quiet to guests */}
      <div className="glass glass--veil flex flex-wrap items-center gap-x-7 gap-y-3 rounded-[var(--r-md)] px-5.5 py-4">
        <span className="mono flex items-center gap-2 text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">
          <ShieldCheck size={13} /> MODERATION
        </span>
        <span className="mono text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">SLOW MODE · OFF</span>
        <span className="mono text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">REPORTS · NONE</span>
        <span className="mono text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">PINS · 1</span>
        <span className="mono text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">
          <Users size={12} className="mr-2 inline" />2 MODS
        </span>
      </div>
    </div>
  );
}
