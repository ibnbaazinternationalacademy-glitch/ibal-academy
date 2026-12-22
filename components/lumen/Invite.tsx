"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Check, Copy, Share2, Sparkles } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBALSafe } from "@/lib/store";
import { INVITE_AUDIENCES, type InviteAudience } from "@/lib/data";
import { Sheet } from "@/components/app/kit";
import { NoorDot } from "@/components/noor/NoorOrb";
import { ShareCardSheet } from "@/components/lumen/ShareCard";
import type { ShareSpec } from "@/lib/celebrate";

/* ============================================================
   THE INVITATION — the growth loop spoken in the house voice.
   A referral screen is a form; an invitation is a moment.
   The user chooses who they are calling, writes one true
   sentence, and the app makes it beautiful — as words, as a
   link, or as a card worth keeping.
   ------------------------------------------------------------
   BORN IN THE EXPERIENCE EVOLUTION SPRINT · PROMOTED TO PRODUCTION
   ============================================================ */

function inviteCode(name: string, initials: string): string {
  let h = 5381;
  for (const ch of name) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0;
  const block = (n: number) => String(h % Math.pow(36, n)).padStart(n, "0").replace(/[^0-9A-Z]/gi, "X").toUpperCase().slice(0, n);
  return `${initials}-${block(4)}`;
}

export function InviteSheet({
  open, onClose, initialAudience = "friend",
}: {
  open: boolean;
  onClose: () => void;
  initialAudience?: string;
}) {
  const ctx = useIBALSafe();
  const toast = ctx?.toast;
  const say = (t: string, tone: "ok" | "noor" = "ok") => toast?.(t, tone);
  const user = ctx?.user;
  const [audience, setAudience] = useState<InviteAudience>(INVITE_AUDIENCES.find((a) => a.id === initialAudience) ?? INVITE_AUDIENCES[0]);
  const [theirName, setTheirName] = useState("");
  const [note, setNote] = useState(audience.seed);
  const [copied, setCopied] = useState(false);
  const [cardSpec, setCardSpec] = useState<ShareSpec | null>(null);

  /* the chosen audience follows the door it came from */
  useEffect(() => {
    setAudience(INVITE_AUDIENCES.find((a) => a.id === initialAudience) ?? INVITE_AUDIENCES[0]);
  }, [initialAudience]);

  /* switching the audience re-speaks the invitation */
  useEffect(() => {
    if (open) setNote(audience.seed);
  }, [audience, open]);

  const first = theirName.trim().split(" ")[0] || "your friend";
  const code = useMemo(() => inviteCode(user?.name ?? "ibal", user?.initials ?? "IB"), [user]);
  const link = `ibal.app/j/${code}`;
  const senderFirst = user?.name.split(" ")[0] ?? "A friend";

  const personal = note.replace(/:$/, `, ${first}.`);

  const shareText = `${personal} — ${link}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
      say(`The invitation carries ${first}'s name — copy is yours`, "noor");
    } catch {
      say(shareText, "ok");
    }
  };

  const send = async () => {
    try {
      if (typeof navigator !== "undefined" && "share" in navigator) {
        await navigator.share({ title: "IBAL", text: shareText, url: `https://${link}` });
        return;
      }
      throw new Error("no-share");
    } catch (err) {
      if (err instanceof Error && err.message === "no-share") void copy();
    }
  };

  const card = (): ShareSpec => ({
    id: "invite",
    eyebrow: "AN INVITATION",
    title: "Come learn beside me",
    sub: `A quiet room for Qurʾān, Arabic and the classical sciences — ${senderFirst} is already inside.`,
    ar: "السَّلَامُ عَلَيْكُم",
    statLabel: "ONE LAMP LIGHTS ANOTHER",
  });

  return (
    <>
      <Sheet open={open} onClose={onClose} title="Call someone to the light">
        <div className="flex flex-col gap-5 pb-4">
          {/* the loop, in one line */}
          <div className="rounded-[var(--r-md)] px-5 py-4" style={{ background: "rgba(239,230,209,0.05)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.16)" }}>
            <p className="flex items-center gap-2 text-[0.86rem] leading-[1.6] text-[var(--l-80)]">
              <NoorDot size={7} />
              Learning grows when it is shared — one invitation, one more lamp.
            </p>
          </div>

          {/* who is being called */}
          <div>
            <p className="mono mb-2.5 text-[0.5rem] tracking-[0.16em] text-[var(--l-20)]">WHO ARE YOU CALLING?</p>
            <div className="flex flex-wrap gap-2">
              {INVITE_AUDIENCES.map((a) => {
                const on = a.id === audience.id;
                return (
                  <button
                    key={a.id}
                    onClick={() => setAudience(a)}
                    aria-pressed={on}
                    className={`flex min-h-[42px] flex-col items-start rounded-[var(--r-sm)] px-4 py-2 text-left transition-all ${on ? "text-[var(--noor)]" : "text-[var(--l-60)] hover:text-[var(--l-100)]"}`}
                    style={{ boxShadow: on ? "inset 0 0 0 1px rgba(239,230,209,0.34)" : "inset 0 0 0 1px var(--l-06)" }}
                  >
                    <span className="text-[0.82rem] font-medium">{a.label}</span>
                    <span className="mono mt-0.5 text-[0.44rem] tracking-[0.1em] text-[var(--l-20)]">{a.note.toUpperCase()}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* their name — the invitation is personal or it is nothing */}
          <div>
            <p className="mono mb-2.5 text-[0.5rem] tracking-[0.16em] text-[var(--l-20)]">THEIR NAME</p>
            <input
              value={theirName}
              onChange={(e) => setTheirName(e.target.value)}
              placeholder="Who is this for?"
              aria-label="The person you are inviting"
              className="w-full rounded-[var(--r-sm)] bg-[var(--s-2)] px-4 py-3 text-[0.9rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
              style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
            />
          </div>

          {/* the words */}
          <div>
            <p className="mono mb-2.5 text-[0.5rem] tracking-[0.16em] text-[var(--l-20)]">YOUR WORDS — EDIT THEM FREELY</p>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={4}
              aria-label="Your invitation note"
              className="w-full resize-none rounded-[var(--r-sm)] bg-[var(--s-2)] px-4 py-3 text-[0.86rem] leading-[1.7] text-[var(--l-80)] outline-none"
              style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
            />
            <p className="mono mt-2 flex items-center gap-1.5 text-[0.48rem] tracking-[0.12em] text-[var(--l-20)]">
              <Sparkles size={9} color="var(--noor)" /> NOOR WILL MEET THEM AT THE DOOR WITH THEIR OWN FIRST STEP
            </p>
          </div>

          {/* the link — honest, personal, one per seeker */}
          <div className="flex items-center justify-between rounded-[var(--r-sm)] px-4 py-3" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
            <span className="mono truncate text-[0.62rem] tracking-[0.1em] text-[var(--noor-deep)]">{link}</span>
            <span className="mono shrink-0 text-[0.44rem] tracking-[0.14em] text-[var(--l-20)]">YOUR KEY</span>
          </div>

          {/* the three hands */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={send}
              className="flex min-h-[50px] flex-1 items-center justify-center gap-2.5 rounded-full text-[0.86rem] font-medium text-black transition-all hover:scale-[1.01] active:scale-[0.98]"
              style={{ background: "var(--l-100)", boxShadow: "0 0 30px -8px rgba(239,230,209,0.55)" }}
            >
              <Share2 size={14} /> Send the invitation
            </button>
            <button
              onClick={copy}
              aria-label="Copy the invitation"
              className="glass glass--veil flex h-[50px] w-[50px] items-center justify-center rounded-full text-[var(--l-60)] transition-all hover:bg-[rgba(255,255,255,0.08)] active:scale-95"
            >
              {copied ? <Check size={15} color="var(--ok)" /> : <Copy size={15} />}
            </button>
            <button
              onClick={() => setCardSpec(card())}
              className="glass glass--veil flex min-h-[50px] items-center gap-2.5 rounded-full px-5 text-[0.82rem] text-[var(--l-100)] transition-all hover:bg-[rgba(255,255,255,0.08)] active:scale-[0.98]"
            >
              <Sparkles size={14} color="var(--noor)" /> Make it a card
            </button>
          </div>
        </div>
      </Sheet>

      <ShareCardSheet open={!!cardSpec} onClose={() => setCardSpec(null)} spec={cardSpec} />
    </>
  );
}

/* the quiet entry — a small door on any surface that invites */
export function InviteDoorButton({
  onClick, label = "Invite someone", tone = "veil",
}: {
  onClick: () => void;
  label?: string;
  tone?: "veil" | "solid";
}) {
  return (
    <motion.button
      whileHover={{ y: -2 }}
      transition={{ duration: DUR.swift, ease: EASE.glide }}
      onClick={onClick}
      className={`flex min-h-[48px] items-center gap-2.5 rounded-full px-5 text-[0.82rem] transition-all active:scale-[0.98] ${
        tone === "solid"
          ? "font-medium text-black"
          : "glass glass--veil text-[var(--l-100)] hover:bg-[rgba(255,255,255,0.08)]"
      }`}
      style={tone === "solid" ? { background: "var(--l-100)", boxShadow: "0 0 30px -8px rgba(239,230,209,0.55)" } : undefined}
    >
      <Sparkles size={13} color={tone === "solid" ? "var(--noor-deep)" : "var(--noor)"} /> {label}
    </motion.button>
  );
}
