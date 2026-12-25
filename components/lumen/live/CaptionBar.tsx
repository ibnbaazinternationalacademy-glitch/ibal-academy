"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AudioLines } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";

/* ============================================================
   THE CAPTION BAR — the host's speech, written under the stream.

   Two lines when a translation engine answers (the room's tongue
   and the hall's second tongue), one line when it does not —
   the bar never invents a word. Partial speech is shown in a
   lighter voice until the engine settles it.
   ============================================================ */

export type CaptionView = {
  id: string;
  text: string;
  ar?: string;
  partial?: boolean;
};

export default function CaptionBar({ caption }: { caption: CaptionView | null }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[92px] z-[8] flex justify-center px-4 lg:bottom-16">
      <AnimatePresence mode="wait">
        {caption && (
          <motion.div
            key={caption.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.4 } }}
            transition={{ duration: DUR.swift, ease: EASE.rise }}
            className="max-w-[min(680px,92%)] rounded-[var(--r-sm)] px-4 py-2.5 text-center"
            style={{ background: "rgba(0,0,0,0.62)", backdropFilter: "blur(12px)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.09)" }}
            aria-live="polite"
          >
            <div className="flex items-start justify-center gap-2">
              <AudioLines size={12} className="mt-1 shrink-0" color="var(--noor)" aria-hidden />
              <p className={`text-[0.92rem] leading-[1.5] ${caption.partial ? "text-[var(--l-40)] italic" : "text-[var(--l-100)]"}`}>
                {caption.text}
              </p>
            </div>
            {caption.ar && (
              <p className="mt-1.5 text-[0.95rem] leading-[1.7] text-[var(--noor)]" dir="rtl">
                {caption.ar}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
