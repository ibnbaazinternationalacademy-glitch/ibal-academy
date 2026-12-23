"use client";

import { motion } from "framer-motion";
import { Clock, MessageSquare, Radio, Users } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { Avatar } from "@/components/ui/controls";

/* ============================================================
   ATTENDANCE — what a gathering left behind, seen from the
   host's chair. Numbers without judgement: who came, how long
   they stayed, what the room asked. A teacher's tool, kept
   honest and calm.

   THE HONESTY LAW: this panel renders only a REAL session
   record — passed in by its holder. It imports nothing, seeds
   nothing. Where no record exists, its holder shows an honest
   empty state; long-form attendance records arrive with the
   server. (The /design lab passes an explicitly-labeled sample.)
   ------------------------------------------------------------
   BORN IN /design (Live Laboratory) · PROMOTED TO PRODUCTION
   ============================================================ */

export type SessionStats = {
  title: string;
  duration: number;
  registered: number;
  attended: number;
  peak: number;
  avgMinutes: number;
  questions: number;
  reactions: number;
  timeline: number[]; // concurrent, per band
  attendees: { id: string; n: string; min: number; spoke: boolean }[];
};

export default function AttendancePanel({ stats, label }: { stats: SessionStats; label?: string }) {
  const peakBand = stats.timeline.reduce((best, v, i) => (v > stats.timeline[best] ? i : best), 0);
  const maxBand = Math.max(...stats.timeline);

  return (
    <div className="flex flex-col gap-5">
      {label && (
        <p className="mono text-[0.5rem] tracking-[0.18em] text-[var(--l-20)]">{label}</p>
      )}
      {/* the headline numbers */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat icon={Users} n={String(stats.attended)} l="ATTENDED" sub={`OF ${stats.registered} REGISTERED`} />
        <Stat icon={Radio} n={String(stats.peak)} l="PEAK IN ROOM" sub={`AT ${peakBand * 6}–${peakBand * 6 + 6} MIN`} />
        <Stat icon={Clock} n={`${stats.avgMinutes}M`} l="AVERAGE STAY" sub={`OF ${stats.duration} MIN`} />
        <Stat icon={MessageSquare} n={String(stats.questions)} l="QUESTIONS ASKED" sub={`${stats.reactions} REACTIONS RISEN`} />
      </div>

      {/* the room's breath — concurrent across the hour */}
      <div className="rounded-[var(--r-md)] px-5 py-4.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}>
        <p className="mono text-[0.54rem] tracking-[0.16em] text-[var(--l-40)]">THE ROOM&apos;S BREATH · CONCURRENT, EVERY SIX MINUTES</p>
        <div className="mt-4 flex h-20 items-end gap-1.5" role="img" aria-label={`Concurrent attendance across the session, peaking at ${stats.peak}`}>
          {stats.timeline.map((v, i) => (
            <div key={i} className="group relative flex-1">
              <motion.div
                initial={{ height: 0 }}
                whileInView={{ height: `${(v / maxBand) * 100}%` }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: DUR.rise, delay: i * 0.05, ease: EASE.rise }}
                className="w-full rounded-t-[3px]"
                style={{
                  background: i === peakBand ? "linear-gradient(180deg, rgba(239,230,209,0.75), rgba(239,230,209,0.25))" : "rgba(255,255,255,0.14)",
                  boxShadow: i === peakBand ? "0 0 18px -4px rgba(239,230,209,0.5)" : "none",
                }}
              />
              <span className="mono absolute -top-5 left-1/2 -translate-x-1/2 text-[0.5rem] text-[var(--l-20)] opacity-0 transition-opacity group-hover:opacity-100!">{v}</span>
            </div>
          ))}
        </div>
        <div className="mono mt-2.5 flex justify-between text-[0.48rem] tracking-[0.12em] text-[var(--l-20)]">
          <span>0 MIN</span>
          <span>{stats.duration} MIN</span>
        </div>
      </div>

      {/* who came — stated with respect, never surveillance */}
      <div>
        <p className="mono text-[0.54rem] tracking-[0.16em] text-[var(--l-40)]">WHO CAME, AND HOW LONG THEY STAYED</p>
        <div className="mt-3 flex flex-col gap-2">
          {stats.attendees.map((a, i) => (
            <motion.div
              key={a.id}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: DUR.glide, delay: i * 0.04, ease: EASE.rise }}
              className="flex items-center gap-3.5 rounded-[var(--r-md)] px-4.5 py-3"
              style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
            >
              <Avatar initials={a.n.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()} size={30} tone={a.spoke ? "noor" : "default"} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.88rem] text-[var(--l-100)]">{a.n}</span>
                <span className="mono mt-0.5 block text-[0.52rem] tracking-[0.12em] text-[var(--l-20)]">
                  {a.min} MIN IN THE ROOM{a.spoke ? " · SPOKE ON THE STAGE" : ""}
                </span>
              </span>
              <span className="mono shrink-0 text-[0.62rem]" style={{ color: a.min >= 40 ? "var(--ok)" : "var(--l-40)" }}>
                {Math.round((a.min / stats.duration) * 100)}%
              </span>
            </motion.div>
          ))}
        </div>
        <p className="mono mt-3 text-[0.5rem] leading-[1.9] tracking-[0.12em] text-[var(--l-20)]">
          KEPT FOR THE HOST ALONE · NOBODY ELSE SEES THIS
        </p>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, n, l, sub }: { icon: typeof Users; n: string; l: string; sub: string }) {
  return (
    <div className="rounded-[var(--r-md)] px-4.5 py-4" style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}>
      <Icon size={14} color="var(--noor)" />
      <p className="serif mt-2.5 text-[1.55rem] italic leading-none text-[var(--noor-deep)]">{n}</p>
      <p className="mono mt-2 text-[0.54rem] tracking-[0.14em] text-[var(--l-60)]">{l}</p>
      <p className="mono mt-1 text-[0.48rem] tracking-[0.1em] text-[var(--l-20)]">{sub}</p>
    </div>
  );
}
