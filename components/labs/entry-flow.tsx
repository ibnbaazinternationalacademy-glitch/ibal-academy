"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import type { NotifPrefs } from "@/lib/store";
import type { Intent } from "@/lib/roles";
import { INTENTS } from "@/lib/roles";
import {
  ArrowLeft, BookOpen, Briefcase, Check, GraduationCap, Landmark,
  Radio, Sparkles, User as UserIcon,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import NoorOrb, { NoorDot } from "@/components/noor/NoorOrb";
import { Button, Field } from "@/components/ui/controls";
import { Toggle } from "@/components/app/kit";
import { INTEREST_OPTIONS, ARABIC_LEVELS } from "@/lib/data";
import Landing from "@/components/screens/entry/Landing";
import {
  signUp, signIn, sendRecoveryLetter, signInWithGoogle,
  isCloudConfigured, currentIdentity,
} from "@/lib/auth";

/* ============================================================
   THE FIRST LIGHT — onboarding prototype v2 (LAB).
   Not a form. A journey: darkness, a point of light, a name,
   a constellation, a promise — then home.
   Built here first; promoted to the product after review.
   ============================================================ */

export type EntryPrefs = {
  textLarge: boolean;
  calmMotion: boolean;
  ambient: boolean;
  notifs: NotifPrefs;
  sample: boolean;
};

export type EntryResult = {
  name: string;
  email: string;
  role: "student";            // every door opens as a learner — power is never self-served
  intent: Intent;             // what the hand came for — teacher/institution become applications
  institution: string | null;
  interests: string[];
  level: string;
  goalMinutes: number;
  intention: string;
  guest: boolean;
  prefs: EntryPrefs;
};

const STEPS = [
  "splash", "intro", "noor", "auth", "role", "institution",
  "interests", "goals", "comfort", "taps", "shelf", "composing", "ready",
] as const;
type Step = (typeof STEPS)[number];

const CHAPTER: Record<Step, string> = {
  splash: "THE FIRST LIGHT",
  intro: "I · THE LIGHT", noor: "I · THE LIGHT",
  auth: "II · YOU", role: "II · YOU", institution: "II · YOU",
  interests: "III · YOUR PATH", goals: "III · YOUR PATH",
  comfort: "IV · COMFORT", taps: "IV · COMFORT", shelf: "IV · COMFORT",
  composing: "V · ARRIVAL", ready: "V · ARRIVAL",
};

const DEFAULT_PREFS: EntryPrefs = {
  textLarge: false, calmMotion: false, ambient: true,
  notifs: { learning: true, live: true, community: true, teaching: true, institution: true, moderation: true, system: true },
  sample: true,
};

const INSTITUTIONS = [
  { id: "nur", name: "Madrasat al-Nūr", note: "ARABIC & ʿAQĪDAH · ONLINE" },
  { id: "hikmah", name: "Bayt al-Ḥikmah Institute", note: "CLASSICAL TEXTS · ḤADĪTH" },
  { id: "turath", name: "Dār al-Turāth Academy", note: "FIQH & SĪRAH · SEMESTERS" },
];

const SIZES = [
  { id: "tutor", label: "Private tutor", note: "A handful of students" },
  { id: "circle", label: "Study circle", note: "A halaqah that grew" },
  { id: "academy", label: "Academy", note: "Courses and classrooms" },
  { id: "faculty", label: "University faculty", note: "A whole faculty, hosted" },
];

const INTENTIONS = [
  { id: "understand", label: "Understand the Qurʾān" },
  { id: "memorize", label: "Memorize" },
  { id: "arabic", label: "Learn Arabic" },
  { id: "teach", label: "Teach others" },
  { id: "serve", label: "Serve my community" },
];

const SHELF = [
  { icon: BookOpen, title: "Sūrah al-Mulk, verse by verse", note: "COURSE · 12 LESSONS" },
  { icon: Sparkles, title: "Tajwīd in 45 seconds", note: "SHORT · 0:45" },
  { icon: Radio, title: "Halaqah — Arabic morphology", note: "LIVE · TONIGHT 20:00" },
];

/* the four-colour mark, drawn thin — a foreign word in a calm room */
function GoogleMark() {
  return (
    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 48 48">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.5 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.2 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.4 5.8c4.4-4.1 7.2-10.1 7.2-17.5z" />
      <path fill="#FBBC05" d="M10.4 28.7c-.5-1.5-.8-3.1-.8-4.7s.3-3.2.8-4.7l-7.8-6.1C1 16.5 0 20.1 0 24s1 7.5 2.6 10.8l7.8-6.1z" />
      <path fill="#34A853" d="M24 48c6.2 0 11.4-2 15.3-5.6l-7.4-5.8c-2 1.4-4.7 2.2-7.9 2.2-6.3 0-11.7-3.7-13.6-9.1l-7.8 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );}

/* a fixed scatter for the interest constellation — same stars every time */
const STARS = [
  { x: 12, y: 22 }, { x: 30, y: 10 }, { x: 55, y: 16 }, { x: 78, y: 12 },
  { x: 88, y: 30 }, { x: 68, y: 26 }, { x: 44, y: 30 }, { x: 20, y: 34 },
  { x: 8, y: 14 }, { x: 80, y: 44 }, { x: 58, y: 40 }, { x: 36, y: 42 },
];


/* type that knows where it lives — the frame is smaller than a room */
const typeFor = (embedded: boolean) => ({
  h1: embedded
    ? "serif text-[1.7rem] leading-[1.18] text-[var(--l-100)]"
    : "serif text-[length:var(--t-h1)] leading-[1.1] text-[var(--l-100)]",
  h2: embedded
    ? "serif text-[1.42rem] leading-[1.22] text-[var(--l-100)]"
    : "serif text-[length:var(--t-h2)] text-[var(--l-100)]",
});

export default function EntryFlowV2({
  embedded = false,
  onComplete,
}: {
  embedded?: boolean;
  onComplete: (r: EntryResult) => void;
}) {
  const [step, setStep] = useState<Step>("splash");
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signup");
  const [recovering, setRecovering] = useState(false);
  const [recoverSent, setRecoverSent] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [awaitingConfirm, setAwaitingConfirm] = useState(false);
  /* the door asks the room once — cloud on means every keystroke here
     creates and verifies real accounts; cloud off means an honest local
     study, and the copy says so instead of pretending */
  const cloudOn = useMemo(() => isCloudConfigured(), []);
  /* a returning device carries a remembered session — the door greets
     the hand by name instead of asking for the key again */
  const [sessionName, setSessionName] = useState<string | null>(null);
  useEffect(() => {
    if (!cloudOn) return;
    currentIdentity().then((id) => {
      if (id) setSessionName(id.name || id.email || "the platform's own");
    });
  }, [cloudOn]);
  const [intent, setIntent] = useState<Intent>("student");
  const [instName, setInstName] = useState("");
  const [instSize, setInstSize] = useState("circle");
  const [affiliation, setAffiliation] = useState<string | null>(null);
  const [interests, setInterests] = useState<string[]>([]);
  const [level, setLevel] = useState("reading");
  const [goal, setGoal] = useState(30);
  const [intention, setIntention] = useState("understand");
  const [prefs, setPrefs] = useState<EntryPrefs>(DEFAULT_PREFS);
  const [composeLine, setComposeLine] = useState(0);
  const finishing = useRef(false);
  const resultRef = useRef<EntryResult | null>(null);

  const idx = STEPS.indexOf(step);
  const ty = typeFor(embedded);
  const set = (s: Step) => setStep(s);
  const patchPrefs = (p: Partial<EntryPrefs>) => setPrefs((s) => ({ ...s, ...p }));

  /* splash breathes once, then opens — or the hand taps first.
     Two beats and a half: long enough to feel like an arrival,
     short enough that no hand ever waits on it. */
  useEffect(() => {
    if (step !== "splash") return;
    const t = setTimeout(() => set("intro"), 2600);
    return () => clearTimeout(t);
  }, [step]);

  /* composing rotates three quiet lines, then arrives */
  useEffect(() => {
    if (step !== "composing") return;
    const iv = setInterval(() => setComposeLine((c) => Math.min(2, c + 1)), 900);
    return () => clearInterval(iv);
  }, [step]);

  /* the journey ends at the hand: composing prepares, Enter delivers */
  const finish = (asGuest = false) => {
    if (finishing.current) return;
    finishing.current = true;
    /* the honest name — a guest is a guest, and an empty field is
     not filled with a persona. "Guest" is the truth; the home
     screen greets "friend" until a name is written. */
    const finalName = asGuest || !name.trim() ? "Guest" : name.trim();
    resultRef.current = {
      name: finalName,
      email: email.trim(),
      role: "student", // the one law: every account begins a learner
      intent,
      institution:
        intent === "institution" ? (instName.trim() || "Your academy") : affiliation,
      interests: interests.length ? interests : [],
      level, goalMinutes: goal, intention,
      guest: asGuest,
      prefs,
    };
    set("composing");
    setTimeout(() => {
      set("ready");
      finishing.current = false;
    }, 3100);
  };

  const enter = () => { if (resultRef.current) onComplete(resultRef.current); };

  const goBack = () => {
    const map: Partial<Record<Step, Step>> = {
      auth: "intro", role: "auth", institution: "role",
      interests: "institution", goals: "interests", comfort: "goals",
      taps: "comfort", shelf: "taps",
    };
    const t = map[step];
    if (t) set(t);
  };

  /* ---------------------------------------------------------- */

  const root = embedded
    ? "absolute inset-0 overflow-hidden"
    : "relative min-h-screen overflow-hidden bg-[var(--s-abyss)]";

  return (
    <MotionConfig reducedMotion={prefs.calmMotion ? "always" : "user"}>
      <div
        className={`${root} ${prefs.calmMotion ? "lumen-still" : ""}`}
        style={{ zoom: prefs.textLarge ? 1.12 : 1 }}
      >
        {/* the ambient field — the room's light, only if welcomed */}
        {prefs.ambient && (
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="ambient left-[-18%] top-[-12%] h-[52vh] w-[62vw] opacity-[0.16]" style={{ background: "rgba(239,230,209,0.5)" }} />
            <div className="ambient right-[-14%] bottom-[18%] h-[42vh] w-[48vw] opacity-[0.10]" style={{ background: "rgba(183,169,216,0.55)" }} />
          </div>
        )}

        <AnimatePresence mode="wait">
          {/* ---- 01 · SPLASH — darkness, then a point of light ---- */}
          {step === "splash" && (
            <motion.div
              key="splash"
              onClick={() => set("intro")}
              role="button"
              tabIndex={0}
              aria-label="Begin — tap anywhere to continue"
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") set("intro"); }}
              className="flex h-full cursor-pointer flex-col items-center justify-center"
              exit={{ opacity: 0, scale: 1.05, filter: "blur(10px)", transition: { duration: 0.7, ease: EASE.rise } }}
            >
              <StarField />
              <motion.div
                initial={{ scale: 0.12, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 2.2, ease: EASE.rise }}
              >
                <div className="anim-breathe"><NoorOrb size={embedded ? 96 : 110} state="idle" /></div>
              </motion.div>
              <motion.h1
                initial={{ opacity: 0, letterSpacing: "0.9em" }}
                animate={{ opacity: 1, letterSpacing: "0.42em" }}
                transition={{ duration: 1.9, delay: 0.8, ease: EASE.rise }}
                className="mt-12 text-[1.55rem] font-medium text-[var(--l-100)]"
              >
                IBAL
              </motion.h1>
              <motion.p
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                transition={{ duration: 1.4, delay: 1.7 }}
                className="ar mt-4 text-[1.05rem] text-[var(--l-40)]"
              >
                نُورٌ عَلَىٰ نُورٍ
              </motion.p>
              <motion.div
                initial={{ scaleX: 0 }} animate={{ scaleX: 1 }}
                transition={{ duration: 2.4, delay: 1.0, ease: EASE.glide }}
                className="mt-12 h-px w-40 origin-center"
                style={{ background: "linear-gradient(90deg, transparent, rgba(239,230,209,0.7), transparent)" }}
              />
              <p className="mono absolute bottom-8 text-[0.54rem] tracking-[0.24em] text-[var(--l-20)]">TAP ANYWHERE TO CONTINUE</p>
            </motion.div>
          )}

          {/* ---- 02 · INTRO — THE STORY ---------------------------
              A stranger must leave this screen able to answer:
              what is IBAL, why it matters, why here, why today.
              The surfaces are the product's own — no staging. */}
          {step === "intro" && (
            <Scene key="intro" step="intro" embedded={embedded}>
              <Landing onBegin={() => set("noor")} onGuest={() => finish(true)} />
            </Scene>
          )}

          {/* ---- 03 · NOOR — the companion arrives --------------- */}
          {step === "noor" && (
            <Scene key="noor" step="noor" embedded={embedded}>
              <div className="mx-auto flex min-h-full max-w-[420px] flex-col items-center justify-center pb-6 text-center">
                <motion.div initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.5, ease: EASE.rise }}>
                  <NoorOrb size={embedded ? 150 : 180} state="idle" />
                </motion.div>
                <motion.h1
                  initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 1.2, delay: 0.7, ease: EASE.rise }}
                  className={`serif mt-11 ${embedded ? "text-[1.65rem]" : "text-[2rem]"} text-[var(--l-100)]`}
                >
                  This is Noor.
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 1.2, delay: 1.3, ease: EASE.rise }}
                  className="mt-4 max-w-[38ch] text-[0.95rem] leading-[1.8] text-[var(--l-60)]"
                >
                  It breathes beside you while you study, gathers your notes while
                  you listen, and answers only with sources. You will meet it
                  everywhere — never in a separate room.
                </motion.p>
                <motion.div
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  transition={{ duration: 1, delay: 1.9 }}
                  className="mt-9 w-full max-w-[300px]"
                >
                  <Button variant="primary" className="w-full" onClick={() => set("auth")}>
                    Meet Noor
                  </Button>
                </motion.div>
              </div>
            </Scene>
          )}

          {/* ---- 04 · AUTH — begin with a name ------------------- */}
          {step === "auth" && !recovering && (
            <Scene key="auth" step="auth" embedded={embedded} onBack={goBack}>
              <div className="mx-auto max-w-[400px]">
                <h1 className={ty.h2}>
                  {sessionName
                    ? "Welcome back"
                    : authMode === "signin" ? "Return to your studies" : "Begin with a name"}
                </h1>
                <div className="mt-8 flex flex-col gap-5">
                  {authMode === "signup" && <Field label="NAME" placeholder="Your name, or the one you study under" value={name} onChange={setName} />}
                  <Field label="EMAIL" placeholder="you@example.com" value={email} onChange={setEmail} />
                  <Field label="PASSWORD" placeholder="At least six quiet characters" value={pass} onChange={setPass} hint="6+ CHARS" />
                  {authError && (
                    <motion.p
                      initial={{ opacity: 0, x: 0 }} animate={{ opacity: 1, x: [0, -6, 6, -3, 0] }}
                      transition={{ duration: 0.4 }} className="text-[0.8rem] text-[var(--live)]"
                    >
                      {authError}
                    </motion.p>
                  )}
                  <Button
                    variant="primary"
                    className="mt-2 w-full"
                    disabled={authBusy}
                    onClick={async () => {
                      if (authBusy) return;
                      if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setAuthError("A real email and six characters — that is all we ask."); return; }
                      if (pass.length < 6) { setAuthError("Six quiet characters for the password."); return; }
                      if (authMode === "signup" && name.trim().length < 2) { setAuthError("Your name — even one word — opens the account."); return; }
                      setAuthError("");
                      if (sessionName) {
                        /* the platform already knows this hand */
                        set("role");
                        return;
                      }
                      if (!cloudOn) {
                        /* honest local study — no cloud, no pretending */
                        if (authMode === "signin") finish();
                        else set("role");
                        return;
                      }
                      setAuthBusy(true);
                      try {
                        const r = authMode === "signin" ? await signIn(email, pass) : await signUp(email, pass, name);
                        if (r.ok) {
                          if (authMode === "signin") finish();
                          else if (r.needsEmailConfirm) setAwaitingConfirm(true);
                          else set("role");
                        } else {
                          setAuthError(r.error);
                        }
                      } catch {
                        setAuthError("The road to the platform faltered — check the connection and try again.");
                      } finally {
                        setAuthBusy(false);
                      }
                    }}
                  >
                    {authBusy
                      ? "One moment…"
                      : sessionName
                        ? `Continue as ${sessionName.split(" ")[0]}`
                        : authMode === "signin" ? "Sign in" : "Continue"}
                  </Button>
                  {cloudOn && (
                    <>
                      <div className="flex items-center gap-3">
                        <div className="hairline flex-1" />
                        <span className="mono text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">OR</span>
                        <div className="hairline flex-1" />
                      </div>
                      <Button
                        variant="glass"
                        className="w-full"
                        disabled={authBusy}
                        onClick={async () => {
                          if (authBusy) return;
                          setAuthError(""); setAuthBusy(true);
                          try {
                            const r = await signInWithGoogle();
                            if (!r.ok) setAuthError(r.error);
                            /* success leaves the page — Google's own door opens */
                          } catch {
                            setAuthError("Google's door did not open — try again in a moment.");
                          } finally {
                            setAuthBusy(false);
                          }
                        }}
                      >
                        <span className="inline-flex items-center justify-center gap-2.5">
                          <GoogleMark />
                          Continue with Google
                        </span>
                      </Button>
                    </>
                  )}
                  <div className="flex items-center justify-between gap-4">
                    <button
                      onClick={() => setAuthMode(authMode === "signin" ? "signup" : "signin")}
                      className="mono text-[0.62rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
                    >
                      {authMode === "signin" ? "NEW HERE? CREATE AN ACCOUNT" : "ALREADY STUDYING HERE? SIGN IN"}
                    </button>
                    {authMode === "signin" && (
                      <button
                        onClick={() => { setRecovering(true); setRecoverSent(false); setAuthError(""); }}
                        className="mono text-[0.62rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
                      >
                        FORGOT THE PASSWORD?
                      </button>
                    )}
                  </div>
                  <div className="hairline my-1" />
                  {!cloudOn && (
                    <p className="text-[0.72rem] leading-[1.6] text-[var(--l-40)]">
                      The cloud door is not connected on this device — your studies stay here, on this lamp, until the platform connects. Nothing is borrowed, nothing is pretended.
                    </p>
                  )}
                  <button
                    onClick={() => finish(true)}
                    className="glass glass--veil flex min-h-[48px] w-full items-center justify-center rounded-full text-[0.82rem] text-[var(--l-60)] transition-all duration-300 hover:text-[var(--l-100)]"
                  >
                    Explore as a guest — an account can come later
                  </button>
                </div>
              </div>
            </Scene>
          )}

          {/* ---- 04a · CONFIRMATION — the letter on its way ------
              Real email confirmation: the platform wrote the
              letter; the journey waits for the hand that reads
              it — with an honest door for studying meanwhile. */}
          {step === "auth" && awaitingConfirm && (
            <Scene key="confirm" step="auth" embedded={embedded} onBack={() => setAwaitingConfirm(false)}>
              <div className="mx-auto max-w-[400px]">
                <h1 className={ty.h2}>One letter, then you are in</h1>
                <p className="mt-4 text-[0.9rem] leading-[1.75] text-[var(--l-60)]">
                  The platform wrote to <span className="text-[var(--l-100)]">{email.trim()}</span> — the letter carries your way in. Confirm it, and the account is yours on every device.
                </p>
                <p className="mt-3 text-[0.84rem] leading-[1.7] text-[var(--l-40)]">
                  The spam folder is also a real place. Nothing is lost here meanwhile — your studies stay on this lamp.
                </p>
                <div className="mt-8 flex flex-col gap-3">
                  <Button variant="primary" className="w-full" onClick={() => { setAwaitingConfirm(false); set("role"); }}>
                    Study on this device meanwhile
                  </Button>
                  <button
                    onClick={() => { setAwaitingConfirm(false); setAuthMode("signin"); }}
                    className="mono text-center text-[0.62rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
                  >
                    CONFIRMED? SIGN IN
                  </button>
                </div>
              </div>
            </Scene>
          )}

          {/* ---- 04b · RECOVERY — the way back --------------------
             The same door, the honest return: the letter goes to
             the address, the account is never revealed, and the
             studies on this device are never lost. */}
          {step === "auth" && recovering && (
            <Scene key="recover" step="auth" embedded={embedded} onBack={() => setRecovering(false)}>
              <div className="mx-auto max-w-[400px]">
                <h1 className={ty.h2}>The way back</h1>
                {!recoverSent ? (
                  <div className="mt-8 flex flex-col gap-5">
                    <p className="text-[0.9rem] leading-[1.75] text-[var(--l-60)]">
                      The address you study with, and a letter follows with your way in. The account is never named in the reply — privacy does not pause at the door.
                    </p>
                    <Field label="EMAIL" placeholder="you@example.com" value={email} onChange={setEmail} />
                    {authError && (
                      <motion.p
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                        className="text-[0.8rem] text-[var(--live)]"
                      >
                        {authError}
                      </motion.p>
                    )}
                    <Button
                      variant="primary"
                      className="mt-2 w-full"
                      onClick={async () => {
                        if (!email.trim() || !/^([^\s@]+@[^\s@]+\.[^\s@]+)$/.test(email.trim())) {
                          setAuthError("A real address, so the letter has somewhere to go.");
                          return;
                        }
                        setAuthError("");
                        if (!cloudOn) {
                          setAuthError("The cloud door is not connected on this device — the letter cannot be written yet. Your studies stay here safely.");
                          return;
                        }
                        const r = await sendRecoveryLetter(email);
                        if (!r.ok) { setAuthError(r.error); return; }
                        setRecoverSent(true);
                      }}
                    >
                      Send the letter
                    </Button>
                    <button
                      onClick={() => { setRecovering(false); setRecoverSent(false); }}
                      className="mono text-center text-[0.62rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
                    >
                      RETURN TO SIGN IN
                    </button>
                  </div>
                ) : (
                  <div className="mt-8 flex flex-col gap-5">
                    <p className="text-[0.9rem] leading-[1.75] text-[var(--l-60)]">
                      If an account studies under <span className="text-[var(--l-100)]">{email.trim()}</span>, a letter is on its way with the way back in. It may take a few minutes; the spam folder is also a real place.
                    </p>
                    <p className="text-[0.84rem] leading-[1.7] text-[var(--l-40)]">
                      Your studies on this device are kept either way — returning here signs you in exactly where you left off.
                    </p>
                    <Button variant="primary" className="w-full" onClick={() => { setRecovering(false); setRecoverSent(false); setAuthMode("signin"); }}>
                      Back to sign in
                    </Button>
                  </div>
                )}
              </div>
            </Scene>
          )}

          {/* ---- 05 · PATH — what the hand came for --------------
              Intent, never authority. Every door opens as a student;
              teaching and institutions arrive through review. The
              platform's protected roles are simply not offered —
              they are not choosable, not visible, not here. */}
          {step === "role" && (
            <Scene key="role" step="role" embedded={embedded} onBack={goBack}>
              <div className="mx-auto max-w-[520px]">
                <h1 className={ty.h2}>What brings you to IBAL?</h1>
                <div className="mt-8 grid gap-3.5 sm:grid-cols-2">
                  {INTENTS.map((r) => {
                    const iconFor: Record<Intent, React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>> = {
                      student: UserIcon, teacher: GraduationCap, institution: Landmark, other: Briefcase,
                    };
                    const Icon = iconFor[r.id];
                    return (
                      <button
                        key={r.id}
                        onClick={() => setIntent(r.id)}
                        className={`glass grain rounded-[var(--r-md)] p-5 text-left transition-all duration-400 ${intent === r.id ? "glow-warm" : ""}`}
                        style={intent === r.id ? { background: "linear-gradient(180deg, rgba(239,230,209,0.08), rgba(239,230,209,0.02))" } : undefined}
                      >
                        <div className="flex items-center justify-between">
                          <span className="glass glass--veil flex h-10 w-10 items-center justify-center rounded-full">
                            <Icon size={16} strokeWidth={1.6} color={intent === r.id ? "var(--noor)" : "var(--l-60)"} />
                          </span>
                          {intent === r.id && <Check size={15} color="var(--noor)" />}
                        </div>
                        <p className="mt-3.5 text-[0.98rem] font-medium text-[var(--l-100)]">{r.label}</p>
                        <p className="mono mt-1.5 text-[0.58rem] tracking-[0.12em] text-[var(--l-20)]">{r.note.toUpperCase()}</p>
                        {r.applies && intent === r.id && (
                          <p className="mt-3 text-[0.78rem] leading-[1.6] text-[var(--noor)]">
                            You begin learning today. {r.id === "teacher" ? "Teaching" : "Hosting"} unlocks once the platform verifies your application — usually within a day.
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
                <Button variant="primary" className="mt-8 w-full" onClick={() => set("institution")}>
                  Continue
                </Button>
              </div>
            </Scene>
          )}

          {/* ---- 06 · INSTITUTION — under a banner --------------- */}
          {step === "institution" && (
            <Scene key="institution" step="institution" embedded={embedded} onBack={goBack}>
              <div className="mx-auto max-w-[520px]">
                {intent === "institution" ? (
                  <>
                    <h1 className={ty.h2}>Bring your academy here</h1>
                    <p className="mt-2.5 text-[0.86rem] text-[var(--l-40)]">A name is enough — everything else can wait.</p>
                    <div className="mt-8">
                      <Field label="NAME OF YOUR ACADEMY" placeholder="e.g. Dār al-ʿIlm" value={instName} onChange={setInstName} />
                    </div>
                    <p className="kicker mt-8 !text-[0.6rem]">WHAT ARE YOU HOSTING</p>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {SIZES.map((s) => (
                        <button
                          key={s.id}
                          onClick={() => setInstSize(s.id)}
                          aria-pressed={instSize === s.id}
                          className={`rounded-[var(--r-md)] px-5 py-4 text-left transition-all duration-300 ${instSize === s.id ? "glow-warm" : ""}`}
                          style={{
                            boxShadow: "inset 0 0 0 1px var(--l-10)",
                            background: instSize === s.id ? "linear-gradient(180deg, rgba(239,230,209,0.07), transparent)" : "rgba(255,255,255,0.015)",
                          }}
                        >
                          <span className="block text-[0.92rem] font-medium text-[var(--l-100)]">{s.label}</span>
                          <span className="mono mt-1 block text-[0.56rem] tracking-[0.12em] text-[var(--l-20)]">{s.note.toUpperCase()}</span>
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    <h1 className={ty.h2}>
                      {intent === "student" || intent === "other" ? "Study under a banner?" : intent === "teacher" ? "Teach under a banner?" : "Where will your academy stand?"}
                    </h1>
                    <p className="mt-2.5 text-[0.86rem] text-[var(--l-40)]">Entirely optional. Many study independently.</p>
                    <div className="mt-8 flex flex-col gap-3">
                      {INSTITUTIONS.map((inst) => (
                        <button
                          key={inst.id}
                          onClick={() => setAffiliation(affiliation === inst.name ? null : inst.name)}
                          aria-pressed={affiliation === inst.name}
                          className={`flex items-center justify-between rounded-[var(--r-md)] px-5 py-4 text-left transition-all duration-300 ${affiliation === inst.name ? "glow-warm" : ""}`}
                          style={{
                            boxShadow: "inset 0 0 0 1px var(--l-10)",
                            background: affiliation === inst.name ? "linear-gradient(180deg, rgba(239,230,209,0.07), transparent)" : "rgba(255,255,255,0.015)",
                          }}
                        >
                          <span>
                            <span className="block text-[0.95rem] font-medium text-[var(--l-100)]">{inst.name}</span>
                            <span className="mono mt-1 block text-[0.56rem] tracking-[0.12em] text-[var(--l-20)]">{inst.note}</span>
                          </span>
                          {affiliation === inst.name && <Check size={15} color="var(--noor)" />}
                        </button>
                      ))}
                      <button
                        onClick={() => setAffiliation(null)}
                        aria-pressed={affiliation === null}
                        className={`flex min-h-[52px] items-center justify-between rounded-[var(--r-md)] px-5 py-4 text-left transition-all duration-300 ${affiliation === null ? "glow-warm" : ""}`}
                        style={{
                          boxShadow: "inset 0 0 0 1px var(--l-10)",
                          background: affiliation === null ? "linear-gradient(180deg, rgba(239,230,209,0.07), transparent)" : "rgba(255,255,255,0.015)",
                        }}
                      >
                        <span>
                          <span className="block text-[0.95rem] font-medium text-[var(--l-100)]">Study independently</span>
                          <span className="mono mt-1 block text-[0.56rem] tracking-[0.12em] text-[var(--l-20)]">YOUR OWN LIGHT, YOUR OWN PACE</span>
                        </span>
                        {affiliation === null && <Check size={15} color="var(--noor)" />}
                      </button>
                    </div>
                  </>
                )}
                <Button variant="primary" className="mt-8 w-full" onClick={() => set("interests")}>
                  Continue
                </Button>
              </div>
            </Scene>
          )}

          {/* ---- 07 · INTERESTS — a constellation ---------------- */}
          {step === "interests" && (
            <Scene key="interests" step="interests" embedded={embedded} onBack={goBack}>
              <div className="relative mx-auto max-w-[520px]">
                {/* the constellation forms above, one star per choice */}
                <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[110px]">
                  <AnimatePresence>
                    {interests.map((it, i) => {
                      const pos = STARS[i % STARS.length];
                      return (
                        <motion.span
                          key={it}
                          initial={{ opacity: 0, scale: 0.4 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: DUR.glide, ease: EASE.rise }}
                          className="absolute"
                          style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                        >
                          <NoorDot size={5 + (i % 3) * 2} />
                        </motion.span>
                      );
                    })}
                  </AnimatePresence>
                </div>
                <h1 className={ty.h2}>What draws you first?</h1>
                <p className="mt-2.5 text-[0.86rem] text-[var(--l-40)]">
                  Choose a few. Your home will grow around them.
                  {interests.length > 0 && (
                    <span className="mono ml-2 text-[0.62rem] tracking-[0.14em] text-[var(--noor-deep)]">
                      {interests.length} LIGHT{interests.length > 1 ? "S" : ""} CHOSEN
                    </span>
                  )}
                </p>
                <div className="mt-9 flex flex-wrap gap-2.5">
                  {INTEREST_OPTIONS.map((it) => {
                    const on = interests.includes(it);
                    return (
                      <button
                        key={it}
                        onClick={() => setInterests((s) => (on ? s.filter((x) => x !== it) : [...s, it]))}
                        aria-pressed={on}
                        className={`rounded-full border px-5 py-2.5 text-[0.84rem] transition-all duration-300 ${on ? "border-[rgba(239,230,209,0.45)] bg-[rgba(239,230,209,0.10)] text-[var(--noor)] shadow-[0_0_26px_-8px_rgba(239,230,209,0.5)]" : "border-[var(--l-10)] text-[var(--l-60)] hover:border-[var(--l-20)]"}`}
                      >
                        {it}
                      </button>
                    );
                  })}
                </div>
                <p className="kicker mt-9 !text-[0.6rem]">AND YOUR ARABIC?</p>
                <div className="mt-4 flex rounded-full" style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}>
                  {ARABIC_LEVELS.map((l) => (
                    <button
                      key={l.id}
                      onClick={() => setLevel(l.id)}
                      aria-pressed={level === l.id}
                      className={`flex-1 rounded-full px-2 py-3 text-center transition-all duration-300 ${level === l.id ? "glow-warm" : ""}`}
                      style={{ background: level === l.id ? "linear-gradient(180deg, rgba(239,230,209,0.10), transparent)" : "transparent" }}
                    >
                      <span className={`block text-[0.72rem] font-medium ${level === l.id ? "text-[var(--noor)]" : "text-[var(--l-60)]"}`}>{l.label}</span>
                    </button>
                  ))}
                </div>
                <Button
                  variant="primary"
                  className="mt-10 w-full"
                  onClick={() => set("goals")}
                >
                  {interests.length ? "Continue" : "Choose at least one to continue"}
                </Button>
              </div>
            </Scene>
          )}

          {/* ---- 08 · GOALS — a daily promise -------------------- */}
          {step === "goals" && (
            <Scene key="goals" step="goals" embedded={embedded} onBack={goBack}>
              <div className="mx-auto max-w-[520px]">
                <h1 className={ty.h2}>A daily promise</h1>
                <p className="mt-2.5 text-[0.86rem] text-[var(--l-40)]">Small and kept beats large and broken.</p>
                <div className="mt-8 flex justify-center gap-4">
                  {[15, 30, 45].map((m) => (
                    <button
                      key={m}
                      onClick={() => setGoal(m)}
                      aria-pressed={goal === m}
                      className={`flex h-24 w-24 flex-col items-center justify-center rounded-[var(--r-lg)] transition-all duration-300 ${goal === m ? "glow-warm" : ""}`}
                      style={{
                        boxShadow: "inset 0 0 0 1px var(--l-10)",
                        background: goal === m ? "linear-gradient(180deg, rgba(239,230,209,0.08), transparent)" : "rgba(255,255,255,0.015)",
                      }}
                    >
                      <span className="serif italic text-[1.7rem] text-[var(--noor-deep)]">{m}</span>
                      <span className="mono mt-1 text-[0.54rem] tracking-[0.18em] text-[var(--l-20)]">MIN / DAY</span>
                    </button>
                  ))}
                </div>
                <p className="kicker mt-10 !text-[0.6rem]">WHAT BRINGS YOU HERE</p>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  {INTENTIONS.map((it) => {
                    const on = intention === it.id;
                    return (
                      <button
                        key={it.id}
                        onClick={() => setIntention(it.id)}
                        aria-pressed={on}
                        className={`rounded-full border px-4.5 py-2.5 text-[0.8rem] transition-all duration-300 ${on ? "border-[rgba(239,230,209,0.45)] bg-[rgba(239,230,209,0.10)] text-[var(--noor)]" : "border-[var(--l-10)] text-[var(--l-60)] hover:border-[var(--l-20)]"}`}
                      >
                        {it.label}
                      </button>
                    );
                  })}
                </div>
                <Button variant="primary" className="mt-11 w-full" onClick={() => set("comfort")}>
                  Continue
                </Button>
              </div>
            </Scene>
          )}

          {/* ---- 09 · COMFORT — tune the light ------------------- */}
          {step === "comfort" && (
            <Scene key="comfort" step="comfort" embedded={embedded} onBack={goBack}>
              <div className="mx-auto max-w-[520px]">
                <h1 className={ty.h2}>Tune the light</h1>
                <p className="mt-2.5 text-[0.86rem] text-[var(--l-40)]">These apply this very moment — and live in Settings later.</p>
                <div className="mt-8 flex flex-col gap-3">
                  <PrefRow
                    title="Larger text"
                    note="LETTERS GROW · NOTHING ELSE MOVES"
                    on={prefs.textLarge}
                    onChange={(v) => patchPrefs({ textLarge: v })}
                  />
                  <PrefRow
                    title="Calm motion"
                    note="THE LANGUAGE STILLS · MEANING REMAINS"
                    on={prefs.calmMotion}
                    onChange={(v) => patchPrefs({ calmMotion: v })}
                  />
                  <PrefRow
                    title="Ambient field"
                    note="THE ROOM'S LIGHT BREATHES"
                    on={prefs.ambient}
                    onChange={(v) => patchPrefs({ ambient: v })}
                  />
                </div>
                <Button variant="primary" className="mt-10 w-full" onClick={() => set("taps")}>
                  Continue
                </Button>
              </div>
            </Scene>
          )}

          {/* ---- 10 · TAPS — the gentle notifications ------------ */}
          {step === "taps" && (
            <Scene key="taps" step="taps" embedded={embedded} onBack={goBack}>
              <div className="mx-auto max-w-[520px]">
                <h1 className={ty.h2}>The gentle taps</h1>
                <p className="mt-2.5 text-[0.86rem] text-[var(--l-40)]">No noise. Every notice asks permission first.</p>
                <div className="mt-8 flex flex-col gap-3">
                  <PrefRow
                    title="Learning"
                    note="STREAKS · REVIEWS · CERTIFICATES"
                    on={prefs.notifs.learning}
                    onChange={(v) => patchPrefs({ notifs: { ...prefs.notifs, learning: v } })}
                  />
                  <PrefRow
                    title="Live gatherings"
                    note="WHEN SOMETHING YOU FOLLOW GOES LIVE"
                    on={prefs.notifs.live}
                    onChange={(v) => patchPrefs({ notifs: { ...prefs.notifs, live: v } })}
                  />
                  <PrefRow
                    title="Community"
                    note="REPLIES · MENTIONS · YOUR GROUP"
                    on={prefs.notifs.community}
                    onChange={(v) => patchPrefs({ notifs: { ...prefs.notifs, community: v } })}
                  />
                  <div className="hairline my-1" />
                  <PrefRow
                    title="System"
                    note="PLATFORM UPDATES · BROADCASTS"
                    on={prefs.notifs.system}
                    onChange={(v) => patchPrefs({ notifs: { ...prefs.notifs, system: v } })}
                  />
                </div>
                <Button variant="primary" className="mt-10 w-full" onClick={() => set("shelf")}>
                  Continue
                </Button>
              </div>
            </Scene>
          )}

          {/* ---- 11 · SHELF — a first shelf, optional ------------ */}
          {step === "shelf" && (
            <Scene key="shelf" step="shelf" embedded={embedded} onBack={goBack}>
              <div className="mx-auto max-w-[520px]">
                <h1 className={ty.h2}>A first shelf?</h1>
                <p className="mt-2.5 text-[0.86rem] text-[var(--l-40)]">A small beginning, chosen by Noor for your answers. Removable later — your home stays yours.</p>
                <div className="mt-8 flex flex-col gap-3">
                  {SHELF.map((s) => (
                    <div
                      key={s.title}
                      className="glass grain flex items-center gap-4 rounded-[var(--r-md)] px-5 py-4"
                    >
                      <span className="glass glass--veil flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
                        <s.icon size={17} strokeWidth={1.5} color="var(--noor)" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[0.94rem] font-medium text-[var(--l-100)]">{s.title}</span>
                        <span className="mono mt-1 block text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">{s.note}</span>
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-10 flex flex-col gap-4">
                  <Button
                    variant="primary"
                    className="w-full"
                    onClick={() => { patchPrefs({ sample: true }); finish(); }}
                  >
                    Place these in my home
                  </Button>
                  <Button
                    variant="glass"
                    className="w-full"
                    onClick={() => { patchPrefs({ sample: false }); finish(); }}
                  >
                    Start clean — an empty shelf
                  </Button>
                </div>
              </div>
            </Scene>
          )}

          {/* ---- 12 · COMPOSING — Noor prepares the home --------- */}
          {step === "composing" && (
            <motion.div
              key="composing"
              className="flex h-full flex-col items-center justify-center px-8 text-center"
              exit={{ opacity: 0, filter: "blur(8px)", transition: { duration: 0.5, ease: EASE.rise } }}
            >
              <NoorOrb size={embedded ? 120 : 140} state="thinking" />
              <div className="mt-11 flex h-16 items-start">
                <AnimatePresence mode="wait">
                  <motion.p
                    key={composeLine}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8, transition: { duration: 0.18 } }}
                    transition={{ duration: 0.4, ease: EASE.rise }}
                    className="shimmer-text text-[1.02rem]"
                  >
                    {["Gathering your constellation…", "Choosing the first light for your home…", "Warming the rooms you will visit…"][composeLine]}
                  </motion.p>
                </AnimatePresence>
              </div>
              <p className="mono mt-2 text-[0.58rem] tracking-[0.2em] text-[var(--l-20)]">CALM FIRST · NOISE NEVER</p>
            </motion.div>
          )}

          {/* ---- 13 · READY — the completion moment -------------- */}
          {step === "ready" && (
            <motion.div
              key="ready"
              className="relative flex h-full flex-col items-center justify-center px-8 pb-10 text-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, ease: EASE.rise }}
            >
              <motion.div
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 1.4, ease: EASE.rise }}
              >
                <NoorOrb size={embedded ? 118 : 140} state="responding" />
              </motion.div>
              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: DUR.cinematic, delay: 0.5, ease: EASE.rise }}
                className="ar mt-9 text-[2.1rem] leading-[1.4] text-[var(--l-100)] text-glow"
              >
                أَهْلًا وَسَهْلًا
              </motion.p>
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: DUR.rise, delay: 0.9, ease: EASE.rise }}
                className="mt-3 max-w-[40ch] text-[0.92rem] leading-[1.8] text-[var(--l-60)]"
              >
                {(name.trim() || "Guest")}, your home is composed — lit by
                what you chose, waiting quietly for you.
                {(intent === "teacher" || intent === "institution") && (
                  <span className="mt-3 block text-[0.86rem] leading-[1.8] text-[var(--noor)]">
                    Your {intent === "teacher" ? "teaching" : "institution"} application is with the platform's review — you will hear back here, in your bell.
                  </span>
                )}
              </motion.p>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 1, delay: 1.3 }}
                className="mt-7 flex max-w-[420px] flex-wrap items-center justify-center gap-x-4 gap-y-2"
              >
                {[
                  INTENTS.find((i) => i.id === intent)?.label.toUpperCase() ?? "STUDENT",
                  intent === "teacher" || intent === "institution" ? "APPLICATION SENT" : null,
                  ...(interests.length ? [`${interests.length} INTEREST${interests.length > 1 ? "S" : ""}`] : []),
                  `${goal} MIN/DAY`,
                  prefs.calmMotion ? "CALM MOTION" : null,
                  prefs.textLarge ? "LARGER TEXT" : null,
                  prefs.notifs.learning ? "MORNING LIGHT" : null,
                  prefs.sample ? "FIRST SHELF" : "CLEAN START",
                ].filter(Boolean).map((chip) => (
                  <span key={chip as string} className="mono flex items-center gap-1.5 text-[0.54rem] tracking-[0.16em] text-[var(--l-40)]">
                    <NoorDot size={4} /> {chip}
                  </span>
                ))}
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: DUR.rise, delay: 1.6, ease: EASE.rise }}
                className="mt-10 w-full max-w-[300px]"
              >
                <Button variant="primary" className="w-full" onClick={enter}>
                  Enter IBAL
                </Button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

/* ---- shared scene shell ----------------------------------------- */

function Scene({
  step, embedded, children, onBack,
}: {
  step: Step;
  embedded: boolean;
  children: React.ReactNode;
  onBack?: () => void;
}) {
  const idx = STEPS.indexOf(step);
  const progress = Math.max(0, idx) / (STEPS.length - 1);
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, filter: "blur(10px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      exit={{ opacity: 0, y: -14, filter: "blur(8px)", transition: { duration: 0.22, ease: EASE.swift } }}
      transition={{ duration: DUR.cinematic, ease: EASE.rise }}
      className={`relative flex flex-col ${embedded ? "h-full px-7 pb-16 pt-10" : "min-h-screen px-6 pb-16 pt-16 md:px-10"}`}
    >
      {/* the journey's hairline — thin light filling as you walk */}
      <div className={`absolute inset-x-0 ${embedded ? "top-5 px-7" : "top-6 px-6 md:px-10"}`}>
        <div className="h-px w-full" style={{ background: "var(--l-06)" }}>
          <motion.div
            className="h-px origin-left"
            style={{ background: "linear-gradient(90deg, rgba(239,230,209,0.25), rgba(239,230,209,0.85))" }}
            animate={{ scaleX: Math.max(progress, 0.02) }}
            transition={{ duration: DUR.glide, ease: EASE.glide }}
          />
        </div>
      </div>
      <div className="flex items-center justify-between">
        <span className="kicker !text-[0.58rem]">{CHAPTER[step]}</span>
        {onBack ? (
          <button onClick={onBack} className="glass glass--veil flex h-9 w-9 items-center justify-center rounded-full" aria-label="Go back">
            <ArrowLeft size={14} color="var(--l-60)" />
          </button>
        ) : (
          <span className="mono text-[0.56rem] tracking-[0.16em] text-[var(--l-20)]">
            {String(idx + 1).padStart(2, "0")} / {STEPS.length}
          </span>
        )}
      </div>
      <div className={`mt-5 min-h-0 flex-1 ${embedded ? "overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" : ""}`}>{children}</div>
      <p className={`mono ${embedded ? "absolute inset-x-0 bottom-5" : "mt-10"} text-center text-[0.54rem] tracking-[0.2em] text-[var(--l-20)]`}>
        IBAL · NOOR IS ALWAYS WITH YOU
      </p>
    </motion.div>
  );
}

/* ---- a preference row — honest words, one switch ----------------- */

function PrefRow({
  title, note, on, onChange,
}: {
  title: string;
  note: string;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div
      className="flex items-center justify-between rounded-[var(--r-md)] px-5 py-4"
      style={{
        boxShadow: "inset 0 0 0 1px var(--l-10)",
        background: on ? "linear-gradient(180deg, rgba(239,230,209,0.05), transparent)" : "rgba(255,255,255,0.015)",
      }}
    >
      <span>
        <span className="block text-[0.94rem] font-medium text-[var(--l-100)]">{title}</span>
        <span className="mono mt-1 block text-[0.56rem] tracking-[0.12em] text-[var(--l-20)]">{note}</span>
      </span>
      <Toggle on={on} onChange={onChange} label={title} />
    </div>
  );
}

/* ---- the fixed star field of the splash -------------------------- */

function StarField() {
  const stars = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => ({
        x: (i * 137.5) % 100,
        y: ((i * 61.8) % 92) + 2,
        s: (i % 3) + 1,
        d: (i % 7) * 0.4,
      })),
    [],
  );
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {stars.map((st, i) => (
        <motion.span
          key={i}
          className="absolute rounded-full"
          style={{
            left: `${st.x}%`, top: `${st.y}%`,
            width: st.s, height: st.s,
            background: "rgba(239,230,209,0.7)",
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.5, 0.14] }}
          transition={{ duration: 1.6, delay: 0.3 + st.d * 0.5, ease: EASE.glide }}
        />
      ))}
    </div>
  );
}
