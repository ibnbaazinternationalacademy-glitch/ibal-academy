"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Award, BadgeCheck, Search, X } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { fmtDate } from "@/lib/numerals";
import { verifyCertificateSerial, type VerifiedCert } from "@/lib/cloud";
import { NoorOrb } from "@/components/chrome/Wordmark";

/* ============================================================
   THE VERIFY DESK — anyone may ask whether a serial is real.

   The database answers with the record it holds or with nothing
   (verify_certificate, granted even to guests — 0011). No copy
   here is invented: a serial that is not on the ledger reads
   as exactly that.
   ============================================================ */

export default function VerifyScreen({ serial }: { serial?: string }) {
  const { go, arabicNumerals } = useIBAL();
  const [draft, setDraft] = useState(serial ?? "");
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState<VerifiedCert | null>(null);
  const [asked, setAsked] = useState(false);

  const ask = useCallback(async (s: string) => {
    const trimmed = s.trim();
    if (!trimmed) return;
    setAsking(true);
    setAsked(false);
    const r = await verifyCertificateSerial(trimmed);
    setAnswer(r);
    setAsking(false);
    setAsked(true);
  }, []);

  /* a serial arriving on the link is asked once, immediately */
  useEffect(() => {
    if (serial && serial.trim()) void ask(serial);
  }, [serial, ask]);

  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-[560px] flex-col gap-8 pt-6">
      <div className="flex items-center justify-between">
        <button onClick={() => go("home")} className="mono flex items-center gap-2 text-[0.62rem] tracking-[0.16em] text-[var(--l-20)] transition-colors hover:text-[var(--l-60)]">
          ← THE ACADEMY
        </button>
        <span className="kicker">VERIFY</span>
      </div>

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.rise, ease: EASE.rise }} className="flex flex-col gap-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full glow-warm" style={{ background: "rgba(239,230,209,0.08)" }} aria-hidden>
            <Award size={22} color="var(--noor)" />
          </span>
          <h1 className="serif text-[1.9rem] leading-tight text-[var(--l-100)]">The verification desk.</h1>
          <p className="max-w-[46ch] text-[0.9rem] leading-[1.75] text-[var(--l-40)]">
            A serial is a promise the platform itself keeps. Ask for any one of them — the desk answers with the record it holds, and with nothing else.
          </p>
        </div>

        <form
          onSubmit={(e) => { e.preventDefault(); void ask(draft); }}
          className="flex items-center gap-3 rounded-full px-2 py-2 pl-6"
          style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.18)", background: "rgba(255,255,255,0.02)" }}
        >
          <Search size={15} className="shrink-0 text-[var(--l-20)]" />
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="IBAL-2026-XXXXXXXX"
            aria-label="Certificate serial"
            className="mono w-full bg-transparent text-[0.86rem] tracking-[0.08em] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
          />
          <button
            type="submit"
            disabled={asking || !draft.trim()}
            className="min-h-[44px] shrink-0 rounded-full px-6 text-[0.72rem] font-medium text-black disabled:opacity-50"
            style={{ background: "var(--l-100)" }}
          >
            {asking ? "ASKING…" : "ASK"}
          </button>
        </form>

        {asked && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.glide, ease: EASE.rise }}>
            {answer?.valid ? (
              <div className="grain relative overflow-hidden rounded-[var(--r-lg)] p-7 text-center" style={{ background: "linear-gradient(180deg, var(--s-2), var(--s-void))", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.4), inset 0 0 0 9px rgba(2,2,3,0.92), inset 0 0 0 10px rgba(239,230,209,0.22), 0 30px 90px -30px rgba(0,0,0,0.9)" }}>
                <div aria-hidden className="absolute inset-0" style={{ background: "radial-gradient(52% 40% at 50% 0%, rgba(239,230,209,0.10), transparent 70%)" }} />
                <div className="relative flex flex-col items-center gap-3">
                  <p className="mono flex items-center gap-2 text-[0.6rem] tracking-[0.24em] text-[var(--noor-deep)]">
                    <BadgeCheck size={14} /> THE LEDGER HOLDS THIS ONE
                  </p>
                  <p className="serif text-[1.6rem] text-[var(--l-100)]">{answer.student}</p>
                  <p className="text-[0.9rem] leading-[1.8] text-[var(--l-60)]">
                    completed <span className="font-medium text-[var(--l-100)]">{answer.title}</span>
                  </p>
                  <div className="mono mt-2 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[0.54rem] tracking-[0.18em] text-[var(--l-40)]">
                    <span>SERIAL · {answer.serial}</span>
                    <span>GRADE · {answer.grade ?? "COMPLETE"}</span>
                    <span>TEACHER · {answer.teacher ?? "—"}</span>
                    <span>ISSUED · {answer.issuedAt ? fmtDate(answer.issuedAt, arabicNumerals) : "—"}</span>
                  </div>
                  <div className="mt-3 flex items-center gap-2" aria-hidden>
                    <span className="hairline w-12" />
                    <NoorOrb size={8} />
                    <span className="hairline w-12" />
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 rounded-[var(--r-md)] p-7 text-center" style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.14)" }}>
                <X size={18} className="text-[var(--warn)]" />
                <p className="serif text-[1.25rem] text-[var(--l-100)]">The ledger holds no such serial.</p>
                <p className="max-w-[44ch] text-[0.85rem] leading-[1.7] text-[var(--l-40)]">
                  This is the platform&apos;s own answer, not a judgement on any hand — check the serial&apos;s spelling against the certificate, and ask again.
                </p>
              </div>
            )}
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
