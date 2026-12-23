"use client";

/* ============================================================
   NOOR — a message, rendered whole.
   The user's words with their attachments and their edits; the
   Noor's words with reasoning shown, receipts carried, sources
   linked, follow-ups offered, and actions that respect the
   reader: copy, read aloud (the browser's own voice, stated as
   such), rate, retry, fork, edit. Timestamps are a setting.
   ============================================================ */

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  BookmarkPlus, Check, ChevronDown, Copy, CornerUpRight, Pencil, RotateCcw,
  ShieldCheck, ThumbsDown, ThumbsUp, Volume2, VolumeX, Wrench,
} from "lucide-react";
import { EASE } from "@/lib/motion";
import { NoorDot } from "@/components/noor/NoorOrb";
import { Markdown } from "@/components/noor/Markdown";
import type { NoorAttachment, NoorMessage } from "@/lib/noor/types";

/* markdown stripped for the browser's voice */
function speakable(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, " (code block) ")
    .replace(/\|/g, " ")
    .replace(/[#*_>`~]/g, "")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .slice(0, 900);
}

function timeOf(at: number): string {
  return new Date(at).toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit", hour12: false });
}

function AttachChip({ a }: { a: NoorAttachment }) {
  return (
    <span className="flex max-w-[260px] items-center gap-2 rounded-[var(--r-sm)] border border-[var(--l-10)] px-3 py-2" title={a.honest}>
      {a.preview ? (
        <img src={a.preview} alt={a.name} className="h-9 w-9 shrink-0 rounded-[6px] object-cover" />
      ) : (
        <span className="mono flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] text-[0.5rem] tracking-[0.08em] text-[var(--noor)]" style={{ background: "rgba(239,230,209,0.1)" }}>
          {a.kind.slice(0, 4).toUpperCase()}
        </span>
      )}
      <span className="min-w-0">
        <span className="block truncate text-[0.74rem] text-[var(--l-60)]">{a.name}</span>
        <span className="mono block text-[0.5rem] tracking-[0.1em] text-[var(--l-20)]">{a.kind.toUpperCase()} · {a.size}</span>
      </span>
    </span>
  );
}

export function Message({
  m,
  go,
  showTime,
  isLast,
  onRetry,
  onFork,
  onEdit,
  onRate,
  onFollowUp,
  onSavePrompt,
}: {
  m: NoorMessage;
  go: (route: string) => void;
  showTime: boolean;
  isLast: boolean;
  onRetry: () => void;
  onFork: (id: string) => void;
  onEdit: (id: string, text: string) => void;
  onRate: (id: string, r: "up" | "down" | null) => void;
  onFollowUp: (q: string) => void;
  onSavePrompt?: (text: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [showReasoning, setShowReasoning] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(m.text);
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null);

  const copy = () => {
    navigator.clipboard?.writeText(m.text).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }).catch(() => { /* private mode — the words remain visible */ });
  };

  /* read aloud — the browser's own voice, honestly named */
  const toggleSpeak = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(speakable(m.text));
    u.rate = 1.02;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    utterRef.current = u;
    window.speechSynthesis.speak(u);
    setSpeaking(true);
  };
  useEffect(() => () => { if (speaking && typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel(); }, [speaking]);

  const actionBtn = "mono flex min-h-[32px] items-center gap-1.5 rounded-full px-2.5 text-[0.52rem] tracking-[0.12em] text-[var(--l-20)] transition-colors hover:text-[var(--l-80)]";

  /* ---------- the user's words ---------- */
  if (m.who === "you") {
    return (
      <div className="group flex flex-col items-end gap-2">
        {m.attachments && m.attachments.length > 0 && (
          <div className="flex max-w-full flex-wrap justify-end gap-2">{m.attachments.map((a) => <AttachChip key={a.id} a={a} />)}</div>
        )}
        {editing ? (
          <div className="flex w-full max-w-[92%] flex-col gap-2 rounded-[18px] border border-[rgba(239,230,209,0.3)] px-4 py-3" style={{ background: "var(--s-5)" }}>
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={3}
              autoFocus
              className="w-full resize-none bg-transparent text-[0.88rem] leading-[1.7] text-[var(--l-100)] outline-none"
              aria-label="Edit your message"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => { setEditing(false); setDraft(m.text); }} className="mono min-h-[32px] rounded-full px-3 text-[0.54rem] tracking-[0.14em] text-[var(--l-40)]">CANCEL</button>
              <button
                onClick={() => { setEditing(false); if (draft.trim() && draft.trim() !== m.text) onEdit(m.id, draft); }}
                className="mono min-h-[32px] rounded-full px-4 text-[0.54rem] tracking-[0.14em]"
                style={{ background: "var(--accent-solid)", color: "var(--accent-solid-ink)" }}
              >
                ASK AGAIN
              </button>
            </div>
          </div>
        ) : (
          <div
            className="max-w-[82%] rounded-[18px] px-4.5 py-3 text-[0.88rem] leading-[1.7] text-[var(--l-100)]"
            style={{ background: "linear-gradient(180deg, var(--s-5), var(--s-4))", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.16)", borderTopRightRadius: 6 }}
          >
            {m.text}
          </div>
        )}
        <div className={`flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 ${editing ? "hidden" : ""}`}>
          {showTime && <span className="mono mr-1 text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">{timeOf(m.at)}{m.edited ? " · EDITED" : ""}</span>}
          <button onClick={copy} className={actionBtn} aria-label="Copy your message">{copied ? <Check size={11} color="var(--noor)" /> : <Copy size={11} strokeWidth={1.7} />}{copied ? "COPIED" : "COPY"}</button>
          <button onClick={() => setEditing(true)} className={actionBtn} aria-label="Edit and ask again"><Pencil size={11} strokeWidth={1.7} />EDIT</button>
        </div>
      </div>
    );
  }

  /* ---------- Noor's words ---------- */
  return (
    <motion.div
      initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.6, ease: EASE.rise }}
      className="group flex flex-col gap-3"
    >
      <div className="flex items-center gap-2.5">
        <NoorDot size={7} />
        <span className="mono text-[0.5rem] tracking-[0.16em] text-[var(--l-20)]">NOOR</span>
        {m.model && <span className="mono hidden rounded-md border border-[var(--l-06)] px-2 py-0.5 text-[0.46rem] tracking-[0.14em] text-[var(--l-20)] sm:inline">{m.model}</span>}
        {m.stopped && <span className="mono rounded-md border border-[rgba(239,230,209,0.22)] px-2 py-0.5 text-[0.46rem] tracking-[0.14em] text-[var(--noor)]">STOPPED — THE WORDS SO FAR STAND</span>}
        {showTime && <span className="mono ml-auto text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">{timeOf(m.at)}</span>}
      </div>

      {/* the honest pause — shown, not faked */}
      {m.reasoning && (
        <div className="rounded-[var(--r-md)] border border-[var(--l-06)]">
          <button
            onClick={() => setShowReasoning((v) => !v)}
            className="flex min-h-[36px] w-full items-center gap-2.5 px-4 py-2 text-left"
            aria-expanded={showReasoning}
          >
            <Wrench size={11} strokeWidth={1.7} color="var(--noor)" />
            <span className="flex-1 text-[0.72rem] text-[var(--l-40)]">How this was composed — {m.reasoning.summary}</span>
            <ChevronDown size={12} color="var(--l-20)" className={`transition-transform ${showReasoning ? "rotate-180" : ""}`} />
          </button>
          {showReasoning && m.reasoning.steps && (
            <div className="border-t border-[var(--l-06)] px-4 py-2.5">
              {m.reasoning.steps.map((s, i) => (
                <p key={i} className="mono flex items-center gap-2.5 py-1 text-[0.56rem] tracking-[0.1em] text-[var(--l-40)]">
                  <span className="text-[var(--noor)]">{String(i + 1).padStart(2, "0")}</span> {s.toUpperCase()}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* tool receipts — what was read, under which permission */}
      {m.receipts && m.receipts.length > 0 && (
        <div className="flex flex-col gap-1.5">
          {m.receipts.map((r, i) => (
            <div key={i} className="mono flex items-center gap-2.5 rounded-[var(--r-sm)] border border-[var(--l-06)] px-3.5 py-2 text-[0.54rem] tracking-[0.1em]">
              <ShieldCheck size={12} strokeWidth={1.7} color={r.ok ? "var(--noor)" : "var(--live)"} />
              <span className="text-[var(--l-60)]">{r.ok ? r.note : `DENIED · ${r.label.toUpperCase()}`}</span>
              {r.cap && <span className="rounded-full border border-[var(--l-06)] px-2 py-0.5 text-[0.46rem] text-[var(--l-20)]">{r.cap.toUpperCase()}</span>}
              {typeof r.ms === "number" && r.ok && <span className="ml-auto text-[var(--l-20)]">{r.ms}MS</span>}
            </div>
          ))}
        </div>
      )}

      <Markdown text={m.text} />

      {m.sources && m.sources.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {m.sources.filter(Boolean).map((s, i) => (
            <button
              key={`${s.label}-${i}`}
              onClick={() => { if (s.route) go(s.route); }}
              className={`mono rounded-full border px-3 py-1.5 text-[0.52rem] tracking-[0.14em] transition-colors ${s.route ? "border-[rgba(239,230,209,0.22)] text-[var(--noor-deep)] hover:bg-[rgba(239,230,209,0.08)]" : "border-[var(--l-06)] text-[var(--l-20)]"}`}
              aria-label={s.route ? `Open ${s.label}` : `Source: ${s.label}`}
            >
              {s.label}{s.route ? " →" : ""}
            </button>
          ))}
        </div>
      )}

      {isLast && m.followUps && m.followUps.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {m.followUps.map((f) => (
            <button
              key={f}
              onClick={() => onFollowUp(f)}
              className="rounded-full px-3.5 py-1.5 text-[0.72rem] text-[var(--l-60)] transition-colors hover:text-[var(--noor)]"
              style={{ background: "rgba(239,230,209,0.06)", border: "1px solid rgba(239,230,209,0.14)" }}
              aria-label={`Ask: ${f}`}
            >
              {f} →
            </button>
          ))}
        </div>
      )}

      {/* the action row — appears with the reader's attention */}
      <div className="flex flex-wrap items-center gap-1 opacity-60 transition-opacity group-hover:opacity-100">
        <button onClick={copy} className={actionBtn} aria-label="Copy this answer">{copied ? <Check size={11} color="var(--noor)" /> : <Copy size={11} strokeWidth={1.7} />}{copied ? "COPIED" : "COPY"}</button>
        {"speechSynthesis" in window ? (
          <button onClick={toggleSpeak} className={actionBtn} aria-label={speaking ? "Stop reading aloud" : "Read this answer aloud"}>
            {speaking ? <VolumeX size={11} strokeWidth={1.7} color="var(--noor)" /> : <Volume2 size={11} strokeWidth={1.7} />}{speaking ? "STOP" : "READ ALOUD"}
          </button>
        ) : (
          <span className={`${actionBtn} cursor-not-allowed`} title="Your browser offers no voice — the button returns when one does"><VolumeX size={11} strokeWidth={1.7} />READ ALOUD</span>
        )}
        {onSavePrompt && (
          <button onClick={() => onSavePrompt(m.text.slice(0, 120))} className={actionBtn} aria-label="Save this question to the prompt library"><BookmarkPlus size={11} strokeWidth={1.7} />SAVE PROMPT</button>
        )}
        <button onClick={() => onRate(m.id, m.rating === "up" ? null : "up")} className={actionBtn} aria-label="This answer helped"><ThumbsUp size={11} strokeWidth={1.7} color={m.rating === "up" ? "var(--noor)" : undefined} /></button>
        <button onClick={() => onRate(m.id, m.rating === "down" ? null : "down")} className={actionBtn} aria-label="This answer missed"><ThumbsDown size={11} strokeWidth={1.7} color={m.rating === "down" ? "var(--live)" : undefined} /></button>
        <button onClick={onRetry} className={actionBtn} aria-label="Try this answer again"><RotateCcw size={11} strokeWidth={1.7} />RETRY</button>
        <button onClick={() => onFork(m.id)} className={actionBtn} aria-label="Fork the conversation from here"><CornerUpRight size={11} strokeWidth={1.7} />FORK</button>
      </div>
    </motion.div>
  );
}
