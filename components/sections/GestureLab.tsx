"use client";

import { useState } from "react";
import { Hand, RotateCcw, Archive, BellOff } from "lucide-react";
import { motion } from "framer-motion";
import { Reveal } from "@/lib/motion";
import { useLongPress, SwipeableRow, GESTURE_GRAMMAR } from "@/components/app/gestures";

/* ============================================================
   THE GESTURE LABORATORY — the hand, taught the house language.
   Every gesture here is real: hold, pull, swipe — try them.
   Each has an honest button beside it, because a gesture must
   never be the only door.
   ============================================================ */

function LabCard({
  n, title, status, note, children,
}: {
  n: string; title: string; status: "PROTOTYPE" | "PROMOTED"; note: string; children?: React.ReactNode;
}) {
  return (
    <div className="glass grain relative overflow-hidden rounded-[var(--r-lg)] p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="mono text-[0.6rem] tracking-[0.2em] text-[var(--l-20)]">EXPERIMENT {n}</p>
        <p className={`mono text-[0.56rem] tracking-[0.2em] ${status === "PROMOTED" ? "text-[var(--ok)]" : "text-[var(--noor-deep)]"}`}>{status}</p>
      </div>
      <h3 className="serif mt-3 text-[1.4rem] text-[var(--l-100)]">{title}</h3>
      <p className="mt-3 max-w-[64ch] text-[0.9rem] leading-[1.8] text-[var(--l-40)]">{note}</p>
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}

export default function GestureLab() {
  const [toast, setToast] = useState<string | null>(null);
  const say = (t: string) => {
    setToast(t);
    setTimeout(() => setToast((cur) => (cur === t ? null : cur)), 2600);
  };

  const { didLongPress: _didLp, ...hold } = useLongPress(() => say("The context arrived beneath your finger — Save, Copy, Report"));

  return (
    <section className="relative py-28 md:py-40" id="gesture-lab">
      <div className="mx-auto max-w-[880px] px-6">
        <Reveal>
          <p className="kicker flex items-center gap-2.5">
            <Hand size={13} color="var(--noor)" /> 14 · THE GESTURE LABORATORY
          </p>
          <h2 className="serif mt-6 max-w-[20ch] text-[2.6rem] leading-[1.1] text-[var(--l-100)] md:text-[3.4rem]">
            The hand, taught the house language
          </h2>
          <p className="mt-6 max-w-[58ch] text-[1.02rem] leading-[1.9] text-[var(--l-40)]">
            A gesture is a promise between the hand and the interface — so it is
            designed with the same law as light. Four primitives carry the whole
            application: hold for context, pull to renew, the edge to return,
            a swipe to reveal. Each has a visible door beside it; nothing lives
            in the finger alone.
          </p>
        </Reveal>

        <div className="mt-14 flex flex-col gap-6">
          {/* 01 · grammar */}
          <Reveal delay={0.05}>
            <LabCard
              n="01 · THE GRAMMAR"
              title="Six motions, one voice"
              status="PROMOTED"
              note="The whole application speaks this grammar: the immersive shorts already taught double-tap and hold; the sheets taught drag; these four complete the set. Learn it once, use it everywhere."
            >
              <div className="grid gap-2.5 sm:grid-cols-2">
                {Object.entries(GESTURE_GRAMMAR).map(([k, v]) => (
                  <div key={k} className="rounded-[var(--r-md)] px-5 py-4" style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}>
                    <p className="mono text-[0.56rem] tracking-[0.16em] text-[var(--noor-deep)]">{k.toUpperCase()}</p>
                    <p className="mt-1.5 text-[0.82rem] leading-[1.6] text-[var(--l-60)]">{v}</p>
                  </div>
                ))}
              </div>
            </LabCard>
          </Reveal>

          {/* 02 · long press — live */}
          <Reveal delay={0.05}>
            <LabCard
              n="02 · HOLD"
              title="The context arrives beneath the finger"
              status="PROMOTED"
              note="Hold the card below — on touch after half a second, on right-click from a mouse. A gentle hairline of light grows while the hand waits. Every long-press in the product has a visible button doing the same work."
            >
              <div
                {...hold}
                className="glass glass--veil grain flex min-h-[96px] cursor-pointer select-none items-center justify-center rounded-[var(--r-md)]"
                style={{ touchAction: "pan-y" }}
              >
                <p className="mono text-[0.58rem] tracking-[0.18em] text-[var(--l-40)]">HOLD THIS CARD · RIGHT-CLICK WORKS TOO</p>
              </div>
            </LabCard>
          </Reveal>

          {/* 03 · swipeable row — live */}
          <Reveal delay={0.05}>
            <LabCard
              n="03 · SWIPE"
              title="A row reveals its quiet verbs"
              status="PROMOTED"
              note="Swipe the row left — Mute and Archive wait beneath, and spring back the moment they are chosen or dismissed. The same verbs sit in the overflow of every list, so the mouse never needs the gesture."
            >
              <SwipeableRow
                actions={[
                  { icon: BellOff, label: "Mute", run: () => say("Silenced — unmute anytime") },
                  { icon: Archive, label: "Archive", run: () => say("Archived — quiet, not gone"), tone: "noor" as const },
                ]}
              >
                <div className="glass glass--veil flex items-center gap-3.5 rounded-[var(--r-md)] px-5 py-4" style={{ touchAction: "pan-y" }}>
                  <span className="glass flex h-11 w-11 items-center justify-center rounded-full">
                    <RotateCcw size={15} color="var(--noor)" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.92rem] font-medium text-[var(--l-100)]">Swipe this row leftward</span>
                    <span className="mono mt-1 block text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">THE VERBS WAIT BENEATH THE SURFACE</span>
                  </span>
                </div>
              </SwipeableRow>
            </LabCard>
          </Reveal>

          {/* 04 · pull & edge — described, live in the app */}
          <Reveal delay={0.05}>
            <LabCard
              n="04 · PULL & EDGE"
              title="The world renews; the edge remembers"
              status="PROMOTED"
              note="Pull down from the top of Circle, Groups or Learn — a hairline of light fills as the hand pulls, and the room quietly refreshes. Swipe from the left edge anywhere above a root screen and a returning light grows with your intent, then hands you back where you came from. The reels keep their own grammar — the edge never interrupts a side-swipe."
            >
              <div className="flex flex-wrap gap-3">
                <motion.span
                  className="mono flex items-center gap-2.5 rounded-full px-4.5 py-2.5 text-[0.54rem] tracking-[0.14em] text-[var(--l-60)]"
                  style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}
                >
                  PULL · CIRCLE / GROUPS / LEARN
                </motion.span>
                <motion.span
                  className="mono flex items-center gap-2.5 rounded-full px-4.5 py-2.5 text-[0.54rem] tracking-[0.14em] text-[var(--l-60)]"
                  style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}
                >
                  EDGE · EVERY SCREEN WITH A PARENT (EXCEPT REELS)
                </motion.span>
              </div>
            </LabCard>
          </Reveal>
        </div>
      </div>

      {/* the Lab's quiet local voice */}
      <motion.div
        initial={false}
        animate={{ opacity: toast ? 1 : 0, y: toast ? 0 : 8 }}
        className="glass glass--prism pointer-events-none fixed bottom-6 left-1/2 z-[92] -translate-x-1/2 rounded-full px-5 py-3"
        role="status"
      >
        <span className="text-[0.8rem] text-[var(--l-80)]">{toast ?? ""}</span>
      </motion.div>
    </section>
  );
}
