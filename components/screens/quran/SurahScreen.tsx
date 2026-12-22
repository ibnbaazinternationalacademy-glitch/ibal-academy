"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bookmark, ChevronDown, Eye, EyeOff, Pause, Play, ScrollText, Sparkles } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { FATIHAH, KURSI, MULK_AYAHS } from "@/lib/data";
import { BackButton, EmptyState } from "@/components/app/kit";
import NoorOrb from "@/components/noor/NoorOrb";

/* ============================================================
   SŪRAH READER — Arabic first-class, translation beneath,
   tafsīr on request, audio a breath away, memorization mode
   that dims what you know and waits for what you don't.
   ============================================================ */

type Ayah = { n: number; ar: string; en: string };

const CONTENT: Record<number, { name: string; ar: string; en: string; ayahs: Ayah[]; note: string }> = {
  1: { name: "al-Fātiḥah", ar: "الفاتحة", en: "The Opening", ayahs: FATIHAH, note: "The seven oft-repeated verses — the sūrah every prayer carries." },
  67: { name: "al-Mulk", ar: "الملك", en: "The Sovereignty", ayahs: MULK_AYAHS, note: "The sūrah of stillness — recited before sleep for centuries." },
  2: { name: "al-Baqarah", ar: "البقرة", en: "The Cow", ayahs: KURSI, note: "Ayat al-Kursī — the greatest verse, as the tradition holds." },
};

const TAFSIR: Record<number, string> = {
  1: "The verse names mercy before it names the Day — the order itself is instruction. Classical readers note that al-Raḥmān is a name reserved for mercy in its widest reach.",
  2: "Read as both literal mercy and the light of revelation — the softer miracle set before the greater. al-Ṭabarī holds the two registers together without choosing.",
  3: "The seven heavens in layers: structure as a form of mercy, each layer holding the one beneath it like a hand.",
  4: "The gaze returns humbled — a verse about the limits of seeing, and the ease with which wonder is exhausted.",
  5: "Lamps against the devils: adornment with a purpose, beauty given a job to do.",
  255: "The verse of the Throne — self-sufficient life, unbroken watch. Its greatest gift, the tradition says, is recited protection.",
};

export default function SurahScreen({ n }: { n: number }) {
  const { go, toast, saved, toggleSave, setNoorOpen } = useIBAL();
  const surah = CONTENT[n];
  const [playing, setPlaying] = useState(false);
  const [activeAyah, setActiveAyah] = useState(0);
  const [memorize, setMemorize] = useState(false);
  const [hidden, setHidden] = useState<Record<number, boolean>>({});
  const [tafsirOpen, setTafsirOpen] = useState<Record<number, boolean>>({});
  const [showTranslation, setShowTranslation] = useState(true);
  const audioTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  /* the guide walks the āyāt like a reciter's breath */
  useEffect(() => {
    if (playing && surah) {
      audioTimer.current = setInterval(() => {
        setActiveAyah((a) => {
          if (a + 1 >= surah.ayahs.length) { setPlaying(false); return a; }
          return a + 1;
        });
      }, 2600);
    } else if (audioTimer.current) {
      clearInterval(audioTimer.current);
    }
    return () => { if (audioTimer.current) clearInterval(audioTimer.current); };
  }, [playing, surah]);

  /* 111 of the 114 have not been typeset yet — never serve the wrong book */
  if (!surah) {
    return (
      <div className="flex flex-col gap-8 pt-6">
        <BackButton to="quran" label="Qurʾān" />
        <EmptyState
          icon={ScrollText}
          title={`Sūrah ${n} is not yet typeset here`}
          hint="The pages that are ready — al-Fātiḥah, al-Baqarah's Throne Verse and al-Mulk — are recited, veiled and annotated in full. The rest follow, page by page."
          action="Open the ready sūrahs"
          onAction={() => go("quran")}
        />
      </div>
    );
  }

  const tapAyah = (i: number) => {
    if (memorize) {
      setHidden((h) => ({ ...h, [i]: !h[i] }));
      if (!hidden[i]) toast("Veiled — recite, then tap to check yourself", "noor");
    } else {
      setTafsirOpen((t) => ({ ...t, [i]: !t[i] }));
    }
  };

  const ayahKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      tapAyah(i);
    }
  };

  const endSession = () => {
    const worked = Object.values(hidden).filter(Boolean).length;
    toast(worked ? `Session kept — ${worked} āyāt worked tonight` : "Session kept — the page remembers you came", "noor");
  };

  return (
    <div className="flex flex-col gap-7 pt-1">
      <div className="flex items-center justify-between">
        <BackButton to="quran" />
        <span className="kicker">{surah.ayahs.length} ĀYĀT · RECITATION & TAFSĪR</span>
      </div>

      {/* surah head */}
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.rise, ease: EASE.rise }} className="glass glass--prism grain relative overflow-hidden rounded-[var(--r-xl)] px-8 py-10 text-center">
        <div aria-hidden className="absolute inset-x-0 top-0 h-40" style={{ background: "radial-gradient(70% 100% at 50% 0%, rgba(217,198,155,0.10), transparent 75%)" }} />
        <div className="relative">
          <p className="mono text-[0.6rem] tracking-[0.24em] text-[var(--l-40)]">SŪRAH {surah.name.toUpperCase()} · {surah.en.toUpperCase()}</p>
          <h1 className="ar mt-6 text-[2.6rem] leading-[1.4] text-[var(--noor)]" style={{ textShadow: "0 0 30px rgba(239,230,209,0.25)" }}>{surah.ar}</h1>
          <p className="mt-4 text-[0.9rem] leading-[1.7] text-[var(--l-40)]">{surah.note}</p>
        </div>
      </motion.div>

      {/* controls */}
      <div className="glass glass--prism flex flex-wrap items-center gap-3 rounded-full px-4 py-3">
        <button
          onClick={() => setPlaying(!playing)}
          className={`glass glass--veil flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 ${playing ? "glow-warm" : ""}`}
          aria-label={playing ? "Stop the guide" : "Follow the reciter — the light moves verse to verse"}
          aria-pressed={playing}
        >
          {playing ? <Pause size={15} color="var(--noor)" /> : <Play size={15} color="var(--l-80)" fill="var(--l-80)" />}
        </button>
        <span className="hairline-v mx-1 h-6" />
        <span className="mono hidden text-[0.56rem] tracking-[0.14em] text-[var(--l-40)] sm:block">{playing ? "GUIDE MOVING" : "GUIDE THE LIGHT"}</span>
        <span className="hairline-v mx-1 h-6" />
        <button
          onClick={() => { setShowTranslation(!showTranslation); toast(showTranslation ? "Translation veiled — Arabic only" : "Translation returned", "ok"); }}
          className="glass glass--veil flex min-h-[44px] items-center gap-2.5 rounded-full px-4.5 transition-colors"
          aria-pressed={!showTranslation}
        >
          {showTranslation ? <Eye size={13} color="var(--l-60)" /> : <EyeOff size={13} color="var(--noor)" />}
          <span className="mono text-[0.58rem] tracking-[0.14em] text-[var(--l-60)]">{showTranslation ? "HIDE TRANSLATION" : "SHOW"}</span>
        </button>
        <button
          onClick={() => { setMemorize(!memorize); setHidden({}); toast(memorize ? "Memorization mode off" : "Memorization mode — tap an āyah to veil it", "noor"); }}
          className={`glass glass--veil flex min-h-[44px] items-center gap-2.5 rounded-full px-4.5 transition-all duration-300 ${memorize ? "glow-warm" : ""}`}
          aria-pressed={memorize}
        >
          <Sparkles size={13} color={memorize ? "var(--noor)" : "var(--l-60)"} />
          <span className="mono text-[0.58rem] tracking-[0.14em]" style={{ color: memorize ? "var(--noor)" : "var(--l-60)" }}>ḤIFẒ MODE</span>
        </button>
        <button
          onClick={() => toggleSave(`surah-${n}`, surah.name)}
          className={`glass glass--veil ml-auto flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 ${saved[`surah-${n}`] ? "glow-warm" : ""}`}
          aria-label={saved[`surah-${n}`] ? "Remove bookmark" : "Bookmark sūrah"}
          aria-pressed={!!saved[`surah-${n}`]}
        >
          <Bookmark size={14} color={saved[`surah-${n}`] ? "var(--noor)" : "var(--l-60)"} fill={saved[`surah-${n}`] ? "var(--noor)" : "none"} />
        </button>
      </div>

      {/* the āyāt */}
      <div className="flex flex-col gap-2">
        {surah.ayahs.map((a, i) => {
          const active = playing && i === activeAyah;
          const veiled = memorize && hidden[i];
          return (
            <div key={a.n}>
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.04, 0.4), duration: DUR.glide, ease: EASE.rise }}
                role="button"
                tabIndex={0}
                aria-expanded={memorize ? undefined : !!tafsirOpen[i]}
                aria-label={memorize ? `Āyah ${a.n} — tap to ${hidden[i] ? "reveal" : "veil"}` : `Āyah ${a.n} — tap for tafsīr`}
                onClick={() => tapAyah(i)}
                onKeyDown={(e) => ayahKey(e, i)}
                className={`cursor-pointer rounded-[var(--r-md)] px-6 py-7 transition-all duration-500 outline-offset-4 ${active ? "bg-[rgba(239,230,209,0.05)]" : "hover:bg-[rgba(255,255,255,0.03)]"}`}
                style={active ? { boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.18)" } : undefined}
              >
                <div className="flex items-start justify-between gap-6">
                  <p className={`ar text-right text-[1.7rem] leading-[2.1] transition-all duration-500 md:text-[1.9rem] ${veiled ? "select-none blur-[6px]" : ""}`} style={{ color: "var(--l-100)" }}>
                    {a.ar}
                  </p>
                  <span className="mono mt-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[rgba(239,230,209,0.25)] text-[0.62rem]" style={{ color: active ? "var(--noor)" : "var(--l-40)" }}>
                    {a.n}
                  </span>
                </div>
                {showTranslation && !memorize && (
                  <p className="mt-4 max-w-[60ch] border-t border-[var(--l-06)] pt-4 text-[0.92rem] leading-[1.8] text-[var(--l-40)]">{a.en}</p>
                )}
                {memorize && veiled && (
                  <p className="mono mt-4 text-[0.56rem] tracking-[0.16em] text-[var(--l-20)]">VEILED · TAP TO REVEAL</p>
                )}
              </motion.div>

              {/* tafsīr — opens under the verse it serves */}
              <AnimatePresence>
                {tafsirOpen[i] && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0, transition: { duration: 0.2, ease: EASE.swift } }}
                    transition={{ duration: DUR.glide, ease: EASE.rise }}
                    className="overflow-hidden"
                  >
                    <div className="mx-6 mb-2 rounded-[var(--r-md)] px-5.5 py-4.5" style={{ background: "linear-gradient(180deg, rgba(239,230,209,0.05), transparent)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.14)" }}>
                      <p className="mono flex items-center gap-2.5 text-[0.56rem] tracking-[0.16em] text-[var(--noor-deep)]">
                        <ChevronDown size={11} /> TAFSĪR · CLASSICAL READING
                      </p>
                      <p className="mt-3 text-[0.9rem] leading-[1.8] text-[var(--l-60)]">{TAFSIR[a.n] ?? `The classical libraries hold several readings of this verse. Noor keeps it close — open the full room and she will gather them, with sources.`}</p>
                      <button onClick={() => setNoorOpen(true)} className="mono mt-3.5 flex items-center gap-2 text-[0.58rem] tracking-[0.14em] text-[var(--noor)]">
                        <Sparkles size={11} /> ASK NOOR TO GO DEEPER
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* memorize progress strip */}
      {memorize && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass glass--veil flex items-center gap-5 rounded-full px-6 py-4">
          <NoorOrb size={30} state="idle" />
          <p className="flex-1 text-[0.84rem] text-[var(--l-60)]">Noor listens while you recite — she will mark the āyāt you carry without hesitation.</p>
          <button onClick={endSession} className="mono min-h-[44px] shrink-0 rounded-full border border-[rgba(239,230,209,0.3)] px-4.5 text-[0.58rem] tracking-[0.14em] text-[var(--noor)]">
            END SESSION
          </button>
        </motion.div>
      )}
    </div>
  );
}
