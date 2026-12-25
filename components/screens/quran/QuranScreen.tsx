"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check, Play, Repeat } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { SURAHS } from "@/lib/data";
import { LightBar, SearchBar, SectionTitle } from "@/components/app/kit";
import { pullHifz, putHifz, patchHifz, type HifzItem } from "@/lib/cloud";

/* ============================================================
   THE QURʾĀN — the whole Book, honestly shelved.
   THE LAW OF THIS SCREEN (the fabricated-plan fix): the
   memorization plan is the account's own rows on the platform.
   A guest or a fresh account holds an honest empty — no invented
   "al-Fātiḥah 100% mastered" — and the first real sūrah is one
   tap away. Progress moves only through the account's own hands.
   ============================================================ */

export default function QuranScreen() {
  const { go, user, toast } = useIBAL();
  const [filter, setFilter] = useState<"All" | "Ready">("All");
  const [hifz, setHifz] = useState<HifzItem[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [addSurah, setAddSurah] = useState("67");
  const [addRange, setAddRange] = useState("");
  const guest = !user || user.guest;

  /* the plan arrives from the platform — a guest's plan is
     honestly empty (no rows exist for a borrowed lamp) */
  useEffect(() => {
    let alive = true;
    void (async () => {
      const r = await pullHifz();
      if (alive) setHifz(r.items);
    })();
    return () => { alive = false; };
  }, [user?.id]);

  const list = filter === "Ready" ? SURAHS.filter((s) => s.ready) : SURAHS;

  const addToPlan = async () => {
    const n = Number(addSurah);
    if (!Number.isInteger(n) || n < 1 || n > 114) return;
    const surah = SURAHS.find((s) => s.n === n);
    if (!surah) return;
    const r = await putHifz({
      surahN: n,
      verseRange: addRange.trim() || undefined,
      state: "new",
      pct: 0,
    });
    if (!r.ok) {
      toast(`The sūrah could not join the plan — ${r.error ?? "the platform held it back"}`, "live");
      return;
    }
    setHifz((h) => [...(h ?? []), { id: `new-${Date.now()}`, surahN: n, verseRange: addRange.trim() || null, state: "new", pct: 0 }]);
    setAddRange("");
    setAdding(false);
    toast(`${surah.name} joined your ḥifẓ plan`, "noor");
  };

  const advance = async (item: HifzItem) => {
    /* the only honest movement: one step at a time, written to the platform */
    const pct = Math.min(100, item.pct + 20);
    const state: HifzItem["state"] = pct >= 100 ? "mastered" : pct > 0 ? "learning" : "new";
    setHifz((h) => (h ?? []).map((x) => (x.id === item.id ? { ...x, pct, state } : x)));
    const ok = await patchHifz(item.id, { pct, state: pct >= 100 ? "mastered" : "learning" });
    if (!ok) {
      setHifz((h) => (h ?? []).map((x) => (x.id === item.id ? item : x)));
      toast("The step could not be kept — the plan holds where it stood", "live");
    }
  };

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

      {/* memorize — the account's own plan */}
      <section className="lg:order-2">
        <SectionTitle
          kicker="YOUR MEMORIZATION PLAN"
          title="Memorize"
          action={guest ? undefined : (hifz && hifz.length ? "ADD SŪRAH" : "BEGIN")}
          onAction={() => (guest ? undefined : setAdding(true))}
        />
        {guest && (
          <p className="mt-2 max-w-[38ch] text-[0.84rem] leading-[1.8] text-[var(--l-40)]">
            A memorization plan belongs to an account — create one and every sūrah you keep will wait for you here.
          </p>
        )}
        {!guest && hifz !== null && hifz.length === 0 && !adding && (
          <div className="glass grain flex flex-col items-start gap-3 rounded-[var(--r-md)] p-5">
            <p className="kicker !text-[0.54rem]">THE PLAN IS A BLANK PAGE</p>
            <p className="max-w-[38ch] text-[0.84rem] leading-[1.8] text-[var(--l-60)]">
              Nothing is memorized yet — no sūrah is marked mastered until your own hands mark it. Add the first one and the plan begins.
            </p>
            <button onClick={() => setAdding(true)} className="mono min-h-[44px] rounded-full px-5 text-[0.6rem] tracking-[0.14em] text-black" style={{ background: "var(--l-100)" }}>
              ADD YOUR FIRST SŪRAH
            </button>
          </div>
        )}
        {adding && (
          <div className="glass grain flex flex-col gap-3 rounded-[var(--r-md)] p-5">
            <p className="kicker !text-[0.54rem]">ADD A SŪRAH TO THE PLAN</p>
            <div className="flex gap-2.5">
              <select
                value={addSurah}
                onChange={(e) => setAddSurah(e.target.value)}
                aria-label="Choose the sūrah"
                className="min-h-[48px] flex-1 rounded-[var(--r-sm)] border border-[var(--l-06)] bg-[var(--s-2)] px-3 text-[0.9rem] text-[var(--l-100)] outline-none"
              >
                {SURAHS.map((s) => (
                  <option key={s.n} value={s.n}>{s.n} · {s.name}</option>
                ))}
              </select>
              <input
                value={addRange}
                onChange={(e) => setAddRange(e.target.value)}
                placeholder="e.g. 1–5"
                aria-label="The āyāt range"
                className="mono min-h-[48px] w-24 rounded-[var(--r-sm)] border border-[var(--l-06)] bg-[var(--s-2)] px-3 text-[0.8rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
              />
            </div>
            <div className="flex gap-2.5">
              <button onClick={() => void addToPlan()} className="mono min-h-[44px] flex-1 rounded-full text-[0.6rem] tracking-[0.14em] text-black" style={{ background: "var(--l-100)" }}>
                ADD TO THE PLAN
              </button>
              <button onClick={() => setAdding(false)} className="mono min-h-[44px] rounded-full px-5 text-[0.6rem] tracking-[0.14em] text-[var(--l-60)]" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
                LATER
              </button>
            </div>
          </div>
        )}
        <div className="flex flex-col gap-3.5">
          {(hifz ?? []).map((m, i) => {
            const surah = SURAHS.find((s) => s.n === m.surahN);
            return (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06, duration: DUR.glide, ease: EASE.rise }}
                className="glass glass--prism grain flex items-center gap-4 rounded-[var(--r-md)] p-5"
              >
                <button onClick={() => go(`quran/surah/${m.surahN}`)} className="flex min-w-0 flex-1 items-center gap-4 text-left" aria-label={`Open ${surah?.name ?? "the sūrah"}`}>
                  <span className="ar w-20 shrink-0 text-[1.25rem] text-[var(--noor)]">{surah?.ar ?? "سورة"}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.94rem] font-medium text-[var(--l-100)]">
                      {surah?.name ?? `Sūrah ${m.surahN}`}{m.verseRange ? ` · ${m.verseRange}` : ""}
                    </span>
                    <span className="mt-2.5 block max-w-[220px]"><LightBar value={m.pct} /></span>
                  </span>
                </button>
                <span className="mono shrink-0 rounded-full border px-3.5 py-1.5 text-[0.56rem] tracking-[0.12em]" style={{ borderColor: m.pct === 100 ? "rgba(157,184,162,0.4)" : "rgba(239,230,209,0.25)", color: m.pct === 100 ? "var(--ok)" : "var(--noor-deep)" }}>
                  {m.pct === 100 ? "MASTERED" : m.pct > 0 ? `${Math.round(m.pct)}%` : "QUEUED"}
                </span>
                {m.pct !== 100 ? (
                  <button onClick={() => void advance(m)} aria-label="Mark the next step" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-transform active:scale-95" style={{ background: "rgba(239,230,209,0.08)" }}>
                    <Repeat size={14} color="var(--noor)" />
                  </button>
                ) : (
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full" style={{ background: "rgba(157,184,162,0.10)" }}>
                    <Check size={14} color="var(--ok)" />
                  </span>
                )}
              </motion.div>
            );
          })}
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
