"use client";

import { useState } from "react";
import { FlaskConical, Heart, Sparkles } from "lucide-react";
import ReactionBar, { REACTIONS, type ReactionKey } from "@/components/lumen/ReactionBar";
import Celebration from "@/components/lumen/Celebration";
import { Skeleton } from "@/components/app/kit";
import { Reveal } from "@/lib/motion";
import NoorOrb from "@/components/noor/NoorOrb";

/* ============================================================
   LUMEN LAB — the birthplace of every future IBAL improvement.
   Nothing enters the product without living here first: new
   components, new motion, new Noor behaviour. Each experiment
   carries its status — PROTOTYPE, APPROVED, PROMOTED — and the
   demos are the real components, not mock-ups.
   ============================================================ */

type Status = "PROTOTYPE" | "APPROVED" | "PROMOTED";

const STATUS_STYLE: Record<Status, string> = {
  PROTOTYPE: "text-[var(--l-40)]",
  APPROVED: "text-[var(--noor-deep)]",
  PROMOTED: "text-[var(--ok)]",
};

function LabCard({
  n, title, status, note, children,
}: {
  n: string; title: string; status: Status; note: string; children?: React.ReactNode;
}) {
  return (
    <div className="glass grain relative overflow-hidden rounded-[var(--r-lg)] p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="mono text-[0.6rem] tracking-[0.2em] text-[var(--l-20)]">EXPERIMENT {n}</p>
        <p className={`mono text-[0.56rem] tracking-[0.2em] ${STATUS_STYLE[status]}`}>{status}</p>
      </div>
      <h3 className="serif mt-3 text-[1.4rem] text-[var(--l-100)]">{title}</h3>
      <p className="mt-3 max-w-[64ch] text-[0.9rem] leading-[1.8] text-[var(--l-40)]">{note}</p>
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}

export default function LumenLab() {
  const [demoReaction, setDemoReaction] = useState<ReactionKey | null>(null);
  const [demoCelebration, setDemoCelebration] = useState(false);
  const [demoWhisper, setDemoWhisper] = useState(false);

  return (
    <section className="relative py-28 md:py-40" id="lab">
      <div className="mx-auto max-w-[880px] px-6">
        <Reveal>
          <p className="kicker flex items-center gap-2.5">
            <FlaskConical size={13} color="var(--noor)" /> 09 · THE LABORATORY
          </p>
          <h2 className="serif mt-6 max-w-[20ch] text-[2.6rem] leading-[1.1] text-[var(--l-100)] md:text-[3.4rem]">
            Lumen Lab
          </h2>
          <p className="mt-6 max-w-[58ch] text-[1.02rem] leading-[1.9] text-[var(--l-40)]">
            Every improvement of IBAL is born here, before it touches a single student.
            The demos below are the live components themselves — the same code the product
            runs. When a piece earns its place, it is promoted, and its origin stays recorded.
          </p>
        </Reveal>

        <div className="mt-14 flex flex-col gap-6">
          <Reveal delay={0.05}>
            <LabCard
              n="01 · REACTIONS"
              title="Words, not numbers"
              status="PROMOTED"
              note="A like is a word, so IBAL offers four: Loved, Amīn, Beneficial, Beautiful. Long-press on touch, hover on desktop. The chosen word answers with a burst of light, and the count is never inflated."
            >
              <div className="flex flex-wrap items-center gap-3">
                <ReactionBar postId="lab-demo" total={96} mine={demoReaction} onReact={setDemoReaction} />
                <span className="mono text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">
                  {demoReaction
                    ? `YOU SAID · ${REACTIONS.find((r) => r.key === demoReaction)?.label.toUpperCase()}`
                    : "TAP · OR LONG-PRESS / HOVER FOR THE PALETTE"}
                </span>
              </div>
            </LabCard>
          </Reveal>

          <Reveal delay={0.05}>
            <LabCard
              n="02 · COMPLETION"
              title="A moment of light, not a checkbox"
              status="PROMOTED"
              note="When a lesson closes, fourteen sparks rise on their own paths and one orb breathes. No confetti, no noise — one honest sentence and clear next steps. Honours the stillness switch."
            >
              <button
                onClick={() => setDemoCelebration(true)}
                className="flex min-h-[48px] items-center gap-3 rounded-full px-6 text-[0.86rem] font-medium text-black transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
                style={{ background: "var(--l-100)", boxShadow: "0 0 30px -8px rgba(239,230,209,0.55)" }}
              >
                <Sparkles size={14} /> Run the celebration
              </button>
            </LabCard>
          </Reveal>

          <Reveal delay={0.05}>
            <LabCard
              n="03 · PROACTIVE NOOR"
              title="The whisper"
              status="PROMOTED"
              note="After a quiet moment, Noor offers one contextual thought per route — small, dismissible, never repeated. Tapping it opens her room with the question already written; you only press send."
            >
              <button
                onClick={() => { setDemoWhisper(false); requestAnimationFrame(() => setDemoWhisper(true)); }}
                className="glass glass--veil flex min-h-[48px] items-center gap-3 rounded-full px-6 text-[0.86rem] text-[var(--l-100)] transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)] active:scale-[0.98]"
              >
                <Heart size={13} color="var(--noor)" /> Show me a whisper
              </button>
              <p className="mono mt-4 text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">
                IN THE PRODUCT SHE ARRIVES ON HER OWN · HERE YOU SUMMON HER
              </p>
            </LabCard>
          </Reveal>

          <Reveal delay={0.05}>
            <LabCard
              n="04 · PATIENCE"
              title="Waiting, made of light"
              status="PROMOTED"
              note="Loading states are not spinners; they are the page rehearsing itself. Shimmer holds the shape of what is coming, so nothing jumps when the content arrives."
            >
              <div className="glass glass--veil max-w-[340px] rounded-[var(--r-md)] p-5">
                <div className="flex items-center gap-4">
                  <Skeleton className="h-11 w-11 !rounded-full" />
                  <div className="flex-1">
                    <Skeleton className="h-3.5 w-1/2" />
                    <Skeleton className="mt-2.5 h-2.5 w-1/3" />
                  </div>
                </div>
                <Skeleton className="mt-4 h-2.5 w-full" />
                <Skeleton className="mt-2 h-2.5 w-4/5" />
              </div>
            </LabCard>
          </Reveal>
        </div>
      </div>

      {/* the celebration demo — the real component, opened from here */}
      <Celebration
        open={demoCelebration}
        onClose={() => setDemoCelebration(false)}
        eyebrow="EXPERIMENT 02 · LIVE DEMO"
        title="Lesson 12 complete"
        lines={[
          "Fourteen sparks, one breathing orb, and your streak kept — this is how IBAL says well done.",
        ]}
        actions={[{ label: "Back to the Lab", onClick: () => setDemoCelebration(false), primary: true }]}
      />

      {/* the whisper demo — the real component, summoned */}
      {demoWhisper && (
        <div className="fixed inset-0 z-[60]" aria-hidden={false}>
          <DemoWhisper onClose={() => setDemoWhisper(false)} />
        </div>
      )}
    </section>
  );
}

/* the whisper needs the app store, which lives inside the product —
   so the Lab renders her in her own quiet provider-free form */
function DemoWhisper({ onClose }: { onClose: () => void }) {
  return (
    <div className="pointer-events-none fixed bottom-8 right-7 z-[60] w-[380px] max-w-[calc(100vw-2rem)]">
      <div
        className="glass glass--prism grain pointer-events-auto flex items-start gap-3.5 rounded-[var(--r-md)] px-4.5 py-4"
        style={{ boxShadow: "0 24px 70px -24px rgba(0,0,0,0.85), inset 0 0 0 1px rgba(239,230,209,0.14)" }}
        role="status"
      >
        <span className="mt-0.5 shrink-0"><NoorOrb size={22} state="idle" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[0.84rem] leading-[1.65] text-[var(--l-80)]">
            In the product, I arrive after a quiet moment on each route — one thought, never repeated, always dismissible.
          </p>
          <button onClick={onClose} className="mono mt-2.5 flex min-h-[32px] items-center text-[0.58rem] tracking-[0.16em] text-[var(--noor)] transition-opacity hover:opacity-80">
            UNDERSTOOD →
          </button>
        </div>
      </div>
    </div>
  );
}
