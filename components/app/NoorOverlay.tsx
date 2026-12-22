"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  ArrowUp, BookOpen, Calendar, FileText, Languages, ListChecks, Mic, MicOff, Orbit, Search, X,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { useModal } from "./kit";
import NoorOrb, { NoorDot } from "@/components/noor/NoorOrb";
import { NOOR_ANSWERS, NOOR_TOOLS } from "@/lib/data-core";

/* ============================================================
   NOOR — the AI of IBAL. Not a chatbot page: a room where
   light answers. Reached from the centre of the dock, from
   search, from hints — from everywhere. Same luminous identity.
   A dialog in the full sense: Escape releases it, focus lives
   inside it, the page behind holds its breath.
   ============================================================ */

type Msg = { who: "you" | "noor"; text: string; sources?: string[]; stream?: boolean };

const ICONS: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>> = {
  book: BookOpen, calendar: Calendar, list: ListChecks, file: FileText, search: Search, lang: Languages,
};

/* free text is not thrown to a canned default — Noor listens for intent */
const INTENT: [RegExp, string][] = [
  [/(quiz|test me|questions?\b|examine)/i, "quiz"],
  [/(plan|schedule|routine|timetable|my week|my day)/i, "plan"],
  [/(summar|recap|tl;?dr|overview)/i, "summarize"],
  [/(document|pdf|file|upload|scan)/i, "doc"],
  [/(research|thesis|paper|sources|citation)/i, "research"],
  [/(ayah|verse|ayat|qur|surah|sūrah|سورة|آية|tafsīr|tafsir)/i, "ayah"],
  [/(arabic|grammar|sarf|nahw|verb| morphology|علوم)/i, "plan"],
];

function intentKey(q: string): string | undefined {
  for (const [re, k] of INTENT) if (re.test(q)) return k;
  return undefined;
}

/* module-level memory — Noor holds the sitting's conversation
   across open/close; a fresh page is a fresh sitting */
let sessionMsgs: Msg[] = [];

/* where you came from — presence means noticing, not greeting alone */
const ORIGIN_HINTS: Record<string, string> = {
  home: "Your morning sits half-read on the table",
  learn: "Lesson 12 waits where you rested — 22 minutes remain",
  quran: "We were among the opening verses — the tafsīr notes are ready",
  library: "The reader still holds your highlight from yesterday",
  live: "The room opens at 20:00 — your seat is kept",
  social: "Three voices you follow spoke today",
  groups: "Your circle added two posts since fajr",
  messages: "Maryam is typing — I can hold your reply's train of thought",
  classroom: "Cohort 3 has a quiz waiting at the door",
  profile: "Your streak is one night from a fortnight",
};

export default function NoorOverlay() {
  const { noorOpen, setNoorOpen, user, noorState, setNoorState, noorSeed, setNoorSeed, route, go } = useIBAL();
  const [msgs, setMsgs] = useState<Msg[]>(() => sessionMsgs);
  const [input, setInput] = useState("");
  const [voice, setVoice] = useState(false);
  const [lastKey, setLastKey] = useState<string | undefined>(undefined);
  const scrollRef = useRef<HTMLDivElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const modalRef = useModal(noorOpen, close);

  /* a companion remembers the sitting: the conversation survives
     her closing — within this visit, she holds the thread */
  useEffect(() => {
    if (msgs.length) sessionMsgs = msgs;
  }, [msgs]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, noorState]);

  /* a whisper's question arrives already written — you only send it */
  useEffect(() => {
    if (noorOpen && noorSeed) {
      setInput(noorSeed);
      setNoorSeed(null);
    }
  }, [noorOpen, noorSeed, setNoorSeed]);

  const ask = (q: string, key?: string) => {
    if (!q.trim()) return;
    setVoice(false);
    const resolved = key ?? intentKey(q);
    setLastKey(resolved);
    setMsgs((m) => [...m, { who: "you", text: q }]);
    setInput("");
    setNoorState("thinking");
    const answer = NOOR_ANSWERS[resolved ?? "default"] ?? NOOR_ANSWERS.default;
    timers.current.push(
      setTimeout(() => {
        setNoorState("responding");
        setMsgs((m) => [...m, { who: "noor", text: answer.text, sources: answer.sources, stream: true }]);
        timers.current.push(setTimeout(() => setNoorState("idle"), 1800));
      }, 1400 + Math.random() * 700)
    );
  };

  function close() {
    setNoorOpen(false);
    setVoice(false);
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setNoorState("idle");
  }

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
            aria-label="Noor — IBAL intelligence"
            tabIndex={-1}
            initial={{ y: 40, scale: 0.985, opacity: 0, filter: "blur(14px)" }}
            animate={{ y: 0, scale: 1, opacity: 1, filter: "blur(0px)" }}
            exit={{ y: 30, scale: 0.99, opacity: 0, filter: "blur(8px)", transition: { duration: 0.26, ease: EASE.swift } }}
            transition={{ duration: DUR.cinematic, ease: EASE.rise }}
            className="pb-safe absolute inset-x-0 bottom-0 top-0 mx-auto flex w-full max-w-[720px] flex-col px-4 pb-4 pt-4 outline-none md:px-6 md:pt-8"
          >
            <div className="glass glass--prism grain flex min-h-0 flex-1 flex-col overflow-hidden rounded-[var(--r-xl)]">
              {/* header — the presence */}
              <div className="flex items-center justify-between px-6 pb-4 pt-5">
                <div className="flex items-center gap-4">
                  <NoorOrb size={44} state={noorState} />
                  <div>
                    <p className="flex items-center gap-2.5 text-[1.05rem] font-medium text-[var(--l-100)]">
                      Noor
                      <span className="mono rounded-md border border-[var(--l-10)] px-2 py-0.5 text-[0.5rem] tracking-[0.18em] text-[var(--l-40)]">IBAL INTELLIGENCE</span>
                    </p>
                    <p className="mono mt-1 text-[0.56rem] tracking-[0.16em] text-[var(--l-20)]">
                      {noorState === "idle" ? "AT REST · BREATHING" : noorState === "thinking" ? "GATHERING LIGHT" : "SPEAKING"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={() => setVoice(!voice)}
                    className="glass glass--veil flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)]"
                    aria-label={voice ? "Leave voice mode" : "Voice mode"}
                    aria-pressed={voice}
                    style={voice ? { boxShadow: "0 0 0 1px rgba(239,230,209,0.35), 0 0 30px -8px rgba(239,230,209,0.4)" } : undefined}
                  >
                    <Mic size={15} color={voice ? "var(--noor)" : "var(--l-60)"} />
                  </button>
                  <button onClick={close} className="glass glass--veil flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)]" aria-label="Close Noor">
                    <X size={15} color="var(--l-60)" />
                  </button>
                </div>
              </div>
              <div className="hairline mx-6" />

              {/* conversation field — every word is announced */}
              <div aria-live="polite" aria-atomic="false" ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
                {voice && msgs.length === 0 && <VoiceMode onTranscript={(t) => ask(t)} onExit={() => setVoice(false)} />}
                {msgs.length === 0 && !voice && <NoorHome onAsk={ask} name={user?.name.split(" ")[0] ?? "friend"} route={route} />}
                {msgs.length > 0 && (
                  <div className="flex flex-col gap-6">
                    {voice && <VoiceMode onTranscript={(t) => ask(t)} onExit={() => setVoice(false)} inline />}
                    {msgs.map((m, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 14, filter: "blur(8px)" }}
                        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                        transition={{ duration: DUR.glide, ease: EASE.rise }}
                        className={m.who === "you" ? "flex justify-end" : "flex flex-col gap-3.5"}
                      >
                        {m.who === "you" ? (
                          <div
                            className="max-w-[78%] rounded-[18px] px-4.5 py-3 text-[0.88rem] leading-[1.6] text-[var(--l-100)]"
                            style={{
                              background: "linear-gradient(180deg, var(--s-5), var(--s-4))",
                              boxShadow: "inset 0 1px 0 rgba(255,255,255,0.16)",
                              borderTopRightRadius: 6,
                            }}
                          >
                            {m.text}
                          </div>
                        ) : (
                          <>
                            <StreamedText text={m.text} stream={m.stream} />
                            {m.sources && (
                              <div className="flex flex-wrap gap-2">
                                {m.sources.map((s) => (
                                  <span key={s} className="mono rounded-full border border-[rgba(239,230,209,0.22)] px-3 py-1 text-[0.54rem] tracking-[0.16em] text-[var(--noor-deep)]">{s}</span>
                                ))}
                              </div>
                            )}
                            {i === msgs.length - 1 && noorState === "idle" && (
                              <FollowUps
                                onAsk={ask}
                                chips={FOLLOW_UPS[lastKey ?? "default"] ?? FOLLOW_UPS.default}
                              />
                            )}
                          </>
                        )}
                      </motion.div>
                    ))}
                    {noorState === "thinking" && (
                      <div className="flex items-center gap-3.5">
                        <NoorDot size={8} />
                        <span className="shimmer-text text-[0.9rem]">Gathering light from the sources…</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* composer */}
              <div className="px-6 pb-6">
                <div className="mb-3 flex flex-wrap gap-2">
                  {["Summarise my week", "Quiz me on al-Mulk", "Explain āyah 34"].map((s, i) => (
                    <button
                      key={s}
                      onClick={() => ask(s, ["summarize", "quiz", "ayah"][i])}
                      className="glass glass--veil flex min-h-[40px] items-center rounded-full px-4 text-[0.74rem] text-[var(--l-60)] transition-all duration-300 hover:text-[var(--l-100)] active:scale-[0.98]"
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <div
                  className="flex items-center gap-3.5 rounded-full border border-[var(--l-06)] bg-[var(--s-2)] px-5 py-2.5 transition-all duration-300 focus-within:border-[rgba(239,230,209,0.3)] focus-within:shadow-[0_0_36px_-12px_rgba(239,230,209,0.4)]"
                  style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06)" }}
                >
                  <input
                    data-autofocus
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) ask(input); }}
                    placeholder="Ask Noor anything — I answer with sources…"
                    aria-label="Ask Noor"
                    className="min-w-0 flex-1 bg-transparent text-[1rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
                  />
                  <button
                    onClick={() => { close(); go("noor"); }}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-all duration-300 hover:scale-105 active:scale-95"
                    style={{ background: "rgba(239,230,209,0.1)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.25)" }}
                    aria-label="Open the full Noor workspace"
                    title="Open the full Noor workspace — history, memory, tools"
                  >
                    <Orbit size={15} color="var(--noor)" strokeWidth={1.8} />
                  </button>
                  <button
                    onClick={() => ask(input)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-transform duration-300 hover:scale-105 active:scale-95"
                    style={{ background: "var(--noor)", boxShadow: "0 0 22px -4px rgba(239,230,209,0.55)" }}
                    aria-label="Ask Noor"
                  >
                    <ArrowUp size={15} color="var(--s-2)" strokeWidth={2.2} />
                  </button>
                </div>
              </div>
            </div>
            <p className="mono pb-2 pt-3 text-center text-[0.54rem] tracking-[0.2em] text-[var(--l-20)]">
              NOOR SPEAKS WHERE LIGHT DOES · SOURCES ALWAYS CITED
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---- the noticing — one line that says: I know where you were -- */

function OriginLine({ route }: { route: string }) {
  const hint = ORIGIN_HINTS[route.split("/")[0]];
  if (!hint) return null;
  return (
    <motion.p
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.6, duration: DUR.glide, ease: EASE.rise }}
      className="mono mt-4 flex items-center gap-2.5 text-[0.56rem] tracking-[0.14em] text-[var(--noor)]"
    >
      <NoorDot size={6} /> {hint.toUpperCase()}
    </motion.p>
  );
}

/* ---- Noor home — capabilities before conversation ------------- */

/* the greeting knows what hour it is — presence, not script */
function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return "The night is deep";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  if (h < 21) return "Good evening";
  return "The night is quiet";
}

function NoorHome({ onAsk, name, route }: { onAsk: (q: string, key?: string) => void; name: string; route: string }) {
  const [fade, setFade] = useState(false);
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: fade ? 0.35 : 1 }} transition={{ duration: 0.5 }} className="flex flex-col items-center">
      <NoorOrb size={148} state="idle" className="my-4" />
      <p className="serif mt-2 text-center text-[1.9rem] text-[var(--l-100)]">
        {greeting()}, {name}. I have been reading beside you.
      </p>
      <p className="mt-3 max-w-[46ch] text-center text-[0.92rem] leading-[1.8] text-[var(--l-40)]">
        Ask anything — a verse, a verb pattern, your week. I answer slowly, with sources, and never with noise.
      </p>
      <OriginLine route={route} />
      <div className="mt-9 grid w-full grid-cols-2 gap-3 md:grid-cols-3">
        {NOOR_TOOLS.map((t, i) => {
          const Icon = ICONS[t.icon] ?? BookOpen;
          return (
            <motion.button
              key={t.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.05, duration: DUR.glide, ease: EASE.rise }}
              onClick={() => { setFade(true); setTimeout(() => onAsk(t.label, t.id), 260); }}
              className="glass glass--veil group flex min-h-[56px] items-center gap-3 rounded-[var(--r-md)] px-4 py-4 text-left transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)] active:scale-[0.99]"
            >
              <Icon size={15} strokeWidth={1.6} color="var(--noor)" />
              <span className="text-[0.8rem] leading-snug text-[var(--l-80)]">{t.label}</span>
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );
}

/* ---- streamed speech — Noor's words arrive as light lands,
   not all at once. Honours the stillness switch. */
function StreamedText({ text, stream }: { text: string; stream?: boolean }) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(stream && !reduce ? 0 : text.length);
  const done = n >= text.length;

  useEffect(() => {
    if (!stream || reduce) { setN(text.length); return; }
    const iv = setInterval(() => {
      setN((x) => {
        const next = x + 3;
        if (next >= text.length) { clearInterval(iv); return text.length; }
        return next;
      });
    }, 18);
    return () => clearInterval(iv);
  }, [text, stream, reduce]);

  return (
    <p
      className="max-w-[92%] whitespace-pre-line text-[0.94rem] leading-[1.85] text-[var(--l-80)]"
      aria-label={text}
    >
      {text.slice(0, n)}
      {!done && (
        <motion.span
          animate={{ opacity: [1, 0.15, 1] }}
          transition={{ duration: 0.9, repeat: Infinity, ease: "easeInOut" }}
          className="ml-1 inline-block h-[0.9em] w-[2px] translate-y-[0.12em] rounded-full"
          style={{ background: "var(--noor)", boxShadow: "0 0 8px rgba(239,230,209,0.6)" }}
          aria-hidden
        />
      )}
    </p>
  );
}

/* ---- follow-ups — a good answer ends by opening a door -------- */

const FOLLOW_UPS: Record<string, { label: string; ask: string; key?: string }[]> = {
  quiz: [
    { label: "Five questions this time", ask: "Generate five questions from al-Mulk", key: "quiz" },
    { label: "Make them harder", ask: "Generate harder questions — exam level", key: "quiz" },
    { label: "Quiz me on today's lesson only", ask: "Quiz me on lesson 12 only", key: "quiz" },
  ],
  plan: [
    { label: "Move tomorrow earlier", ask: "Plan my week but move tomorrow's session earlier", key: "plan" },
    { label: "Add a revision night", ask: "Plan my week with one revision night", key: "plan" },
  ],
  summarize: [
    { label: "Turn it into flashcards", ask: "Turn the summary into flashcards", key: "sum" },
    { label: "Shorter, one line", ask: "Summarise in one line", key: "summarize" },
  ],
  ayah: [
    { label: "Show the Arabic with tafsīr", ask: "Explain the Arabic of this āyah with its tafsīr", key: "ayah" },
    { label: "Where do the sources differ?", ask: "Where do the sources differ on this verse?", key: "research" },
  ],
  research: [
    { label: "Format as citations", ask: "Format the sources as citations", key: "research" },
    { label: "Find the disagreement", ask: "Where do the scholars disagree here?", key: "research" },
  ],
  default: [
    { label: "Explain the second point", ask: "Explain the second point more slowly", key: "default" },
    { label: "What do the sources differ on?", ask: "What do the sources differ on here?", key: "research" },
    { label: "Keep this beside my notes", ask: "Keep this beside my notes for lesson 12", key: "doc" },
  ],
};

function FollowUps({ chips, onAsk }: { chips: { label: string; ask: string; key?: string }[]; onAsk: (q: string, key?: string) => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.6, duration: DUR.glide, ease: EASE.rise }}
      className="flex flex-wrap gap-2 pt-1"
      aria-label="Suggested next questions"
    >
      {chips.map((c) => (
        <button
          key={c.label}
          onClick={() => onAsk(c.ask, c.key)}
          className="glass glass--veil flex min-h-[38px] items-center rounded-full px-4 text-[0.74rem] text-[var(--l-60)] transition-all duration-300 hover:text-[var(--l-100)] active:scale-[0.98]"
        >
          {c.label}
        </button>
      ))}
    </motion.div>
  );
}

/* ---- voice mode — real listening, rendered as light ------------
   When the browser carries a microphone to Noor, speech becomes
   text and text becomes a question. When it does not, Noor says
   so honestly instead of pretending. */

function VoiceMode({ onTranscript, onExit, inline = false }: { onTranscript: (t: string) => void; onExit: () => void; inline?: boolean }) {
  const reduce = useReducedMotion();
  const [supported, setSupported] = useState<boolean | null>(null); // null = unknown yet
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<{ stop: () => void; start: () => void } | null>(null);
  const transcriptRef = useRef(onTranscript);
  transcriptRef.current = onTranscript;

  useEffect(() => {
    const SR = (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition
      ?? (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
    if (!SR) { setSupported(false); return; }
    type SRRec = {
      lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number;
      onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
      onend: (() => void) | null;
      onerror: ((e: { error: string }) => void) | null;
      start: () => void; stop: () => void;
    };
    const rec = new (SR as new () => SRRec)();
    rec.lang = "en-US";
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      let text = "";
      let final = false;
      for (let i = 0; i < e.results.length; i++) {
        text += e.results[i][0]?.transcript ?? "";
        if (e.results[i].isFinal) final = true;
      }
      setHeard(text);
      if (final && text.trim()) {
        setTimeout(() => transcriptRef.current(text.trim()), 450);
      }
    };
    rec.onend = () => setListening(false);
    rec.onerror = (e) => {
      setListening(false);
      if (e.error === "not-allowed" || e.error === "service-not-allowed") setError("The microphone is held back by the browser — release it, and Noor listens.");
      else if (e.error === "no-speech") setError(null);
      else setError("The room was too quiet to hear. Try once more.");
    };
    recRef.current = rec;
    setSupported(true);
    return () => { try { rec.stop(); } catch { /* already stopped */ } };
  }, []);

  const toggle = () => {
    setError(null);
    if (!recRef.current) return;
    if (listening) { try { recRef.current.stop(); } catch { /* noop */ } setListening(false); }
    else {
      setHeard("");
      try { recRef.current.start(); setListening(true); } catch { /* started twice */ }
    }
  };

  const bars = [5, 9, 14, 20, 26, 22, 30, 24, 18, 26, 32, 24, 16, 22, 28, 18, 12, 18, 10, 7];

  return (
    <div className={`flex flex-col items-center ${inline ? "mb-2" : "h-full justify-center pb-10"}`}>
      <motion.div animate={reduce ? undefined : { scale: [1, 1.03, 1] }} transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}>
        <NoorOrb size={inline ? 120 : 190} state={listening ? "thinking" : "responding"} />
      </motion.div>

      {supported === false ? (
        <>
          <p className="serif mt-8 text-center text-[1.15rem] text-[var(--l-100)]">This browser keeps no microphone for Noor.</p>
          <p className="mt-3 max-w-[42ch] text-center text-[0.86rem] leading-[1.7] text-[var(--l-40)]">
            Voice wakes fully in Chrome, Edge and Safari. Until then, Noor hears you in writing — everything else works as always.
          </p>
          <button
            onClick={onExit}
            className="mono mt-7 flex min-h-[44px] items-center gap-2.5 rounded-full border border-[var(--l-10)] px-5 text-[0.62rem] tracking-[0.16em] text-[var(--l-60)] transition-all duration-300 hover:border-[rgba(239,230,209,0.3)] hover:text-[var(--l-100)]"
          >
            <MicOff size={12} /> RETURN TO WRITING
          </button>
        </>
      ) : (
        <>
          <p className="shimmer-text mt-8 text-[1.05rem]">
            {listening ? (heard ? "Hearing you…" : "Listening — speak when ready") : "The room is still — tap to speak"}
          </p>
          {heard && (
            <p className="mt-3 max-w-[52ch] text-center text-[0.9rem] leading-[1.7] text-[var(--l-80)]">“{heard}”</p>
          )}
          {error && <p className="mt-3 max-w-[42ch] text-center text-[0.82rem] leading-[1.7]" style={{ color: "var(--warn)" }}>{error}</p>}
          <button
            onClick={toggle}
            aria-label={listening ? "Stop listening" : "Start listening"}
            aria-pressed={listening}
            className="mt-8 flex h-14 w-14 items-center justify-center rounded-full transition-all duration-300 hover:scale-105 active:scale-95"
            style={{
              background: listening ? "rgba(239,230,209,0.14)" : "var(--noor)",
              boxShadow: listening ? "0 0 0 1px rgba(239,230,209,0.4), 0 0 40px -8px rgba(239,230,209,0.4)" : "0 0 22px -4px rgba(239,230,209,0.55)",
            }}
          >
            <Mic size={18} color={listening ? "var(--noor)" : "var(--s-2)"} strokeWidth={1.8} />
          </button>
          {!inline && (
            <>
              <div aria-hidden="true" className="mt-8 flex h-16 items-end gap-[4px]">
                {bars.map((h, i) => (
                  <motion.span
                    key={i}
                    animate={reduce ? { height: h } : { height: [h, h * 1.7, h] }}
                    transition={reduce ? { duration: 0 } : { duration: 1.1 + (i % 5) * 0.14, repeat: Infinity, ease: "easeInOut", delay: i * 0.04 }}
                    className="w-[4px] rounded-full"
                    style={{ background: "linear-gradient(180deg, rgba(239,230,209,0.9), rgba(239,230,209,0.25))", boxShadow: "0 0 8px rgba(239,230,209,0.3)" }}
                  />
                ))}
              </div>
              <p className="mono mt-8 text-[0.58rem] tracking-[0.18em] text-[var(--l-20)]">ARABIC & ENGLISH · SPEECH BECOMES LIGHT</p>
            </>
          )}
        </>
      )}
    </div>
  );
}
