"use client";

import { useState } from "react";
import { Heart, MessageCircle, Share2, Play, MoreHorizontal, Check } from "lucide-react";
import { Reveal } from "@/lib/motion";
import { Avatar, Chip, Button } from "./controls";

/* ============================================================
   COURSE CARD — a lesson is a place light has entered.
   ============================================================ */

export function CourseCard() {
  const [progress] = useState(64);
  return (
    <div className="glass grain group relative cursor-default overflow-hidden rounded-[var(--r-lg)] p-7 transition-all duration-500 hover:-translate-y-1.5 hover:shadow-[0_40px_90px_-40px_rgba(0,0,0,0.9),0_0_60px_-24px_rgba(239,230,209,0.25)] md:p-8">
      <div className="flex items-center justify-between gap-4">
        <Chip tone="noor">TAFSĪR · FOUNDATION</Chip>
        <span className="mono text-[0.64rem] tracking-[0.16em] text-[var(--l-20)]">LESSON 12 / 24</span>
      </div>

      <div className="mt-6 flex items-baseline justify-between gap-6">
        <h3 className="serif text-[1.75rem] leading-[1.15] text-[var(--l-100)]">
          The Night Surah: Light in Sūrah al-Mulk
        </h3>
        <span className="ar shrink-0 text-[1.3rem] text-[var(--l-40)]">سورة الملك</span>
      </div>

      <p className="mt-3 max-w-[56ch] text-[0.88rem] leading-[1.7] text-[var(--l-40)]">
        Verse by verse through the sūrah of stillness — with Noor tracing each
        theme back to the classical sources.
      </p>

      {/* progress — light filling a vessel */}
      <div className="mt-7">
        <div className="flex items-baseline justify-between">
          <span className="mono text-[0.62rem] tracking-[0.2em] text-[var(--l-40)]">PROGRESS</span>
          <span className="serif italic text-[1.05rem] text-[var(--noor-deep)]">{progress}%</span>
        </div>
        <div className="mt-2.5 h-[3px] w-full rounded-full bg-[var(--l-06)]">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${progress}%`,
              background: "linear-gradient(90deg, rgba(239,230,209,0.35), rgba(239,230,209,0.95))",
              boxShadow: "0 0 14px rgba(239,230,209,0.45)",
            }}
          />
        </div>
      </div>

      <div className="mt-7 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Avatar initials="AH" size={38} tone="noor" />
          <div>
            <p className="text-[0.84rem] font-medium text-[var(--l-100)]">Ustadh Abdulrahman H.</p>
            <p className="mono mt-0.5 text-[0.6rem] tracking-[0.14em] text-[var(--l-20)]">48 MIN · AR + EN · WITH NOOR NOTES</p>
          </div>
        </div>
        <Button size="sm">Continue</Button>
      </div>
    </div>
  );
}

/* ============================================================
   COMMUNITY POST — voices at rest, quiet and warm.
   ============================================================ */

export function PostCard() {
  const [liked, setLiked] = useState(false);
  const bars = [3, 7, 5, 9, 6, 11, 8, 5, 10, 7, 4, 8, 6, 3, 7, 9, 5, 4, 8, 6, 3, 5, 7, 4];
  const played = 9;

  return (
    <div className="glass glass--veil grain rounded-[var(--r-lg)] p-6 md:p-7">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Avatar initials="MK" size={42} />
          <div>
            <p className="text-[0.92rem] font-medium text-[var(--l-100)]">
              Maryam Khalil <span className="ml-1.5 text-[0.72rem] font-normal text-[var(--l-40)]">· follows you</span>
            </p>
            <p className="mono mt-1 text-[0.6rem] tracking-[0.16em] text-[var(--l-20)]">
              2H AGO · HALAQAH: REFLECTIONS · AR + EN
            </p>
          </div>
        </div>
        <button className="rounded-full p-2 text-[var(--l-20)] transition-colors hover:text-[var(--l-60)]" aria-label="More">
          <MoreHorizontal size={16} />
        </button>
      </div>

      <p className="mt-5 max-w-[62ch] text-[0.95rem] leading-[1.8] text-[var(--l-80)]">
        We memorised three lines tonight and I understood, for the first time,
        why the sūrah opens with light. Noor gathered tonight’s session into
        notes while we spoke — the summary is attached below.
      </p>

      {/* attached audio reflection */}
      <div className="mt-5 flex items-center gap-4 rounded-[var(--r-sm)] bg-[var(--s-2)] px-4.5 py-3.5" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.07)" }}>
        <button
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-transform duration-300 hover:scale-105"
          style={{ background: "var(--l-100)", boxShadow: "0 0 18px -4px rgba(239,230,209,0.5)" }}
          aria-label="Play reflection"
        >
          <Play size={13} color="#000" fill="#000" />
        </button>
        <div className="flex h-8 flex-1 items-center gap-[3px]">
          {bars.map((h, i) => (
            <span
              key={i}
              className="w-[3px] rounded-full transition-colors duration-300"
              style={{
                height: h * 2.4,
                background: i < played ? "rgba(239,230,209,0.85)" : "rgba(255,255,255,0.16)",
                boxShadow: i < played ? "0 0 8px rgba(239,230,209,0.35)" : "none",
              }}
            />
          ))}
        </div>
        <span className="mono text-[0.62rem] text-[var(--l-20)]">0:48</span>
      </div>

      {/* actions */}
      <div className="mt-6 flex items-center gap-3">
        <button
          onClick={() => setLiked(!liked)}
          className={`glass glass--veil flex items-center gap-2.5 rounded-full px-4.5 py-2 transition-all duration-300 hover:bg-[rgba(255,255,255,0.06)] ${
            liked ? "glow-warm" : ""
          }`}
        >
          <Heart size={14} color={liked ? "var(--noor)" : "var(--l-60)"} fill={liked ? "var(--noor)" : "none"} />
          <span className="mono text-[0.66rem] text-[var(--l-60)]">{liked ? 129 : 128}</span>
        </button>
        <button className="glass glass--veil flex items-center gap-2.5 rounded-full px-4.5 py-2 transition-colors hover:bg-[rgba(255,255,255,0.06)]">
          <MessageCircle size={14} color="var(--l-60)" />
          <span className="mono text-[0.66rem] text-[var(--l-60)]">24</span>
        </button>
        <button className="glass glass--veil flex items-center rounded-full px-4.5 py-2 transition-colors hover:bg-[rgba(255,255,255,0.06)]">
          <Share2 size={14} color="var(--l-60)" />
        </button>
        <span className="mono ml-auto hidden text-[0.6rem] tracking-[0.14em] text-[var(--l-20)] sm:block">
          NOOR NOTES · 3 SOURCES CITED
        </span>
      </div>
    </div>
  );
}

/* ============================================================
   COMMENTS — replies arrive like lines of light.
   ============================================================ */

export function Comments() {
  return (
    <div className="flex flex-col gap-6">
      {[
        {
          initials: "YS",
          name: "Yusuf S.",
          time: "1H AGO",
          body: "Same realisation last winter. Noor’s source notes took me to the tafsīr of al-Qurṭubī — worth reading after tonight.",
          likes: 18,
        },
        {
          initials: "SO",
          name: "Sara O.",
          time: "34 MIN AGO",
          body: "The session summary saved me — I had to leave early. The way it kept everyone’s names is beautiful.",
          likes: 7,
        },
      ].map((c) => (
        <div key={c.name} className="flex gap-4">
          <Avatar initials={c.initials} size={36} />
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-baseline gap-x-3">
              <span className="text-[0.86rem] font-medium text-[var(--l-100)]">{c.name}</span>
              <span className="mono text-[0.56rem] tracking-[0.16em] text-[var(--l-20)]">{c.time}</span>
            </p>
            <p className="mt-1.5 max-w-[60ch] text-[0.86rem] leading-[1.7] text-[var(--l-60)]">{c.body}</p>
            <div className="mt-2.5 flex items-center gap-5">
              <button className="mono flex items-center gap-2 text-[0.62rem] tracking-[0.12em] text-[var(--l-20)] transition-colors hover:text-[var(--noor)]">
                <Heart size={12} /> {c.likes}
              </button>
              <button className="mono text-[0.62rem] tracking-[0.12em] text-[var(--l-20)] transition-colors hover:text-[var(--l-100)]">
                REPLY
              </button>
            </div>
          </div>
        </div>
      ))}

      {/* reply composer */}
      <div className="flex items-center gap-4">
        <Avatar initials="YOU" size={36} />
        <div
          className="flex flex-1 items-center justify-between rounded-full border border-[var(--l-06)] bg-[var(--s-2)] px-5 py-3 transition-colors duration-300 hover:border-[var(--l-10)]"
          style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06)" }}
        >
          <span className="text-[0.86rem] text-[var(--l-20)]">Write with light…</span>
          <Check size={14} color="var(--l-20)" />
        </div>
      </div>
    </div>
  );
}

/* gallery cell wrapper */
export function GalleryCell({
  label,
  note,
  children,
  className = "",
}: {
  label: string;
  note?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Reveal y={20} className={className}>
      <div className="mb-3 flex items-baseline justify-between">
        <span className="kicker !text-[0.64rem]">{label}</span>
        {note && <span className="mono text-[0.62rem] text-[var(--l-20)]">{note}</span>}
      </div>
      {children}
    </Reveal>
  );
}
