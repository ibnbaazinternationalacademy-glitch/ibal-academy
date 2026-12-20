"use client";

import { motion } from "framer-motion";
import NoorOrb from "@/components/noor/NoorOrb";
import { EASE, DUR } from "@/lib/motion";

const enter = (delay: number, y = 26) => ({
  initial: { opacity: 0, y, filter: "blur(14px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  transition: { duration: DUR.cinematic, delay, ease: EASE.rise },
});

export default function Hero() {
  return (
    <section
      id="top"
      className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-6"
    >
      {/* ambient environment */}
      <div
        className="ambient"
        style={{
          width: 1100, height: 640, top: "-18%", left: "50%", transform: "translateX(-50%)",
          background: "radial-gradient(closest-side, rgba(239,230,209,0.10), transparent 70%)",
        }}
      />
      <div
        className="ambient"
        style={{
          width: 620, height: 620, bottom: "-22%", left: "-8%",
          background: "radial-gradient(closest-side, rgba(170,195,216,0.07), transparent 70%)",
        }}
      />
      <div
        className="ambient"
        style={{
          width: 620, height: 620, bottom: "-10%", right: "-10%",
          background: "radial-gradient(closest-side, rgba(183,169,216,0.06), transparent 70%)",
        }}
      />

      {/* environmental typography — the name of the light, held in the dark */}
      <span
        aria-hidden
        className="ar pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 select-none font-light leading-none"
        style={{
          fontSize: "clamp(16rem, 44vw, 42rem)",
          color: "rgba(255,255,255,0.026)",
        }}
      >
        نور
      </span>

      {/* horizon — the line the presence rests on */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-0 right-0 top-1/2 h-px"
        style={{
          background:
            "linear-gradient(90deg, transparent 4%, rgba(255,255,255,0.10) 30%, rgba(239,230,209,0.35) 50%, rgba(255,255,255,0.10) 70%, transparent 96%)",
        }}
      />

      <motion.div {...enter(0.15, 10)} className="relative">
        <NoorOrb size={172} state="idle" className="anim-drift" />
      </motion.div>

      <motion.p {...enter(0.5)} className="kicker relative mt-14 text-center">
        IBAL DESIGN LANGUAGE · V1.0
      </motion.p>

      <motion.h1
        {...enter(0.62)}
        className="serif relative mt-6 text-center text-[length:var(--t-display-xl)] leading-[0.98] tracking-[-0.015em] text-[var(--l-100)]"
      >
        Light, <span className="italic text-[var(--noor)] text-glow">composed.</span>
      </motion.h1>

      <motion.p
        {...enter(0.78)}
        className="relative mt-9 max-w-[58ch] text-center text-[length:var(--t-body-lg)] leading-[1.8] text-[var(--l-60)]"
      >
        The official design language of IBAL — an AI-native operating system for
        learning, community and knowledge. Every surface, every motion and every
        silence of the ecosystem is defined here first.
      </motion.p>

      <motion.p {...enter(0.9)} className="ar relative mt-8 text-[1.15rem] text-[var(--l-40)]">
        النُّورُ مادّةٌ · الظَّلامُ لوحةٌ · الحَرَكةُ نَفَسٌ
      </motion.p>

      {/* scroll invitation */}
      <motion.div {...enter(1.25, 8)} className="absolute bottom-9 flex flex-col items-center gap-4">
        <span className="mono text-[0.62rem] tracking-[0.3em] text-[var(--l-20)]">
          ENTER THE LANGUAGE
        </span>
        <span className="scroll-cue" />
      </motion.div>
    </section>
  );
}
