"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Copy, NotebookPen, Send, X } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { deleteLiveNote, isServerId, pullLiveNotes, addLiveNote } from "@/lib/cloud";

/* ============================================================
   LIVE NOTES — thoughts, kept at their moment.
   Every note is stamped with the minute it arrived, so the
   replay becomes a return, not a search. Tap a stamp to
   travel back to that moment.

   THE LAW (P1-13, fixed): a kept note is written to the platform
   when the room holds a session row — it survives the evening,
   the reload, and the replay. Without one (a guest's seat, a room
   the platform never opened) the note says plainly that it stays
   on this device — it never claims a shelf it does not have.
   ------------------------------------------------------------
   BORN IN /design (Live Laboratory) · PROMOTED TO PRODUCTION
   ============================================================ */

export type LiveNote = { id: string; t: number; text: string; mine?: boolean; by?: string };

/* the fabricated seed notes are retired — a room holds only what
   real hands put in it */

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
  onLines,
  sessionId,
}: {
  notes?: LiveNote[];
  elapsed: number;               // current position — stamps new notes
  onSeek?: (t: number) => void;  // provided in replay; tap a stamp to travel
  height?: string;
  onToast?: (text: string, tone?: "ok" | "noor" | "live") => void;
  onCount?: (n: number) => void; // the room's ending tells the truth about how many notes were kept
  onLines?: (lines: { id: string; t: number; text: string }[]) => void; // the room's own kept words — Noor's panel may quote them, never invent
  sessionId?: string | null;     // the evening's platform row — notes written to it survive
}) {
  const say = (t: string, tone: "ok" | "noor" | "live" = "ok") => onToast?.(t, tone);
  const [items, setItems] = useState<LiveNote[]>(seed ?? []);
  const [draft, setDraft] = useState("");

  /* the evening's kept words return when the tab returns — pulled
     from the platform's own row, never a seed */
  useEffect(() => {
    const sid = sessionId ?? null;
    if (!sid) return;
    let alive = true;
    void (async () => {
      const r = await pullLiveNotes(sid);
      if (!alive || !r.ok || !r.notes.length) return;
      setItems((ns) => {
        const ids = new Set(ns.map((n) => n.id));
        const back = r.notes.filter((n) => !ids.has(n.id))
          .map((n) => ({ id: n.id, t: n.atS, text: n.body, mine: true }));
        return back.length ? [...ns, ...back] : ns;
      });
    })();
    return () => { alive = false; };
  }, [sessionId]);

  /* the count walks home to the parent — the ending never invents it */
  useEffect(() => { onCount?.(items.length); }, [items, onCount]);

  /* the kept words themselves walk home too — Noor's panel quotes the
     room's real lines and never invents a point of its own */
  useEffect(() => {
    onLines?.(items.slice().sort((a, b) => a.t - b.t).map((n) => ({ id: n.id, t: n.t, text: n.text })));
  }, [items, onLines]);

  const submit = () => {
    const t = draft.trim();
    if (!t) return;
    const stamp = elapsed;
    setDraft("");
    if (sessionId) {
      /* the platform's shelf first — a word claims its place only
         when the platform has actually kept it */
      void (async () => {
        const r = await addLiveNote(sessionId, stamp, t);
        if (r.ok) {
          setItems((ns) => [...ns, { id: `n-me-${Date.now()}`, t: stamp, text: t, mine: true }]);
          say(`Kept at ${fmtStamp(stamp)} — written to the platform, it waits in the replay`, "noor");
        } else {
          say(`Kept at ${fmtStamp(stamp)} — the platform could not hold it, it stays on this device`, "live");
        }
      })();
    } else {
      setItems((ns) => [...ns, { id: `n-me-${Date.now()}`, t: stamp, text: t, mine: true }]);
      say(`Kept at ${fmtStamp(stamp)} — it stays on this device (the room has no platform record)`, "noor");
    }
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
                  onClick={() => {
                    /* a kept note is released from the platform's shelf too —
                       a deleted note must not return with the next pull */
                    if ((sessionId ?? null) && isServerId(n.id)) {
                      void deleteLiveNote(n.id).then((ok) => {
                        if (ok) setItems((ns) => ns.filter((x) => x.id !== n.id));
                        else say("The note could not be released — it stays", "live");
                      });
                    } else setItems((ns) => ns.filter((x) => x.id !== n.id));
                  }}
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
