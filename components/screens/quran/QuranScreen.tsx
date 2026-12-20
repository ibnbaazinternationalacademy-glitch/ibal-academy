"use client";

import { motion } from "framer-motion";
import { Play, Repeat } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { MEMORIZE_PLAN, SURAHS } from "@/lib/data";
import { SearchBar, SectionTitle } from "@/components/app/kit";

/* ============================================================
   QURʾĀN — the reading room. The most calm surface in IBAL.
   Recitation, translation, memorization — all one book.
   ============================================================ */

export default function QuranScreen() {
  const { go } = useIBAL();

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

      {/* continue reading / memorize */}
      <section>
        <SectionTitle kicker="YOUR MEMORIZATION PLAN" title="Memorize" />
        <div className="flex flex-col gap-3.5">
          {MEMORIZE_PLAN.map((m, i) => (
            <motion.button
              key={m.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, duration: DUR.glide, ease: EASE.rise }}
              whileHover={{ y: -2 }}
              onClick={() => go(`quran/surah/${m.id === "mp1" ? 1 : m.id === "mp2" ? 67 : 2}`)}
              className="glass glass--prism grain flex items-center gap-5 rounded-[var(--r-md)] p-5 text-left"
            >
              <span className="ar w-24 shrink-0 text-[1.35rem] text-[var(--noor)]">{m.ar}</span>
              <div className="min-w-0 flex-1">
                <p className="text-[0.94rem] font-medium text-[var(--l-100)]">{m.label}</p>
                <div className="mt-2.5 h-[3px] w-full max-w-[260px] rounded-full bg-[var(--l-06)]">
                  <div className="h-full rounded-full" style={{ width: `${m.pct}%`, background: "linear-gradient(90deg, rgba(239,230,209,0.35), rgba(239,230,209,0.95))", boxShadow: "0 0 12px rgba(239,230,209,0.4)" }} />
                </div>
              </div>
              <span className="mono shrink-0 rounded-full border px-4 py-1.5 text-[0.58rem] tracking-[0.14em]" style={{ borderColor: m.pct === 100 ? "rgba(157,184,162,0.4)" : "rgba(239,230,209,0.25)", color: m.pct === 100 ? "var(--ok)" : "var(--noor-deep)" }}>
                {m.state.toUpperCase()}
              </span>
              {m.pct !== 100 && <Repeat size={14} color="var(--noor)" className="shrink-0" />}
            </motion.button>
          ))}
        </div>
      </section>

      {/* surah index */}
      <section>
        <SectionTitle kicker="THE CHAPTERS" title="Read" />
        <div className="flex flex-col gap-2.5">
          {SURAHS.map((s, i) => (
            <motion.button
              key={s.n}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05, duration: DUR.glide, ease: EASE.rise }}
              onClick={() => go(`quran/surah/${s.n}`)}
              className="group flex items-center gap-5 rounded-[var(--r-md)] px-5.5 py-4.5 text-left transition-colors duration-300 hover:bg-[rgba(255,255,255,0.045)]"
              style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
            >
              <span className="mono w-8 shrink-0 text-[0.66rem] text-[var(--l-20)]">{s.n}</span>
              <div className="min-w-0 flex-1">
                <p className="text-[1rem] font-medium text-[var(--l-100)]">{s.name}</p>
                <p className="mono mt-1 text-[0.56rem] tracking-[0.16em] text-[var(--l-20)]">{s.en.toUpperCase()} · {s.ayahs} ĀYĀT · JUZʾ {s.juz}</p>
              </div>
              <span className="ar shrink-0 text-[1.5rem] text-[var(--l-80)]">{s.ar}</span>
              <Play size={13} color="var(--l-20)" className="shrink-0 transition-colors group-hover:text-[var(--noor)]" />
            </motion.button>
          ))}
        </div>
        <p className="mono mt-5 text-center text-[0.56rem] tracking-[0.18em] text-[var(--l-20)]">
          RECITATION BY CHOSEN QĀRIʾ · TAFSĪR ON EVERY ĀYAH · NOOR LISTENS TO YOUR HIFZ
        </p>
      </section>
    </div>
  );
}
