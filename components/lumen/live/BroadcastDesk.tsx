"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarPlus, Check, ChevronDown, Clock, Globe2, Landmark, Link2,
  Radio, Users, X,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { HOST_EVENTS, type HostEvent } from "@/lib/data";
import { useIBAL } from "@/lib/store";
import { Avatar, Button, Field } from "@/components/ui/controls";
import { Sheet } from "@/components/app/kit";

/* ============================================================
   THE BROADCASTER'S DESK — the host's side of Live.
   A desk, not a dashboard: what is coming, what is being
   prepared, and one honest ember for going live now.
   Scheduling is a conversation with the desk; going live is
   a deliberate act — the ember asks for a held breath.
   ------------------------------------------------------------
   BORN IN /design (Live Laboratory) · PROMOTED TO PRODUCTION
   ============================================================ */

type Scope = "everyone" | "institution" | "followers";

const SCOPES: { id: Scope; label: string; note: string; icon: typeof Globe2 }[] = [
  { id: "everyone", label: "Everyone", note: "The whole platform may enter", icon: Globe2 },
  { id: "institution", label: "My institution", note: "Only your academy's members", icon: Landmark },
  { id: "followers", label: "Followers", note: "Those who chose your light", icon: Users },
];

const DOORS: { id: string; label: string; sub: string }[] = [
  { id: "now", label: "Today", sub: "THE DOOR OPENS TONIGHT" },
  { id: "tomorrow", label: "Tomorrow", sub: "SAME HOUR, NEXT LIGHT" },
  { id: "week", label: "This week", sub: "A LATER EVENING" },
];

function countdown(mins: number): string {
  if (mins < 60) return `${String(Math.max(1, mins)).padStart(2, "0")}:${"00"}`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h < 24) return `${h}H ${String(m).padStart(2, "0")}M`;
  return `${Math.floor(h / 24)}D ${h % 24}H`;
}

export default function BroadcastDesk({
  onToast,
  host,
}: {
  onToast?: (t: string, tone?: "ok" | "noor" | "live") => void;
  /* the desk belongs to the signed-in host — the lab may omit it */
  host?: { name: string; initials: string };
}) {
  const say = (t: string, tone: "ok" | "noor" | "live" = "noor") => onToast?.(t, tone);
  const { go } = useIBAL();

  const [events, setEvents] = useState<HostEvent[]>(HOST_EVENTS);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [instantConfirm, setInstantConfirm] = useState(false);
  const [holdingGo, setHoldingGo] = useState(false);
  const [expanded, setExpanded] = useState<string | null>("he1");

  /* schedule form */
  const [title, setTitle] = useState("");
  const [when, setWhen] = useState("Tonight · 20:30");
  const [scope, setScope] = useState<Scope>("everyone");
  const [note, setNote] = useState("");

  /* the countdown to the nearest door — a quiet clock */
  const [drift, setDrift] = useState(0);
  useEffect(() => {
    const iv = setInterval(() => setDrift((d) => d + 1), 60000);
    return () => clearInterval(iv);
  }, []);

  const nearest = [...events].sort((a, b) => a.startsIn - b.startsIn)[0];
  const me = host ?? { name: "The host", initials: "IB" };

  const schedule = () => {
    if (!title.trim()) return;
    const ev: HostEvent = {
      id: `he-${Date.now()}`,
      title: title.trim(),
      host: "me",
      room: "Hall of Practice",
      when,
      startsIn: when === "Tonight · 20:30" ? 38 : when === "Tomorrow · 18:00" ? 1290 : 5140,
      audience: scope,
      note: note.trim() || "Prepared quietly — details to follow.",
    };
    setEvents((e) => [...e, ev]);
    setScheduleOpen(false);
    setTitle(""); setNote(""); setScope("everyone");
    say("The gathering is scheduled — your followers will hear");
  };

  const cancel = (id: string) => {
    setEvents((e) => e.filter((x) => x.id !== id));
    say("The gathering was released — those seated were told gently", "ok");
  };

  /* going live is deliberate: hold the ember for a breath — and it is
     REAL: the room opens on the live bus, then the host walks in. */
  const holdGo = () => {
    if (holdingGo) return;
    setHoldingGo(true);
    setTimeout(() => {
      setHoldingGo(false);
      setInstantConfirm(false);
      try { sessionStorage.setItem("ibal.openRoom", "1"); } catch { /* private mode */ }
      go("live/room");
    }, 900);
  };

  return (
    <div className="flex flex-col gap-3.5">
      {/* the desk's header — who holds it */}
      <div className="glass grain flex items-center gap-4 rounded-[var(--r-md)] px-5 py-4">
        <Avatar initials={me.initials} size={40} tone="noor" />
        <div className="min-w-0 flex-1">
          <p className="text-[0.92rem] font-medium text-[var(--l-100)]">Good evening, {me.name.split(" ")[0]} — the desk is yours</p>
          <p className="mono mt-1 text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">
            HOST DESK · {events.length} GATHERING{events.length === 1 ? "" : "S"} SCHEDULED
          </p>
        </div>
      </div>

      {/* the nearest door — with its quiet countdown */}
      {nearest && (
        <motion.div layout className="glass grain relative overflow-hidden rounded-[var(--r-md)] px-5 py-4.5">
          <div aria-hidden className="absolute inset-y-0 left-0 w-[2px]" style={{ background: "linear-gradient(180deg, transparent, rgba(239,230,209,0.5), transparent)" }} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="mono text-[0.54rem] tracking-[0.18em] text-[var(--noor-deep)]">NEXT DOOR · {nearest.room.toUpperCase()}</p>
              <p className="mt-1.5 truncate text-[0.95rem] font-medium text-[var(--l-100)]">{nearest.title}</p>
              <p className="mono mt-1 text-[0.56rem] tracking-[0.12em] text-[var(--l-40)]">
                {nearest.when.toUpperCase()} · FOR THE {nearest.audience.toUpperCase()}
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="mono rounded-full px-3.5 py-2 text-[0.62rem] tracking-[0.14em] text-[var(--noor-deep)]" style={{ boxShadow: "inset 0 0 0 1px rgba(217,198,155,0.3)" }}>
                OPENS IN {countdown(Math.max(1, nearest.startsIn - drift))}
              </span>
              <button
                onClick={() => setExpanded(expanded === nearest.id ? null : nearest.id)}
                className="glass glass--veil flex h-10 w-10 items-center justify-center rounded-full"
                aria-label={expanded === nearest.id ? "Collapse gathering" : "Manage gathering"}
                aria-expanded={expanded === nearest.id}
              >
                <ChevronDown size={14} color="var(--l-60)" className={`transition-transform duration-300 ${expanded === nearest.id ? "rotate-180" : ""}`} />
              </button>
            </div>
          </div>

          <AnimatePresence initial={false}>
            {expanded === nearest.id && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0, transition: { duration: 0.2 } }}
                transition={{ duration: DUR.glide, ease: EASE.glide }}
                className="overflow-hidden"
              >
                <p className="mt-4 border-t border-[var(--l-06)] pt-4 text-[0.86rem] leading-[1.7] text-[var(--l-60)]">{nearest.note}</p>
                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <span className="mono flex items-center gap-2 rounded-full px-3.5 py-2 text-[0.56rem] tracking-[0.12em] text-[var(--l-60)]" style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}>
                    {nearest.audience === "everyone" ? <Globe2 size={11} /> : nearest.audience === "institution" ? <Landmark size={11} /> : <Users size={11} />}
                    {nearest.audience.toUpperCase()}
                  </span>
                  <button
                    onClick={() => { say("Waiting room opened early — the first are being seated", "noor"); }}
                    className="mono min-h-[40px] rounded-full px-4 text-[0.56rem] tracking-[0.14em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]"
                    style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.28)" }}
                  >
                    OPEN WAITING ROOM
                  </button>
                  <button
                    onClick={() => cancel(nearest.id)}
                    className="mono flex min-h-[40px] items-center gap-2 rounded-full px-4 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--live)]"
                    aria-label={`Cancel ${nearest.title}`}
                  >
                    <X size={11} /> CANCEL
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}

      {/* the other gatherings */}
      {events.filter((e) => e.id !== nearest?.id).map((e) => (
        <div key={e.id} className="glass glass--veil flex items-center gap-4 rounded-[var(--r-md)] px-5 py-4">
          <span className="glass flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
            <Clock size={14} color="var(--l-60)" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.9rem] font-medium text-[var(--l-100)]">{e.title}</p>
            <p className="mono mt-1 text-[0.56rem] tracking-[0.12em] text-[var(--l-40)]">{e.when.toUpperCase()} · {e.room.toUpperCase()} · {e.audience.toUpperCase()}</p>
          </div>
          <button onClick={() => cancel(e.id)} className="mono flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-[0.54rem] tracking-[0.12em] text-[var(--l-20)] transition-colors hover:text-[var(--live)]" aria-label={`Release ${e.title}`}>
            <X size={11} />
          </button>
        </div>
      ))}

      {/* the two acts: prepare, or go live now */}
      <div className="mt-1.5 flex flex-col gap-3 sm:flex-row">
        <Button variant="glass" className="flex flex-1 items-center justify-center gap-2.5" onClick={() => setScheduleOpen(true)}>
          <CalendarPlus size={14} /> Schedule a gathering
        </Button>
        <button
          onClick={() => setInstantConfirm(true)}
          className="luminous flex min-h-[48px] flex-1 items-center justify-center gap-2.5 rounded-full text-[0.86rem] font-medium transition-all duration-300 hover:scale-[1.015] active:scale-[0.99]"
          style={{
            background: "linear-gradient(180deg, rgba(226,138,118,0.16), rgba(226,138,118,0.08))",
            boxShadow: "0 0 0 1px rgba(226,138,118,0.35), 0 0 34px -10px rgba(226,138,118,0.4)",
            color: "var(--live)",
          }}
        >
          <Radio size={14} /> Go live now
        </button>
      </div>

      {/* ---- schedule sheet ---- */}
      <Sheet open={scheduleOpen} onClose={() => setScheduleOpen(false)} title="Schedule a gathering">
        <div className="flex flex-col gap-5 pb-2">
          <Field label="TITLE" placeholder="What will you open? e.g. Tajwīd clinic" value={title} onChange={setTitle} />
          <div>
            <span className="kicker !text-[0.62rem]">THE DOOR</span>
            <div className="mt-3 flex flex-col gap-2">
              {DOORS.map((d) => {
                const w = d.id === "now" ? "Tonight · 20:30" : d.id === "tomorrow" ? "Tomorrow · 18:00" : "Friday · 21:00";
                return (
                  <button
                    key={d.id}
                    onClick={() => setWhen(w)}
                    aria-pressed={when === w}
                    className={`flex min-h-[48px] items-center justify-between rounded-[var(--r-sm)] px-4.5 py-3 text-left transition-all duration-300 ${when === w ? "glow-warm" : ""}`}
                    style={{ boxShadow: "inset 0 0 0 1px var(--l-10)", background: "rgba(255,255,255,0.015)" }}
                  >
                    <span className="text-[0.88rem] text-[var(--l-100)]">{d.label}</span>
                    <span className="mono text-[0.52rem] tracking-[0.14em] text-[var(--l-20)]">{d.sub}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <span className="kicker !text-[0.62rem]">WHO MAY ENTER</span>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {SCOPES.map((sc) => (
                <button
                  key={sc.id}
                  onClick={() => setScope(sc.id)}
                  aria-pressed={scope === sc.id}
                  className={`flex min-h-[64px] flex-col items-center justify-center gap-1.5 rounded-[var(--r-sm)] px-2 py-2.5 text-center transition-all duration-300 ${scope === sc.id ? "glow-warm" : ""}`}
                  style={{ boxShadow: "inset 0 0 0 1px var(--l-10)", background: scope === sc.id ? "linear-gradient(180deg, rgba(239,230,209,0.07), transparent)" : "rgba(255,255,255,0.015)" }}
                >
                  <sc.icon size={13} color={scope === sc.id ? "var(--noor)" : "var(--l-40)"} />
                  <span className={`text-[0.66rem] ${scope === sc.id ? "text-[var(--l-100)]" : "text-[var(--l-40)]"}`}>{sc.label}</span>
                </button>
              ))}
            </div>
            <p className="mono mt-2.5 text-[0.52rem] tracking-[0.14em] text-[var(--l-20)]">{SCOPES.find((sc) => sc.id === scope)?.note.toUpperCase()}</p>
          </div>
          <Field label="A LINE FOR THE INVITED" placeholder="What should they bring?" value={note} onChange={setNote} />
          <div className="mt-1 flex gap-3 pb-2">
            <Button variant="primary" className="flex-1" onClick={schedule}>
              Schedule it
            </Button>
            <Button variant="ghost" className="min-h-[48px]" onClick={() => setScheduleOpen(false)}>
              Not yet
            </Button>
          </div>
        </div>
      </Sheet>

      {/* ---- the ember's confirmation — going live is deliberate ---- */}
      <Sheet open={instantConfirm} onClose={() => setInstantConfirm(false)} title="Open a room right now?">
        <div className="flex flex-col items-center pb-3 text-center">
          <span className="relative mt-1 flex h-14 w-14 items-center justify-center rounded-full" style={{ background: "rgba(226,138,118,0.12)", boxShadow: "0 0 0 1px rgba(226,138,118,0.4), 0 0 40px -8px rgba(226,138,118,0.5)" }}>
            <span className="absolute inset-0 rounded-full" style={{ boxShadow: "0 0 0 1px rgba(226,138,118,0.4)", animation: "pulse-ring 1.8s ease-out infinite" }} />
            <Radio size={20} color="var(--live)" />
          </span>
          <p className="mt-5 text-[0.92rem] leading-[1.7] text-[var(--l-60)]">
            A room opens instantly to <span className="text-[var(--l-100)]">everyone</span>. Your followers are told; the waiting room seats the first.
          </p>
          <div className="mt-6 flex w-full flex-col gap-3">
            <button
              onClick={holdGo}
              aria-label="Hold to go live"
              className={`relative min-h-[52px] overflow-hidden rounded-full text-[0.88rem] font-medium text-black transition-all duration-300 ${holdingGo ? "scale-[0.98]" : "hover:scale-[1.01]"}`}
              style={{ background: "var(--live)", boxShadow: "0 0 40px -8px rgba(226,138,118,0.7)" }}
            >
              <motion.span
                aria-hidden
                className="absolute inset-y-0 left-0 bg-black/25"
                animate={{ width: holdingGo ? "100%" : "0%" }}
                transition={{ duration: 0.9, ease: "linear" }}
              />
              <span className="relative">{holdingGo ? "Opening the doors…" : "Hold — go live"}</span>
            </button>
            <Button variant="ghost" className="min-h-[44px]" onClick={() => setInstantConfirm(false)}>
              Not now
            </Button>
          </div>
          <p className="mono mt-4 text-[0.52rem] tracking-[0.14em] text-[var(--l-20)]">YOU HOLD THE HOST DESK · SCHEDULED GATHERINGS CARRY THEIR OWN TITLE INTO THE ROOM</p>
        </div>
      </Sheet>
    </div>
  );
}

/* the little link chip — share the room's door quietly */
export function ShareDoorChip({ room }: { room: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => {
        /* the door link is the room's own address — the one this very
           screen stands on. It truly lands in the clipboard, or the
           chip says so honestly. */
        const link = typeof window !== "undefined" ? window.location.href : "";
        if (!link) return;
        void navigator.clipboard.writeText(link).then(
          () => { setCopied(true); setTimeout(() => setCopied(false), 2000); },
          () => { setCopied(false); },
        );
      }}
      className="mono flex min-h-[36px] items-center gap-2 rounded-full px-3.5 text-[0.54rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
      style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}
      aria-label={`Copy the door link to ${room}`}
    >
      {copied ? <Check size={11} color="var(--ok)" /> : <Link2 size={11} />}
      {copied ? "LINK IN HAND" : "COPY DOOR LINK"}
    </button>
  );
}
