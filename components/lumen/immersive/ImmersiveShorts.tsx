"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Bookmark, BookmarkCheck, ChevronLeft, CornerUpLeft, MessageCircle,
  Pause, Play, Share2, Sparkles, X,
} from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { REELS, PEOPLE } from "@/lib/data";
import { REACTIONS, type ReactionKey } from "@/components/lumen/ReactionBar";
import {
  DeviceFrame, ImmersiveSheet, Playhead, StageScene, chromeMotion, useImmersiveChrome,
} from "./immersive";

/* ============================================================
   EXPERIMENT · THE IMMERSIVE SHORTS STAGE
   The video owns the screen. The interface is a guest:
   it arrives when called, it disappears when ignored.

   THE GESTURE GRAMMAR — one hand, five sentences:
     single tap          → chrome appears or sinks
     double tap          → your word lands (Loved)
     long press          → the four-word palette
     vertical swipe      → the current flows to the next short
     horizontal swipe    → the related discussion slides in
     edge swipe (left)   → you return to where you came from

   Everything floats. Nothing blocks. The light does the work.
   ============================================================ */

const REEL_SECONDS = 30;
const LONG_PRESS_MS = 430;
const SWIPE_TRIGGER = 56;
const EDGE_ZONE = 30;

type SheetKind = "summary" | "discussion" | "noor" | null;

export default function ImmersiveShorts({ embedded = false }: { embedded?: boolean }) {
  const reduce = useReducedMotion();
  const chrome = useImmersiveChrome();
  const { visible, poke, hide } = chrome;

  /* the vertical current */
  const [idx, setIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [dragY, setDragY] = useState(0);
  const [leaving, setLeaving] = useState<"up" | "down" | null>(null);

  /* reactions — local to the experiment */
  const [mine, setMine] = useState<Record<string, ReactionKey | null>>({});
  const [burst, setBurst] = useState(0);
  const [paletteAt, setPaletteAt] = useState<{ x: number; y: number } | null>(null);

  /* sheets */
  const [sheet, setSheet] = useState<SheetKind>(null);
  const [captionOpen, setCaptionOpen] = useState(false);
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [edgeHint, setEdgeHint] = useState(0);
  const [returnHint, setReturnHint] = useState(false);

  /* gesture machinery — one pointer, five meanings */
  const stageRef = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ x: number; y: number; t: number; longFired: boolean; moved: boolean } | null>(null);
  const lastTap = useRef(0);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const reel = REELS[idx];
  const author = PEOPLE[reel?.author ?? ""] ?? {
    name: reel?.author ?? "A voice",
    initials: (reel?.author ?? "—").slice(0, 2).toUpperCase(),
    verified: false,
    title: "A teaching voice",
    ar: "",
    id: reel?.author ?? "anon",
  };

  /* the playhead breathes; a spent short hands you onward */
  useEffect(() => {
    if (!playing || sheet) return;
    const t = setInterval(() => setProgress((p) => Math.min(100, p + 100 / (REEL_SECONDS * 10))), 100);
    return () => clearInterval(t);
  }, [playing, sheet, idx]);

  useEffect(() => { setProgress(0); }, [idx]);
  useEffect(() => {
    if (progress < 100 || idx >= REELS.length - 1) return;
    setLeaving("up");
    const t = setTimeout(() => { setIdx((i) => Math.min(REELS.length - 1, i + 1)); setLeaving(null); }, reduce ? 160 : 340);
    return () => clearTimeout(t);
  }, [progress, idx, reduce]);

  const react = (k: ReactionKey | null) => {
    if (!k) return;
    setMine((m) => ({ ...m, [reel.id]: k }));
    setBurst((b) => b + 1);
    setPaletteAt(null);
    setPlaying(true);
    poke();
  };

  const go = (d: 1 | -1) => {
    if (sheet) return;
    const next = idx + d;
    if (next < 0 || next >= REELS.length) return;
    setLeaving(d > 0 ? "up" : "down");
    setTimeout(() => { setIdx(next); setLeaving(null); }, reduce ? 160 : 340);
  };

  /* committed in the drag handlers below */
  const onPointerDown = (e: React.PointerEvent) => {
    /* gestures belong to the stage — buttons, inputs and sheets speak for themselves.
       a sheet is a dialog that lives INSIDE the stage; the full-light frame is a
       dialog that holds the stage, and it must never steal the gestures. */
    if (sheet) return;
    const target = e.target as HTMLElement;
    if (target.closest("button, input")) return;
    const nearestDialog = target.closest("[role=dialog]");
    if (nearestDialog && stageRef.current?.contains(nearestDialog)) return;
    poke();
    const rect = stageRef.current?.getBoundingClientRect();
    /* stage-local coordinates — edge detection must read the stage, not the window */
    const x = e.clientX - (rect?.left ?? 0);
    const y = e.clientY - (rect?.top ?? 0);
    pointer.current = { x, y, t: Date.now(), longFired: false, moved: false };
    if (longTimer.current) clearTimeout(longTimer.current);
    longTimer.current = setTimeout(() => {
      if (pointer.current && !pointer.current.moved) {
        pointer.current.longFired = true;
        setPaletteAt({ x: Math.min(Math.max(x, 90), (rect?.width ?? 390) - 90), y: Math.min(y, (rect?.height ?? 720) - 220) });
        setPlaying(false);
      }
    }, LONG_PRESS_MS);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const p = pointer.current;
    if (!p || p.longFired || sheet) return;
    const dy = e.clientY - p.y;
    const dx = e.clientX - p.x;
    if (Math.abs(dy) > 6 || Math.abs(dx) > 6) p.moved = true;
    /* vertical drags carry the stage with a rubber band */
    const vertical = Math.abs(dy) > Math.abs(dx);
    if (vertical) {
      const atEdgeUp = idx === 0 && dy > 0;
      const atEdgeDown = idx === REELS.length - 1 && dy < 0;
      const damp = atEdgeUp || atEdgeDown ? 0.22 : 1;
      setDragY(dy * damp * 0.62);
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const p = pointer.current;
    if (longTimer.current) clearTimeout(longTimer.current);
    if (!p || sheet) { pointer.current = null; return; }
    pointer.current = null;
    const dt = Date.now() - p.t;
    const dy = e.clientY - p.y;
    const dx = e.clientX - p.x;
    const adx = Math.abs(dx);
    const ady = Math.abs(dy);

    /* long press owned this gesture */
    if (p.longFired) { setDragY(0); return; }

    /* the left edge returns you — before anything else reads the drag */
    if (p.x <= EDGE_ZONE && adx > SWIPE_TRIGGER && adx > ady) {
      setDragY(0);
      setReturnHint(true);
      setTimeout(() => setReturnHint(false), 1600);
      return;
    }

    /* vertical — the current flows */
    if (ady > SWIPE_TRIGGER && ady > adx) {
      setDragY(0);
      go(dy < 0 ? 1 : -1);
      return;
    }
    setDragY(0);

    /* horizontal — the discussion arrives from the right */
    if (adx > SWIPE_TRIGGER && adx > ady) {
      if (dx < 0) { setSheet("discussion"); setPlaying(false); }
      return;
    }

    /* taps — single shows or sinks the chrome, double speaks a word */
    if (dt < 400 && !p.moved) {
      const now = Date.now();
      if (now - lastTap.current < 340) {
        if (tapTimer.current) clearTimeout(tapTimer.current);
        lastTap.current = 0;
        setBurst((b) => b + 1);
        setMine((m) => ({ ...m, [reel.id]: m[reel.id] ?? "loved" }));
      } else {
        lastTap.current = now;
        tapTimer.current = setTimeout(() => {
          if (visible) hide(); else poke();
        }, 220);
      }
      return;
    }
    poke();
  };

  useEffect(() => () => {
    if (longTimer.current) clearTimeout(longTimer.current);
    if (tapTimer.current) clearTimeout(tapTimer.current);
  }, []);

  /* the word palette positions itself where the finger held */
  const closePalette = () => { setPaletteAt(null); setPlaying(true); poke(); };

  /* an empty stage renders nothing — no fabricated short fills it */
  if (!reel) return null;

  return (
    <DeviceFrame
      label="IMMERSIVE SHORTS · PORTRAIT"
      hint="Tap for chrome · double-tap to speak · hold for the palette · swipe up for the next short · swipe left for the discussion · swipe from the left edge to return. Watch idle and the light sinks."
    >
      {(expanded) => (
        <div
          ref={stageRef}
          className="relative h-full w-full touch-none select-none overflow-hidden bg-[var(--s-void)]"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => { pointer.current = null; setDragY(0); if (longTimer.current) clearTimeout(longTimer.current); }}
          role="application"
          aria-label="Immersive shorts stage — the experiment"
        >
          {/* the reel, dragged with the finger */}
          <motion.div
            className="absolute inset-0"
            animate={reduce ? { y: 0 } : { y: dragY + (leaving ? (leaving === "up" ? -120 : 120) : 0), opacity: leaving ? 0 : 1 }}
            transition={leaving && !reduce ? { duration: 0.3, ease: EASE.swift } : { duration: 0 }}
            key={`stage-${idx}`}
          >
            <StageScene seed={idx + 2} playing={playing} />

            {/* paused — the still circle, the only interrupt the stage allows */}
            <AnimatePresence>
              {!playing && !sheet && !paletteAt && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.86 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.16 } }}
                  transition={{ duration: DUR.glide, ease: EASE.rise }}
                  className="absolute left-1/2 top-1/2 flex h-[68px] w-[68px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full"
                  style={{ background: "rgba(255,255,255,0.94)", boxShadow: "0 0 46px -8px rgba(239,230,209,0.6)" }}
                  aria-hidden
                >
                  {playing ? <Pause size={22} color="var(--s-2)" fill="var(--s-2)" /> : <Play size={22} color="var(--s-2)" fill="var(--s-2)" className="ml-0.5" />}
                </motion.div>
              )}
            </AnimatePresence>

            {/* the double-tap answer */}
            <AnimatePresence>
              {burst > 0 && (
                <motion.span
                  key={burst}
                  initial={{ opacity: 0, scale: 0.4 }}
                  animate={{ opacity: [0, 1, 0], scale: [0.4, 1.3, 1.05], y: [10, -10, -26] }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.1, ease: EASE.breathe }}
                  className="pointer-events-none absolute left-1/2 top-1/2 -ml-8 -mt-8 flex h-16 w-16 items-center justify-center rounded-full"
                  style={{ background: "rgba(2,2,3,0.35)", boxShadow: "0 0 40px 8px rgba(239,230,209,0.45), inset 0 0 0 1px rgba(239,230,209,0.5)" }}
                  aria-hidden
                >
                  <Sparkles size={26} color="var(--noor)" style={{ filter: "drop-shadow(0 0 10px rgba(239,230,209,0.8))" }} />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.div>

          {/* the index — three lamps, one lit */}
          <div className={`pointer-events-none absolute right-[13px] top-1/2 z-10 flex -translate-y-1/2 flex-col gap-1.5 transition-opacity duration-500 ${visible && !sheet ? "opacity-40" : "opacity-0"}`} aria-hidden>
            {REELS.map((r, i) => (
              <span key={r.id} className="h-1 w-1 rounded-full" style={{ background: i === idx ? "var(--noor)" : "rgba(255,255,255,0.18)", boxShadow: i === idx ? "0 0 8px rgba(239,230,209,0.7)" : "none", transition: "background 0.4s, box-shadow 0.4s" }} />
            ))}
          </div>

          {/* ============ CHROME — a guest, not a resident ============ */}
          <Playhead progress={progress} />

          {/* top — return, the room's name, Noor */}
          <motion.div {...chromeMotion(visible)} className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-4 pt-5">
            <button
              className="glass glass--veil flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)] active:scale-[0.96]"
              aria-label="Back to the feed"
              onClick={() => { setReturnHint(true); setTimeout(() => setReturnHint(false), 1400); poke(); }}
            >
              <ChevronLeft size={17} color="var(--l-80)" />
            </button>
            <span className="mono text-[0.54rem] tracking-[0.22em] text-[var(--l-40)]">KNOWLEDGE IN 30S</span>
            <button
              className="glass glass--veil relative flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)] active:scale-[0.96]"
              aria-label="Noor — quick help"
              onClick={() => { setSheet("noor"); setPlaying(false); poke(); }}
            >
              <span className="anim-breathe h-5 w-5 rounded-full" style={{ background: "radial-gradient(circle at 34% 30%, #fffdf7 0%, #efe6d1 38%, #cbbf9d 78%, #8d8163 100%)", boxShadow: "0 0 14px rgba(239,230,209,0.5)" }} aria-hidden />
            </button>
          </motion.div>

          {/* right rail — words and doors, one hand's reach */}
          <motion.div
            {...chromeMotion(visible)}
            className="absolute right-3.5 z-10 flex flex-col items-center gap-1"
            style={{ bottom: expanded ? "128px" : "118px" }}
          >
            <ActionButton
              label={`React — ${reel && mine[reel.id] ? REACTIONS.find((r) => r.key === mine[reel.id])?.label : "Loved"}`}
              onClick={() => { if (!reel) return; const cur = mine[reel.id]; const k = (cur ?? "loved") as ReactionKey; setMine((m) => ({ ...m, [reel.id]: cur ? null : k })); if (!cur) setBurst((b) => b + 1); poke(); }}
              active={!!(reel && mine[reel.id])}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill={mine[reel.id] ? "var(--noor)" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" /></svg>
            </ActionButton>
            <span className="mono text-[0.5rem] tracking-[0.08em] text-[var(--l-40)]">{mine[reel.id] ? REACTIONS.find((r) => r.key === mine[reel.id])?.label : "WORD"}</span>

            <ActionButton
              label="Open the discussion"
              onClick={() => { setSheet("discussion"); setPlaying(false); poke(); }}
            >
              <MessageCircle size={17} strokeWidth="1.7" aria-hidden />
            </ActionButton>

            <ActionButton
              label={saved[reel.id] ? "Remove from your shelf" : "Keep this short"}
              onClick={() => { setSaved((s) => ({ ...s, [reel.id]: !s[reel.id] })); poke(); }}
              active={!!saved[reel.id]}
            >
              {saved[reel.id] ? <BookmarkCheck size={17} strokeWidth="1.7" aria-hidden /> : <Bookmark size={17} strokeWidth="1.7" aria-hidden />}
            </ActionButton>

            <ActionButton
              label="Share this short"
              onClick={() => poke()}
            >
              <Share2 size={16} strokeWidth="1.7" aria-hidden />
            </ActionButton>
          </motion.div>

          {/* bottom — identity, institution, words worth keeping */}
          <motion.div
            {...chromeMotion(visible)}
            className="absolute inset-x-0 bottom-0 z-10 px-4 pb-5"
          >
            <p className="mono text-[0.5rem] tracking-[0.2em] text-[rgba(239,230,209,0.5)]">
              BAYT AL-ʿULŪM CIRCLE · {reel.tag.split(" · ")[0].toUpperCase()}
            </p>
            <div className="mt-2.5 flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[0.62rem] font-medium tracking-[0.06em] text-[var(--l-80)]" style={{ background: "linear-gradient(180deg, var(--s-4), var(--s-2))", boxShadow: "0 0 0 1px rgba(239,230,209,0.3), 0 0 20px -6px rgba(239,230,209,0.35)" }} aria-hidden>
                {author.initials}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-[0.9rem] font-medium text-[var(--l-100)]">
                  {author.name}
                  {author.verified && <span className="mono rounded-full px-1.5 py-0.5 text-[0.44rem] tracking-[0.12em]" style={{ background: "rgba(217,198,155,0.12)", color: "var(--noor-deep)" }}>SCHOLAR</span>}
                </p>
                <p className="mono truncate text-[0.5rem] tracking-[0.14em] text-[var(--l-40)]">{author.title.toUpperCase()}</p>
              </div>
              <button
                className="mono shrink-0 rounded-full px-3.5 py-2 text-[0.54rem] tracking-[0.14em] text-[var(--s-2)] transition-all duration-300 hover:scale-[1.04] active:scale-[0.97]"
                style={{ background: "var(--l-100)", boxShadow: "0 0 24px -8px rgba(239,230,209,0.5)" }}
                aria-label="Follow this scholar"
              >
                FOLLOW
              </button>
            </div>

            <button
              onClick={() => { setCaptionOpen((c) => !c); poke(); }}
              className="mt-3 block max-w-[86%] text-left"
              aria-expanded={captionOpen}
              aria-label="Caption — tap to expand"
            >
              <p className={`text-[0.84rem] leading-[1.55] text-[var(--l-60)] ${captionOpen ? "" : "line-clamp-1"}`}>{reel.caption}</p>
            </button>

            {/* the summary — a door, always visible but quiet */}
            <button
              onClick={() => { setSheet("summary"); setPlaying(false); poke(); }}
              className="glass glass--prism mt-3 flex min-h-[40px] items-center gap-2.5 rounded-full px-4 py-2 transition-all duration-300 hover:bg-[rgba(255,255,255,0.08)] active:scale-[0.98]"
              aria-label="Open Noor's fifteen-second summary"
            >
              <Sparkles size={12} color="var(--noor)" aria-hidden />
              <span className="mono text-[0.52rem] tracking-[0.16em] text-[var(--noor-deep)]">NOOR&apos;S 15-SECOND SUMMARY</span>
            </button>
          </motion.div>

          {/* ============ SHEETS — panels that arrive softly ============ */}

          {/* the four words — where the finger held */}
          <AnimatePresence>
            {paletteAt && (
              <>
                <button className="absolute inset-0 z-[26] cursor-default bg-black/30" aria-label="Close the palette" onClick={closePalette} />
                <motion.div
                  role="menu"
                  aria-label="Choose your word"
                  initial={{ opacity: 0, scale: 0.9, filter: "blur(6px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, scale: 0.94, filter: "blur(4px)", transition: { duration: 0.16, ease: EASE.swift } }}
                  transition={{ duration: DUR.glide, ease: EASE.rise }}
                  className="glass glass--prism absolute z-[28] flex flex-col gap-1 rounded-[var(--r-md)] px-2 py-2"
                  style={{ left: paletteAt.x - 62, top: paletteAt.y - 40, minWidth: "124px" }}
                >
                  {REACTIONS.map((r) => (
                    <button
                      key={r.key}
                      role="menuitem"
                      onClick={() => react(r.key)}
                      className="flex min-h-[44px] items-center gap-3 rounded-[var(--r-sm)] px-3 text-left transition-colors hover:bg-[rgba(255,255,255,0.07)]"
                    >
                      <r.icon size={15} color={r.glow} aria-hidden />
                      <span className="text-[0.84rem] text-[var(--l-80)]">{r.label}</span>
                    </button>
                  ))}
                </motion.div>
              </>
            )}
          </AnimatePresence>

          {/* Noor's distillation — three beats */}
          <ImmersiveSheet open={sheet === "summary"} onClose={() => { setSheet(null); setPlaying(true); poke(); }} label="Noor's fifteen-second summary">
            <SheetHead title="NOOR'S 15-SECOND SUMMARY" onCancle={() => { setSheet(null); setPlaying(true); poke(); }} />
            <div className="overflow-y-auto px-5 pb-6 pt-2">
              {reel.summary?.map((s, i) => (
                <div key={i} className="flex gap-3.5 py-3.5" style={{ borderTop: i === 0 ? "none" : "1px solid var(--l-06)" }}>
                  <span className="mono mt-0.5 shrink-0 text-[0.6rem] text-[var(--noor-deep)]">0{i + 1}</span>
                  <p className="text-[0.92rem] leading-[1.7] text-[var(--l-80)]">{s}</p>
                </div>
              ))}
              <button className="mono mt-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full text-[0.56rem] tracking-[0.16em] text-[var(--noor-deep)] transition-colors hover:text-[var(--noor)]" style={{ boxShadow: "inset 0 0 0 1px rgba(217,198,155,0.25)" }}>
                GO DEEPER WITH NOOR <CornerUpLeft size={11} aria-hidden />
              </button>
            </div>
          </ImmersiveSheet>

          {/* the discussion — horizontal swipe, it slides from the right */}
          <ImmersiveSheet open={sheet === "discussion"} onClose={() => { setSheet(null); setPlaying(true); poke(); }} label="The discussion" side="right">
            <SheetHead title="THE DISCUSSION" onCancle={() => { setSheet(null); setPlaying(true); poke(); }} />
            <div className="overflow-y-auto px-5 pb-6 pt-1">
              {[
                { n: "Zayd Mansour", t: "2h", b: "The third beat landed hardest for me — I rewound twice.", top: true },
                { n: "Sara Ouahbi", t: "1h", b: "This is the explanation my teacher gave, in fewer words.", top: false },
                { n: "Omar Delić", t: "38m", b: "Shared with my circle — the chain metaphor holds the whole sūrah.", top: false },
              ].map((c, i) => (
                <div key={i} className="py-3.5" style={{ borderTop: i === 0 ? "none" : "1px solid var(--l-06)" }}>
                  <p className="mono text-[0.5rem] tracking-[0.14em] text-[var(--l-20)]">{c.n.toUpperCase()} · {c.t} {c.top && "· RISEN"}</p>
                  <p className="mt-1.5 text-[0.88rem] leading-[1.65] text-[var(--l-60)]">{c.b}</p>
                </div>
              ))}
              <div className="mt-2 flex items-center gap-2">
                <input
                  className="h-11 min-w-0 flex-1 rounded-full bg-[rgba(255,255,255,0.05)] px-4 text-[0.84rem] text-[var(--l-80)] outline-none placeholder:text-[var(--l-20)]"
                  style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
                  placeholder="Add your word…"
                  aria-label="Reply to the discussion"
                />
                <button className="mono flex h-11 shrink-0 items-center rounded-full px-4 text-[0.54rem] tracking-[0.14em] text-[var(--s-2)]" style={{ background: "var(--l-100)" }}>
                  SEND
                </button>
              </div>
            </div>
          </ImmersiveSheet>

          {/* Noor, on call — quiet intelligence */}
          <ImmersiveSheet open={sheet === "noor"} onClose={() => { setSheet(null); setPlaying(true); poke(); }} label="Noor — quick help">
            <SheetHead title="ASK NOOR ABOUT THIS SHORT" onCancle={() => { setSheet(null); setPlaying(true); poke(); }} />
            <div className="px-5 pb-6 pt-2">
              <div className="flex items-start gap-3.5 rounded-[var(--r-md)] px-4 py-4" style={{ background: "rgba(239,230,209,0.05)" }}>
                <span className="anim-breathe mt-0.5 h-6 w-6 shrink-0 rounded-full" style={{ background: "radial-gradient(circle at 34% 30%, #fffdf7 0%, #efe6d1 38%, #cbbf9d 78%, #8d8163 100%)", boxShadow: "0 0 16px rgba(239,230,209,0.5)" }} aria-hidden />
                <p className="text-[0.9rem] leading-[1.7] text-[var(--l-80)]">
                  I have watched it with you. Ask about the verse, the method, or where this leads next — I answer slowly, with sources, and never with noise.
                </p>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {["Why the night beats the morning?", "Show the chain metaphor", "What should I review next?"].map((q) => (
                  <button key={q} className="mono rounded-full px-3.5 py-2.5 text-[0.54rem] tracking-[0.1em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
                    {q.toUpperCase()}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-2">
                <input
                  className="h-11 min-w-0 flex-1 rounded-full bg-[rgba(255,255,255,0.05)] px-4 text-[0.84rem] text-[var(--l-80)] outline-none placeholder:text-[var(--l-20)]"
                  style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
                  placeholder="Ask Noor anything…"
                  aria-label="Ask Noor about this short"
                />
                <button className="mono flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--s-2)]" style={{ background: "var(--l-100)" }} aria-label="Send to Noor">
                  <CornerUpLeft size={13} />
                </button>
              </div>
            </div>
          </ImmersiveSheet>

          {/* the edge remembers where you came from */}
          <AnimatePresence>
            {returnHint && (
              <motion.div
                initial={{ opacity: 0, x: -14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10, transition: { duration: 0.2 } }}
                transition={{ duration: DUR.glide, ease: EASE.rise }}
                className="pointer-events-none absolute left-0 top-1/2 z-[27] -translate-y-1/2"
                aria-hidden
              >
                <div className="flex items-center gap-2 rounded-r-full py-3.5 pl-2.5 pr-4" style={{ background: "linear-gradient(90deg, rgba(239,230,209,0.16), transparent)", boxShadow: "inset 2px 0 0 rgba(239,230,209,0.6)" }}>
                  <ChevronLeft size={14} color="var(--noor)" />
                  <span className="mono text-[0.52rem] tracking-[0.16em] text-[var(--noor-deep)]">RETURNING TO THE FEED</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* idle — a single lamp remains: the word that was spoken */}
          <AnimatePresence>
            {!visible && !sheet && mine[reel.id] && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.5 }}
                exit={{ opacity: 0 }}
                transition={{ duration: DUR.glide }}
                className="pointer-events-none absolute bottom-6 right-5 z-[9]"
                aria-hidden
              >
                {(() => {
                  const k = REACTIONS.find((r) => r.key === mine[reel.id]);
                  const Icon = k?.icon ?? Sparkles;
                  return <Icon size={15} color="var(--noor)" />;
                })()}
              </motion.span>
            )}
          </AnimatePresence>

          {embedded && <div className="pointer-events-none absolute inset-0 rounded-[34px]" style={{ boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.05)" }} aria-hidden />}
        </div>
      )}
    </DeviceFrame>
  );
}

/* ---- small pieces ------------------------------------------- */

function ActionButton({
  label, onClick, active, children,
}: {
  label: string; onClick: () => void; active?: boolean; children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className="glass glass--veil flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgba(255,255,255,0.08)] active:scale-[0.94]"
      style={active ? { boxShadow: "0 0 18px -4px rgba(239,230,209,0.45), inset 0 0 0 1px rgba(239,230,209,0.35)", color: "var(--noor)" } : { color: "var(--l-60)" }}
    >
      {children}
    </button>
  );
}

function SheetHead({ title, onCancle }: { title: string; onCancle: () => void }) {
  return (
    <div className="flex items-center justify-between px-5 pb-3 pt-4" style={{ borderBottom: "1px solid var(--l-06)" }}>
      <span className="kicker !text-[0.56rem]">{title}</span>
      <button onClick={onCancle} className="mono flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-[0.54rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]" aria-label="Close">
        <X size={13} /> CLOSE
      </button>
    </div>
  );
}
