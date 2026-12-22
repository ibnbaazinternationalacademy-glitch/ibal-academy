"use client";

import { useRef, useState } from "react";
import { DoorOpen, RotateCcw } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { Reveal } from "@/lib/motion";
import { DeviceFrame } from "@/components/lumen/immersive/immersive";
import EntryFlowV2, { type EntryResult } from "@/components/labs/entry-flow";

/* ============================================================
   THE ONBOARDING LABORATORY — the first light, prototyped.
   The whole journey runs inside the frame (or in full light):
   splash → introduction → Noor → a name → a role → a banner →
   a constellation → a promise → comfort → taps → a shelf →
   arrival. Nothing here touches the real store until it is
   judged worthy of promotion.
   ============================================================ */

function summarize(r: EntryResult): string[] {
  return [
    `NAME · ${r.name.toUpperCase()}`,
    `ROLE · ${r.role.toUpperCase()}`,
    r.institution ? `BANNER · ${r.institution.toUpperCase()}` : "BANNER · INDEPENDENT",
    `INTERESTS · ${r.interests.map((i) => i.toUpperCase()).join(" / ")}`,
    `ARABIC · ${r.level.toUpperCase()}`,
    `PROMISE · ${r.goalMinutes} MIN/DAY · ${r.intention.toUpperCase()}`,
    `LIGHT · ${r.prefs.textLarge ? "LARGER TEXT" : "STANDARD TEXT"} · ${r.prefs.calmMotion ? "CALM MOTION" : "FULL MOTION"} · ${r.prefs.ambient ? "AMBIENT ON" : "AMBIENT OFF"}`,
    `TAPS · ${r.prefs.notifs.learning ? "MORNING" : "—"} · ${r.prefs.notifs.live ? "LIVE" : "—"} · ${r.prefs.notifs.community ? "COMMUNITY" : "—"} · ${r.prefs.notifs.system ? "REST HOURS" : "—"}`,
    `HOME · ${r.prefs.sample ? "FIRST SHELF PLACED" : "CLEAN START"}`,
    r.guest ? "ARRIVED · AS A GUEST (A BORROWED LAMP)" : "ARRIVED · WITH A NAME",
  ];
}

export default function OnboardingLab() {
  const [runId, setRunId] = useState(0);
  const [result, setResult] = useState<EntryResult | null>(null);
  const [labToast, setLabToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const say = (t: string) => {
    setLabToast(t);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setLabToast(null), 3200);
  };

  const restart = () => {
    setResult(null);
    setRunId((n) => n + 1);
    say("The journey begins again — from darkness");
  };

  return (
    <section className="relative py-28 md:py-40" id="onboarding-lab">
      <div className="mx-auto max-w-[880px] px-6">
        <Reveal>
          <p className="kicker flex items-center gap-2.5">
            <DoorOpen size={13} color="var(--noor)" /> 12 · THE ONBOARDING LABORATORY
          </p>
          <h2 className="serif mt-6 max-w-[20ch] text-[2.6rem] leading-[1.1] text-[var(--l-100)] md:text-[3.4rem]">
            The first light, walked slowly
          </h2>
          <p className="mt-6 max-w-[58ch] text-[1.02rem] leading-[1.9] text-[var(--l-40)]">
            A first minute decides whether a product is trusted. Ours opens in
            darkness, gathers a point of light, and walks the newcomer through
            thirteen scenes — a name, a role, a banner, a constellation, a
            promise, comfort, gentle taps — before handing them a home that was
            visibly composed from their own answers. Run the whole journey below;
            the frame is the real component the product will inherit.
          </p>
        </Reveal>

        <div className="mt-14">
          <Reveal delay={0.05}>
            <div className="glass grain relative overflow-hidden rounded-[var(--r-lg)] p-7">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <p className="mono text-[0.6rem] tracking-[0.2em] text-[var(--l-20)]">EXPERIMENT 01 · THE WHOLE JOURNEY</p>
                <p className="mono text-[0.56rem] tracking-[0.2em] text-[var(--ok)]">PROMOTED</p>
              </div>
              <h3 className="serif mt-3 text-[1.4rem] text-[var(--l-100)]">
                Thirteen scenes, one breath
              </h3>
              <p className="mt-3 max-w-[64ch] text-[0.9rem] leading-[1.8] text-[var(--l-40)]">
                A hairline of light fills as you walk. Every choice is one tap;
                every scene forgives a back-step. The comfort and taps scenes
                apply live — flip calm motion and the journey itself stills.
                Guest paths stay open throughout. What you chose is spoken back
                in light before you enter.
              </p>
              <div className="mt-8">
                <DeviceFrame
                  label="THE FIRST LIGHT · ENTRY JOURNEY"
                  hint="Tap through the full journey — try calm motion, larger text, the guest path, and the institution role."
                >
                  {() => (
                    <EntryFlowV2
                      key={runId}
                      embedded
                      onComplete={(r) => {
                        setResult(r);
                        say(`${r.guest ? "A guest arrived" : `${r.name} arrived`} — home composed from ${r.interests.length} lights`);
                      }}
                    />
                  )}
                </DeviceFrame>

                {/* the journey's receipt — what the prototype captured */}
                <AnimatePresence>
                  {result && (
                    <motion.div
                      initial={{ opacity: 0, y: 14, filter: "blur(8px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                      className="glass glass--veil mx-auto mt-8 max-w-[390px] rounded-[var(--r-md)] p-5"
                    >
                      <p className="kicker !text-[0.58rem]">THE JOURNEY&apos;S RECEIPT · WHAT PROMOTION WILL RECEIVE</p>
                      <div className="mt-4 flex flex-col gap-2">
                        {summarize(result).map((line) => (
                          <p key={line} className="mono text-[0.6rem] leading-[1.6] tracking-[0.08em] text-[var(--l-60)]">{line}</p>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="mt-7 flex justify-center">
                  <button
                    onClick={restart}
                    className="mono flex min-h-[40px] items-center gap-2 rounded-full px-5 text-[0.58rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
                    style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
                  >
                    <RotateCcw size={12} /> WALK IT AGAIN
                  </button>
                </div>

                <p className="mono mt-6 text-[0.5rem] leading-[1.9] tracking-[0.12em] text-[var(--l-20)]">
                  LAB LOG · 13 SCENES, LIVE PREFS (TEXT / MOTION / AMBIENT), CONDITIONAL INSTITUTION PATHS,
                  GUEST THROUGHOUT, COMPLETION RECEIPT · PROMOTED — SEE IT LIVE ON A FRESH VISIT (#/ HOME,
                  FIRST RUN) · STORE CARRIES textLarge + notifs · SETTINGS HONORS EVERY CHOICE
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </div>

      {/* the Lab's quiet local voice */}
      <AnimatePresence>
        {labToast && (
          <motion.div
            initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 8, transition: { duration: 0.2 } }}
            className="glass glass--prism fixed bottom-6 left-1/2 z-[92] -translate-x-1/2 rounded-full px-5 py-3"
            role="status"
          >
            <span className="text-[0.8rem] text-[var(--l-80)]">{labToast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
