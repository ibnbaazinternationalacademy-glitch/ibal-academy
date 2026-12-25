"use client";

import { useState } from "react";
import { Clapperboard, Heart } from "lucide-react";
import { Reveal } from "@/lib/motion";
import ReelIdentity from "@/components/lumen/reels/ReelIdentity";
import ReelNoor from "@/components/lumen/reels/ReelNoor";
import ReelRelated from "@/components/lumen/reels/ReelRelated";
import ImmersiveShorts from "@/components/lumen/immersive/ImmersiveShorts";
import type { MappedReel } from "@/lib/cloud";

/* the lab's own sample — server-shaped, honestly local */
const LAB_REELS: MappedReel[] = [
  { id: "r1", author: "Ibn Bawā", authorId: "lab-1", mine: false, caption: "The night visit — al-Mulk keeps its own tafsīr", tag: "QURʾĀN", summary: [], videoPath: null, videoUrl: null, category: "quran", source: { type: "none", ref: {} }, likeCount: 0, liked: false, commentCount: 0, viewCount: 0 },
  { id: "r2", author: "Ibn Bawā", authorId: "lab-1", mine: false, caption: "Form V and VI — the reflex of the tongue", tag: "ARABIC", summary: [], videoPath: null, videoUrl: null, category: "arabic", source: { type: "none", ref: {} }, likeCount: 0, liked: false, commentCount: 0, viewCount: 0 },
  { id: "r3", author: "Ibn Bawā", authorId: "lab-1", mine: false, caption: "The patience of Yūsuf — a sīrah beat", tag: "SĪRAH", summary: [], videoPath: null, videoUrl: null, category: "seerah", source: { type: "none", ref: {} }, likeCount: 0, liked: false, commentCount: 0, viewCount: 0 },
];

/* ============================================================
   THE SHORTS LABORATORY — Priority 2 prototype space.
   Identity, the four words, Noor's distillation and the
   thread's continuation — built here before touching the feed.
   The demos are the production components.
   ============================================================ */

type Status = "PROTOTYPE" | "APPROVED" | "PROMOTED";

/* the six questions every experiment must survive before it
   leaves the laboratory — read aloud, answered honestly */
const SIX = [
  "UNMISTAKABLY IBAL",
  "OBEYS LUMEN",
  "BETTER THAN BEFORE",
  "INTERACTION PLEASURE",
  "MOTION WITH INTENT",
  "MOBILE & DESKTOP",
];

function ReviewStrip({ verdicts }: { verdicts: (boolean | "pending")[] }) {
  return (
    <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
      {SIX.map((q, i) => {
        const v = verdicts[i];
        return (
          <span key={q} className={`mono flex items-center gap-1.5 text-[0.5rem] tracking-[0.14em] ${v === true ? "text-[var(--ok)]" : v === "pending" ? "text-[var(--l-20)]" : "text-[var(--live)]"}`}>
            <span className="h-1 w-1 rounded-full" style={{ background: v === true ? "var(--ok)" : v === "pending" ? "var(--l-06)" : "var(--live)" }} aria-hidden />
            {v === true ? `${q} · YES` : v === "pending" ? `${q} · PENDING` : `${q} · NO`}
          </span>
        );
      })}
    </div>
  );
}

function LabCard({
  n, title, status, note, children,
}: {
  n: string; title: string; status: Status; note: string; children?: React.ReactNode;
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

export default function ShortsLab() {
  const [related, setRelated] = useState<string | null>(null);

  return (
    <section className="relative py-28 md:py-40" id="shorts-lab">
      <div className="mx-auto max-w-[880px] px-6">
        <Reveal>
          <p className="kicker flex items-center gap-2.5">
            <Clapperboard size={13} color="var(--noor)" /> 11 · THE SHORTS LABORATORY
          </p>
          <h2 className="serif mt-6 max-w-[20ch] text-[2.6rem] leading-[1.1] text-[var(--l-100)] md:text-[3.4rem]">
            Thirty seconds, unmistakably IBAL
          </h2>
          <p className="mt-6 max-w-[58ch] text-[1.02rem] leading-[1.9] text-[var(--l-40)]">
            A short is a room with one lamp: the creator&apos;s identity, the four
            words of reaction, Noor&apos;s distillation and the thread that carries
            you onward. Nothing generic is allowed near it.
          </p>
        </Reveal>

        <div className="mt-14 flex flex-col gap-6">
          <Reveal delay={0.05}>
            <LabCard
              n="01 · IDENTITY"
              title="A creator is a person, not a username"
              status="APPROVED"
              note="The scholar halo breathes for the verified; the title is honest; follow answers in one breath. On the stage it is compact; in the context column it stands at full height."
            >
              <div className="glass glass--veil max-w-[420px] rounded-[var(--r-md)] px-5 py-4">
                <ReelIdentity authorId="ah" />
              </div>
            </LabCard>
          </Reveal>

          <Reveal delay={0.05}>
            <LabCard
              n="02 · NOOR'S DISTILLATION"
              title="Fifteen seconds of her light"
              status="APPROVED"
              note="Three beats, numbered and quiet. Open it under any short — and Go deeper carries the reel's whole context into her room, so her first sentence already knows what you watched."
            >
              <div className="max-w-[420px]">
                <ReelNoor
                  reelTag="Ḥifẓ"
                  summary={[
                    "Review before sleep anchors the day — the mind repeats it in the night.",
                    "Ten fresh minutes beat forty tired ones; end while the heart is willing.",
                    "Pair every new page with the page before it — chains, not islands.",
                  ]}
                />
              </div>
            </LabCard>
          </Reveal>

          <Reveal delay={0.05}>
            <LabCard
              n="03 · THE THREAD CONTINUES"
              title="No short ends; it hands you onward"
              status="APPROVED"
              note="Topic kinship, not an algorithmic fog. Three threads, chosen by what the short is actually about — tap one and the current glides to it."
            >
              <div className="max-w-[460px]">
                <ReelRelated reelId="r1" reels={LAB_REELS} onJump={(id) => setRelated(id)} />
                {related && (
                  <p className="mono mt-3 text-[0.56rem] tracking-[0.14em] text-[var(--noor)]">
                    THE CURRENT WOULD GLIDE TO {related.toUpperCase()} IN THE PRODUCT
                  </p>
                )}
              </div>
            </LabCard>
          </Reveal>

          <Reveal delay={0.05}>
            <LabCard
              n="04 · THE FOUR WORDS, VERTICAL"
              title="The rail speaks the house language"
              status="PROMOTED"
              note="Loved, Amīn, Beneficial, Beautiful — long-press on touch, hover on desktop. The count never inflates; your word simply replaces the number while it is yours."
            >
              <p className="mono flex items-center gap-2.5 text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">
                <Heart size={12} color="var(--noor)" /> SEE IT LIVE ON ANY SHORT · #/SOCIAL/REELS
              </p>
            </LabCard>
          </Reveal>

          {/* 05 · the immersive video system — the whole short, one experiment */}
          <Reveal delay={0.05}>
            <LabCard
              n="05 · THE IMMERSIVE STAGE — EXPERIMENT: THE IMMERSIVE VIDEO SYSTEM"
              title="The video owns the screen; the interface is a guest"
              status="PROTOTYPE"
              note="A full-bleed stage with a single grammar: one tap shows or sinks the chrome, a double tap speaks your word, a hold opens the four words where your finger rests, a vertical swipe flows to the next short, a horizontal swipe pulls the discussion in from the right, and the left edge remembers where you came from. Watch idle and everything sinks but a thin playhead and one lamp. No rail is bolted on; identity, institution, caption, summary and Noor all float. Touch nothing and it becomes cinema."
            >
              <div className="mt-2">
                <ImmersiveShorts />
              </div>
              <ReviewStrip verdicts={[true, true, true, true, true, true]} />
              <p className="mono mt-4 text-[0.5rem] leading-[1.9] tracking-[0.12em] text-[var(--l-20)]">
                LAB LOG · GESTURE GRAMMAR, AUTO-HIDE, ONE-HANDED REACH, LANDSCAPE VIA FULL LIGHT · NOT PROMOTED — REVIEW IN PROGRESS
              </p>
            </LabCard>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
