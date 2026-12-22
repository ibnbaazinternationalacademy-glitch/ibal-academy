"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ChevronLeft, ChevronRight, FileText, Hand, MessageCircle, Mic,
  MicOff, MonitorPlay, Radio, Sparkles, Users, X,
} from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import type { ReactionKey } from "@/components/lumen/ReactionBar";
import { StageScene, chromeMotion, useImmersiveChrome } from "./immersive";
import FloatingReactions from "@/components/lumen/live/FloatingReactions";

/* ============================================================
   EXPERIMENT · THE LECTURE WORKSPACE (DESKTOP LIVE)
   A desk where a lecture can breathe:

     centre — the canvas, wide and unobstructed
     right  — one collapsible companion: AI, Notes, Questions
     left   — an optional room panel, closed by default
     bottom — floating presentation controls

   Every panel slides, fades and blurs away when dismissed.
   Presentation mode clears the desk entirely; any attention
   brings the furniture back.
   ============================================================ */

type RightTab = "ai" | "notes" | "questions";

export default function ImmersiveLiveDesktop() {
  const reduce = useReducedMotion();
  const { visible, poke } = useImmersiveChrome(4200);
  const [rightOpen, setRightOpen] = useState(true);
  const [leftOpen, setLeftOpen] = useState(false);
  const [tab, setTab] = useState<RightTab>("ai");
  const [mic, setMic] = useState(false);
  const [hand, setHand] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const [pulse, setPulse] = useState<{ id: number; k: ReactionKey } | null>(null);
  const pulseRef = useRef(0);
  const [elapsed, setElapsed] = useState(14 * 60 + 22);

  useEffect(() => {
    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const clock = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;
  const present = presenting || !visible;

  const react = (k: ReactionKey) => {
    setPulse({ id: ++pulseRef.current, k });
    poke();
  };

  return (
    <div
      className="relative overflow-hidden rounded-[var(--r-lg)]"
      style={{ background: "var(--s-void)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.07), 0 40px 90px -50px rgba(0,0,0,0.9)" }}
      onPointerMove={() => { if (presenting) { setPresenting(false); poke(); } }}
      onClick={(e) => {
        const t = e.target as HTMLElement;
        if (t.closest("button, input, [role=tab]")) return;
        if (presenting) { setPresenting(false); poke(); }
      }}
      role="application"
      aria-label="Immersive live classroom — desktop workspace experiment"
    >
      {/* aspect — the desk is a 16:10 room */}
      <div className="relative aspect-[16/10] w-full">

        {/* ============ centre — the canvas ============ */}
        <div className={`absolute inset-0 transition-[left,right] duration-[420ms] ${leftOpen && !presenting ? "lg:left-[232px]" : "left-0"} ${rightOpen && !presenting ? "lg:right-[324px]" : "right-0"}`} style={{ transitionTimingFunction: "cubic-bezier(0.16,1,0.3,1)" }}>
          <StageScene seed={9} live playing />

          {/* the teacher */}
          <div className="absolute left-1/2 top-[42%] -translate-x-1/2 text-center">
            <span className="mx-auto flex h-[92px] w-[92px] items-center justify-center rounded-full text-[1.3rem] font-medium text-[var(--l-80)]"
              style={{ background: "linear-gradient(180deg, var(--s-4), var(--s-2))", boxShadow: "0 0 0 1px rgba(239,230,209,0.28), 0 0 60px -8px rgba(239,230,209,0.4)" }}
              aria-hidden>
              MK
            </span>
            <p className="serif mt-5 text-[1.6rem] text-[var(--l-100)]">Maryam Khalil</p>
            <p className="mono mt-2 text-[0.54rem] tracking-[0.24em] text-[var(--l-40)]">TEACHING · THE SCALES OF THE VERB · FORMS V AND VI</p>
          </div>

          {/* the room's words rising */}
          <FloatingReactions pulse={pulse} />

          {/* rec + clock — the minimal permanent truth */}
          <span className="absolute left-5 top-5 z-10 flex items-center gap-2.5 rounded-full px-3.5 py-2.5" style={{ background: "rgba(0,0,0,0.4)", backdropFilter: "blur(10px)" }}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--live)", boxShadow: "0 0 8px var(--live)" }} aria-hidden />
            <span className="mono text-[0.54rem] tracking-[0.16em] text-[var(--l-40)]">REC · {clock}</span>
          </span>
          <span className="absolute right-5 top-5 z-10 mono flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-[0.54rem] tracking-[0.16em] text-[var(--ok)]" style={{ background: "rgba(0,0,0,0.4)", backdropFilter: "blur(10px)" }}>
            <span className="h-1 w-1 rounded-full" style={{ background: "var(--ok)" }} aria-hidden /> LINK STEADY
          </span>

          {/* presentation mode — the quiet label */}
          <AnimatePresence>
            {presenting && visible && (
              <motion.p {...chromeMotion(true)} className="mono absolute bottom-24 left-1/2 z-10 -translate-x-1/2 rounded-full px-4 py-2 text-[0.5rem] tracking-[0.2em] text-[var(--l-20)]" style={{ background: "rgba(0,0,0,0.35)" }}>
                PRESENTATION · MOVE TO RESTORE THE DESK
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* ============ left — the room, optional ============ */}
        <AnimatePresence initial={false}>
          {leftOpen && !presenting && (
            <motion.aside
              key="left"
              initial={reduce ? { opacity: 0 } : { opacity: 0, x: -34, filter: "blur(8px)" }}
              animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, x: -26, filter: "blur(6px)" }}
              transition={{ duration: DUR.glide, ease: EASE.rise }}
              className="absolute inset-y-0 left-0 z-20 hidden w-[232px] flex-col border-r border-[rgba(255,255,255,0.06)] bg-[rgba(2,2,3,0.82)] lg:flex"
              style={{ backdropFilter: "blur(18px)" }}
              aria-label="Participants panel"
            >
              <div className="flex items-center justify-between px-4 pb-2 pt-4">
                <span className="kicker !text-[0.54rem]">THE ROOM · 34</span>
                <button onClick={() => { setLeftOpen(false); poke(); }} className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--l-40)] transition-colors hover:bg-[rgba(255,255,255,0.07)] hover:text-[var(--l-100)]" aria-label="Collapse participants">
                  <ChevronLeft size={15} />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
                {[
                  { n: "Maryam Khalil", s: "TEACHING", mic: true, hand: false },
                  { n: "You", s: mic ? "MIC ON" : "MUTED", mic, hand },
                  { n: "Sara Ouahbi", s: "MIC ON", mic: true, hand: true },
                  { n: "Yusuf Adeyemi", s: "MUTED", mic: false, hand: false },
                  { n: "Lina Tahiri", s: "MIC ON", mic: true, hand: false },
                  { n: "Omar Delić", s: "MUTED", mic: false, hand: false },
                ].map((p, i) => (
                  <div key={i} className="mb-2 flex items-center gap-3 rounded-[var(--r-sm)] px-3 py-2.5 transition-colors hover:bg-[rgba(255,255,255,0.05)]">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[0.56rem] font-medium text-[var(--l-80)]" style={{ background: "linear-gradient(180deg, var(--s-4), var(--s-2))" }} aria-hidden>
                      {p.n.split(" ").map((w) => w[0]).join("")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.78rem] text-[var(--l-100)]">{p.n}</p>
                      <p className="mono text-[0.44rem] tracking-[0.14em] text-[var(--l-20)]">{p.s}</p>
                    </div>
                    {p.hand && <Hand size={12} color="var(--noor)" aria-label="Hand raised" />}
                    {!p.mic && <MicOff size={12} color="var(--l-20)" aria-label="Muted" />}
                  </div>
                ))}
                <p className="mono py-2 text-center text-[0.48rem] tracking-[0.16em] text-[var(--l-20)]">+28 QUIET LISTENERS</p>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* left open affordance — a quiet chevron when closed */}
        <AnimatePresence>
          {!leftOpen && visible && (
            <motion.button
              {...chromeMotion(true)}
              onClick={() => { setLeftOpen(true); poke(); }}
              className="mono absolute left-0 top-4 z-10 hidden h-11 items-center gap-2 rounded-r-full bg-[rgba(0,0,0,0.4)] px-3 text-[0.52rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)] lg:flex"
              style={{ backdropFilter: "blur(10px)" }}
              aria-label="Show participants"
            >
              <Users size={13} /> <ChevronRight size={12} />
            </motion.button>
          )}
        </AnimatePresence>

        {/* ============ right — the companion ============ */}
        <AnimatePresence initial={false}>
          {rightOpen && !presenting && (
            <motion.aside
              key="right"
              initial={reduce ? { opacity: 0 } : { opacity: 0, x: 40, filter: "blur(8px)" }}
              animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, x: 30, filter: "blur(6px)" }}
              transition={{ duration: DUR.glide, ease: EASE.rise }}
              className="absolute inset-y-0 right-0 z-20 hidden w-[324px] flex-col border-l border-[rgba(255,255,255,0.06)] bg-[rgba(2,2,3,0.82)] lg:flex"
              style={{ backdropFilter: "blur(18px)" }}
              aria-label="AI, notes and questions panel"
            >
              <div className="flex items-center justify-between px-4 pb-1 pt-4">
                <div className="flex items-center gap-1" role="tablist" aria-label="Companion panels">
                  {([
                    { k: "ai", l: "NOOR" },
                    { k: "notes", l: "NOTES" },
                    { k: "questions", l: "QUEUE" },
                  ] as const).map((t) => (
                    <button
                      key={t.k}
                      role="tab"
                      aria-selected={tab === t.k}
                      onClick={() => { setTab(t.k); poke(); }}
                      className={`mono rounded-full px-3.5 py-2 text-[0.54rem] tracking-[0.16em] transition-all duration-300 ${tab === t.k ? "text-[var(--noor)]" : "text-[var(--l-40)] hover:text-[var(--l-80)]"}`}
                      style={tab === t.k ? { background: "rgba(239,230,209,0.08)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.25)" } : {}}
                    >
                      {t.l}
                    </button>
                  ))}
                </div>
                <button onClick={() => { setRightOpen(false); poke(); }} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--l-40)] transition-colors hover:bg-[rgba(255,255,255,0.07)] hover:text-[var(--l-100)]" aria-label="Collapse companion panel">
                  <ChevronRight size={15} />
                </button>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-2">
                {tab === "ai" && (
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="anim-breathe h-5 w-5 rounded-full" style={{ background: "radial-gradient(circle at 34% 30%, #fffdf7 0%, #efe6d1 38%, #cbbf9d 78%, #8d8163 100%)", boxShadow: "0 0 14px rgba(239,230,209,0.5)" }} aria-hidden />
                      <p className="mono text-[0.5rem] tracking-[0.18em] text-[var(--l-40)]">LISTENING QUIETLY · 2 POINTS KEPT</p>
                    </div>
                    {[
                      { t: "06:12", b: "Form V turns the action back on its doer — the reflexive heart of تَفَاعَلَ." },
                      { t: "14:02", b: "Form VI makes it mutual: two doers facing each other — تَتَعَاوَنْ." },
                    ].map((n, i) => (
                      <div key={i} className="rounded-[var(--r-md)] px-4 py-3.5" style={{ background: "rgba(239,230,209,0.05)" }}>
                        <span className="mono text-[0.52rem] tracking-[0.14em] text-[var(--noor-deep)]">{n.t}</span>
                        <p className="mt-1.5 text-[0.84rem] leading-[1.65] text-[var(--l-80)]">{n.b}</p>
                      </div>
                    ))}
                    <input
                      className="h-11 w-full rounded-full bg-[rgba(255,255,255,0.05)] px-4 text-[0.82rem] text-[var(--l-80)] outline-none placeholder:text-[var(--l-20)]"
                      style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
                      placeholder="Ask Noor about this class…"
                      aria-label="Ask Noor about this class"
                    />
                  </div>
                )}
                {tab === "notes" && (
                  <div className="flex flex-col gap-3">
                    {[
                      { t: "06:12", b: "Form V — reflexive. The doer acts on themselves." },
                      { t: "14:02", b: "تَفَاعَلَ pinned by Maryam — the mutual form." },
                    ].map((n, i) => (
                      <div key={i} className="flex gap-3">
                        <span className="mono mt-1 shrink-0 rounded-full px-2 py-1 text-[0.48rem]" style={{ background: "rgba(239,230,209,0.08)", color: "var(--noor-deep)" }}>{n.t}</span>
                        <p className="text-[0.82rem] leading-[1.65] text-[var(--l-60)]">{n.b}</p>
                      </div>
                    ))}
                    <input
                      className="h-11 w-full rounded-full bg-[rgba(255,255,255,0.05)] px-4 text-[0.82rem] text-[var(--l-80)] outline-none placeholder:text-[var(--l-20)]"
                      style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
                      placeholder="Write while you listen…"
                      aria-label="Write a note"
                    />
                    <p className="mono text-[0.48rem] leading-[1.8] tracking-[0.1em] text-[var(--l-20)]">STAMPED AND SEEKABLE · YOUR NOTES ANSWER TO THE PLAYHEAD</p>
                  </div>
                )}
                {tab === "questions" && (
                  <div className="flex flex-col gap-2.5">
                    {[
                      { q: "When does Form V stop being reflexive and start being mutual?", up: 7 },
                      { q: "Is there a weak-root example before Friday's drill?", up: 3 },
                    ].map((q, i) => (
                      <div key={i} className="rounded-[var(--r-md)] px-4 py-3.5" style={{ background: "rgba(255,255,255,0.05)" }}>
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-[0.82rem] leading-[1.6] text-[var(--l-80)]">{q.q}</p>
                          <button className="mono flex shrink-0 flex-col items-center rounded-full px-2.5 py-1.5 text-[0.5rem] text-[var(--l-40)] transition-colors hover:text-[var(--noor)]" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }} aria-label={`I need this too — ${q.up} asking`}>
                            ↑ {q.up}
                          </button>
                        </div>
                      </div>
                    ))}
                    <div className="rounded-[var(--r-md)] px-4 py-3.5" style={{ background: "rgba(255,255,255,0.05)", opacity: 0.72 }}>
                      <p className="text-[0.82rem] leading-[1.6] text-[var(--l-60)]">Will the whiteboard stay after class?</p>
                      <p className="mono mt-2 text-[0.5rem] tracking-[0.1em] text-[var(--noor-deep)]">ANSWERED · KEPT UNTIL TOMORROW NIGHT</p>
                    </div>
                  </div>
                )}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* right open affordance */}
        <AnimatePresence>
          {!rightOpen && visible && (
            <motion.button
              {...chromeMotion(true)}
              onClick={() => { setRightOpen(true); poke(); }}
              className="mono absolute right-0 top-4 z-10 hidden h-11 items-center gap-2 rounded-l-full bg-[rgba(0,0,0,0.4)] px-3 text-[0.52rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)] lg:flex"
              style={{ backdropFilter: "blur(10px)" }}
              aria-label="Show AI, notes and questions"
            >
              <Sparkles size={13} /> <ChevronLeft size={12} />
            </motion.button>
          )}
        </AnimatePresence>

        {/* ============ bottom — floating presentation controls ============ */}
        <motion.div
          {...chromeMotion(visible && !presenting, 12)}
          className="absolute bottom-5 left-1/2 z-30 -translate-x-1/2"
          style={{ right: rightOpen ? "auto" : undefined }}
        >
          <div className="glass glass--prism flex items-center gap-1 rounded-full px-2.5 py-2.5" style={{ boxShadow: "0 30px 60px -24px rgba(0,0,0,0.9), inset 0 0 0 1px rgba(255,255,255,0.1)" }}>
            <DeskButton label={mic ? "Mute microphone" : "Unmute microphone"} active={mic} onClick={() => { setMic((m) => !m); poke(); }}>
              {mic ? <Mic size={16} strokeWidth={1.7} /> : <MicOff size={16} strokeWidth={1.7} />}
            </DeskButton>
            <DeskButton label="Raise your hand" active={hand} onClick={() => { setHand((h) => !h); poke(); }}>
              <Hand size={16} strokeWidth={1.7} />
            </DeskButton>
            <DeskButton label="Show participants" active={leftOpen} onClick={() => { setLeftOpen((o) => !o); poke(); }}>
              <Users size={16} strokeWidth={1.7} />
            </DeskButton>
            <DeskButton label="Open the queue" active={rightOpen && tab === "questions"} onClick={() => { setRightOpen(true); setTab("questions"); poke(); }}>
              <MessageCircle size={16} strokeWidth={1.7} />
            </DeskButton>
            <DeskButton label="Your notes" active={rightOpen && tab === "notes"} onClick={() => { setRightOpen(true); setTab("notes"); poke(); }}>
              <FileText size={16} strokeWidth={1.7} />
            </DeskButton>
            <span className="mx-1 h-6 w-px bg-[var(--l-06)]" aria-hidden />
            <DeskButton label="Say a word of light" onClick={() => react("amin")}>
              <Sparkles size={16} strokeWidth={1.7} color="var(--noor)" />
            </DeskButton>
            <DeskButton label="Presentation mode — clear the desk" active={presenting} onClick={() => { setPresenting(true); poke(); }}>
              <MonitorPlay size={16} strokeWidth={1.7} />
            </DeskButton>
            <button
              onClick={() => poke()}
              className="mono ml-1 flex h-11 items-center gap-2 rounded-full px-4.5 text-[0.56rem] tracking-[0.16em] text-[var(--live)] transition-all duration-300 hover:bg-[rgba(226,138,118,0.08)] active:scale-[0.97]"
              style={{ boxShadow: "inset 0 0 0 1px rgba(226,138,118,0.3)" }}
              aria-label="Leave the room"
            >
              <Radio size={13} /> LEAVE
            </button>
          </div>
        </motion.div>

        {/* pinned — floats above the desk, auto-hides with everything else */}
        <motion.div {...chromeMotion(visible && !presenting, -10)} className="absolute bottom-[86px] left-1/2 z-20 -translate-x-1/2">
          <div className="glass glass--prism flex items-center gap-2.5 rounded-full px-4.5 py-2.5">
            <Sparkles size={11} color="var(--noor)" aria-hidden />
            <p className="text-[0.76rem] text-[var(--l-60)]">The scale everyone asks about — تَفَاعَلَ — pinned at 14:02</p>
            <button className="text-[var(--l-20)] transition-colors hover:text-[var(--l-60)]" aria-label="Dismiss pinned message">
              <X size={12} />
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function DeskButton({
  label, onClick, active, children,
}: {
  label: string; onClick: () => void; active?: boolean; children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className="flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgba(255,255,255,0.08)] active:scale-[0.94]"
      style={active ? { background: "rgba(239,230,209,0.1)", color: "var(--noor)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.3)" } : { color: "var(--l-60)" }}
    >
      {children}
    </button>
  );
}
