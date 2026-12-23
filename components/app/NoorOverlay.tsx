"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUp, X } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { useModal } from "./kit";
import NoorOrb from "@/components/noor/NoorOrb";
import { NOOR_TOOLS } from "@/lib/data-core";

/* ============================================================
   NOOR — the threshold. This overlay is a door, not a mind.

   THE HONESTY LAW: no answer is composed here. The quick
   overlay captures a question — typed, or chosen from the
   real tool prompts — and carries it into the Noor workspace,
   where the actual intelligence (reasoning over the account's
   real ledgers, honest model stamps, real sources) answers.
   Nothing is streamed, simulated, or invented on the way.
   ============================================================ */

export default function NoorOverlay() {
  const { noorOpen, setNoorOpen, user, noorSeed, setNoorSeed, go, route } = useIBAL();
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const modalRef = useModal(noorOpen, close);

  /* a whisper's question arrives already written — you only send it */
  useEffect(() => {
    if (noorOpen && noorSeed) {
      setInput(noorSeed);
      setNoorSeed(null);
    }
  }, [noorOpen, noorSeed, setNoorSeed]);

  /* the field focuses itself — a door that opens facing you */
  useEffect(() => {
    if (noorOpen) {
      const t = setTimeout(() => inputRef.current?.focus(), DUR.cinematic * 1000 * 0.6);
      return () => clearTimeout(t);
    }
    setInput("");
  }, [noorOpen]);

  function close() {
    setNoorOpen(false);
  }

  /* the handoff — the question is carried, never answered here */
  const handOff = (q: string) => {
    const text = q.trim();
    if (!text) return;
    setNoorSeed(text);
    close();
    if (route !== "noor") go("noor");
  };

  return (
    <AnimatePresence>
      {noorOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.25, ease: EASE.swift } }}
          transition={{ duration: 0.4 }}
          className="fixed inset-0 z-[85] overflow-hidden"
        >
          <button className="absolute inset-0 bg-black/70 backdrop-blur-2xl" onClick={close} aria-label="Close Noor" tabIndex={-1} />
          <motion.div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-label="Noor — carry a question to the workspace"
            tabIndex={-1}
            initial={{ y: 40, scale: 0.985, opacity: 0, filter: "blur(14px)" }}
            animate={{ y: 0, scale: 1, opacity: 1, filter: "blur(0px)" }}
            exit={{ y: 30, scale: 0.99, opacity: 0, filter: "blur(8px)", transition: { duration: 0.26, ease: EASE.swift } }}
            transition={{ duration: DUR.cinematic, ease: EASE.rise }}
            className="pb-safe absolute inset-x-0 bottom-0 top-0 mx-auto flex w-full max-w-[640px] flex-col justify-center px-4 pb-8 outline-none md:px-6"
          >
            <div className="glass glass--prism grain rounded-[var(--r-xl)] p-7 md:p-9">
              {/* the presence */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <NoorOrb size={40} state="idle" />
                  <div>
                    <p className="flex items-center gap-2.5 text-[1.02rem] font-medium text-[var(--l-100)]">
                      Noor
                      <span className="mono rounded-md border border-[var(--l-10)] px-2 py-0.5 text-[0.5rem] tracking-[0.18em] text-[var(--l-40)]">IBAL INTELLIGENCE</span>
                    </p>
                    <p className="mono mt-1 text-[0.56rem] tracking-[0.16em] text-[var(--l-20)]">ASK HERE · ANSWERED IN THE WORKSPACE · SOURCES CITED</p>
                  </div>
                </div>
                <button onClick={close} className="glass glass--veil flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)]" aria-label="Close Noor">
                  <X size={15} color="var(--l-60)" />
                </button>
              </div>

              {/* the question — carried whole, answered honestly */}
              <form
                className="glass glass--veil mt-6 flex items-end gap-3 rounded-[var(--r-lg)] p-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  handOff(input);
                }}
              >
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      handOff(input);
                    }
                  }}
                  rows={Math.min(4, Math.max(1, Math.ceil(input.length / 46)))}
                  placeholder="Ask Noor anything — the question is carried into the workspace and answered with sources…"
                  aria-label="Your question for Noor"
                  className="max-h-[120px] min-h-[44px] flex-1 resize-none bg-transparent px-2.5 py-3 text-[0.92rem] leading-[1.7] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
                />
                <button
                  type="submit"
                  disabled={!input.trim()}
                  aria-label="Carry the question to the Noor workspace"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-all duration-300 disabled:opacity-35"
                  style={{ background: input.trim() ? "var(--l-100)" : "rgba(255,255,255,0.08)" }}
                >
                  <ArrowUp size={16} color={input.trim() ? "var(--s-2)" : "var(--l-40)"} />
                </button>
              </form>

              {/* the tools — real prompts, each carried the same honest way */}
              <div className="mt-6">
                <p className="mono text-[0.52rem] tracking-[0.2em] text-[var(--l-20)]">CARRY ONE OF NOOR&apos;S TOOLS INTO THE WORKSPACE</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {NOOR_TOOLS.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => handOff(t.label)}
                      className="mono rounded-full border border-[var(--l-10)] px-3.5 py-2 text-[0.56rem] tracking-[0.12em] text-[var(--l-60)] transition-colors hover:border-[rgba(239,230,209,0.3)] hover:text-[var(--noor)]"
                    >
                      {t.label.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <p className="mono mt-7 text-[0.54rem] leading-[1.9] tracking-[0.14em] text-[var(--l-20)]">
                {user?.name && user.name !== "Guest" ? `${user.name.toUpperCase()} · ` : ""}THE WORKSPACE OPENS WITH YOUR QUESTION IN THE FIELD — NOTHING IS ANSWERED FROM A SCRIPT.
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
