"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useIBAL } from "@/lib/store";

/* ============================================================
   DYNAMIC AMBIENT — the environment breathes with context.
   Each room of IBAL holds its own light. Nothing else changes;
   the strata stay black; only the atmosphere answers.
   The gradients are already soft — no filter blur here, so the
   atmosphere costs almost nothing on a phone GPU.
   ============================================================ */

const HUES: Record<string, string> = {
  home: "rgba(239,230,209,0.10)",
  social: "rgba(183,169,216,0.10)",
  learn: "rgba(170,195,216,0.10)",
  quran: "rgba(217,198,155,0.12)",
  live: "rgba(226,138,118,0.10)",
  library: "rgba(170,195,216,0.08)",
};

function hueFor(route: string): string {
  if (route.startsWith("live")) return HUES.live;
  if (route.startsWith("quran")) return HUES.quran;
  if (route.startsWith("library")) return HUES.library;
  if (route.startsWith("social") || route.startsWith("groups")) return HUES.social;
  if (route.startsWith("learn")) return HUES.learn;
  return HUES.home;
}

export default function Ambient() {
  const { route, noorOpen, ambientOn } = useIBAL();
  const hue = hueFor(route);
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[var(--s-abyss)]">
      <AnimatePresence>
        {ambientOn && (
          <motion.div
            key={hue}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.8, ease: "easeInOut" }}
            className="absolute inset-0"
          >
            <div
              className="ambient anim-drift"
              style={{ left: "-22%", top: "-24%", width: "58vw", height: "58vw", background: `radial-gradient(circle, ${hue}, transparent 66%)` }}
            />
            <div
              className="ambient"
              style={{ right: "-26%", bottom: "-30%", width: "52vw", height: "52vw", background: "radial-gradient(circle, rgba(183,169,216,0.06), transparent 66%)" }}
            />
          </motion.div>
        )}
      </AnimatePresence>
      {/* Noor awake — the whole room warms when the AI opens */}
      <motion.div
        animate={{ opacity: noorOpen ? 1 : 0 }}
        transition={{ duration: 1.6, ease: "easeInOut" }}
        className="absolute inset-0"
        style={{ background: "radial-gradient(80% 60% at 50% 30%, rgba(239,230,209,0.09), transparent 75%)" }}
      />
      {/* vignette — light falls off at the edges of the world.
          A themed token: dark worlds fall into the void, light
          worlds fall only a breath, never into gray mud. */}
      <div
        className="absolute inset-0"
        style={{ background: "radial-gradient(120% 90% at 50% 0%, transparent 55%, var(--vignette) 100%)" }}
      />
    </div>
  );
}
