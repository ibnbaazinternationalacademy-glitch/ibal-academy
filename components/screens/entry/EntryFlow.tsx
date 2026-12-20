"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, GraduationCap, Landmark, PenLine, Sparkles, User as UserIcon } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL, type Role, type User } from "@/lib/store";
import NoorOrb, { NoorDot } from "@/components/noor/NoorOrb";
import { Avatar, Button, Field } from "@/components/ui/controls";
import { INTEREST_OPTIONS, ARABIC_LEVELS } from "@/lib/data";

/* ============================================================
   ENTRY EXPERIENCE — the first light.
   Splash → Noor introduction → Welcome → Auth → Role →
   Personalization → the product. Every step breathes.
   ============================================================ */

type Step = "splash" | "intro" | "welcome" | "auth" | "role" | "personalize" | "composing";

export default function EntryFlow() {
  const { completeOnboarding } = useIBAL();
  const [step, setStep] = useState<Step>("splash");
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signup");
  const [role, setRole] = useState<Role>("student");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [authError, setAuthError] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [level, setLevel] = useState("reading");
  const [goal, setGoal] = useState(30);
  const [subStep, setSubStep] = useState(0);

  /* splash → noor introduction → welcome */
  useEffect(() => {
    if (step !== "splash") return;
    const t = setTimeout(() => setStep("intro"), 2600);
    return () => clearTimeout(t);
  }, [step]);

  useEffect(() => {
    if (step !== "intro") return;
    const t = setTimeout(() => setStep("welcome"), 3400);
    return () => clearTimeout(t);
  }, [step]);

  const finish = (asGuest = false) => {
    setStep("composing");
    setTimeout(() => {
      const finalName = name.trim() || "Idris Karim";
      const u: User = {
        name: finalName,
        initials: finalName.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase(),
        ar: name.trim() ? "" : "إدريس كريم",
        role, interests: interests.length ? interests : ["Tafsīr", "Arabic"],
        arabicLevel: level, goalMinutes: goal,
      };
      completeOnboarding(u);
      if (asGuest) setTimeout(() => window.dispatchEvent(new CustomEvent("ibal:guest")), 600);
    }, 2200);
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[var(--s-abyss)]">
      <AnimatePresence mode="wait">
        {step === "splash" && <Splash key="splash" onSkip={() => setStep("welcome")} />}
        {step === "intro" && <Intro key="intro" onSkip={() => setStep("welcome")} />}
        {step === "welcome" && (
          <Shell2 key="welcome" kicker="PEACE BE UPON YOU">
            <div className="text-center">
              <NoorOrb size={120} state="idle" className="mx-auto" />
              <h1 className="serif mt-12 text-[length:var(--t-h1)] leading-[1.12] text-[var(--l-100)]">
                Learning, in the light.
              </h1>
              <p className="ar mt-4 text-[1.3rem] text-[var(--l-40)]">نُورٌ عَلَىٰ نُورٍ</p>
              <p className="mx-auto mt-6 max-w-[40ch] text-[0.98rem] leading-[1.8] text-[var(--l-60)]">
                One quiet place for the Qurʾān, the sciences, the teachers and the
                community — with Noor, an intelligence that studies beside you.
              </p>
              <div className="mt-12 flex flex-col items-center gap-4">
                <Button variant="primary" className="w-full max-w-[300px]" onClick={() => { setAuthMode("signup"); setStep("auth"); }}>
                  Create your account
                </Button>
                <Button variant="glass" className="w-full max-w-[300px]" onClick={() => { setAuthMode("signin"); setStep("auth"); }}>
                  Sign in
                </Button>
                <button
                  onClick={() => finish(true)}
                  className="mono mt-3 text-[0.62rem] tracking-[0.18em] text-[var(--l-20)] transition-colors hover:text-[var(--l-60)]"
                >
                  EXPLORE WITHOUT AN ACCOUNT →
                </button>
              </div>
            </div>
          </Shell2>
        )}
        {step === "auth" && (
          <Shell2 key="auth" kicker={authMode === "signin" ? "WELCOME BACK" : "A QUIET PLACE AWAITS"} onBack={() => setStep("welcome")}>
            <div className="mx-auto max-w-[400px]">
              <h1 className="serif text-[length:var(--t-h2)] text-[var(--l-100)]">
                {authMode === "signin" ? "Return to your studies" : "Begin with a name"}
              </h1>
              <div className="mt-9 flex flex-col gap-5">
                {authMode === "signup" && <Field label="NAME" placeholder="Your name, or the one you study under" value={name} onChange={setName} />}
                <Field label="EMAIL" placeholder="you@example.com" value={email} onChange={setEmail} />
                <Field label="PASSWORD" placeholder="At least six quiet characters" value={pass} onChange={setPass} hint="6+ CHARS" />
                {authError && (
                  <motion.p initial={{ opacity: 0, x: 0 }} animate={{ opacity: 1, x: [0, -6, 6, -3, 0] }} transition={{ duration: 0.4 }} className="text-[0.8rem] text-[var(--live)]">
                    {authError}
                  </motion.p>
                )}
                <Button
                  variant="primary"
                  className="mt-3 w-full"
                  onClick={() => {
                    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setAuthError("A real email and six characters — that is all we ask."); return; }
                    if (pass.length < 6) { setAuthError("Six quiet characters for the password."); return; }
                    if (authMode === "signup" && name.trim().length < 2) { setAuthError("Your name — even one word — opens the account."); return; }
                    setAuthError("");
                    setStep("role");
                  }}
                >
                  {authMode === "signin" ? "Sign in" : "Continue"}
                </Button>
                <button
                  onClick={() => setAuthMode(authMode === "signin" ? "signup" : "signin")}
                  className="mono text-center text-[0.62rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
                >
                  {authMode === "signin" ? "NEW HERE? CREATE AN ACCOUNT" : "ALREADY STUDYING HERE? SIGN IN"}
                </button>
                <div className="hairline my-1" />
                <button
                  onClick={() => { finish(true); }}
                  className="glass glass--veil flex min-h-[48px] w-full items-center justify-center rounded-full text-[0.82rem] text-[var(--l-60)] transition-all duration-300 hover:text-[var(--l-100)]"
                >
                  Continue with a passkey — arriving with accounts
                </button>
              </div>
            </div>
          </Shell2>
        )}
        {step === "role" && (
          <Shell2 key="role" kicker="WHO STUDIES HERE" onBack={() => setStep("auth")}>
            <div className="mx-auto max-w-[520px]">
              <h1 className="serif text-[length:var(--t-h2)] text-[var(--l-100)]">How will IBAL serve you?</h1>
              <div className="mt-9 grid gap-3.5 sm:grid-cols-2">
                {([
                  { id: "student", icon: UserIcon, label: "Student", note: "Courses, halaqahs, a companion" },
                  { id: "teacher", icon: GraduationCap, label: "Teacher", note: "A classroom held in light" },
                  { id: "creator", icon: PenLine, label: "Creator", note: "Knowledge worth sharing" },
                  { id: "institution", icon: Landmark, label: "Institution", note: "A whole academy, hosted" },
                ] as { id: Role; icon: React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>; label: string; note: string }[]).map((r) => (
                  <button
                    key={r.id}
                    onClick={() => setRole(r.id)}
                    className={`glass grain rounded-[var(--r-md)] p-5.5 text-left transition-all duration-400 ${role === r.id ? "glow-warm" : ""}`}
                    style={role === r.id ? { background: "linear-gradient(180deg, rgba(239,230,209,0.08), rgba(239,230,209,0.02))" } : undefined}
                  >
                    <div className="flex items-center justify-between">
                      <span className="glass glass--veil flex h-10 w-10 items-center justify-center rounded-full">
                        <r.icon size={16} strokeWidth={1.6} color={role === r.id ? "var(--noor)" : "var(--l-60)"} />
                      </span>
                      {role === r.id && <Check size={15} color="var(--noor)" />}
                    </div>
                    <p className="mt-4 text-[1rem] font-medium text-[var(--l-100)]">{r.label}</p>
                    <p className="mono mt-1.5 text-[0.6rem] tracking-[0.12em] text-[var(--l-20)]">{r.note.toUpperCase()}</p>
                  </button>
                ))}
              </div>
              <Button variant="primary" className="mt-9 w-full" onClick={() => setStep("personalize")}>
                Continue
              </Button>
            </div>
          </Shell2>
        )}
        {step === "personalize" && (
          <Shell2 key="personalize" kicker={`PERSONALIZATION · ${subStep + 1} / 3`} onBack={() => (subStep > 0 ? setSubStep(subStep - 1) : setStep("role"))}>
            <div className="mx-auto max-w-[520px]">
              <AnimatePresence mode="wait">
                {subStep === 0 && (
                  <motion.div key="s0" {...stepAnim}>
                    <h1 className="serif text-[length:var(--t-h2)] text-[var(--l-100)]">What draws you first?</h1>
                    <p className="mt-2.5 text-[0.88rem] text-[var(--l-40)]">Choose a few. The home will grow around them.</p>
                    <div className="mt-8 flex flex-wrap gap-2.5">
                      {INTEREST_OPTIONS.map((it) => {
                        const on = interests.includes(it);
                        return (
                          <button
                            key={it}
                            onClick={() => setInterests((s) => (on ? s.filter((x) => x !== it) : [...s, it]))}
                            className={`rounded-full border px-5 py-2.5 text-[0.84rem] transition-all duration-300 ${on ? "border-[rgba(239,230,209,0.45)] bg-[rgba(239,230,209,0.10)] text-[var(--noor)] shadow-[0_0_26px_-8px_rgba(239,230,209,0.5)]" : "border-[var(--l-10)] text-[var(--l-60)] hover:border-[var(--l-20)]"}`}
                          >
                            {it}
                          </button>
                        );
                      })}
                    </div>
                    <Button variant="primary" className="mt-10 w-full" onClick={() => setSubStep(1)}>Continue</Button>
                  </motion.div>
                )}
                {subStep === 1 && (
                  <motion.div key="s1" {...stepAnim}>
                    <h1 className="serif text-[length:var(--t-h2)] text-[var(--l-100)]">And your Arabic?</h1>
                    <div className="mt-8 flex flex-col gap-3">
                      {ARABIC_LEVELS.map((l) => (
                        <button
                          key={l.id}
                          onClick={() => setLevel(l.id)}
                          className={`flex items-center justify-between rounded-[var(--r-md)] px-5.5 py-4.5 text-left transition-all duration-300 ${level === l.id ? "glow-warm" : ""}`}
                          style={{
                            boxShadow: "inset 0 0 0 1px var(--l-10)",
                            background: level === l.id ? "linear-gradient(180deg, rgba(239,230,209,0.07), transparent)" : "rgba(255,255,255,0.015)",
                          }}
                        >
                          <span>
                            <span className="block text-[0.95rem] font-medium text-[var(--l-100)]">{l.label}</span>
                            <span className="mono mt-1 block text-[0.6rem] tracking-[0.12em] text-[var(--l-20)]">{l.note.toUpperCase()}</span>
                          </span>
                          {level === l.id && <NoorDot size={8} />}
                        </button>
                      ))}
                    </div>
                    <Button variant="primary" className="mt-10 w-full" onClick={() => setSubStep(2)}>Continue</Button>
                  </motion.div>
                )}
                {subStep === 2 && (
                  <motion.div key="s2" {...stepAnim}>
                    <h1 className="serif text-[length:var(--t-h2)] text-[var(--l-100)]">A daily promise</h1>
                    <p className="mt-2.5 text-[0.88rem] text-[var(--l-40)]">Small and kept beats large and broken.</p>
                    <div className="mt-9 flex justify-center gap-4">
                      {[15, 30, 45].map((m) => (
                        <button
                          key={m}
                          onClick={() => setGoal(m)}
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
                    <Button variant="primary" className="mt-11 w-full" onClick={finish}>
                      Compose my IBAL
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </Shell2>
        )}
        {step === "composing" && <Composing key="composing" />}
      </AnimatePresence>
    </main>
  );
}

const stepAnim = {
  initial: { opacity: 0, y: 18, filter: "blur(8px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, y: -12, filter: "blur(6px)", transition: { duration: 0.2, ease: EASE.swift } },
  transition: { duration: DUR.glide, ease: EASE.rise },
};

/* ---- shared entry shell --------------------------------------- */

function Shell2({
  kicker, children, onBack,
}: {
  kicker: string;
  children: React.ReactNode;
  onBack?: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, filter: "blur(12px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      exit={{ opacity: 0, y: -16, filter: "blur(8px)", transition: { duration: 0.24, ease: EASE.swift } }}
      transition={{ duration: DUR.cinematic, ease: EASE.rise }}
      className="relative flex min-h-screen flex-col px-6 pb-16 pt-24"
    >
      <div className="flex items-center justify-between">
        <span className="kicker">{kicker}</span>
        {onBack && (
          <button onClick={onBack} className="glass glass--veil flex h-9 w-9 items-center justify-center rounded-full" aria-label="Back">
            <ArrowLeft size={14} color="var(--l-60)" />
          </button>
        )}
      </div>
      <div className="mt-10 flex-1">{children}</div>
      <p className="mono mt-14 text-center text-[0.56rem] tracking-[0.2em] text-[var(--l-20)]">
        IBAL · NOOR IS ALWAYS WITH YOU
      </p>
    </motion.div>
  );
}

/* ---- splash — darkness, then a point of light ------------------ */

function Splash({ onSkip }: { onSkip: () => void }) {
  return (
    <motion.div
      onClick={onSkip}
      role="button"
      aria-label="Skip introduction"
      className="relative flex min-h-screen cursor-pointer flex-col items-center justify-center"
      exit={{ opacity: 0, scale: 1.04, filter: "blur(10px)", transition: { duration: 0.7, ease: EASE.rise } }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.4 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.6, ease: EASE.rise }}
      >
        <div className="anim-breathe"><NoorOrb size={110} state="idle" /></div>
      </motion.div>
      <motion.h1
        initial={{ opacity: 0, letterSpacing: "0.8em" }}
        animate={{ opacity: 1, letterSpacing: "0.42em" }}
        transition={{ duration: 1.8, delay: 0.5, ease: EASE.rise }}
        className="mt-14 text-[1.6rem] font-medium text-[var(--l-100)]"
      >
        IBAL
      </motion.h1>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.4, delay: 1.1 }}
        className="ar mt-5 text-[1.1rem] text-[var(--l-40)]"
      >
        نُورٌ عَلَىٰ نُورٍ
      </motion.p>
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 2.4, delay: 0.6, ease: EASE.glide }}
        className="mt-14 h-px w-40 origin-center"
        style={{ background: "linear-gradient(90deg, transparent, rgba(239,230,209,0.7), transparent)" }}
      />
      <p className="mono absolute bottom-10 text-[0.54rem] tracking-[0.24em] text-[var(--l-20)]">TAP ANYWHERE TO CONTINUE</p>
    </motion.div>
  );
}

/* ---- Noor introduction — the companion arrives ----------------- */

function Intro({ onSkip }: { onSkip: () => void }) {
  return (
    <motion.div
      onClick={onSkip}
      role="button"
      aria-label="Skip introduction"
      className="flex min-h-screen cursor-pointer flex-col items-center justify-center px-8 text-center"
      exit={{ opacity: 0, y: -20, filter: "blur(10px)", transition: { duration: 0.6, ease: EASE.rise } }}
    >
      <motion.div initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.5, ease: EASE.rise }}>
        <NoorOrb size={180} state="idle" />
      </motion.div>
      <motion.p
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.2, delay: 0.9, ease: EASE.rise }}
        className="serif mt-14 text-[2rem] text-[var(--l-100)]"
      >
        This is Noor.
      </motion.p>
      <motion.p
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.2, delay: 1.6, ease: EASE.rise }}
        className="mt-4 max-w-[38ch] text-[0.98rem] leading-[1.8] text-[var(--l-60)]"
      >
        It breathes beside you while you study, gathers your notes while you
        listen, and answers only with sources. You will meet it everywhere —
        never in a separate room.
      </motion.p>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 2.4 }}
        className="mono mt-10 text-[0.6rem] tracking-[0.22em] text-[var(--l-20)]"
      >
        <Sparkles size={11} color="var(--noor)" className="mr-2.5 inline" />
        IBAL INTELLIGENCE · TAP TO CONTINUE
      </motion.p>
    </motion.div>
  );
}

/* ---- composing — Noor prepares the home ------------------------ */

function Composing() {
  return (
    <motion.div className="flex min-h-screen flex-col items-center justify-center px-8 text-center" exit={{ opacity: 0 }}>
      <NoorOrb size={140} state="thinking" />
      <p className="shimmer-text mt-12 text-[1.05rem]">Composing your home from what you chose…</p>
      <p className="mono mt-4 text-[0.6rem] tracking-[0.2em] text-[var(--l-20)]">CALM FIRST · NOISE NEVER</p>
    </motion.div>
  );
}
