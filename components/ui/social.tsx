"use client";

import { useState } from "react";
import { BadgeCheck, Send, Sparkles, MoreHorizontal } from "lucide-react";
import { Avatar, Button } from "./controls";
import { NoorDot } from "@/components/noor/NoorOrb";

/* ============================================================
   PROFILE — a person presented like a place: calm, lit, exact.
   ============================================================ */

export function ProfileCard() {
  const [following, setFollowing] = useState(false);
  return (
    <div className="glass glass--prism grain relative overflow-hidden rounded-[var(--r-xl)] p-8 md:p-10">
      {/* personal ambient */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-44"
        style={{ background: "radial-gradient(70% 100% at 50% 0%, rgba(239,230,209,0.10), transparent 75%)" }}
      />
      <div className="relative flex flex-col items-center text-center">
        <div className="relative">
          <Avatar initials="MK" size={92} tone="noor" />
          <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full" style={{ background: "var(--s-3)", boxShadow: "0 0 0 1px rgba(255,255,255,0.14)" }}>
            <BadgeCheck size={13} color="var(--noor)" />
          </span>
        </div>

        <h3 className="serif mt-6 text-[2rem] leading-tight text-[var(--l-100)]">
          Maryam Khalil
        </h3>
        <p className="ar mt-1.5 text-[1.05rem] text-[var(--l-40)]">مريم خليل</p>
        <p className="mono mt-3 text-[0.62rem] tracking-[0.2em] text-[var(--l-40)]">
          @MARYAM.KHALIL · INSTRUCTOR OF ARABIC MORPHOLOGY
        </p>

        <p className="mt-5 max-w-[46ch] text-[0.9rem] leading-[1.75] text-[var(--l-60)]">
          Teaching the architecture of Arabic for eleven years. Classes move
          slowly, end early, and never skip a question.
        </p>

        {/* stats — numerals in serif italic, light held in numbers */}
        <div className="mt-8 flex w-full items-center justify-center">
          {[
            ["12.4K", "STUDENTS"],
            ["8", "COURSES"],
            ["4.9", "RATING"],
          ].map(([n, l], i) => (
            <div key={l} className={`flex flex-col items-center px-9 ${i === 1 ? "border-x border-[var(--l-06)]" : ""}`}>
              <span className="serif italic text-[1.8rem] text-[var(--noor-deep)]">{n}</span>
              <span className="mono mt-1 text-[0.56rem] tracking-[0.22em] text-[var(--l-20)]">{l}</span>
            </div>
          ))}
        </div>

        <div className="mt-9 flex items-center gap-3.5">
          <button
            onClick={() => setFollowing(!following)}
            className={`rounded-full px-6 py-2.5 text-[0.86rem] font-medium transition-all duration-300 active:scale-[0.98] ${
              following
                ? "glass glass--veil text-[var(--l-100)]"
                : "luminous bg-[var(--l-100)] text-black hover:scale-[1.025] hover:shadow-[0_0_36px_-6px_rgba(239,230,209,0.55)]"
            }`}
          >
            {following ? "Following ✓" : "Follow"}
          </button>
          <Button variant="noor">Message</Button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   MESSAGING — conversation as two currents of light.
   ============================================================ */

const THREADS = [
  { i: "ZM", n: "Zayd M.", s: "Shall we review lesson 12 before Thursday?", t: "2M", unread: true },
  { i: "LT", n: "Lina T.", s: "Noor’s notes from the halaqah are attached.", t: "1H", unread: false },
  { i: "AH", n: "Abdulrahman H.", s: "Jazakallahu khayran — see you in class.", t: "3H", unread: false },
];

const BUBBLES = [
  { me: false, text: "Salaam — is the review session still open for two more students?" },
  { me: true, text: "Wa alaykum as-salam. Yes — Thursday after Maghrib, same room." },
  { me: false, text: "Perfect. I’ll bring my notes from Noor this time." },
];

export function Messaging() {
  return (
    <div className="glass grain flex h-[560px] overflow-hidden rounded-[var(--r-lg)]">
      {/* conversation list */}
      <div className="hidden w-[280px] shrink-0 flex-col border-r border-[var(--l-06)] md:flex">
        <div className="flex items-center justify-between px-6 pt-6 pb-4">
          <h4 className="text-[1.02rem] font-medium text-[var(--l-100)]">Messages</h4>
          <MoreHorizontal size={16} color="var(--l-20)" />
        </div>
        <div className="hairline mx-4" />
        {THREADS.map((c) => (
          <button
            key={c.n}
            className={`flex items-center gap-3.5 px-5 py-4 text-left transition-colors duration-300 hover:bg-[rgba(255,255,255,0.03)] ${
              c.n === "Zayd M." ? "bg-[rgba(255,255,255,0.045)]" : ""
            }`}
            style={c.n === "Zayd M." ? { boxShadow: "inset 0 1px 0 rgba(255,255,255,0.08), inset -2px 0 0 var(--noor)" } : undefined}
          >
            <Avatar initials={c.i} size={38} tone={c.unread ? "noor" : "default"} />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2">
                <span className="truncate text-[0.84rem] font-medium text-[var(--l-100)]">{c.n}</span>
                <span className="mono shrink-0 text-[0.56rem] text-[var(--l-20)]">{c.t}</span>
              </span>
              <span className="mt-1 block truncate text-[0.76rem] text-[var(--l-40)]">{c.s}</span>
            </span>
            {c.unread && <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: "var(--noor)", boxShadow: "0 0 10px rgba(239,230,209,0.7)" }} />}
          </button>
        ))}
      </div>

      {/* active thread */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-3.5 border-b border-[var(--l-06)] px-6 py-4.5">
          <Avatar initials="ZM" size={38} />
          <div className="min-w-0">
            <p className="flex items-center gap-2.5 text-[0.9rem] font-medium text-[var(--l-100)]">
              Zayd M.
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--ok)" }} />
                <span className="mono text-[0.56rem] tracking-[0.16em] text-[var(--l-20)]">ONLINE</span>
              </span>
            </p>
            <p className="mono mt-0.5 text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">AR + EN · MORPHOLOGY CIRCLE</p>
          </div>
        </div>

        {/* bubbles */}
        <div className="flex flex-1 flex-col justify-end gap-4 overflow-hidden px-6 py-6">
          {BUBBLES.map((b, idx) => (
            <div key={idx} className={`flex ${b.me ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[76%] rounded-[18px] px-4.5 py-3 text-[0.88rem] leading-[1.6] ${
                  b.me
                    ? "text-[var(--l-100)]"
                    : "glass glass--veil !rounded-bl-md text-[var(--l-80)]"
                }`}
                style={
                  b.me
                    ? {
                        background: "linear-gradient(180deg, var(--s-5), var(--s-4))",
                        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.16), 0 0 24px -10px rgba(239,230,209,0.22)",
                        borderTopRightRadius: 6,
                      }
                    : undefined
                }
              >
                {b.text}
              </div>
            </div>
          ))}
          {/* Noor whisper — presence in the conversation */}
          <div className="flex items-center gap-2.5 pl-1">
            <NoorDot size={8} />
            <span className="mono text-[0.58rem] tracking-[0.16em] text-[var(--l-20)]">
              NOOR CAN DRAFT A REPLY · OPENS ON TAP
            </span>
          </div>
        </div>

        {/* composer */}
        <div className="border-t border-[var(--l-06)] px-5 py-4">
          <div className="flex items-center gap-3 rounded-full border border-[var(--l-06)] bg-[var(--s-2)] px-5 py-2.5 transition-colors duration-300 focus-within:border-[rgba(239,230,209,0.3)]" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06)" }}>
            <input
              placeholder="Write with light…"
              className="min-w-0 flex-1 bg-transparent text-[0.88rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
            />
            <button
              className="flex h-9 w-9 items-center justify-center rounded-full transition-transform duration-300 hover:scale-105"
              style={{ background: "var(--l-100)", boxShadow: "0 0 20px -4px rgba(239,230,209,0.5)" }}
              aria-label="Send"
            >
              <Send size={14} color="#000" />
            </button>
          </div>
          <div className="mt-2.5 flex items-center gap-2 pl-4">
            <Sparkles size={11} color="var(--noor)" />
            <span className="mono text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">
              DRAFT WITH NOOR · TRANSLATE · ATTACH NOTES
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
