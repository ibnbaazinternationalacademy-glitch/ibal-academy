"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FlaskConical, Fingerprint, Copy, X, UserPlus, Gift } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";

/* ============================================================
   THE TEST BUILD'S OWN BADGES — honest, small, out of the way.

   EXPERIMENTAL BANNER: every live surface says plainly that
   this is an early test build — testers deserve to know the
   ground is new, and the builders deserve their patience.

   STREAM ID CHIP: the broadcast's own name, shown while the
   hall is open; one tap puts it on the clipboard.

   LIVE SIGN-UP PROMPT: while the stream runs, guests are
   invited to make an account (unlock chat, seat, replays) and
   signed-in hands are invited to bring a friend — both are the
   growth the test run exists to measure. Dismissed for the
   session, never nagged.
   ============================================================ */

const DISMISS_KEY = "ibal.experimental.dismissed";

function sessionDismissed(key: string): boolean {
  try { return sessionStorage.getItem(key) === "1"; } catch { return false; }
}

function dismissForSession(key: string): void {
  try { sessionStorage.setItem(key, "1"); } catch { /* private mode */ }
}

/* the honest copy path, shared by the chip */
const legacyCopy = (text: string): boolean => {
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch { return false; }
};

export function ExperimentalBanner({ compact = false }: { compact?: boolean }) {
  const [gone, setGone] = useState(() => sessionDismissed(DISMISS_KEY));
  if (gone) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: DUR.glide, ease: EASE.rise }}
      className="flex items-center gap-2.5 rounded-full pl-3.5 pr-2 py-1.5"
      style={{ background: "rgba(216,184,120,0.10)", boxShadow: "inset 0 0 0 1px rgba(216,184,120,0.32)" }}
      role="status"
    >
      <FlaskConical size={12} color="var(--warn)" className="shrink-0" />
      <span className="mono text-[0.52rem] tracking-[0.14em] text-[var(--warn)]">
        {compact ? "EXPERIMENTAL BUILD" : "EXPERIMENTAL — EARLY TEST BUILD · ROUGH EDGES EXPECTED, REPORT WELCOME"}
      </span>
      <button
        onClick={() => { dismissForSession(DISMISS_KEY); setGone(true); }}
        aria-label="Dismiss the experimental note"
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
      >
        <X size={11} />
      </button>
    </motion.div>
  );
}

export function StreamIdChip({ streamId, onToast }: { streamId: string | null | undefined; onToast: (t: string, tone?: "ok" | "noor" | "live") => void }) {
  if (!streamId) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(streamId);
      onToast(`${streamId} is on your clipboard — quote it when something wobbles`, "noor");
      return;
    } catch { /* the engine refused — the legacy path below */ }
    if (legacyCopy(streamId)) onToast(`${streamId} is on your clipboard`, "noor");
    else onToast(`Copy it by hand: ${streamId}`, "ok");
  };
  return (
    <button
      onClick={copy}
      aria-label={`Copy the stream ID ${streamId}`}
      className="mono flex items-center gap-1.5 rounded-full px-3 py-2.5 text-[0.52rem] tracking-[0.14em] text-[var(--l-60)] transition-colors hover:text-[var(--noor)]"
      style={{ background: "rgba(0,0,0,0.4)", backdropFilter: "blur(10px)" }}
    >
      <Fingerprint size={11} color="var(--noor-deep)" /> {streamId}
      <Copy size={10} />
    </button>
  );
}

/* the prompt's dismissal lives per session and per mode */
const PROMPT_KEY = "ibal.signupPrompt.dismissed";

/** Whether the hand already sent this session's prompt away — the
 *  screens ask so their layout can breathe accordingly. */
export function signupPromptDismissed(): boolean {
  return sessionDismissed(PROMPT_KEY);
}

export function LiveSignupPrompt({
  guest,
  onSignUp,
  onInvite,
  onDismiss,
}: {
  guest: boolean;
  onSignUp: () => void;
  onInvite: () => void;
  onDismiss?: () => void;
}) {
  const [gone, setGone] = useState(() => sessionDismissed(PROMPT_KEY));
  if (gone) return null;
  const sendAway = () => { dismissForSession(PROMPT_KEY); setGone(true); onDismiss?.(); };
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 10 }}
        transition={{ duration: DUR.glide, ease: EASE.rise }}
        className="pointer-events-auto w-[min(320px,88vw)] rounded-[var(--r-md)] p-3.5"
        style={{ background: "rgba(2,2,3,0.78)", backdropFilter: "blur(14px)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.14), 0 24px 50px -22px rgba(0,0,0,0.9)" }}
        role="complementary"
        aria-label="Sign up during the early test"
      >
        <div className="flex items-start justify-between gap-2">
          <p className="mono text-[0.5rem] tracking-[0.16em] text-[var(--noor-deep)]">
            {guest ? "EARLY TEST · THE FULL HALL" : "TEST PILOT · THANK YOU"}
          </p>
          <button
            onClick={sendAway}
            aria-label="Dismiss the sign-up prompt"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
          >
            <X size={11} />
          </button>
        </div>
        <p className="mt-1.5 text-[0.8rem] leading-[1.55] text-[var(--l-60)]">
          {guest
            ? "You're watching as a guest. Sign up to speak in the room, hold your seat, and open the replay shelf when tonight's gathering is kept."
            : "This run is how the hall gets good. Bring one friend in with your own link — every arrival teaches us where the door creaks."}
        </p>
        <button
          onClick={guest ? onSignUp : onInvite}
          className="mono mt-3 flex min-h-[40px] w-full items-center justify-center gap-2 rounded-full text-[0.56rem] tracking-[0.14em] text-black transition-transform active:scale-[0.98]"
          style={{ background: "var(--noor)" }}
        >
          {guest ? <UserPlus size={12} /> : <Gift size={12} />}
          {guest ? "SIGN UP — UNLOCK THE FULL HALL" : "INVITE A FRIEND — YOUR OWN LINK"}
        </button>
      </motion.div>
    </AnimatePresence>
  );
}
