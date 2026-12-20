"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Mic, Video, Wifi } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { LIVE, PEOPLE } from "@/lib/data";
import { Avatar } from "@/components/ui/controls";
import { BackButton, Toggle } from "@/components/app/kit";
import NoorOrb from "@/components/noor/NoorOrb";

/* ============================================================
   WAITING ROOM — arrival as a form of politeness.
   The tech check happens here, quietly; the door opens on time.
   ============================================================ */

export default function WaitingRoom() {
  const { go, toast } = useIBAL();
  const session = LIVE[0];
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(false);
  const [countdown, setCountdown] = useState(45);
  const [doorOpen, setDoorOpen] = useState(false);

  useEffect(() => {
    if (countdown <= 0) return;
    const iv = setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(iv);
  }, [countdown]);

  /* when the light runs out, the door opens on its own */
  useEffect(() => {
    if (countdown === 0 && !doorOpen) {
      setDoorOpen(true);
      toast("The door is open — the room awaits", "noor");
    }
  }, [countdown, doorOpen, toast]);

  const enter = () => {
    toast("Entering the room — salaam", "noor");
    go("live/room");
  };

  return (
    <div className="flex flex-col gap-9 pt-1">
      <div className="flex items-center justify-between">
        <BackButton to="live" />
        <span className="kicker">WAITING ROOM · {session.room.toUpperCase()}</span>
      </div>

      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.rise, ease: EASE.rise }} className="glass glass--prism grain relative overflow-hidden rounded-[var(--r-xl)] p-8 text-center md:p-10">
        <div aria-hidden className="absolute inset-x-0 top-0 h-44" style={{ background: "radial-gradient(70% 100% at 50% 0%, rgba(239,230,209,0.09), transparent 75%)" }} />
        <div className="relative flex flex-col items-center">
          <NoorOrb size={120} state="idle" />
          <h1 className="serif mt-8 text-[1.8rem] text-[var(--l-100)]">{session.title}</h1>
          <p className="mono mt-2.5 text-[0.62rem] tracking-[0.18em] text-[var(--l-40)]">
            WITH {PEOPLE[session.teacher].name.toUpperCase()} · SEAT HELD FOR 10 MIN
          </p>
          <p className="mono mt-7 rounded-full border border-[var(--l-10)] px-6 py-2.5 text-[0.62rem] tracking-[0.2em] text-[var(--noor-deep)]">
            {countdown > 0 ? `THE ROOM OPENS IN ${countdown}S` : doorOpen ? "THE DOOR IS OPEN" : "THE DOOR IS OPENING…"}
          </p>
        </div>
      </motion.section>

      {/* tech check */}
      <section className="glass grain rounded-[var(--r-lg)] p-6.5">
        <span className="kicker">BEFORE YOU ENTER — A QUIET CHECK</span>
        <div className="mt-5 flex flex-col gap-3">
          {[
            { icon: Mic, label: "Microphone", state: mic ? "Ready — your voice will arrive" : "Muted — you will raise your hand to speak", on: mic, set: setMic },
            { icon: Video, label: "Camera", state: cam ? "On — others will see you" : "Off — your presence is still known", on: cam, set: setCam },
            { icon: Wifi, label: "Connection", state: "Steady — held gently between you and the room", on: true, set: null },
          ].map((row) => (
            <div key={row.label} className="flex items-center gap-4 rounded-[var(--r-md)] px-4.5 py-3.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
              <row.icon size={15} color={row.on ? "var(--ok)" : "var(--l-40)"} />
              <div className="min-w-0 flex-1">
                <p className="text-[0.88rem] font-medium text-[var(--l-100)]">{row.label}</p>
                <p className="mono mt-1 text-[0.58rem] tracking-[0.12em] text-[var(--l-20)]">{row.state.toUpperCase()}</p>
              </div>
              {row.set ? <Toggle on={row.on} onChange={(v) => row.set?.(v)} /> : <span className="h-2 w-2 rounded-full" style={{ background: "var(--ok)", boxShadow: "0 0 10px rgba(157,184,162,0.7)" }} />}
            </div>
          ))}
        </div>
      </section>

      <button
        onClick={enter}
        className={doorOpen ? "w-full rounded-full py-4 text-[0.92rem] font-medium text-black transition-all duration-300 hover:scale-[1.01] glow-warm" : "w-full rounded-full py-4 text-[0.92rem] font-medium text-black transition-all duration-300 hover:scale-[1.01]"}
        style={{ background: "var(--l-100)", boxShadow: "0 0 44px -10px rgba(239,230,209,0.65)" }}
      >
        Enter when ready
      </button>
      <p className="mono -mt-4 text-center text-[0.56rem] tracking-[0.18em] text-[var(--l-20)]">
        ARRIVING LATE IS QUIET — NO ONE IS SINGLED OUT
      </p>
    </div>
  );
}
