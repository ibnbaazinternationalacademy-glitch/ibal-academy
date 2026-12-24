"use client";

import { motion } from "framer-motion";
import {
  ArrowRight, BookOpen, Radio, ShieldCheck, Languages, Feather,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import NoorDot from "@/components/noor/NoorOrb";
import { Button } from "@/components/ui/controls";
import { useIBAL } from "@/lib/store";
import { THEMES, type ThemeId } from "@/lib/themes";

/* ============================================================
   THE STORY — the landing chapter of the First Light.
   A stranger must leave this screen able to answer:
   what is IBAL, why it matters, why now, why here.
   Every surface below is real — data from the product itself,
   rendered in Lumen glass. Nothing staged, nothing fake.

   THE DOOR'S OWN LIGHT — before any account exists, the hand
   chooses the canvas: five lights from the platform's own
   theme engine (never a second system), applied the moment
   one is chosen — no reload, no flash — and carried through
   onboarding into the product.
   ============================================================ */

/* the five landing lights — drawn from the ten-theme engine,
   presented under the names a stranger understands */
const PICKER: { id: ThemeId; label: string }[] = [
  { id: "oled", label: "OLED Dark" },
  { id: "light", label: "Light" },
  { id: "paper", label: "Warm Paper" },
  { id: "ocean", label: "Midnight" },
  { id: "royal", label: "Purple" },
];

function ChooseLight() {
  const { theme, setTheme } = useIBAL();
  return (
    <div role="group" aria-label="Choose your light — the theme applies immediately">
      <Kicker>CHOOSE YOUR LIGHT</Kicker>
      <div className="mt-4 flex flex-wrap gap-2.5">
        {PICKER.map(({ id, label }) => {
          const t = THEMES.find((x) => x.id === id);
          if (!t) return null;
          const active = theme === id;
          return (
            <button
              key={id}
              onClick={() => setTheme(id)}
              aria-pressed={active}
              aria-label={`${label} theme`}
              className="group flex items-center gap-2.5 rounded-full py-2 pl-2 pr-4 transition-all duration-300 active:scale-[0.97]"
              style={{
                boxShadow: active
                  ? "inset 0 0 0 1px var(--edge-a), 0 0 24px -8px var(--glow-near)"
                  : "inset 0 0 0 1px var(--l-10)",
                background: active ? "var(--glass-fill-a)" : "transparent",
              }}
            >
              <span
                className="relative h-6 w-6 shrink-0 rounded-full"
                style={{
                  background: t.swatch.canvas,
                  boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.16), 0 2px 8px -2px rgba(0,0,0,0.5)",
                }}
                aria-hidden
              >
                <span
                  className="absolute left-1 top-1 h-2.5 w-2.5 rounded-full"
                  style={{ background: t.swatch.accent }}
                />
              </span>
              <span
                className={`text-[0.78rem] font-medium transition-colors ${
                  active ? "text-[var(--l-100)]" : "text-[var(--l-40)] group-hover:text-[var(--l-80)]"
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
      <p className="mono mt-3.5 text-[0.54rem] tracking-[0.16em] text-[var(--l-20)]">
        APPLIES NOW — NO RELOAD · CHANGES ANYTIME IN SETTINGS
      </p>
    </div>
  );
}

const RISE = {
  initial: { opacity: 0, y: 26, filter: "blur(8px)" },
  whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
  viewport: { once: true, margin: "-12% 0px" },
  transition: { duration: DUR.cinematic, ease: EASE.rise },
} as const;

function Kicker({ children }: { children: React.ReactNode }) {
  return (
    <p className="mono text-[0.58rem] tracking-[0.22em] text-[var(--l-20)]">
      {children}
    </p>
  );
}

/* one product surface — a glass panel the story stands on */
function Surface({ children, glow }: { children: React.ReactNode; glow?: boolean }) {
  return (
    <div
      className="glass glass--veil grain relative overflow-hidden rounded-[var(--r-lg)] p-5"
      style={glow ? { boxShadow: "0 0 60px -18px rgba(239,230,209,0.22), inset 0 0 0 1px var(--l-10)" } : undefined}
    >
      {children}
    </div>
  );
}

/* ---- scene 1 · the path — a real course, mid-lesson ----------- */

function PathScene() {
  return (
    <Surface glow>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <Kicker>TAFSĪR · LESSON 12 OF 24</Kicker>
          <p className="serif mt-2 text-[1.35rem] leading-[1.2] text-[var(--l-100)]">
            The Night Sūrah: Light in al-Mulk
          </p>
          <p className="ar mt-1 text-[0.95rem] text-[var(--l-20)]">سُورَةُ الْمُلْك</p>
        </div>
        {/* progress — the ring the product actually draws */}
        <div className="relative h-14 w-14 shrink-0" role="img" aria-label="Course progress 66 percent">
          <svg viewBox="0 0 56 56" className="-rotate-90">
            <circle cx="28" cy="28" r="22" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
            <circle
              cx="28" cy="28" r="22" fill="none"
              stroke="rgba(239,230,209,0.9)" strokeWidth="3" strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 22}
              strokeDashoffset={2 * Math.PI * 22 * (1 - 0.66)}
            />
          </svg>
          <span className="mono absolute inset-0 flex items-center justify-center text-[0.6rem] text-[var(--l-80)]">66%</span>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-full text-[0.6rem] font-medium" style={{ background: "var(--accent-solid)", color: "var(--accent-solid-ink)" }}>AH</span>
        <span className="text-[0.8rem] text-[var(--l-60)]">Abdulrahman Haddad</span>
        <span className="ml-auto flex items-center gap-2 rounded-full px-3.5 py-2 text-[0.78rem] font-medium" style={{ background: "var(--accent-solid)", color: "var(--accent-solid-ink)" }}>
          Continue lesson 12 <ArrowRight size={12} />
        </span>
      </div>
    </Surface>
  );
}

/* ---- scene 2 · the room — a live gathering, now --------------- */

function RoomScene() {
  return (
    <Surface>
      <div className="flex items-center gap-2">
        <span className="flex items-center gap-1.5 rounded-full px-2.5 py-1" style={{ background: "rgba(239,230,209,0.12)" }}>
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--noor)" }} />
          <span className="mono text-[0.56rem] tracking-[0.14em]" style={{ color: "var(--noor)" }}>TODAY · THE LAUNCH SEMINAR</span>
        </span>
        <span className="mono text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">19:00 — 21:00</span>
      </div>
      <p className="serif mt-3 text-[1.35rem] leading-[1.2] text-[var(--l-100)]">
        The Light of Understanding
      </p>
      <p className="mt-2 text-[0.86rem] leading-[1.65] text-[var(--l-40)]">
        One evening, three teachers, one room — a live halaqah, a walk through the platform, and questions from the floor.
      </p>
      <div className="mt-4 flex items-center gap-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-full text-[0.6rem] font-medium text-[var(--s-abyss)]" style={{ background: "linear-gradient(140deg, rgba(183,169,216,0.9), rgba(183,169,216,0.6))" }}>MK</span>
        <span className="text-[0.8rem] text-[var(--l-60)]">Maryam Khalil</span>
        <span className="ml-auto rounded-full px-4 py-2 text-[0.78rem] font-medium" style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.35)", color: "var(--l-100)" }}>
          Enter room
        </span>
      </div>
    </Surface>
  );
}

/* ---- scene 3 · the companion — Noor, sourced ------------------ */

function NoorScene() {
  return (
    <Surface glow>
      <div className="flex items-center gap-3">
        <NoorDot size={12} />
        <span className="mono text-[0.56rem] tracking-[0.18em] text-[var(--l-20)]">ASKED MID-LESSON</span>
      </div>
      <p className="mt-4 rounded-[var(--r-md)] px-4 py-3 text-[0.9rem] leading-[1.6] text-[var(--l-60)]" style={{ background: "rgba(255,255,255,0.04)", boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
        “Why does the sūrah open with light?”
      </p>
      <div className="mt-3 rounded-[var(--r-md)] px-4 py-3" style={{ background: "linear-gradient(180deg, rgba(239,230,209,0.06), rgba(239,230,209,0.02))", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.14)" }}>
        <p className="text-[0.9rem] leading-[1.7] text-[var(--l-100)]">
          The verse pairs light with the commanded — “follow that light”.
          The classical readers hold the reading order in tension, and
          the tafsīr notes below carry both.
        </p>
        <span className="mono mt-3 inline-flex items-center gap-1.5 text-[0.56rem] tracking-[0.14em] text-[var(--noor)]">
          <BookOpen size={10} /> AL-MULK 1–2 · YOUR TAFSĪR NOTES · LESSON 11
        </span>
      </div>
    </Surface>
  );
}

/* ============================================================ */

export default function Landing({
  onBegin, onGuest,
}: {
  onBegin: () => void;
  onGuest: () => void;
}) {
  return (
    <div className="mx-auto w-full max-w-[600px] md:max-w-[920px] px-0 md:px-8">
      {/* ---- the opening — say what this place is ---------- */}
      <section className="pt-6 md:pt-10">
        <motion.div {...RISE} className="md:max-w-[720px]">
          <Kicker>FOR THE ONE SEEKING</Kicker>
          <h1 className="serif mt-4 text-[length:var(--t-h1)] leading-[1.06] text-[var(--l-100)] md:text-[3.7rem] md:leading-[1.02]">
            Learning,
            <br />
            <em className="text-[var(--noor)]">in the light.</em>
          </h1>
          <p className="ar mt-5 text-[1.3rem] text-[var(--l-40)]">نُورٌ عَلَىٰ نُورٍ</p>
          <p className="mt-6 max-w-[46ch] text-[0.98rem] leading-[1.85] text-[var(--l-60)] md:text-[1.06rem]">
            IBAL gathers the Qurʾān, Arabic and the sciences in one quiet
            place — courses that remember where you stopped, rooms that
            meet in real time, and Noor: a companion that answers
            <span className="text-[var(--l-100)]"> only with sources</span>.
          </p>
        </motion.div>
        <motion.div {...RISE} transition={{ ...RISE.transition, delay: 0.08 }} className="mt-10 md:max-w-[560px]">
          <ChooseLight />
        </motion.div>
        <motion.div {...RISE} transition={{ ...RISE.transition, delay: 0.15 }} className="mt-9 flex flex-col items-stretch gap-3.5 md:mt-12 md:max-w-[380px]">
          <Button variant="primary" className="w-full" onClick={onBegin}>
            Begin the journey
          </Button>
          <button
            onClick={onGuest}
            className="mono text-[0.62rem] tracking-[0.18em] text-[var(--l-20)] transition-colors hover:text-[var(--l-60)]"
          >
            EXPLORE WITHOUT AN ACCOUNT →
          </button>
        </motion.div>
        <motion.div {...RISE} className="mt-12 flex justify-center">
          <div className="scroll-cue" aria-hidden />
        </motion.div>
      </section>

      {/* ---- chapters I & II — side by side on the wide canvas */}
      <div className="md:grid md:grid-cols-2 md:gap-12">
      <motion.section {...RISE} className="mt-16 md:mt-24">
        <Kicker>I · YOUR PATH</Kicker>
        <h2 className="serif mt-3 text-[1.9rem] leading-[1.15] text-[var(--l-100)] md:text-[2.6rem]">
          It knows where you stopped.
        </h2>
        <p className="mt-3 max-w-[44ch] text-[0.92rem] leading-[1.8] text-[var(--l-40)] md:text-[0.98rem]">
          Every lesson, every verse, every note — exactly there. Progress
          is not a streak to protect; it is a road that continues.
        </p>
        <div className="mt-7"><PathScene /></div>
      </motion.section>

      {/* ---- chapter III · the room ------------------------ */}
      <motion.section {...RISE} className="mt-16 md:mt-20">
        <Kicker>II · THE ROOM</Kicker>
        <h2 className="serif mt-3 text-[1.9rem] leading-[1.15] text-[var(--l-100)] md:text-[2.6rem]">
          Knowledge, in real time.
        </h2>
        <p className="mt-3 max-w-[44ch] text-[0.92rem] leading-[1.8] text-[var(--l-40)] md:text-[0.98rem]">
          Halaqahs that meet as if around one table — raise your hand,
          ask in the hour, stay for the notes that follow.
        </p>
        <div className="mt-7"><RoomScene /></div>
      </motion.section>
      </div>

      {/* ---- chapter IV · the companion -------------------- */}
      <motion.section {...RISE} className="mt-16 md:mt-20">
        <Kicker>III · THE COMPANION</Kicker>
        <h2 className="serif mt-3 text-[1.9rem] leading-[1.15] text-[var(--l-100)] md:text-[2.6rem]">
          Noor answers
          <em className="text-[var(--noor)]"> only with sources.</em>
        </h2>
        <p className="mt-3 max-w-[44ch] text-[0.92rem] leading-[1.8] text-[var(--l-40)] md:text-[0.98rem]">
          Not a chatbot in a corner — a presence beside the lesson,
          wired to the classical texts and to your own notes.
        </p>
        <div className="mt-7"><NoorScene /></div>
      </motion.section>

      {/* ---- chapter V · the covenant ---------------------- */}
      <motion.section {...RISE} className="mt-16">
        <Kicker>IV · THE COVENANT</Kicker>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {[
            { icon: Feather, head: "Adab first", note: "A place that behaves like its subject matter" },
            { icon: Languages, head: "Two tongues", note: "English and Arabic, equal citizens of one interface" },
            { icon: ShieldCheck, head: "Yours alone", note: "No ads, no tracking — your notes remain your notes" },
          ].map((t) => (
            <div key={t.head} className="glass glass--veil rounded-[var(--r-md)] p-4">
              <t.icon size={15} strokeWidth={1.5} color="var(--noor)" />
              <p className="mt-3 text-[0.9rem] font-medium text-[var(--l-100)]">{t.head}</p>
              <p className="mt-1.5 text-[0.78rem] leading-[1.6] text-[var(--l-40)]">{t.note}</p>
            </div>
          ))}
        </div>
      </motion.section>

      {/* ---- the door — one last light --------------------- */}
      <motion.section {...RISE} className="mt-16 pb-6 text-center md:mt-24">
        <Radio size={16} strokeWidth={1.2} className="mx-auto" color="var(--noor)" aria-hidden />
        <h2 className="serif mt-5 text-[2rem] leading-[1.1] text-[var(--l-100)] md:text-[2.8rem]">
          Your lamp is ready.
        </h2>
        <p className="ar mt-3 text-[1.1rem] text-[var(--l-40)]">اَلدُّخُولُ بِالنُّور</p>
        <div className="mx-auto mt-8 w-full max-w-[300px]">
          <Button variant="primary" className="w-full" onClick={onBegin}>
            Begin the journey
          </Button>
          <button
            onClick={onGuest}
            className="mono mt-4 text-[0.62rem] tracking-[0.18em] text-[var(--l-20)] transition-colors hover:text-[var(--l-60)]"
          >
            EXPLORE WITHOUT AN ACCOUNT →
          </button>
        </div>
      </motion.section>
    </div>
  );
}
