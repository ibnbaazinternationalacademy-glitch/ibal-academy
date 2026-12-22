"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  CornerUpLeft, FileText, Hand, MessageCircle, Mic, MicOff, Radio,
  Sparkles, Users, X,
} from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import {
  DeviceFrame, ImmersiveSheet, StageScene, chromeMotion, useImmersiveChrome,
} from "./immersive";

/* ============================================================
   EXPERIMENT · THE CINEMATIC ROOM (MOBILE LIVE)
   The lecture is the screen. Everything else is a guest.

   No permanent bars. No reserved rows. The controls live in
   one floating pill a thumb can reach; each panel arrives
   from below, takes the bottom half, and leaves when dismissed.
   Watch without touching and the room goes dark except a
   single recording breath — one touch brings everything back.
   ============================================================ */

type PanelKind = "chat" | "questions" | "notes" | "noor" | "people" | null;

const PANELS: { k: Exclude<PanelKind, null>; label: string; icon: typeof MessageCircle }[] = [
  { k: "chat", label: "Chat", icon: MessageCircle },
  { k: "questions", label: "Questions", icon: Hand },
  { k: "notes", label: "Notes", icon: FileText },
  { k: "noor", label: "Noor", icon: Sparkles },
  { k: "people", label: "Participants", icon: Users },
];

export default function ImmersiveLiveMobile() {
  const reduce = useReducedMotion();
  const { visible, poke } = useImmersiveChrome(3600);
  const [panel, setPanel] = useState<PanelKind>(null);
  const [mic, setMic] = useState(true);
  const [hand, setHand] = useState(false);
  const [elapsed, setElapsed] = useState(14 * 60 + 22);

  /* the class breathes forward */
  useEffect(() => {
    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const clock = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;
  const openPanel = (k: PanelKind) => { setPanel(k); poke(); };

  return (
    <DeviceFrame
      label="IMMERSIVE LIVE · CINEMATIC ROOM"
      hint="The lecture fills the frame. One floating pill holds every panel; watch idle and only a recording breath remains — one touch restores the room."
    >
      {() => (
        <div
          className="relative h-full w-full touch-none select-none overflow-hidden bg-[var(--s-void)]"
          onClick={(e) => {
            const t = e.target as HTMLElement;
            if (t.closest("button, input, [role=dialog]")) return;
            poke();
          }}
          role="application"
          aria-label="Immersive live classroom — cinematic mobile experiment"
        >
          <StageScene seed={9} live playing />

          {/* the teacher, centre stage */}
          <div className="absolute left-1/2 top-[34%] -translate-x-1/2 text-center">
            <span className="mx-auto flex h-[74px] w-[74px] items-center justify-center rounded-full text-[1.05rem] font-medium text-[var(--l-80)]"
              style={{ background: "linear-gradient(180deg, var(--s-4), var(--s-2))", boxShadow: "0 0 0 1px rgba(239,230,209,0.28), 0 0 44px -8px rgba(239,230,209,0.4)" }}
              aria-hidden>
              MK
            </span>
            <p className="serif mt-4 text-[1.3rem] text-[var(--l-100)]">Maryam Khalil</p>
            <p className="mono mt-1.5 text-[0.52rem] tracking-[0.22em] text-[var(--l-40)]">TEACHING · HALL OF LETTERS</p>
          </div>

          {/* rec — the one permanent lamp, breathing */}
          <span className="absolute left-4 top-5 z-10 flex items-center gap-2 rounded-full px-3 py-2" style={{ background: "rgba(0,0,0,0.35)", backdropFilter: "blur(8px)" }} aria-label="Recording">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--live)", boxShadow: "0 0 8px var(--live)", animation: "breathe 2.4s ease-in-out infinite" }} aria-hidden />
            <span className="mono text-[0.5rem] tracking-[0.16em] text-[var(--l-40)]">{clock}</span>
          </span>

          {/* ============ chrome ============ */}
          {/* top right — link + hand state */}
          <motion.div {...chromeMotion(visible)} className="absolute right-4 top-5 z-10 flex items-center gap-2">
            {hand && (
              <span className="mono flex items-center gap-1.5 rounded-full px-3 py-2 text-[0.5rem] tracking-[0.14em]" style={{ background: "rgba(0,0,0,0.35)", color: "var(--noor)", backdropFilter: "blur(8px)" }}>
                <Hand size={11} /> YOUR HAND
              </span>
            )}
            <span className="mono flex items-center gap-1.5 rounded-full px-3 py-2 text-[0.5rem] tracking-[0.14em] text-[var(--ok)]" style={{ background: "rgba(0,0,0,0.35)", backdropFilter: "blur(8px)" }}>
              <span className="h-1 w-1 rounded-full" style={{ background: "var(--ok)" }} aria-hidden /> STEADY
            </span>
          </motion.div>

          {/* pinned — floats above the dock, dismissible, auto-hides */}
          <motion.div {...chromeMotion(visible, -8)} className="absolute inset-x-4 bottom-[128px] z-10">
            <div className="glass glass--prism flex items-center gap-2.5 rounded-[var(--r-md)] px-4 py-3">
              <Sparkles size={12} color="var(--noor)" aria-hidden />
              <p className="min-w-0 flex-1 truncate text-[0.78rem] text-[var(--l-60)]">The scale everyone asks about — تَفَاعَلَ — pinned at 14:02</p>
              <span className="mono shrink-0 text-[0.46rem] tracking-[0.14em] text-[var(--l-20)]">PINNED</span>
            </div>
          </motion.div>

          {/* the one pill — five panels, one thumb's reach */}
          <motion.div {...chromeMotion(visible, 10)} className="absolute inset-x-0 bottom-5 z-10 flex justify-center px-4">
            <div className="glass glass--prism flex items-center gap-0.5 rounded-full px-2 py-2" style={{ boxShadow: "0 24px 50px -20px rgba(0,0,0,0.85), inset 0 0 0 1px rgba(255,255,255,0.09)" }}>
              {PANELS.slice(0, 2).map((p) => (
                <PillButton key={p.k} label={p.label} icon={p.icon} onClick={() => openPanel(p.k)} active={panel === p.k} />
              ))}
              {/* the mic — a state, not a panel */}
              <PillButton
                label={mic ? "Mute microphone" : "Unmute microphone"}
                icon={mic ? Mic : MicOff}
                active={mic}
                onClick={() => { setMic((m) => !m); poke(); }}
              />
              <PillButton label="Raise your hand" icon={Hand} active={hand} onClick={() => { setHand((h) => !h); poke(); }} />
              {PANELS.slice(2).map((p) => (
                <PillButton key={p.k} label={p.label} icon={p.icon} onClick={() => openPanel(p.k)} active={panel === p.k} accent={p.k === "noor"} />
              ))}
            </div>
          </motion.div>

          {/* ============ the panels — arrive from below ============ */}
          <ImmersiveSheet open={panel !== null} onClose={() => { setPanel(null); poke(); }} label="Classroom panel">
            {panel && <PanelBody kind={panel} onClose={() => { setPanel(null); poke(); }} mic={mic} hand={hand} />}
          </ImmersiveSheet>
        </div>
      )}
    </DeviceFrame>
  );
}

/* ---- the pill ------------------------------------------------ */

function PillButton({
  label, icon: Icon, onClick, active, accent,
}: {
  label: string; icon: typeof MessageCircle; onClick: () => void; active?: boolean; accent?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className="flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgba(255,255,255,0.08)] active:scale-[0.94]"
      style={active ? { background: "rgba(239,230,209,0.1)", color: "var(--noor)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.3)" } : accent ? { color: "var(--noor-deep)" } : { color: "var(--l-60)" }}
    >
      <Icon size={16} strokeWidth={1.7} aria-hidden />
    </button>
  );
}

/* ---- the panel bodies — each one small and quiet -------------- */

function PanelBody({ kind, onClose, mic, hand }: { kind: Exclude<PanelKind, null>; onClose: () => void; mic: boolean; hand: boolean }) {
  const reduce = useReducedMotion();
  const [draft, setDraft] = useState("");
  const [sent, setSent] = useState<{ me?: boolean; n: string; t: string; b: string }[]>([
    { n: "Yusuf Adeyemi", t: "14:03", b: "The pair تَعَالَمْ / تَتَعَاوَنْ made it click — two doers, one field." },
    { n: "Maryam Khalil", t: "14:04", b: "Exactly. Slide six shows the ladder — hold that thought for question time." },
    { n: "Noor", t: "14:04", b: "I have kept the تَفَاعَلَ example at 14:02 in the class notes." },
  ]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (kind === "chat" && !reduce) inputRef.current?.focus();
  }, [kind, reduce]);

  const head = (label: string) => (
    <div className="flex items-center justify-between px-5 pb-3 pt-4" style={{ borderBottom: "1px solid var(--l-06)" }}>
      <span className="kicker !text-[0.56rem]">{label}</span>
      <button onClick={onClose} className="mono flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-[0.54rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]" aria-label="Close panel">
        <X size={13} /> CLOSE
      </button>
    </div>
  );

  if (kind === "chat") {
    return (
      <div className="flex h-full flex-col">
        {head("ROOM CHAT")}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3">
          {sent.map((c, i) => (
            <div key={i} className={`mb-3.5 max-w-[92%] ${c.me ? "ml-auto" : ""}`}>
              <p className="mono text-[0.48rem] tracking-[0.14em] text-[var(--l-20)]">{c.n.toUpperCase()} · {c.t}</p>
              <p className={`mt-1 rounded-[var(--r-sm)] px-3.5 py-2.5 text-[0.84rem] leading-[1.6] ${c.me ? "text-[var(--l-100)]" : "text-[var(--l-60)]"}`}
                style={c.me ? { background: "rgba(239,230,209,0.09)" } : { background: "rgba(255,255,255,0.05)" }}>
                {c.b}
              </p>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 px-4 pb-4">
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="h-11 min-w-0 flex-1 rounded-full bg-[rgba(255,255,255,0.05)] px-4 text-[0.84rem] text-[var(--l-80)] outline-none placeholder:text-[var(--l-20)]"
            style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
            placeholder="Speak to the room…"
            aria-label="Room chat"
            onKeyDown={(e) => {
              if (e.key === "Enter" && draft.trim()) { setSent((s) => [...s, { me: true, n: "You", t: "now", b: draft.trim() }]); setDraft(""); }
            }}
          />
          <button
            className="mono flex h-11 shrink-0 items-center rounded-full px-4 text-[0.54rem] tracking-[0.14em] text-[var(--s-2)] disabled:opacity-40"
            style={{ background: "var(--l-100)" }}
            disabled={!draft.trim()}
            onClick={() => { if (draft.trim()) { setSent((s) => [...s, { me: true, n: "You", t: "now", b: draft.trim() }]); setDraft(""); } }}
            aria-label="Send to room"
          >
            SEND
          </button>
        </div>
      </div>
    );
  }

  if (kind === "questions") {
    return (
      <div className="flex h-full flex-col">
        {head("THE QUEUE")}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3">
          {[
            { q: "When does Form V stop being reflexive and start being mutual?", up: 7, answered: false },
            { q: "Is there a weak-root example before Friday's drill?", up: 3, answered: false },
            { q: "Will the whiteboard stay after class?", up: 12, answered: true, a: "Kept until tomorrow night — pinned in your notes." },
          ].map((q, i) => (
            <div key={i} className="mb-3 rounded-[var(--r-md)] px-4 py-3.5" style={{ background: "rgba(255,255,255,0.05)", opacity: q.answered ? 0.72 : 1 }}>
              <div className="flex items-start justify-between gap-3">
                <p className="text-[0.85rem] leading-[1.6] text-[var(--l-80)]">{q.q}</p>
                {!q.answered && (
                  <button className="mono flex shrink-0 flex-col items-center rounded-full px-2.5 py-1.5 text-[0.5rem] text-[var(--l-40)] transition-colors hover:text-[var(--noor)]" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }} aria-label={`I need this too — ${q.up} asking`}>
                    ↑ {q.up}
                  </button>
                )}
              </div>
              {q.answered && (
                <p className="mono mt-2.5 text-[0.56rem] leading-[1.7] tracking-[0.06em] text-[var(--noor-deep)]">ANSWERED · {q.a?.toUpperCase()}</p>
              )}
            </div>
          ))}
          <button className="mono mt-1 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full text-[0.56rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
            <CornerUpLeft size={11} /> ASK QUIETLY
          </button>
        </div>
      </div>
    );
  }

  if (kind === "notes") {
    return (
      <div className="flex h-full flex-col">
        {head("YOUR NOTES · STAMPED")}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3">
          {[
            { t: "06:12", b: "Form V turns the action back on its doer — the reflexive heart." },
            { t: "14:02", b: "تَفَاعَلَ pinned by Maryam — the mutual form, two doers facing." },
          ].map((n, i) => (
            <div key={i} className="mb-3.5 flex gap-3.5">
              <span className="mono mt-1 shrink-0 rounded-full px-2 py-1 text-[0.5rem] tracking-[0.08em]" style={{ background: "rgba(239,230,209,0.08)", color: "var(--noor-deep)" }}>{n.t}</span>
              <p className="text-[0.86rem] leading-[1.65] text-[var(--l-60)]">{n.b}</p>
            </div>
          ))}
          <input
            className="mt-1 h-11 w-full rounded-full bg-[rgba(255,255,255,0.05)] px-4 text-[0.84rem] text-[var(--l-80)] outline-none placeholder:text-[var(--l-20)]"
            style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
            placeholder="Write while you listen…"
            aria-label="Write a note"
          />
        </div>
      </div>
    );
  }

  if (kind === "noor") {
    return (
      <div className="flex h-full flex-col">
        {head("NOOR · LISTENING QUIETLY")}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3">
          {[
            { t: "06:12", b: "Form V turns the action back on its doer — the reflexive heart of تَفَاعَلَ." },
            { t: "14:02", b: "Form VI makes it mutual: two doers facing each other — تَتَعَاوَنْ." },
          ].map((n, i) => (
            <div key={i} className="mb-3 flex gap-3.5 rounded-[var(--r-md)] px-4 py-3.5" style={{ background: "rgba(239,230,209,0.05)" }}>
              <span className="mono mt-0.5 shrink-0 text-[0.56rem] text-[var(--noor-deep)]">{n.t}</span>
              <p className="text-[0.86rem] leading-[1.65] text-[var(--l-80)]">{n.b}</p>
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            {["Explain the scale again", "What is due Friday?", "Summarise so far"].map((q) => (
              <button key={q} className="mono rounded-full px-3.5 py-2.5 text-[0.54rem] tracking-[0.1em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
                {q.toUpperCase()}
              </button>
            ))}
          </div>
          <input
            className="mt-3 h-11 w-full rounded-full bg-[rgba(255,255,255,0.05)] px-4 text-[0.84rem] text-[var(--l-80)] outline-none placeholder:text-[var(--l-20)]"
            style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
            placeholder="Ask Noor about this class…"
            aria-label="Ask Noor"
          />
        </div>
      </div>
    );
  }

  /* participants */
  return (
    <div className="flex h-full flex-col">
      {head("THE ROOM · 34 GATHERED")}
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3">
        {[
          { n: "Maryam Khalil", role: "TEACHING", mic: true, hand: false, you: false },
          { n: "You", role: mic ? "MIC ON" : "MUTED", mic, hand, you: true },
          { n: "Sara Ouahbi", role: "MIC ON", mic: true, hand: true, you: false },
          { n: "Yusuf Adeyemi", role: "MUTED", mic: false, hand: false, you: false },
          { n: "Lina Tahiri", role: "MIC ON", mic: true, hand: false, you: false },
        ].map((p, i) => (
          <div key={i} className="mb-2.5 flex items-center gap-3.5 rounded-[var(--r-md)] px-4 py-3" style={{ background: "rgba(255,255,255,0.05)" }}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[0.6rem] font-medium text-[var(--l-80)]" style={{ background: "linear-gradient(180deg, var(--s-4), var(--s-2))" }} aria-hidden>
              {p.n.split(" ").map((w) => w[0]).join("")}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.85rem] text-[var(--l-100)]">{p.n}{p.you && <span className="mono ml-2 text-[0.5rem] tracking-[0.14em] text-[var(--noor-deep)]">YOU</span>}</p>
              <p className="mono text-[0.48rem] tracking-[0.14em] text-[var(--l-20)]">{p.role}</p>
            </div>
            {p.hand && <Hand size={13} color="var(--noor)" aria-label="Hand raised" />}
            {!p.mic && <MicOff size={13} color="var(--l-20)" aria-label="Muted" />}
          </div>
        ))}
        <p className="mono py-2 text-center text-[0.5rem] tracking-[0.16em] text-[var(--l-20)]">+29 QUIET LISTENERS</p>
      </div>
    </div>
  );
}
