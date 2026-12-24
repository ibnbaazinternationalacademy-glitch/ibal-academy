"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Bell, BellOff, Play, Radio } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { LIVE, PEOPLE } from "@/lib/data";
import { can } from "@/lib/roles";
import { Chip } from "@/components/ui/controls";
import { ErrorState, SectionTitle } from "@/components/app/kit";
import BroadcastDesk from "@/components/lumen/live/BroadcastDesk";

/* ============================================================
   LIVE — the schedule of gatherings. The seeded list is the
   platform's own schedule: every session is seated (soon or
   later), none pretend to be running. A room is LIVE only when
   a real host opens it — that state is measured on the bus
   (lib/liveBus), never declared by a screen.
   ============================================================ */

export default function LiveScreen() {
  const { go, toast, user } = useIBAL();
  /* one capability decides the desk — no role lists to drift out of date */
  const isHost = can(user?.role, "host.live");
  const [reminders, setReminders] = useState<Record<string, boolean>>({});

  /* the schedule, seated — the launch seminar's own door + every real
     session the ledger holds; a replay exists only where bytes were
     really carried to the shelf */
  const { liveSessions, refreshAcademy } = useIBAL();
  const rest = [
    ...LIVE,
    ...liveSessions
      .filter((s) => s.status !== "ended")
      .map((s) => ({
        id: `s-${s.id}`,
        title: s.title,
        teacher: s.hostId,
        hostName: s.hostName,
        when: s.status === "live" ? "LIVE NOW" : new Date(s.startsAt).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }),
        status: "soon" as const,
        room: s.room === "live:seminar" ? "Main Hall" : s.room,
        note: `Held by ${s.hostName} — the hall opens when the lamp turns red`,
      })),
  ];
  const replays = liveSessions.filter((s) => s.status === "ended" && s.replayPath);

  return (
    <div className="flex flex-col gap-11 pt-2">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="kicker">GATHERINGS IN REAL TIME</span>
          <h1 className="serif mt-2 text-[length:var(--t-h2)] text-[var(--l-100)]">Live</h1>
        </div>
      </div>

      {/* on a desk the schedule and the desk are two panels —
          the room's state on the left, the host's powers on the right */}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-10">
      <div className="flex min-w-0 flex-col gap-11">

      {/* the room's door — a room is open only when a real host
          opened it; nothing here pretends otherwise */}
      <section>
        <SectionTitle kicker="WHEN A DOOR OPENS" title="The open room" />
        <ErrorState
          title="No room is open right now"
          hint="A room opens when its host lights it. The next gatherings are seated below — reminders are one tap away."
        />
      </section>

      {/* upcoming */}
      <section>
        <SectionTitle kicker="RESERVE YOUR SEAT" title="Upcoming halaqahs" />
        <div className="flex flex-col gap-3.5">
          {rest.length === 0 && (
            <p className="glass glass--veil rounded-[var(--r-md)] px-5 py-6 text-[0.88rem] leading-[1.8] text-[var(--l-40)]">
              No gathering is scheduled yet. When a real host seats a real gathering, its door appears here.
            </p>
          )}
          {rest.map((l, i) => (
            <motion.div
              key={l.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, duration: DUR.glide, ease: EASE.rise }}
              className="glass glass--veil flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[var(--r-md)] p-5"
            >
              <span className="glass flex h-12 w-12 shrink-0 items-center justify-center rounded-full">
                <Radio size={16} color="var(--l-60)" />
              </span>
              <div className="min-w-[200px] flex-1">
                <p className="truncate text-[0.94rem] font-medium text-[var(--l-100)]">{l.title}</p>
                <p className="mono mt-1.5 text-[0.58rem] tracking-[0.14em] text-[var(--l-40)]">
                  {l.when.toUpperCase()} · {(PEOPLE[l.teacher]?.name ?? l.hostName ?? "").toUpperCase()} · {l.room.toUpperCase()}
                </p>
              </div>
              <button
                onClick={() => {
                  setReminders((r) => ({ ...r, [l.id]: !r[l.id] }));
                  toast(reminders[l.id] ? "Reminder removed" : `Reminder set — ${l.when}`, "noor");
                }}
                className={`glass glass--veil flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all duration-300 ${reminders[l.id] ? "glow-warm" : ""}`}
                aria-label="Toggle reminder"
              >
                {reminders[l.id] ? <Bell size={14} color="var(--noor)" /> : <BellOff size={14} color="var(--l-40)" />}
              </button>
              <button
                onClick={() => (l.id === "seminar" ? go("seminar") : l.status === "soon" ? go("live/waiting/" + l.id) : toast(`${l.when} — the seat is yours`, "noor"))}
                className="mono min-h-[44px] shrink-0 rounded-full px-5 text-[0.6rem] tracking-[0.16em] text-[var(--noor)] transition-colors hover:bg-[var(--hover-veil)]"
                style={{ boxShadow: "inset 0 0 0 1px var(--edge-a)" }}
              >
                {l.status === "soon" ? "ENTER" : "RESERVE"}
              </button>
            </motion.div>
          ))}
        </div>
      </section>

      {/* past — a replay exists only where real bytes reached the shelf */}
      <section>
        <SectionTitle kicker="KEPT WITH CARE" title="Recent replays" action="Open library" onAction={() => go("library")} />
        {replays.length === 0 ? (
          <p className="glass glass--veil rounded-[var(--r-md)] px-5 py-6 text-[0.88rem] leading-[1.8] text-[var(--l-40)]">
            No gathering has been recorded yet. When a real room closes and its recording is shelved, the replay is kept here — the platform does not pretend a history it does not have.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {replays.map((s) => (
              <button
                key={s.id}
                onClick={() => go(`live/replay/${s.id}`)}
                className="glass glass--veil flex min-h-[64px] items-center gap-4 rounded-[var(--r-md)] px-5 py-4 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)]"
              >
                <Play size={15} color="var(--noor)" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.9rem] font-medium text-[var(--l-100)]">{s.title}</span>
                  <span className="mono mt-1 block truncate text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">
                    ENDED · HELD BY {String(s.hostName).toUpperCase()} · {new Date(s.startsAt).toLocaleDateString([], { month: "short", day: "numeric" })}
                  </span>
                </span>
                <span className="mono shrink-0 text-[0.58rem] tracking-[0.14em] text-[var(--noor)]">WATCH</span>
              </button>
            ))}
          </div>
        )}
      </section>
      </div>

      {/* ---- the host's desk — pinned to the right on a desk ---- */}
      {isHost && (
        <aside className="relative lg:sticky lg:top-6">
          <SectionTitle kicker="YOUR DESK — YOU HOLD ROOMS" title="The broadcaster's desk" />
          <BroadcastDesk onToast={toast} host={user ? { name: user.name, initials: user.initials } : undefined} />
        </aside>
      )}
      {!isHost && <aside className="hidden lg:block" aria-hidden />}
      </div>
    </div>
  );
}
