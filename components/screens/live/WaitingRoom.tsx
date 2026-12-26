"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Check, Mic, MicOff, Video, VideoOff, Wifi } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { play as playSound } from "@/lib/audio";
import { can } from "@/lib/roles";
import { LIVE, PEOPLE } from "@/lib/data";
import { Avatar } from "@/components/ui/controls";
import { BackButton, Toggle } from "@/components/app/kit";
import ConnectionDot, { useBrowserLinkQuality } from "@/components/lumen/live/ConnectionDot";

/* ============================================================
   WAITING ROOM — arrival as a form of politeness.
   The teacher is introduced like a host, not a thumbnail; the
   tech check happens quietly below. The door's hour is told as
   it truly is, and entering early is always allowed.
   ------------------------------------------------------------
   BORN IN /design (Live Laboratory) · PROMOTED TO PRODUCTION
   ============================================================ */

type DeviceState = "granted" | "declined" | "absent" | "asking";

const DEVICE_STATES: Record<DeviceState, { line: string; on: boolean }> = {
  granted: { line: "Ready — the browser has granted it", on: true },
  declined: { line: "Declined — you can still join and listen", on: false },
  absent: { line: "Unavailable on this device — join and listen", on: false },
  asking: { line: "The browser will ask when the room opens", on: false },
};

export default function WaitingRoom({ id }: { id?: string }) {
  const { go, toast, user } = useIBAL();
  /* the route carries its session — the waiting room belongs to
     the gathering you actually chose, never a fixed default */
  const session = (id ? LIVE.find((s) => s.id === id) : undefined) ?? LIVE[0];
  /* the session's own host display — a real person, or the
     session's honest host label; never an invented scholar */
  const teacher = PEOPLE[session?.teacher ?? ""] ?? (session?.hostName
    ? { initials: session.hostName.slice(0, 2).toUpperCase(), name: session.hostName, title: "Today's hosts", ar: "", id: "host", verified: false }
    : { initials: "IB", name: "The gathering's host", title: "Host", ar: "", id: "host", verified: false });
  /* the line, measured by the browser itself — the Network
     Information API's own account, sampled live; where the engine
     keeps no counsel, the row says so honestly */
  const link = useBrowserLinkQuality();
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(false);
  const isHost = can(user?.role, "host.live");

  /* ---- the honest device check ----------------------------------
     The browser is asked, once, what it will truly grant. The
     states below come from the real Permissions API / getUserMedia
     — never from a toggle pretending to be a status. The toggles
     remain, as intent: how you wish to arrive inside the room. */
  const [micState, setMicState] = useState<DeviceState>("asking");
  const [camState, setCamState] = useState<DeviceState>("asking");
  const probedRef = useRef(false);
  useEffect(() => {
    if (probedRef.current) return;
    probedRef.current = true;
    let cancelled = false;
    const probe = async () => {
      const secure = typeof window !== "undefined" && (window.isSecureContext ?? true);
      if (!secure || !navigator.mediaDevices?.getUserMedia) {
        if (!cancelled) { setMicState("absent"); setCamState("absent"); }
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
        stream.getTracks().forEach((t) => t.stop());
        if (!cancelled) { setMicState("granted"); setCamState("granted"); }
      } catch {
        /* the hand declined — or the device is busy; permissions.query
           tells granted and declined apart when the browser allows it */
        try {
          const [pMic, pCam] = await Promise.all([
            navigator.permissions?.query?.({ name: "microphone" as PermissionName }),
            navigator.permissions?.query?.({ name: "camera" as PermissionName }),
          ]);
          if (!cancelled) {
            const map = (p?: PermissionStatus): DeviceState => p?.state === "granted" ? "granted" : p?.state === "denied" ? "declined" : "asking";
            setMicState(map(pMic));
            setCamState(map(pCam));
          }
        } catch {
          if (!cancelled) { setMicState("asking"); setCamState("asking"); }
        }
      }
    };
    void probe();
    return () => { cancelled = true; };
  }, []);

  /* the room fills when the host opens it — presence is the bus's
     truth, never a random walk invented for the wait */

  const enter = () => {
    playSound("live.join"); // the door of the room opens
    toast("Entering the room — salaam", "noor");
    /* the seminar's room is the public broadcast — its door is the
       seminar page itself */
    go(session.id === "seminar" ? "seminar" : "live/room/" + session.id);
  };

  const checks = useMemo(() => [
    { icon: mic ? Mic : MicOff, label: "Microphone", state: DEVICE_STATES[micState].line, on: micState === "granted", intent: mic, set: setMic, intentLabel: mic ? "Your voice will arrive" : "You will arrive muted — raise your hand to speak" },
    { icon: cam ? Video : VideoOff, label: "Camera", state: DEVICE_STATES[camState].line, on: camState === "granted", intent: cam, set: setCam, intentLabel: cam ? "Others will see you" : "Your presence is still known" },
    {
      icon: Wifi,
      label: "Connection",
      state: link === "unsampled"
        ? "Not yet measured — the room measures it when the door opens"
        : link === "steady" ? "Steady — measured by the browser's own account" : "Recovering — the browser's own account says so",
      on: link === "steady",
      intent: true,
      set: null,
      intentLabel: "",
    },
  ], [mic, cam, link, micState, camState]);

  return (
    <div className="flex flex-col gap-8 pt-1">
      <div className="flex items-center justify-between">
        <BackButton to="live" />
      </div>

      {/* the arrival — ring, host, door */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: DUR.rise, ease: EASE.rise }}
        className="glass glass--prism grain relative overflow-hidden rounded-[var(--r-xl)] px-6 py-9 text-center md:px-10"
      >
        <div aria-hidden className="absolute inset-x-0 top-0 h-44" style={{ background: "radial-gradient(70% 100% at 50% 0%, rgba(239,230,209,0.09), transparent 75%)" }} />

        <div className="relative flex flex-col items-center">
          {/* the door's hour — told as it is, never a theater countdown */}
          <div
            className="flex h-[118px] w-[118px] flex-col items-center justify-center rounded-full"
            style={{ boxShadow: "inset 0 0 0 1.5px rgba(239,230,209,0.28), 0 0 46px -10px rgba(239,230,209,0.35)" }}
            aria-label="The door's hour"
          >
            <p className="mono text-[0.5rem] tracking-[0.22em] text-[var(--l-20)]">THE DOOR</p>
            <p className="serif mt-1.5 text-[1.05rem] leading-tight text-[var(--l-100)]">{session.when}</p>
          </div>

          {/* the host — introduced like a person */}
          <div className="mt-8 flex flex-col items-center">
            <Avatar initials={teacher.initials} size={44} tone="noor" />
            <p className="serif mt-3.5 text-[1.05rem] text-[var(--l-80)]">with {teacher.name}</p>
            <p className="mono mt-1 text-[0.56rem] tracking-[0.18em] text-[var(--l-20)]">{teacher.title.toUpperCase()}</p>
          </div>

          <h1 className="serif mt-6 max-w-[22ch] text-[1.9rem] leading-[1.2] text-[var(--l-100)]">{session.title}</h1>
          <p className="mt-3.5 max-w-[46ch] text-[0.9rem] leading-[1.75] text-[var(--l-40)]">{session.note}</p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <ConnectionDot quality={link} />
            <span className="mono text-[0.54rem] tracking-[0.16em] text-[var(--l-20)]">THE ROOM SEATS WHEN THE DOOR OPENS</span>
            <span className="mono text-[0.54rem] tracking-[0.16em] text-[var(--l-20)]">A RECORD IS KEPT ONLY IF THE HOST KEEPS ONE</span>
          </div>
        </div>
      </motion.section>

      {/* the quiet check — real permission states, honest intent toggles */}
      <section className="glass grain rounded-[var(--r-lg)] p-6">
        <span className="kicker">BEFORE YOU ENTER — A QUIET CHECK</span>
        <div className="mt-5 flex flex-col gap-3">
          {checks.map((row) => (
            <div key={row.label} className="flex items-center gap-4 rounded-[var(--r-md)] px-4.5 py-3.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
              <row.icon size={15} color={row.on ? "var(--ok)" : "var(--l-40)"} />
              <div className="min-w-0 flex-1">
                <p className="text-[0.88rem] font-medium text-[var(--l-100)]">{row.label}</p>
                <p className="mono mt-1 text-[0.56rem] tracking-[0.12em] text-[var(--l-20)]">{row.state.toUpperCase()}</p>
                {row.set && row.intentLabel && (
                  <p className="mono mt-0.5 text-[0.52rem] tracking-[0.12em] text-[var(--l-40)]">WHEN YOU ENTER · {row.intentLabel.toUpperCase()}</p>
                )}
              </div>
              {row.set ? <Toggle on={row.intent} onChange={(v) => row.set?.(v)} label={`${row.label} on entry`} /> : <span className="h-2 w-2 rounded-full" style={{ background: row.on ? "var(--ok)" : "var(--l-20)", boxShadow: row.on ? "0 0 10px rgba(157,184,162,0.7)" : "none" }} />}
            </div>
          ))}
        </div>
      </section>

      {/* the door — it opens when its hour comes, and it opens early for you */}
      <div className="relative">
        <motion.button
          onClick={isHost ? () => { toast("The doors are open — the room is yours", "live"); go("live/room/" + session.id); } : enter}
          whileTap={{ scale: 0.985 }}
          className="relative w-full rounded-full py-4.5 text-[0.92rem] font-medium text-black transition-all duration-300 hover:scale-[1.01] active:scale-[0.99]"
          style={{ background: isHost ? "var(--live)" : "var(--l-100)", boxShadow: isHost ? "0 0 54px -8px rgba(226,138,118,0.75)" : "0 0 34px -12px rgba(239,230,209,0.4)" }}
        >
          {isHost ? (
            <span className="inline-flex items-center gap-2.5">
              <Check size={15} /> Open the doors — begin the gathering
            </span>
          ) : (
            "Enter early — you will be seated quietly"
          )}
        </motion.button>
      </div>
      <p className="mono -mt-3 text-center text-[0.56rem] tracking-[0.18em] text-[var(--l-20)]">
        {isHost ? "YOU HOLD THIS ROOM · THE WAITING ROOM SEATS THEM AS YOU BEGIN" : "ARRIVING LATE IS QUIET — NO ONE IS SINGLED OUT"}
      </p>
    </div>
  );
}
