"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Copy, NotebookPen, Send, X } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";

/* ============================================================
   LIVE NOTES — thoughts, kept at their moment.
   Every note is stamped with the minute it arrived, so the
   replay becomes a return, not a search. Tap a stamp to
   travel back to that moment.
   ------------------------------------------------------------
   BORN IN /design (Live Laboratory) · PROMOTED TO PRODUCTION
   ============================================================ */

export type LiveNote = { id: string; t: number; text: string; mine?: boolean; by?: string };

export const NOTES_SEED: LiveNote[] = [
  { id: "n1", t: 612, by: "Noor", text: "Form V = the reflexive turn — the doer receives the action. فَعَّلَ → تَفَعَّلَ." },
  { id: "n2", t: 842, by: "Maryam K.", text: "The scale everyone asks about: تَفَاعَلَ — shared, mutual. Example: تَسَاعَدَ (they help one another)." },
  { id: "n3", t: 1010, mine: true, text: "Weak roots come in week six — don't rush the strong forms first." },
];

export function fmtStamp(s: number) {
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export default function LiveNotes({
  notes: seed,
  elapsed,
  onSeek,
  height,
  onToast,
  onCount,
}: {
  notes?: LiveNote[];
  elapsed: number;               // current position — stamps new notes
  onSeek?: (t: number) => void;  // provided in replay; tap a stamp to travel
  height?: string;
  onToast?: (text: string, tone?: "ok" | "noor" | "live") => void;
  onCount?: (n: number) => void; // the room's ending tells the truth about how many notes were kept
}) {
  const say = (t: string, tone: "ok" | "noor" | "live" = "ok") => onToast?.(t, tone);
  const [items, setItems] = useState<LiveNote[]>(seed ?? []);
  const [draft, setDraft] = useState("");

  /* the count walks home to the parent — the ending never invents it */
  useEffect(() => { onCount?.(items.length); }, [items, onCount]);

  const submit = () => {
    const t = draft.trim();
    if (!t) return;
    setItems((ns) => [...ns, { id: `n-me-${Date.now()}`, t: elapsed, text: t, mine: true }]);
    setDraft("");
    say(`Kept at ${fmtStamp(elapsed)} — it will wait in the replay`, "noor");
  };

  const copyAll = async () => {
    const text = items
      .slice()
      .sort((a, b) => a.t - b.t)
      .map((n) => `[${fmtStamp(n.t)}] ${n.by ? `${n.by}: ` : ""}${n.text}`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      say("Notes copied — timestamps intact");
    } catch {
      say("Your browser keeps the clipboard private — select and copy instead", "noor");
    }
  };

  return (
    <div className="flex min-h-0 flex-col">
      {/* composer */}
      <div className="flex items-center gap-2.5 rounded-[var(--r-md)] px-3.5 py-2.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
        <NotebookPen size={14} color="var(--l-40)" className="shrink-0" />
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) submit(); }}
          placeholder={`Kept at ${fmtStamp(elapsed)} — write a thought…`}
          aria-label="Write a note"
          className="min-w-0 flex-1 bg-transparent text-[0.9rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
        />
        <button
          onClick={submit}
          disabled={!draft.trim()}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all disabled:opacity-30"
          style={{ background: draft.trim() ? "var(--noor)" : "transparent" }}
          aria-label="Keep the note"
        >
          <Send size={13} color={draft.trim() ? "var(--s-2)" : "var(--l-20)"} />
        </button>
      </div>

      {/* the notes, in time's order */}
      <div className={`mt-4 flex min-h-0 flex-col gap-2.5 overflow-y-auto ${height ?? "max-h-[340px]"}`} style={{ scrollbarWidth: "none" }}>
        <AnimatePresence initial={false}>
          {items.slice().sort((a, b) => a.t - b.t).map((n) => (
            <motion.div
              key={n.id}
              layout
              initial={{ opacity: 0, y: 10, filter: "blur(5px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, height: 0, transition: { duration: 0.2 } }}
              transition={{ duration: DUR.glide, ease: EASE.rise }}
              className="group flex items-start gap-3 rounded-[var(--r-md)] px-4 py-3"
              style={{
                boxShadow: "inset 0 0 0 1px var(--l-06)",
                background: n.by === "Noor" ? "rgba(183,169,216,0.05)" : n.mine ? "rgba(239,230,209,0.04)" : undefined,
              }}
            >
              <button
                onClick={() => onSeek?.(n.t)}
                className="mono shrink-0 rounded-[var(--r-xs)] px-2 py-1 text-[0.56rem] tracking-[0.1em] transition-colors"
                style={{
                  color: n.by === "Noor" ? "var(--aura-violet)" : "var(--noor-deep)",
                  background: "rgba(255,255,255,0.05)",
                  cursor: onSeek ? "pointer" : "default",
                }}
                aria-label={onSeek ? `Jump to ${fmtStamp(n.t)}` : `Note kept at ${fmtStamp(n.t)}`}
              >
                {fmtStamp(n.t)}
              </button>
              <div className="min-w-0 flex-1">
                {n.by && (
                  <p className="mono text-[0.5rem] tracking-[0.16em]" style={{ color: n.by === "Noor" ? "var(--aura-violet)" : "var(--l-40)" }}>
                    {n.by === "Noor" ? "NOOR PINNED" : n.by.toUpperCase()}
                  </p>
                )}
                <p className="mt-1 text-[0.84rem] leading-[1.65] text-[var(--l-80)]">{n.text}</p>
              </div>
              {n.mine && (
                <button
                  onClick={() => setItems((ns) => ns.filter((x) => x.id !== n.id))}
                  aria-label="Remove note"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--l-20)] opacity-0 transition-all hover:bg-[rgba(255,255,255,0.05)] hover:text-[var(--l-60)] group-hover:opacity-100! max-lg:opacity-100!"
                >
                  <X size={12} />
                </button>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* the quiet export */}
      <button
        onClick={copyAll}
        className="mono mt-4 flex min-h-[40px] w-full items-center justify-center gap-2 rounded-[var(--r-md)] text-[0.56rem] tracking-[0.18em] text-[var(--l-40)] transition-colors hover:bg-[rgba(255,255,255,0.04)] hover:text-[var(--l-80)]"
        style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
      >
        <Copy size={12} /> COPY ALL NOTES WITH TIMESTAMPS
      </button>
    </div>
  );
}
