"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { EASE } from "@/lib/motion";
import { Avatar } from "@/components/ui/controls";
import { countryFlag } from "@/lib/countries";

/* ============================================================
   THE FLOATING WORDS — live comments over the stream, the
   Facebook-Live posture.

   The room's newest words rise over the stage as light pills:
   each carries the speaker's own photograph (the light they
   chose to wear), their display name, their flag if they said
   where they gather from, and the moment they spoke. The host
   speaks in gold, a seated co-host in violet, every other hand
   in plain glass; your own words carry your own mark. Each word
   rises, lives for a configurable breath, and thins away —
   and the hand watching may rest the whole layer or set how
   long words stay (their own preference, kept on this device).

   THE ACCESSIBILITY LAW: a hand that asks the platform for
   reduced motion gets words that appear and leave without
   travel — presence without the float. And the overlay never
   takes a click from the stage: only the host's small delete
   word is reachable, and only for the host.
   ============================================================ */

export type FloatComment = {
  id: string;
  name: string;
  text: string;
  mine?: boolean;
  deleted?: boolean;
  byHost?: boolean;
  mod?: boolean;         // seated on the stage by the host (co-host)
  avatar?: string | null;
  initials?: string;
  cc?: string | null;   // the speaker's own two letters, if they said
  at?: number;          // the moment the word was spoken
  sim?: boolean;        // a simulated word — labelled, never mistaken for a hand
};

const DEFAULT_DWELL_MS = 6200;   // how long one word stays on the stage
export const DWELL_CHOICES = [
  { k: "brief", label: "BRIEF", ms: 4200 },
  { k: "standard", label: "STANDARD", ms: 6200 },
  { k: "patient", label: "PATIENT", ms: 9500 },
] as const;
export type DwellKey = (typeof DWELL_CHOICES)[number]["k"];

export function dwellMs(key: DwellKey | undefined): number {
  return DWELL_CHOICES.find((d) => d.k === key)?.ms ?? DEFAULT_DWELL_MS;
}

const MAX_SHOWN = 5;    // the stage never holds more than this many

function hhmmssLocal(at?: number): string {
  if (!at) return "";
  try {
    return new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  } catch { return ""; }
}

export default function FloatingComments({
  comments,
  hidden,
  dwell = DEFAULT_DWELL_MS,
  canModerate,
  onDelete,
}: {
  comments: FloatComment[];   // the room's chat, oldest first
  hidden?: boolean;           // the viewer's own quiet switch
  dwell?: number;             // how long a word stays, in ms
  canModerate?: boolean;      // the host may remove a word from the stage
  onDelete?: (id: string) => void;
}) {
  /* the words currently floating — each carries its own departure */
  const [live, setLive] = useState<{ c: FloatComment; id: string }[]>([]);
  const lastIdRef = useRef<string | null>(null);
  const timersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  /* reduced motion — the platform's own law, asked of the device */
  const [calmMotion, setCalmMotion] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setCalmMotion(mq.matches);
    const on = (e: MediaQueryListEvent) => setCalmMotion(e.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  useEffect(() => {
    if (hidden) return;
    const newest = comments[comments.length - 1];
    if (!newest || newest.id === lastIdRef.current) return;
    lastIdRef.current = newest.id;
    const entry = { c: newest, id: `${newest.id}:${Date.now()}` };
    setLive((ls) => [...ls.slice(-(MAX_SHOWN - 1)), entry]);
    const timers = timersRef.current;
    const t = setTimeout(() => {
      setLive((ls) => ls.filter((x) => x.id !== entry.id));
      timers.delete(t);
    }, dwell);
    timers.add(t);
    return () => { clearTimeout(t); timers.delete(t); };
  }, [comments, hidden, dwell]);

  /* the overlay never outlives the words it holds */
  useEffect(() => () => { timersRef.current.forEach((t) => clearTimeout(t)); }, []);

  if (hidden) return null;

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-3 bottom-[128px] z-[6] flex flex-col justify-end gap-1.5 lg:inset-x-auto lg:bottom-[96px] lg:left-6 lg:w-[min(440px,52%)]"
    >
      <AnimatePresence initial={false}>
        {live.map(({ c, id }) => {
          /* the speaker's mark — host in gold, a seated co-host in
             violet, your own hand in your own light, sim in amber */
          const tone = c.byHost
            ? { ring: "rgba(239,230,209,0.45)", name: "var(--noor)", tag: "HOST" }
            : c.mod
              ? { ring: "rgba(183,169,216,0.45)", name: "var(--aura-violet)", tag: "CO-HOST" }
              : c.sim
                ? { ring: "rgba(217,198,155,0.4)", name: "var(--warn)", tag: "SIMULATED" }
                : { ring: "rgba(255,255,255,0.10)", name: "var(--l-40)", tag: null };
          return (
            <motion.div
              key={id}
              initial={calmMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.97, filter: "blur(3px)" }}
              animate={calmMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
              exit={calmMotion
                ? { opacity: 0, transition: { duration: 0.25 } }
                : { opacity: 0, y: -26, filter: "blur(4px)", transition: { duration: 1.1, ease: "easeIn" } }}
              transition={{ duration: calmMotion ? 0.2 : 0.5, ease: EASE.rise }}
              className="group w-fit max-w-[86%] rounded-[var(--r-md)] px-3 py-2 lg:max-w-[92%]"
              style={{
                background: c.byHost ? "rgba(30,26,18,0.55)" : "rgba(0,0,0,0.46)",
                backdropFilter: "blur(10px)",
                boxShadow: `inset 0 0 0 1px ${tone.ring}, 0 10px 26px -14px rgba(0,0,0,0.8)`,
              }}
            >
              <div className="flex items-start gap-2.5">
                <span className="shrink-0 pt-0.5">
                  <Avatar initials={c.initials ?? c.name.slice(0, 2).toUpperCase()} size={24} tone={c.byHost ? "noor" : "default"} src={c.avatar ?? null} />
                </span>
                <div className="min-w-0">
                  <p className="mono flex items-baseline gap-1.5 text-[0.44rem] tracking-[0.14em]" style={{ color: tone.name }}>
                    <span>{c.mine ? "YOU" : c.name.toUpperCase()}</span>
                    {tone.tag && <span style={{ color: tone.name }} className="rounded-full px-1.5 py-[1px]" aria-label={tone.tag}>{tone.tag}</span>}
                    {c.cc && <span aria-label={`Gathering from ${c.cc}`}>{countryFlag(c.cc)}<span className="ml-1 opacity-70">{c.cc}</span></span>}
                    {c.at ? <span className="text-[var(--l-20)]">· {hhmmssLocal(c.at)}</span> : null}
                  </p>
                  <p className={`mt-0.5 break-words text-[0.82rem] leading-[1.45] ${c.deleted ? "italic text-[var(--l-20)]" : c.sim ? "text-[var(--l-70)]" : "text-[var(--l-90)]"}`}>
                    {c.deleted ? "(removed)" : c.text}
                  </p>
                </div>
                {/* the host's own small reach — remove one word from the
                    stage; the room's record follows through the bus */}
                {canModerate && !c.deleted && !c.mine && (
                  <button
                    onClick={() => onDelete?.(c.id)}
                    className="pointer-events-auto -mr-1 -mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[var(--l-20)] opacity-0 transition-opacity duration-200 hover:bg-[rgba(226,138,118,0.12)] hover:text-[var(--live)] group-hover:opacity-100 focus-visible:opacity-100"
                    aria-label={`Remove ${c.name}'s word from the stage`}
                    title="Remove from the stage"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
