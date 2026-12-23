"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Bell, BellOff, Radio } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { LIVE, PEOPLE } from "@/lib/data";
import { can } from "@/lib/roles";
import { Avatar, Chip } from "@/components/ui/controls";
import { EmptyState, ErrorState, SectionTitle } from "@/components/app/kit";
import BroadcastDesk from "@/components/lumen/live/BroadcastDesk";

/* ============================================================
   LIVE — the schedule of gatherings. When the room is open
   the ember pulses; when it fails, the light flickers honestly.
   For those who hold rooms, the Broadcaster's Desk sits above
   the schedule — born in the laboratory, promoted whole.
   ============================================================ */

export default function LiveScreen() {
  const { go, toast, user } = useIBAL();
  /* one capability decides the desk — no role lists to drift out of date */
  const isHost = can(user?.role, "host.live");
  const [reminders, setReminders] = useState<Record<string, boolean>>({ lv2: true });
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [netRetry, setNetRetry] = useState(0);

  /* the schedule gathers itself; the network may still fail —
     and if it does, the screen says so honestly and offers the hand */
  useEffect(() => {
    if (failed) return;
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 700);
    return () => clearTimeout(t);
  }, [failed, netRetry]);

  const live = LIVE.find((l) => l.status === "live");
  const rest = LIVE.filter((l) => l.status !== "live");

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

      {/* live now */}
      <section>
        <SectionTitle kicker="OPEN RIGHT NOW" title="The room is open" />
        {loading ? (
          <div className="glass glass--veil rounded-[var(--r-lg)] p-6">
            <div className="shimmer-text text-[0.9rem]">Listening for the room…</div>
          </div>
        ) : failed || !live ? (
          <ErrorState
            title={failed ? "The room did not open" : "No room is open right now"}
            hint={failed ? "The stream could not reach you — often a network hiccup, rarely the host." : "The next gathering takes its seat soon. Reminders are one tap away below."}
            onRetry={failed ? () => setNetRetry((n) => n + 1) : undefined}
          />
        ) : (
          <motion.button
            whileHover={{ y: -3 }}
            transition={{ duration: DUR.swift, ease: EASE.glide }}
            onClick={() => go("live/waiting")}
            className="glass grain relative w-full overflow-hidden rounded-[var(--r-xl)] p-7 text-left md:p-8"
          >
            <div aria-hidden className="absolute inset-x-0 top-0 h-44" style={{ background: "radial-gradient(70% 100% at 50% 0%, rgba(226,138,118,0.10), transparent 75%)" }} />
            <div className="relative flex flex-wrap items-center justify-between gap-6">
              <div className="min-w-0">
                <span className="flex items-center gap-2.5">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full rounded-full opacity-60" style={{ background: "var(--live)", animation: "pulse-ring 1.6s ease-out infinite" }} />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full" style={{ background: "var(--live)", boxShadow: "0 0 12px rgba(226,138,118,0.8)" }} />
                  </span>
                  <span className="mono text-[0.62rem] tracking-[0.2em] text-[var(--live)]">LIVE · 14:22 ELAPSED</span>
                </span>
                <h3 className="serif mt-3.5 text-[1.7rem] leading-tight text-[var(--l-100)]">{live.title}</h3>
                <p className="mono mt-2.5 text-[0.62rem] tracking-[0.16em] text-[var(--l-40)]">
                  {PEOPLE[live.teacher].name.toUpperCase()} · {live.room.toUpperCase()} · {live.registered.toUpperCase()} · RECORDING
                </p>
                <p className="mt-4 max-w-[52ch] text-[0.88rem] leading-[1.7] text-[var(--l-60)]">{live.note}</p>
              </div>
              <div className="flex flex-col items-center gap-3.5">
                <Avatar initials={PEOPLE[live.teacher].initials} size={64} tone="noor" />
                <span className="mono rounded-full border border-[rgba(226,138,118,0.45)] px-6 py-2.5 text-[0.6rem] tracking-[0.18em] text-[var(--live)]">ENTER ROOM</span>
              </div>
            </div>
          </motion.button>
        )}
      </section>

      {/* upcoming */}
      <section>
        <SectionTitle kicker="RESERVE YOUR SEAT" title="Upcoming halaqahs" />
        <div className="flex flex-col gap-3.5">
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
                  {l.when.toUpperCase()} · {PEOPLE[l.teacher]?.name?.toUpperCase() ?? ""} · {l.registered.toUpperCase()}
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
                onClick={() => (l.status === "soon" ? go("live/waiting") : toast(`${l.when} — the seat is yours`, "noor"))}
                className="mono min-h-[44px] shrink-0 rounded-full px-5 text-[0.6rem] tracking-[0.16em] text-[var(--noor)] transition-colors hover:bg-[var(--hover-veil)]"
                style={{ boxShadow: "inset 0 0 0 1px var(--edge-a)" }}
              >
                {l.status === "soon" ? "ENTER" : "RESERVE"}
              </button>
            </motion.div>
          ))}
        </div>
      </section>

      {/* past */}
      <section>
        <SectionTitle kicker="KEPT WITH CARE" title="Recent replays" action="Open library" />
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { id: "r1", title: "Tafsīr Circle — al-Burūj", meta: "LAST WEEK · 58 MIN · CHAPTERS 6" },
            { id: "r2", title: "Fiqh of Zakāh — Q&A", meta: "TWO WEEKS AGO · 46 MIN · CHAPTERS 4" },
          ].map((r) => (
            <button key={r.id} onClick={() => go("live/replay")} className="glass grain group min-h-[120px] rounded-[var(--r-md)] p-5.5 text-left transition-colors hover:bg-[var(--hover-veil)] active:scale-[0.99]">
              <div className="flex items-center justify-between">
                <Chip>REPLAY</Chip>
                <span className="mono text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">{r.meta}</span>
              </div>
              <h3 className="serif mt-4 text-[1.2rem] text-[var(--l-100)]">{r.title}</h3>
              <p className="mono mt-3 text-[0.58rem] tracking-[0.14em] text-[var(--noor)]">OPEN REPLAY →</p>
            </button>
          ))}
        </div>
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
