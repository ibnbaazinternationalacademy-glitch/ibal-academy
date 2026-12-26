"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, Eye, EyeOff, X } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { signIn, signUp, currentIdentity } from "@/lib/auth";
import { pullOwnProfile } from "@/lib/cloud";
import { useIBAL } from "@/lib/store";
import type { User } from "@/lib/store";

/* ============================================================
   THE PUBLIC DOOR — a guest who wants to speak is invited in
   without leaving the broadcast. Sign in, or make an account;
   below both, the invitation to simply keep watching — the
   stream never pauses behind this sheet.
   ============================================================ */

export default function AuthSheet({
  open,
  onClose,
  intent,
}: {
  open: boolean;
  onClose: () => void;
  intent: string; /* what the hand was reaching for — said back to them */
}) {
  const { toast, arrivePublic, bindIdentity } = useIBAL();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const go = async () => {
    if (busy) return;
    setError(null);
    const em = email.trim();
    if (!em || !password) { setError("An email and a password open this door."); return; }
    if (mode === "signup" && !name.trim()) { setError("Write your name — the room greets you by it."); return; }
    setBusy(true);
    const res = mode === "signin"
      ? await signIn(em, password)
      : await signUp(em, password, name.trim());
    setBusy(false);
    if (!res.ok) { setError(res.error); return; }
    if (mode === "signup" && res.needsEmailConfirm) {
      setError("The letter is on its way — confirm the address, then return here; the stream waits.");
      return;
    }
    const id = await currentIdentity();
    if (id) {
      /* the server's own row speaks first: the role the platform granted
         (teacher opens the hall) and the name it keeps — the inputs only
         fill what the server does not know yet */
      const prof = await pullOwnProfile().catch(() => null);
      const nm = prof?.name ?? id.name ?? name.trim() ?? em.split("@")[0];
      const u: User = {
        id: id.id,
        email: id.email,
        guest: false,
        name: nm,
        initials: nm.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase(),
        ar: "",
        role: (prof?.role as User["role"]) ?? "student",
        interests: [],
        arabicLevel: "reading",
        goalMinutes: 30,
        institution: null,
        intention: "understand",
      };
      arrivePublic(u);
      bindIdentity(id);
      toast(`Welcome, ${u.name} — ${intent.toLowerCase()} is yours now`, "noor");
      onClose();
    } else {
      setError("The door did not open — try once more.");
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: DUR.swift }}
          className="fixed inset-0 z-[90] flex items-end justify-center bg-[rgba(0,0,0,0.55)] backdrop-blur-[6px] sm:items-center"
          onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
          role="dialog"
          aria-label="Sign in to join the room"
        >
          <motion.div
            initial={{ y: 40, opacity: 0, filter: "blur(8px)" }}
            animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
            exit={{ y: 30, opacity: 0, filter: "blur(6px)" }}
            transition={{ duration: DUR.glide, ease: EASE.rise }}
            className="glass glass--prism m-3 w-full max-w-[400px] rounded-[var(--r-lg)] p-6"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="kicker !text-[0.54rem]">THE BROADCAST IS YOURS TO JOIN</p>
                <h2 className="serif mt-2 text-[1.3rem] text-[var(--l-100)]">
                  {mode === "signin" ? "Sign in" : "Create your account"}
                </h2>
                <p className="mt-1.5 text-[0.82rem] leading-[1.6] text-[var(--l-40)]">
                  {intent} — it takes an account to {intent.toLowerCase()}.
                </p>
              </div>
              <button onClick={onClose} aria-label="Keep watching as a guest" className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--l-40)] transition-colors hover:bg-[rgba(255,255,255,0.06)] hover:text-[var(--l-100)]">
                <X size={15} />
              </button>
            </div>

            <div className="mt-5 flex flex-col gap-3">
              {mode === "signup" && (
                <label className="flex flex-col gap-1.5">
                  <span className="mono text-[0.52rem] tracking-[0.16em] text-[var(--l-40)]">YOUR NAME</span>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    autoComplete="name"
                    aria-label="Your name"
                    className="rounded-[var(--r-sm)] border border-[var(--l-06)] bg-[rgba(255,255,255,0.03)] px-3.5 py-3 text-[0.9rem] text-[var(--l-100)] outline-none transition-shadow focus:border-[rgba(239,230,209,0.4)]"
                  />
                </label>
              )}
              <label className="flex flex-col gap-1.5">
                <span className="mono text-[0.52rem] tracking-[0.16em] text-[var(--l-40)]">EMAIL</span>
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  type="email"
                  autoComplete="email"
                  className="rounded-[var(--r-sm)] border border-[var(--l-06)] bg-[rgba(255,255,255,0.03)] px-3.5 py-3 text-[0.9rem] text-[var(--l-100)] outline-none transition-shadow focus:border-[rgba(239,230,209,0.4)]"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="mono text-[0.52rem] tracking-[0.16em] text-[var(--l-40)]">PASSWORD</span>
                <div className="relative">
                  <input
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    type={showPw ? "text" : "password"}
                    autoComplete={mode === "signin" ? "current-password" : "new-password"}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) go(); }}
                    className="w-full rounded-[var(--r-sm)] border border-[var(--l-06)] bg-[rgba(255,255,255,0.03)] px-3.5 py-3 pr-12 text-[0.9rem] text-[var(--l-100)] outline-none transition-shadow focus:border-[rgba(239,230,209,0.4)]"
                  />
                  <button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? "Hide password" : "Show password"} className="absolute right-1 top-1 flex h-10 w-10 items-center justify-center rounded-full text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]">
                    {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </label>
            </div>

            {error && <p className="mt-3 text-[0.8rem] leading-[1.55] text-[var(--warn)]">{error}</p>}

            <button
              onClick={go}
              disabled={busy}
              className="mono mt-5 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full text-[0.62rem] tracking-[0.16em] text-black transition-transform active:scale-[0.98] disabled:opacity-50"
              style={{ background: "var(--l-100)" }}
            >
              {busy ? "OPENING…" : mode === "signin" ? "SIGN IN" : "CREATE ACCOUNT"} <ChevronRight size={13} />
            </button>

            <button
              onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(null); }}
              className="mono mt-3 w-full text-center text-[0.56rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--noor)]"
            >
              {mode === "signin" ? "NEW HERE — CREATE AN ACCOUNT" : "ALREADY HAVE ONE — SIGN IN"}
            </button>

            <button
              onClick={onClose}
              className="mono mt-4 w-full border-t border-[var(--l-06)] pt-4 text-center text-[0.56rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--l-80)]"
            >
              CONTINUE WATCHING — THE STREAM NEVER PAUSED
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
