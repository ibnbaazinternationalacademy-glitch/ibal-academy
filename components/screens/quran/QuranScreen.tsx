"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Check, Play, Repeat } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { MEMORIZE_PLAN, SURAHS } from "@/lib/data";
import { LightBar, SearchBar, SectionTitle } from "@/components/app/kit";

/* the plan rows know their sūrah by number — no ternary chains */
const PLAN_SURAHS: Record<string, number> = { mp1: 1, mp2: 67, mp3: 2 };

export default function QuranScreen() {
  const { go } = useIBAL();
  const [filter, setFilter] = useState<"All" | "Ready">("All");

  const list = filter === "Ready" ? SURAHS.filter((s) => s.ready) : SURAHS;

  return (
    <div className="flex flex-col gap-11 pt-2">
      <div className="flex items-baseline justify-between">
        <div>
          <span className="kicker">THE FIRST LIGHT</span>
          <h1 className="serif mt-2 text-[length:var(--t-h2)] text-[var(--l-100)]">Qurʾān</h1>
        </div>
        <span className="ar text-[1.3rem] text-[var(--l-40)]">القرآن الكريم</span>
      </div>

      <SearchBar placeholder="Search a sūrah, an āyah, a theme…" />

      {/* on a desk: the plan rests on the right, the whole Book on the left */}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-12">

      {/* continue reading / memorize */}
      <section className="lg:order-2">
        <SectionTitle kicker="YOUR MEMORIZATION PLAN" title="Memorize" />
        <div className="flex flex-col gap-3.5">
          {MEMORIZE_PLAN.map((m, i) => (
            <motion.button
              key={m.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, duration: DUR.glide, ease: EASE.rise }}
              whileHover={{ y: -2 }}
              onClick={() => go(`quran/surah/${PLAN_SURAHS[m.id] ?? 1}`)}
              className="glass glass--prism grain flex items-center gap-4 rounded-[var(--r-md)] p-5 text-left"
            >
              <span className="ar w-20 shrink-0 text-[1.25rem] text-[var(--noor)]">{m.ar}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.94rem] font-medium text-[var(--l-100)]">{m.label}</p>
                <div className="mt-2.5 max-w-[220px]"><LightBar value={m.pct} /></div>
              </div>
              <span className="mono shrink-0 rounded-full border px-3.5 py-1.5 text-[0.56rem] tracking-[0.12em]" style={{ borderColor: m.pct === 100 ? "rgba(157,184,162,0.4)" : "rgba(239,230,209,0.25)", color: m.pct === 100 ? "var(--ok)" : "var(--noor-deep)" }}>
                {m.state.toUpperCase()}
              </span>
              {m.pct !== 100 && <Repeat size={14} color="var(--noor)" className="shrink-0" />}
            </motion.button>
          ))}
        </div>
      </section>

      {/* surah index — the whole Book, honestly shelved */}
      <section className="lg:order-1">
        <SectionTitle
          kicker="THE CHAPTERS · 114"
          title="Read"
          action={filter === "All" ? "Typeset only" : "Show all"}
          onAction={() => setFilter(filter === "All" ? "Ready" : "All")}
        />
        <div className="grid gap-2.5 sm:grid-cols-2">
          {list.map((s, i) => (
            <motion.button
              key={s.n}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.015, 0.3), duration: DUR.glide, ease: EASE.rise }}
              onClick={() => go(`quran/surah/${s.n}`)}
              className="group flex min-h-[64px] min-w-0 items-center gap-4 rounded-[var(--r-md)] px-5 py-4 text-left transition-colors duration-300 hover:bg-[rgba(255,255,255,0.045)] active:scale-[0.995]"
              style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
            >
              <span className="mono w-7 shrink-0 text-[0.66rem] text-[var(--l-20)]">{s.n}</span>
              <div className="min-w-0 flex-1">
                <p className="flex min-w-0 items-center gap-2.5 text-[1rem] font-medium text-[var(--l-100)]">
                  <span className="min-w-0 truncate">{s.name}</span>
                  {s.ready ? (
                    <span className="mono flex shrink-0 items-center gap-1.5 rounded-full border border-[rgba(157,184,162,0.4)] px-2.5 py-0.5 text-[0.5rem] tracking-[0.14em] text-[var(--ok)]">
                      <Check size={9} /> TYPESET
                    </span>
                  ) : (
                    <span className="mono shrink-0 rounded-full border border-[var(--l-10)] px-2.5 py-0.5 text-[0.5rem] tracking-[0.14em] text-[var(--l-20)]">SOON</span>
                  )}
                </p>
                <p className="mono mt-1 truncate text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">{s.en.toUpperCase()} · {s.ayahs} ĀYĀT · JUZʾ {s.juz}</p>
              </div>
              <span className="ar shrink-0 text-[1.4rem] text-[var(--l-80)]">{s.ar}</span>
              {s.ready && <Play size={13} color="var(--noor)" className="shrink-0" />}
            </motion.button>
          ))}
        </div>
        <p className="mono mt-5 text-center text-[0.56rem] tracking-[0.18em] text-[var(--l-20)]">
          THREE SURAHS TYPESET IN FULL · RECITATION GUIDE · TAFSĪR ON EVERY ĀYAH · NOOR LISTENS TO YOUR HIFZ
        </p>
      </section>
      </div>
    </div>
  );
}
