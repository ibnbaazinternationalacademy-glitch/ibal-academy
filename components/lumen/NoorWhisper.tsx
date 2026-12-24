"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { NoorDot } from "@/components/noor/NoorOrb";

/* ============================================================
   NOOR WHISPER — proactive, but polite. Noor does not shout;
   after a quiet moment on a route, she offers one contextual
   thought, small and dismissible. Tap it and her question is
   already written — you only press send. She never repeats
   herself on the same visit, and she vanishes when unwanted.
   ------------------------------------------------------------
   BORN IN /design (Lumen Lab v1.1) · PROMOTED TO PRODUCTION
   ============================================================ */

const WHISPERS: Record<string, { text: string; seed: string }> = {
  home: {
    text: "Your record is kept here — a quiet minute of revision tonight keeps the rhythm breathing.",
    seed: "Quiz me on what I have studied.",
  },
  social: {
    text: "When voices you follow write, their words gather here — shall I summarise what the Circle holds?",
    seed: "Summarise what the Circle holds.",
  },
  learn: {
    text: "When a lesson rests half-watched, your place is kept — shall we continue from where you stopped?",
    seed: "Continue my lesson from where I stopped.",
  },
  quran: {
    text: "The Qurʾān reader keeps your place. When you sit with an āyah, I can bring its tafsīr in one line.",
    seed: "Explain the āyah I am reading.",
  },
  live: {
    text: "When a gathering is seated, I keep your seat and your notes ready.",
    seed: "Prepare me for the next gathering.",
  },
  library: {
    text: "The Reader holds what you save — your place in each book is kept.",
    seed: "Where did I stop in my saved books?",
  },
  default: {
    text: "I have been reading beside you. Ask me anything — a verse, a verb pattern, your week.",
    seed: "What can you help me with today?",
  },
};

/* module-level — one whisper per spell, across every route change */
let lastWhisperAt = 0;

export default function NoorWhisper() {
  const { route, noorOpen, searchOpen, setNoorSeed, go } = useIBAL();
  const reduce = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [moment, setMoment] = useState<{ text: string; seed: string } | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const base = route.split("/")[0];
  /* inside a live room, Noor is already present in the room's own
     panel — a floating whisper would sit on top of the controls */
  const immersive = route.startsWith("live/room");

  /* the ecosystem's connection moment — a lesson just completed.
     Noor speaks within seconds of the celebration, asks once,
     and carries the question into the workspace if accepted. */
  useEffect(() => {
    const onReview = () => {
      timers.current.forEach(clearTimeout);
      setMoment({
        text: "Would you like me to help you review? I can ask you questions from the lesson you just finished.",
        seed: "Quiz me on the lesson I just completed — three questions, gently.",
      });
      setVisible(true);
      lastWhisperAt = Date.now();
      timers.current.push(setTimeout(() => setVisible(false), 20000));
    };
    window.addEventListener("ibal:noor-review", onReview);
    return () => window.removeEventListener("ibal:noor-review", onReview);
  }, []);

  /* one whisper per route visit, and no more than one per spell —
     a whisper that follows you from room to room is a nag */
  useEffect(() => {
    setVisible(false);
    setDismissed(false);
    setMoment(null);
    timers.current.forEach(clearTimeout);
    timers.current = [];
    if (noorOpen || searchOpen || immersive) return;
    const sinceLast = Date.now() - lastWhisperAt;
    const arm = Math.max(9000, 45000 - sinceLast);
    timers.current.push(setTimeout(() => { setVisible(true); lastWhisperAt = Date.now(); }, arm));
    timers.current.push(setTimeout(() => setVisible(false), arm + 16000));
    return () => timers.current.forEach(clearTimeout);
  }, [route, noorOpen, searchOpen, base, immersive]);

  const w = moment ?? WHISPERS[base] ?? WHISPERS.default;

  const open = () => {
    setNoorSeed(w.seed);
    go("noor");
    setVisible(false);
    setMoment(null);
  };

  return (
    <AnimatePresence>
      {visible && !dismissed && !noorOpen && !searchOpen && !immersive && (
        <motion.div
          initial={{ opacity: 0, y: 18, filter: "blur(10px)", scale: 0.97 }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)", scale: 1 }}
          exit={{ opacity: 0, y: 12, filter: "blur(8px)", scale: 0.98, transition: { duration: 0.24, ease: EASE.swift } }}
          transition={{ duration: DUR.rise, ease: EASE.rise }}
          className="pointer-events-none fixed inset-x-4 bottom-[104px] z-[60] md:inset-x-auto md:bottom-8 md:right-7 md:w-[380px]"
        >
          <div
            role="status"
            className="glass glass--prism grain pointer-events-auto flex items-start gap-3.5 rounded-[var(--r-md)] px-4.5 py-4"
            style={{ boxShadow: "0 24px 70px -24px rgba(0,0,0,0.85), inset 0 0 0 1px rgba(239,230,209,0.14)" }}
          >
            <motion.span
              animate={reduce ? undefined : { scale: [1, 1.18, 1] }}
              transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
              className="mt-0.5 shrink-0"
            >
              <NoorDot size={10} />
            </motion.span>
            <div className="min-w-0 flex-1">
              <p className="text-[0.84rem] leading-[1.65] text-[var(--l-80)]">{w.text}</p>
              <div className="mt-2.5 flex items-center gap-4">
                <button
                  onClick={open}
                  className="mono flex min-h-[32px] items-center text-[0.58rem] tracking-[0.16em] text-[var(--noor)] transition-opacity hover:opacity-80"
                >
                  ASK NOOR →
                </button>
                <button
                  onClick={() => setDismissed(true)}
                  aria-label="Dismiss Noor's suggestion"
                  className="mono flex min-h-[32px] items-center text-[0.56rem] tracking-[0.14em] text-[var(--l-20)] transition-colors hover:text-[var(--l-60)]"
                >
                  NOT NOW
                </button>
              </div>
            </div>
            <button
              onClick={() => setDismissed(true)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--l-20)] transition-colors hover:bg-[rgba(255,255,255,0.05)] hover:text-[var(--l-60)]"
              aria-label="Dismiss"
            >
              <X size={12} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
