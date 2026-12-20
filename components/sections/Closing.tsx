"use client";

import { motion } from "framer-motion";
import { EASE, DUR, Reveal } from "@/lib/motion";
import { NoorDot } from "@/components/noor/NoorOrb";

export default function Closing() {
  return (
    <section className="relative overflow-hidden px-6 pb-24 pt-28 md:pt-40">
      {/* ambience */}
      <div
        aria-hidden
        className="ambient"
        style={{
          width: 900, height: 500, top: "-10%", left: "50%", transform: "translateX(-50%)",
          background: "radial-gradient(closest-side, rgba(239,230,209,0.08), transparent 70%)",
        }}
      />
      <div className="relative mx-auto flex max-w-[900px] flex-col items-center text-center">
        <Reveal>
          <span className="kicker">IBAL DESIGN LANGUAGE · V1.0 — LUMEN</span>
        </Reveal>
        <motion.h2
          initial={{ opacity: 0, y: 26, filter: "blur(14px)" }}
          whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: DUR.cinematic, ease: EASE.rise }}
          className="serif mt-8 text-[length:clamp(2.6rem,6vw,4.8rem)] leading-[1.05] tracking-[-0.01em] text-[var(--l-100)]"
        >
          The foundation is <span className="italic text-[var(--noor)] text-glow">set.</span>
        </motion.h2>
        <Reveal delay={0.15}>
          <p className="ar mt-7 text-[1.6rem] font-light text-[var(--l-60)]">
            الأَساسُ نُورٌ
          </p>
        </Reveal>
        <Reveal delay={0.25}>
          <p className="mt-10 max-w-[58ch] text-[length:var(--t-body-lg)] leading-[1.8] text-[var(--l-60)]">
            From this day forward, every IBAL surface — every screen, component,
            interaction and animation — is built from this language, without
            exception. Feature work begins only on top of what is defined here.
          </p>
        </Reveal>

        <Reveal delay={0.35}>
          <div className="mono mt-12 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[0.62rem] tracking-[0.24em] text-[var(--l-40)]">
            <span>LIGHT IS THE MATERIAL</span>
            <span className="text-[var(--noor)]">·</span>
            <span>DARK IS THE CANVAS</span>
            <span className="text-[var(--noor)]">·</span>
            <span>MOTION IS THE BREATH</span>
          </div>
        </Reveal>

        <Reveal delay={0.45}>
          <div className="mt-16 flex items-center gap-4">
            <NoorDot size={13} />
            <span className="text-[1rem] font-medium tracking-[0.34em] text-[var(--l-100)]">IBAL</span>
            <span className="hairline-v h-5" />
            <span className="mono text-[0.62rem] tracking-[0.2em] text-[var(--l-40)]">
              AN OPERATING SYSTEM FOR KNOWLEDGE
            </span>
          </div>
        </Reveal>

        <Reveal delay={0.55}>
          <a
            href="#top"
            className="mono mt-20 block text-[0.62rem] tracking-[0.26em] text-[var(--l-20)] transition-colors duration-300 hover:text-[var(--noor)]"
          >
            ↑ RETURN TO THE LIGHT
          </a>
        </Reveal>
      </div>
    </section>
  );
}
