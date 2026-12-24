"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { CalendarDays, FileText, MessageSquare, ShieldCheck } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { can } from "@/lib/roles";
import type { MappedThread } from "@/lib/cloud";
import { Avatar } from "@/components/ui/controls";
import { BackButton, EmptyState, Tabs } from "@/components/app/kit";

/* ============================================================
   GROUP PAGE — a small society, honestly gathered.
   The room is seeded; its people are not. Threads, resources,
   gatherings and members arrive only through real hands, so
   every panel says plainly what exists so far — nothing more.
   ============================================================ */

export default function GroupDetail({ id }: { id: string }) {
  const { toast, user, groups, people, pullThreadsFor, pushThreadIn, pushReplyIn, pullRepliesFor } = useIBAL();
  const group = groups.find((g) => g.id === id);
  const [tab, setTab] = useState("Discussion");

  if (!group) {
    return (
      <div className="flex flex-col gap-8 pt-6">
        <BackButton to="groups" label="Groups" />
        <EmptyState
          title="That circle has not gathered"
          hint="The group you sought is either private or has not been founded yet. Other circles are open in Groups."
          action="See open circles"
          onAction={() => toast("The circles you can join are waiting in Groups", "ok")}
        />
      </div>
    );
  }

  const hostP = people[group.hostId];
  const host = { initials: hostP?.initials?.slice(0, 2) ?? group.name.slice(0, 2).toUpperCase(), name: hostP?.name ?? group.host, verified: false, title: "", ar: "", id: group.hostId };

  return (
    <div className="flex flex-col gap-8 pt-1">
      <div className="flex items-center justify-between">
        <BackButton to="groups" />
        <span className="mono rounded-full border border-[rgba(239,230,209,0.25)] px-4 py-2 text-[0.56rem] tracking-[0.16em] text-[var(--noor-deep)]">{group.kind.toUpperCase()}</span>
      </div>

      {/* cover — the room's own facts, no projected crowd */}
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.rise, ease: EASE.rise }} className="glass glass--prism grain relative overflow-hidden rounded-[var(--r-xl)] p-7 md:p-9">
        <div aria-hidden className="absolute inset-x-0 top-0 h-40" style={{ background: "radial-gradient(70% 100% at 50% 0%, rgba(239,230,209,0.09), transparent 75%)" }} />
        <div className="relative">
          <div className="min-w-0">
            <h1 className="serif text-[2rem] text-[var(--l-100)]">{group.name}</h1>
            <p className="ar mt-1.5 text-[1.2rem] text-[var(--l-40)]">{group.ar}</p>
          </div>
          <p className="mt-5 max-w-[60ch] text-[0.9rem] leading-[1.75] text-[var(--l-60)]">{group.about}</p>
          <div className="mt-6 flex items-center gap-3.5">
            <Avatar initials={host.initials} size={34} tone="noor" />
            <p className="text-[0.82rem] text-[var(--l-60)]">
              Kept by <span className="font-medium text-[var(--l-100)]">{host.name}</span>
            </p>
          </div>
        </div>
      </motion.section>

      {/* on a desk: the conversation holds the left, the circle's
          context never leaves the right — Discord's law */}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-10">
      <div className="flex min-w-0 flex-col gap-8">
      <Tabs id="group" items={["Discussion", "Resources", "Events", "People"]} value={tab} onChange={setTab} />

      {tab === "Discussion" && (
        <EmptyState
          icon={MessageSquare}
          title="The table is set, no voices yet"
          hint="The circle's table gathers as members add what they find — the first thread opens with the first question."
        />
      )}

      {tab === "Resources" && (
        <EmptyState
          icon={FileText}
          title="The shelf is bare"
          hint="Resources gather here as members share what they find — nothing has been placed yet."
        />
      )}

      {tab === "Events" && (
        <EmptyState
          icon={CalendarDays}
          title="Nothing on the calendar"
          hint="Gatherings appear here when the circle's host opens them — the room waits, quietly kept."
        />
      )}

      {tab === "People" && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4">
            <div className="glass glass--veil flex flex-col items-center rounded-[var(--r-md)] p-4 text-center">
              <Avatar initials={host.initials} size={44} tone="noor" />
              <p className="mt-3 truncate text-[0.78rem] font-medium text-[var(--l-100)]">{host.name}</p>
              <p className="mono mt-1 truncate text-[0.52rem] tracking-[0.12em] text-[var(--l-40)]">KEEPS THIS CIRCLE</p>
            </div>
          </div>
          <p className="text-[0.85rem] leading-[1.7] text-[var(--l-40)]">
            Members gather here as they join — the circle's roster is written by real arrivals, never assumed.
          </p>
        </div>
      )}

      {/* moderation — visible to hosts, quiet to guests */}
      {can(user?.role, "teach") ? (
        <div className="glass glass--veil flex flex-wrap items-center gap-x-7 gap-y-3 rounded-[var(--r-md)] px-5.5 py-4">
          <span className="mono flex items-center gap-2 text-[0.58rem] tracking-[0.14em] text-[var(--l-40)]">
            <ShieldCheck size={13} /> MODERATION
          </span>
          <span className="mono text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">KEPT BY {host.name.toUpperCase()}</span>
        </div>
      ) : (
        <p className="mono text-center text-[0.56rem] tracking-[0.16em] text-[var(--l-20)]">KEPT GENTLY BY ITS HOST</p>
      )}
      </div>

      {/* ---- the circle's standing context ---------------------- */}
      <aside className="sticky top-24 hidden flex-col gap-5 lg:flex" aria-label="About this circle">
        <div className="rounded-[var(--r-lg)] p-5" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)", background: "rgba(255,255,255,0.015)" }}>
          <p className="mono text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">THIS CIRCLE</p>
          <p className="mt-3.5 text-[0.86rem] leading-[1.75] text-[var(--l-60)]">{group.about}</p>
          <div className="hairline my-4.5" />
          <div className="flex items-center gap-3">
            <Avatar initials={host.initials} size={34} tone="noor" />
            <div className="min-w-0">
              <p className="truncate text-[0.82rem] font-medium text-[var(--l-100)]">{host.name}</p>
              <p className="mono mt-0.5 text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">KEEPS THIS CIRCLE</p>
            </div>
          </div>
        </div>

        <div className="rounded-[var(--r-lg)] p-5" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)", background: "rgba(255,255,255,0.015)" }}>
          <p className="mono text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">THE PEOPLE</p>
          <p className="mt-3.5 text-[0.86rem] leading-[1.75] text-[var(--l-40)]">
            They gather here as they join — every name in this circle arrived by its own hand.
          </p>
          <button onClick={() => setTab("People")} className="mono mt-4 text-[0.56rem] tracking-[0.14em] text-[var(--l-20)] transition-colors hover:text-[var(--l-60)]">
            SEE WHO IS HERE →
          </button>
        </div>
      </aside>
      </div>
    </div>
  );
}
