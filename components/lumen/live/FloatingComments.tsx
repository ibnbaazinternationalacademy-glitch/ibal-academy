"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EASE } from "@/lib/motion";

/* ============================================================
   THE FLOATING WORDS — live comments, carried over the stream.

   The room's newest words rise over the stage as light pills:
   they never take a click, never cover the controls, and never
   sit on the speaker's face for long — each word floats up and
   thins away after a few breaths. The chat rail and the sheet
   remain the places to converse; this overlay is the room's
   ambience, and it can be put to rest by the hand watching.
   ============================================================ */

export type FloatComment = {
  id: string;
  name: string;
  text: string;
  mine?: boolean;
  deleted?: boolean;
};

const LIVE_MS = 6200;   // how long one word stays on the stage
const MAX_SHOWN = 4;    // the stage never holds more than this many

export default function FloatingComments({
  comments,
  hidden,
}: {
  comments: FloatComment[];   // the room's chat, oldest first
  hidden?: boolean;           // the viewer's own quiet switch
}) {
  /* the words currently floating — each carries its own departure */
  const [live, setLive] = useState<{ c: FloatComment; id: string }[]>([]);
  const lastIdRef = useRef<string | null>(null);
  const timersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  useEffect(() => {
    if (hidden) return;
    const newest = comments[comments.length - 1];
    if (!newest || newest.id === lastIdRef.current) return;
    lastIdRef.current = newest.id;
    const entry = { c: newest, id: `${newest.id}:${Date.now()}` };
    setLive((ls) => [...ls.slice(-(MAX_SHOWN - 1)), entry]);
    const t = setTimeout(() => {
      setLive((ls) => ls.filter((x) => x.id !== entry.id));
      timersRef.current.delete(t);
    }, LIVE_MS);
    timersRef.current.add(t);
    return () => { clearTimeout(t); timersRef.current.delete(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comments, hidden]);

  /* the overlay never outlives the words it holds */
  useEffect(() => () => { timersRef.current.forEach((t) => clearTimeout(t)); }, []);

  if (hidden) return null;

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-3 bottom-[104px] z-[6] flex flex-col justify-end gap-1.5 lg:inset-x-auto lg:bottom-[92px] lg:left-6 lg:w-[min(420px,52%)]"
    >
      <AnimatePresence initial={false}>
        {live.map(({ c, id }) => (
          <motion.div
            key={id}
            initial={{ opacity: 0, y: 14, scale: 0.97, filter: "blur(3px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -26, filter: "blur(4px)", transition: { duration: 1.1, ease: "easeIn" } }}
            transition={{ duration: 0.5, ease: EASE.rise }}
            className="w-fit max-w-[86%] rounded-[var(--r-sm)] px-3.5 py-2 lg:max-w-[92%]"
            style={{ background: "rgba(0,0,0,0.46)", backdropFilter: "blur(10px)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.08)" }}
          >
            <p className="mono text-[0.44rem] tracking-[0.14em]" style={{ color: c.mine ? "var(--noor)" : "var(--l-40)" }}>
              {c.mine ? "YOU" : c.name.toUpperCase()}
            </p>
            <p className={`mt-0.5 break-words text-[0.82rem] leading-[1.45] ${c.deleted ? "italic text-[var(--l-20)]" : "text-[var(--l-90)]"}`}>
              {c.deleted ? "(removed)" : c.text}
            </p>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
