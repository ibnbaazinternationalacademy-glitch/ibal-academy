"use client";

import { useEffect, useState } from "react";
import { useIBAL } from "@/lib/store";
import { ROLE_DEFS, CATEGORY_META, type NotifCategory } from "@/lib/roles";
import type { Role, Application } from "@/lib/store";
import { BackButton, Row, SectionTitle, Sheet, Toggle } from "@/components/app/kit";
import { COUNTRIES, countryFlag, countryName, normalizeCountry } from "@/lib/countries";
import { THEMES, resolveTheme, type ThemeId } from "@/lib/themes";
import { signUp, signInWithGoogle } from "@/lib/auth";
import { play as playSound } from "@/lib/audio";
import {Bell, Globe, Landmark, Moon, Palette, ScrollText, ShieldCheck, Sparkles, User, Volume2, ALargeSmall, GraduationCap, Radio, Users, ShieldAlert, Building2, Clock, CheckCircle2, Check, LogOut, VolumeX, Lightbulb, GraduationCap as GradIcon, Radio as RadioIcon} from "lucide-react";

/* ============================================================
   SETTINGS — every switch answers; nothing is buried.
   The design language itself is one row: Lumen is law.
   ============================================================ */

/* the category → icon map for the preference center */
const CATEGORY_ICONS: Record<NotifCategory, React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>> = {
  learning: ScrollText,
  live: Radio,
  community: Users,
  teaching: GraduationCap,
  institution: Building2,
  moderation: ShieldAlert,
  system: Bell,
};

/* per-role preference order — the same NotifPrefs, listed by what the role hears */
const CATEGORY_KEYS_BY_ROLE: Record<Role, NotifCategory[]> = {
  student: ["learning", "live", "community"],
  teacher: ["teaching", "live", "community", "learning"],
  owner: ["institution", "teaching", "community"],
  staff: ["institution", "live", "community"],
  moderator: ["moderation", "community", "system"],
  admin: ["moderation", "system", "institution", "community"],
};

export default function SettingsScreen() {
  const { user, toast, go, signOut, updateUser, reduceMotion, setReduceMotion, ambientOn, setAmbientOn, textLarge, setTextLarge, theme, setTheme, notifs, setNotifs, celebrateSound, setCelebrateSound, soundPrefs, setSoundPref, arabicNumerals, setArabicNumerals, applications, submitApplication } = useIBAL();
  /* Noor's voice is the platform's own sound law — one truth between
     this row and Noor's own panel */
  const noorVoice = soundPrefs.voice;
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [accEmail, setAccEmail] = useState("");
  const [accPass, setAccPass] = useState("");
  const [accBusy, setAccBusy] = useState(false);
  const [accError, setAccError] = useState("");
  const [signOutWord, setSignOutWord] = useState("");
  /* the hand's own two letters — seeded from the account, kept honest
     on change (normalizeCountry refuses anything but a real code) */
  const [countrySel, setCountrySel] = useState<string | null>(() => normalizeCountry(user?.country) ?? null);

  /* every switch here performs its real operation — the toggles that
     once lived as local state (prayer quiet, Arabic numerals, Noor's
     voice) now ride the platform's own persisted laws */

  const flipNotif = (k: keyof typeof notifs, label: string) => {
    setNotifs({ ...notifs, [k]: !notifs[k] });
    toast(`${label} ${notifs[k] ? "off" : "on"}`, "ok");
  };

  /* authority is never a toggle here. Applications are the only road
     to more responsibility, and they are reviewed by the platform —
     not chosen by the hand that wants them. */
  const teacherApp = applications.find((a) => a.kind === "teacher");
  const instApp = applications.find((a) => a.kind === "institution");
  const applyFor = (kind: "teacher" | "institution") => {
    submitApplication(kind);
    toast(kind === "teacher" ? "Application sent — the platform will review it" : "Application sent — verification begins", "noor");
  };

  /* the categories a role is actually told about — prefs tell the truth */
  const roleCategories = (user?.role ? CATEGORY_KEYS_BY_ROLE[user.role as Role] : ["learning", "live", "community"]) as NotifCategory[];

  /* the desk keeps a map of the room — where you are, always lit */
  const SECTIONS = [
    { id: "account", label: "Account", icon: User },
    { id: "appearance", label: "Appearance & sound", icon: Palette },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "motion", label: "Motion & access", icon: ALargeSmall },
    { id: "design", label: "Design", icon: Sparkles },
  ] as const;
  const [active, setActive] = useState<string>("account");

  useEffect(() => {
    const els = SECTIONS
      .map((sec) => document.getElementById(`set-${sec.id}`))
      .filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (vis[0]) setActive(vis[0].target.id.replace("set-", ""));
      },
      { rootMargin: "-15% 0px -65% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const jumpTo = (id: string) => {
    setActive(id);
    document.getElementById(`set-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const flipMotion = () => {
    setReduceMotion(!reduceMotion);
    toast(reduceMotion ? "The language breathes again" : "The language stills — meaning remains", reduceMotion ? "ok" : "noor");
  };

  const flipAmbient = () => {
    setAmbientOn(!ambientOn);
    toast(ambientOn ? "The rooms hold still light" : "The rooms breathe their hues again", "ok");
  };

  return (
    <div className="flex flex-col gap-9 pt-1 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start lg:gap-14">
      <div className="flex flex-col gap-4 lg:col-span-2">
        <BackButton to="profile" />
        <h1 className="serif text-[length:var(--t-h2)] leading-tight text-[var(--l-100)]">Settings</h1>
      </div>

      {/* the desk's map — every switch one glance away */}
      <nav className="sticky top-24 hidden flex-col gap-1 lg:flex" aria-label="Settings sections">
        {SECTIONS.map((sec) => (
          <button
            key={sec.id}
            onClick={() => jumpTo(sec.id)}
            aria-current={active === sec.id ? "true" : undefined}
            className={`flex items-center gap-3 rounded-[var(--r-sm)] px-3.5 py-2.5 text-left text-[0.84rem] transition-colors duration-300 ${active === sec.id ? "bg-[rgba(255,255,255,0.05)] text-[var(--l-100)]" : "text-[var(--l-40)] hover:text-[var(--l-80)]"}`}
          >
            <sec.icon size={14} strokeWidth={1.6} color={active === sec.id ? "var(--noor)" : "var(--l-20)"} />
            {sec.label}
          </button>
        ))}
        <div className="hairline mt-4" />
        <p className="mono mt-2 px-3.5 text-[0.54rem] leading-[1.9] tracking-[0.14em] text-[var(--l-20)]">
          LUMEN V1.0<br />NOOR IS ALWAYS WITH YOU
        </p>
      </nav>

      <div className="flex min-w-0 flex-col gap-9">
      <section id="set-account">
        <SectionTitle kicker="WHO IBAL SERVES" title="Account" />
        <div className="flex flex-col gap-2.5">
          <Row icon={User} title={user?.name ?? "—"} meta={`${(ROLE_DEFS[user?.role ?? "student"].label).toUpperCase()} · ${user?.arabicLevel.toUpperCase()}`} onClick={() => go("profile")} />
          {user?.email && <Row icon={Globe} title={user.email} meta="ACCOUNT EMAIL · SIGNED IN" right={<span className="h-2 w-2 rounded-full" style={{ background: "var(--ok)", boxShadow: "0 0 10px rgba(157,184,162,0.7)" }} aria-hidden />} />}
          {user?.guest && (
            <div className="glass glass--veil rounded-[var(--r-md)] px-5.5 py-4.5">
              <p className="mono mb-2 text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">A BORROWED LAMP</p>
              <p className="text-[0.88rem] leading-[1.7] text-[var(--l-60)]">
                You are exploring as a guest — your streak and notes live on this device only. Create an account and they travel with you.
              </p>
              <button
                onClick={() => { setAccountOpen(true); setAccError(""); }}
                className="mono mt-4 flex min-h-[44px] w-full items-center justify-center rounded-full text-[0.6rem] tracking-[0.16em] text-black transition-all"
                style={{ background: "var(--l-100)" }}
              >
                CREATE YOUR ACCOUNT
              </button>
            </div>
          )}
          <div className="glass glass--veil rounded-[var(--r-md)] px-5.5 py-4.5">
            <p className="mono mb-3 text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">
              {ROLE_DEFS[user?.role ?? "student"].label.toUpperCase()} — {ROLE_DEFS[user?.role ?? "student"].scope.toUpperCase()}
            </p>
            <p className="text-[0.88rem] leading-[1.7] text-[var(--l-60)]">
              {ROLE_DEFS[user?.role ?? "student"].purpose}
            </p>
            <p className="mono mt-3 text-[0.54rem] leading-[1.8] tracking-[0.12em] text-[var(--l-20)]">
              ROLES ARE GRANTED BY THE PLATFORM, NEVER CHOSEN — PROTECTED ROLES ARE PROVISIONED, NOT PUBLISHED
            </p>
          </div>

          {/* WHERE YOU GATHER FROM — said by your own hand, never
              inferred; worn as your flag in the rooms you join, or
              left unsaid entirely */}
          <div className="glass glass--veil rounded-[var(--r-md)] px-5.5 py-4.5">
            <p className="mono mb-1 text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">WHERE YOU GATHER FROM</p>
            <p className="text-[0.84rem] leading-[1.7] text-[var(--l-60)]">
              Your flag joins the live rooms you enter — said by you, shown beside your name, never guessed. Leave it unsaid and the room simply does not know.
            </p>
            <div className="mt-3.5 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full text-[1.15rem]" style={{ background: "rgba(255,255,255,0.04)", boxShadow: "inset 0 0 0 1px var(--l-06)" }} aria-hidden>
                {countryFlag(countrySel) || "🌐"}
              </span>
              <select
                value={countrySel ?? ""}
                onChange={(e) => {
                  const next = e.target.value ? normalizeCountry(e.target.value) : null;
                  setCountrySel(next);
                  updateUser({ country: next });
                  toast(next ? `Your flag is worn — ${countryName(next)}` : "Your place stays unsaid", "ok");
                }}
                aria-label="Your country"
                className="mono min-h-[44px] w-full appearance-none rounded-full bg-transparent px-4 text-[0.72rem] tracking-[0.08em] text-[var(--l-100)] outline-none"
                style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}
              >
                <option value="">UNSAID — THE ROOM DOES NOT KNOW</option>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code} className="bg-[var(--s-2)] text-[var(--l-100)]">{countryFlag(c.code)} {c.code} · {c.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* the door out — typed, honest, reversible by signing back in */}
          <Row
            icon={LogOut}
            title="Sign out on this device"
            meta="IDENTITY LEAVES · PREFERENCES STAY"
            onClick={() => { setSignOutOpen(true); setSignOutWord(""); }}
          />

          {/* the application card — one road to more responsibility */}
          {user && user.role === "student" && (
            <ApplicationCard
              kicker="GROW YOUR PART IN THE HOUSE"
              title="Teach on IBAL"
              note="Verified teachers open courses, host live halls and grade with the full desk."
              app={teacherApp}
              onApply={() => applyFor("teacher")}
              stateLabel="TEACHING APPLICATION"
            />
          )}
          {user && user.role === "student" && (
            <ApplicationCard
              kicker="BRING YOUR ACADEMY"
              title="Host an institution"
              note="A verified institution carries its own rooms, teachers, students and desk."
              app={instApp}
              onApply={() => applyFor("institution")}
              stateLabel="INSTITUTION APPLICATION"
            />
          )}
        </div>
      </section>

      <section id="set-theme">
        <SectionTitle kicker="THE LIGHT YOU LIVE IN" title="Theme" />
        <p className="-mt-5 max-w-[60ch] text-[0.88rem] leading-[1.75] text-[var(--l-40)]">
          Ten light temperatures over one language — the same rooms, the same type, the same motion. Nothing is rebuilt when the light changes; only the light itself.
        </p>
        <div
          className="mt-2.5 flex gap-2.5 overflow-x-auto pb-2"
          role="radiogroup"
          aria-label="Theme"
        >
          {THEMES.map((t) => {
            const active = theme === t.id;
            const resolved = t.id === "system" ? resolveTheme(t.id) : t.id;
            return (
              <button
                key={t.id}
                role="radio"
                aria-checked={active}
                onClick={() => { setTheme(t.id as ThemeId); toast(t.id === "system" ? "The light follows your device's day and night" : `${t.label} — the same rooms in another light`, "noor"); }}
                className={`glass relative flex w-[150px] shrink-0 flex-col gap-2 rounded-[var(--r-md)] p-3 text-left transition-transform active:scale-[0.98] ${active ? "glow-warm" : ""}`}
              >
                <span
                  aria-hidden
                  className="relative flex h-[54px] items-end overflow-hidden rounded-[var(--r-sm)]"
                  style={{ background: t.swatch.canvas }}
                >
                  {/* the swatch shows the theme's own strata + accent */}
                  <span className="absolute left-2 top-2 h-2.5 w-2.5 rounded-full" style={{ background: t.swatch.accent }} />
                  <span className="absolute right-2 top-3 h-2 w-8 rounded-full" style={{ background: t.swatch.accent, opacity: 0.28 }} />
                  <span className="absolute bottom-1.5 left-2 h-1.5 w-14 rounded-full" style={{ background: t.swatch.accent, opacity: 0.16 }} />
                  <span className="absolute bottom-1.5 right-2 h-1.5 w-6 rounded-full" style={{ background: t.swatch.accent, opacity: 0.34 }} />
                </span>
                <span className="flex items-center justify-between">
                  <span className="text-[0.86rem] font-medium" style={{ color: "var(--l-100)" }}>{t.label}</span>
                  {active && <Check size={14} color="var(--noor)" aria-hidden />}
                </span>
                <span className="text-[0.72rem] leading-[1.5]" style={{ color: "var(--l-40)" }}>
                  {t.id === "system"
                    ? (resolved === "light" ? "Daylight now · day and night, from your device" : "Dark now · day and night, from your device")
                    : t.note}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section id="set-appearance">
        <SectionTitle kicker="HOW LIGHT BEHAVES" title="Appearance & sound" />
        <div className="flex flex-col gap-2.5">
          <SwitchRow
            icon={Moon}
            label="Prayer-time quiet mode"
            note="Every tone rests at the five hours — the sun's own position, for the city the Tools room holds"
            on={soundPrefs.prayerQuiet}
            onFlip={() => {
              const next = !soundPrefs.prayerQuiet;
              setSoundPref("prayerQuiet", next);
              toast(next ? "The tones will rest at the five hours" : "The tones keep their voice through the hours", "noor");
            }}
          />
          <SwitchRow icon={Palette} label="Ambient intensity" note="How strongly each room holds its hue" on={ambientOn} onFlip={flipAmbient} />
          <SwitchRow
            icon={ScrollText}
            label="Arabic numerals in dates"
            note="٢٠٢٦ rendered alongside 2026 — every dated surface speaks both hands"
            on={arabicNumerals}
            onFlip={() => {
              const next = !arabicNumerals;
              setArabicNumerals(next);
              toast(next ? "Dates speak both hands — 26 Dec 2026 · ٢٦ ديسمبر ٢٠٢٦" : "Dates keep the western hand", "noor");
            }}
          />
          <SwitchRow
            icon={Volume2}
            label="Noor's voice"
            note="Her completed answers are spoken aloud as they arrive — the browser's own voice"
            on={noorVoice}
            onFlip={() => {
              const next = !noorVoice;
              setSoundPref("voice", next);
              toast(next ? "Noor will speak her answers as they arrive" : "Noor keeps her answers written", "noor");
            }}
          />
          <SwitchRow
            icon={Sparkles}
            label="Celebration sound"
            note="A two-note chime when the app celebrates — never by surprise"
            on={celebrateSound}
            onFlip={() => { setCelebrateSound(!celebrateSound); toast(celebrateSound ? "Celebrations keep their silence" : "A soft chime will answer the milestones", "noor"); }}
          />
          {/* ---- THE IBAL SOUND — the designed identity, governed ----
              Five switches, one voice. Turning a family on answers
              with its own tone — the preview is the honest proof. */}
          <SwitchRow
            icon={soundPrefs.master ? Volume2 : VolumeX}
            label="Master sound"
            note={soundPrefs.master ? "THE PLATFORM SPEAKS · QUIET BY DESIGN" : "SILENCE, BY CHOICE"}
            on={soundPrefs.master}
            onFlip={() => {
              const next = !soundPrefs.master;
              setSoundPref("master", next);
              if (next) setTimeout(() => playSound("theme"), 60);
              toast(next ? "The IBAL sound is on — quiet, purposeful" : "The platform keeps its silence", "noor");
            }}
          />
          {soundPrefs.master && (
            <>
              <SwitchRow
                icon={Lightbulb}
                label="System tones"
                note="OPENING · NAVIGATION · THEMES · NOOR"
                on={soundPrefs.system}
                onFlip={() => { const v = !soundPrefs.system; setSoundPref("system", v); if (v) setTimeout(() => playSound("noor"), 60); }}
              />
              <SwitchRow
                icon={GradIcon}
                label="Learning tones"
                note="LESSONS · QUIZ · ACHIEVEMENTS"
                on={soundPrefs.learning}
                onFlip={() => { const v = !soundPrefs.learning; setSoundPref("learning", v); if (v) setTimeout(() => playSound("lesson.done"), 60); }}
              />
              <SwitchRow
                icon={RadioIcon}
                label="Live classroom tones"
                note="JOINING · MICROPHONE · HANDS · THE CLASS BEGINS"
                on={soundPrefs.live}
                onFlip={() => { const v = !soundPrefs.live; setSoundPref("live", v); if (v) setTimeout(() => playSound("live.join"), 60); }}
              />
              <SwitchRow
                icon={Bell}
                label="Notification tones"
                note="THE BELL · REACTIONS · MESSAGES"
                on={soundPrefs.notify}
                onFlip={() => { const v = !soundPrefs.notify; setSoundPref("notify", v); if (v) setTimeout(() => playSound("notif"), 60); }}
              />
            </>
          )}
        </div>
      </section>

      <section id="set-notifications">
        <SectionTitle kicker="WHEN IBAL MAY SPEAK" title="Notifications" />
        <p className="-mt-5 max-w-[60ch] text-[0.88rem] leading-[1.75] text-[var(--l-40)]">
          A muted category is still delivered — it simply stops ringing the bell. Everything else arrives the moment it happens.
        </p>
        <div className="mt-2.5 flex flex-col gap-2.5">
          {roleCategories.map((k) => (
            <SwitchRow
              key={k}
              icon={CATEGORY_ICONS[k]}
              label={CATEGORY_META[k].label}
              note={CATEGORY_META[k].note}
              on={notifs[k]}
              onFlip={() => flipNotif(k, CATEGORY_META[k].label)}
            />
          ))}
          <SwitchRow
            icon={Moon}
            label="Rest hours"
            note="21:00 → fajr · the bell's items still land, its sound does not"
            on={soundPrefs.restHours}
            onFlip={() => {
              const next = !soundPrefs.restHours;
              setSoundPref("restHours", next);
              toast(next ? "The bell rests from 21:00 until fajr — its items still land" : "The bell speaks through the night", "noor");
            }}
          />
        </div>
      </section>

      <section id="set-motion">
        <SectionTitle kicker="STILLNESS BY CHOICE" title="Motion & access" />
        <div className="flex flex-col gap-2.5">
          <SwitchRow icon={ALargeSmall} label="Larger text" note="Letters grow; nothing else moves" on={textLarge} onFlip={() => { setTextLarge(!textLarge); toast(textLarge ? "Text returns to its measure" : "Text grows — honored everywhere", "noor"); }} />
          <SwitchRow icon={Moon} label="Reduce motion" note="The language stills; meaning remains" on={reduceMotion} onFlip={flipMotion} />
          <Row icon={Globe} title="Interface language" meta="ENGLISH · ARABIC BLENDED BY YOUR LEVEL" onClick={() => go("profile")} />
        </div>
      </section>

      <section id="set-design">
        <SectionTitle kicker="THE FOUNDATION UNDER EVERYTHING" title="Design" />
        <div className="flex flex-col gap-2.5">
          <Row icon={Sparkles} title="Design Laboratory — Lumen v1.0" meta="THE LIVING SPECIFICATION · /DESIGN" onClick={() => window.open("/design", "_blank")} />
          <Row icon={ShieldCheck} title="Privacy" meta="Your notes are yours; Noor reads only when asked" onClick={() => setPrivacyOpen(true)} />
          <Row icon={Landmark} title="About IBAL" meta="An ecosystem for learning, community and knowledge" onClick={() => toast("Built on Lumen v1.0 — the design system is the law", "noor")} />
        </div>
      </section>

      <p className="mono pb-4 text-center text-[0.56rem] leading-[1.9] tracking-[0.2em] text-[var(--l-20)] lg:hidden">
        IBAL · LUMEN V1.0<br />NOOR IS ALWAYS WITH YOU
      </p>
      </div>

      {/* sign out — typed, because leaving is serious */}
      <Sheet open={signOutOpen} onClose={() => setSignOutOpen(false)} title="Leave this device">
        <div className="flex flex-col gap-5">
          <p className="text-[0.92rem] leading-[1.85] text-[var(--l-60)]">
            Your identity, applications, streak and study record leave this device. Your preferences — theme, motion, text size — stay, because they belong to the room, not the account.
          </p>
          <label className="flex flex-col gap-2">
            <span className="mono text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">TYPE “SIGN OUT” TO CONFIRM</span>
            <input
              value={signOutWord}
              onChange={(e) => setSignOutWord(e.target.value)}
              placeholder="SIGN OUT"
              autoComplete="off"
              className="h-[52px] w-full rounded-[var(--r-sm)] px-4 text-[0.92rem] text-[var(--l-100)] placeholder:text-[var(--l-20)] focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{ background: "var(--s-2)", boxShadow: "inset 0 0 0 1px var(--l-10)" }}
            />
          </label>
          <button
            disabled={signOutWord.trim().toUpperCase() !== "SIGN OUT"}
            onClick={() => {
              setSignOutOpen(false);
              signOut();
              toast("The door closes gently — your studies were kept until now, and may begin again", "noor");
            }}
            className="mono flex min-h-[52px] w-full items-center justify-center rounded-full text-[0.62rem] tracking-[0.16em] transition-all"
            style={{
              background: signOutWord.trim().toUpperCase() === "SIGN OUT" ? "var(--live)" : "var(--l-06)",
              color: signOutWord.trim().toUpperCase() === "SIGN OUT" ? "#fff" : "var(--l-20)",
              cursor: signOutWord.trim().toUpperCase() === "SIGN OUT" ? "pointer" : "not-allowed",
            }}
          >
            SIGN OUT
          </button>
        </div>
      </Sheet>

      {/* ---- the account door — a guest becomes an account, the
          studies stay on the desk. Real signUp against the cloud;
          when the cloud is not connected, the sheet says so. ---- */}
      <Sheet open={accountOpen} onClose={() => { setAccountOpen(false); setAccError(""); }} title="Create your account">
        <div className="flex flex-col gap-5 pb-4">
          <p className="text-[0.86rem] leading-[1.7] text-[var(--l-60)]">
            The same lamp, now yours on every device. Your streak, notes and studies stay exactly where they are.
          </p>
          <div className="flex flex-col gap-3">
            <input
              value={accEmail}
              onChange={(e) => setAccEmail(e.target.value)}
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@example.com"
              aria-label="Email"
              className="h-12 rounded-[var(--r-md)] bg-[var(--l-03)] px-4 text-[0.92rem] text-[var(--l-100)] placeholder:text-[var(--l-20)] outline-none ring-1 ring-[var(--l-10)] focus:ring-[var(--l-20)]"
            />
            <input
              value={accPass}
              onChange={(e) => setAccPass(e.target.value)}
              type="password"
              autoComplete="new-password"
              placeholder="At least six quiet characters"
              aria-label="Password"
              className="h-12 rounded-[var(--r-md)] bg-[var(--l-03)] px-4 text-[0.92rem] text-[var(--l-100)] placeholder:text-[var(--l-20)] outline-none ring-1 ring-[var(--l-10)] focus:ring-[var(--l-20)]"
            />
          </div>
          {accError && <p className="text-[0.8rem] leading-[1.6] text-[var(--live)]">{accError}</p>}
          <button
            disabled={accBusy}
            onClick={async () => {
              if (accBusy) return;
              if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(accEmail.trim())) { setAccError("A real email is the key."); return; }
              if (accPass.length < 6) { setAccError("Six quiet characters is the smallest password."); return; }
              setAccError(""); setAccBusy(true);
              try {
                const r = await signUp(accEmail, accPass);
                if (!r.ok) { setAccError(r.error); return; }
                if (r.needsEmailConfirm) {
                  setAccountOpen(false);
                  toast("One letter is on its way — confirm it and the account travels everywhere", "noor");
                } else {
                  setAccountOpen(false);
                  toast("The account is real — your studies travel with you now", "noor");
                }
              } catch {
                setAccError("The road to the platform faltered — try again.");
              } finally {
                setAccBusy(false);
              }
            }}
            className="mono flex min-h-[46px] items-center justify-center rounded-full text-[0.6rem] tracking-[0.16em] text-black transition-all"
            style={{ background: "var(--l-100)", opacity: accBusy ? 0.55 : 1 }}
          >
            {accBusy ? "ONE MOMENT…" : "CREATE THE ACCOUNT"}
          </button>
          <div className="flex items-center gap-3">
            <div className="hairline flex-1" />
            <span className="mono text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">OR</span>
            <div className="hairline flex-1" />
          </div>
          <button
            disabled={accBusy}
            onClick={async () => {
              if (accBusy) return;
              setAccBusy(true); setAccError("");
              try {
                const r = await signInWithGoogle();
                if (!r.ok) setAccError(r.error);
              } finally {
                setAccBusy(false);
              }
            }}
            className="mono flex min-h-[46px] items-center justify-center rounded-full text-[0.6rem] tracking-[0.16em] text-[var(--l-100)] ring-1 ring-[var(--l-10)] transition-all hover:bg-[var(--l-06)]"
          >
            CONTINUE WITH GOOGLE
          </button>
        </div>
      </Sheet>

      {/* privacy — a covenant stated plainly, not a slogan */}
      <Sheet open={privacyOpen} onClose={() => setPrivacyOpen(false)} title="Privacy, plainly">
        <div className="flex flex-col gap-5">
          <p className="text-[0.92rem] leading-[1.85] text-[var(--l-60)]">
            Everything you write — your notes, your posts, your highlights, your streak — lives on this device, in this browser. Nothing is sold, nothing is fed to an advertisement, and nothing leaves without your hand on the door.
          </p>
          <div className="hairline" />
          <div className="flex flex-col gap-3 text-[0.86rem] leading-[1.7] text-[var(--l-40)]">
            <p>· Your notes and margins are yours alone. Noor sees them only when you ask her to.</p>
            <p>· Your study record is stored locally so your streak survives without an account.</p>
            <p>· Clearing this browser&apos;s storage ends the record completely — nothing lingers anywhere.</p>
          </div>
          <button
            onClick={() => { setPrivacyOpen(false); toast("The covenant stands — as written, as kept", "noor"); }}
            className="mono flex min-h-[52px] w-full items-center justify-center rounded-full text-[0.62rem] tracking-[0.16em] text-black transition-all"
            style={{ background: "var(--l-100)", boxShadow: "0 0 30px -8px rgba(239,230,209,0.55)" }}
          >
            I HAVE READ IT — KEEP IT SO
          </button>
        </div>
      </Sheet>
    </div>
  );
}

function SwitchRow({
  icon: Icon, label, note, on, onFlip,
}: {
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>;
  label: string;
  note: string;
  on: boolean;
  onFlip: () => void;
}) {
  return (
    <div className="glass glass--veil flex items-center gap-4.5 rounded-[var(--r-md)] px-5 py-4">
      <span className="glass flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
        <Icon size={15} strokeWidth={1.6} color="var(--l-60)" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[0.9rem] font-medium text-[var(--l-100)]">{label}</p>
        <p className="mono mt-1 text-[0.58rem] tracking-[0.12em] text-[var(--l-40)]">{note.toUpperCase()}</p>
      </div>
      <Toggle on={on} onChange={onFlip} label={label} />
    </div>
  );
}

/* the application card — an honest account of where a request stands.
   Pending is pending, declined says so, granted says so. No theater. */
function ApplicationCard({
  kicker, title, note, app, onApply, stateLabel,
}: {
  kicker: string;
  title: string;
  note: string;
  app?: Application;
  onApply: () => void;
  stateLabel: string;
}) {
  const fmt = (ts: number) => new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  return (
    <div className="glass glass--veil rounded-[var(--r-md)] px-5.5 py-4.5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="mono text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">{kicker}</p>
          <p className="mt-2 text-[0.98rem] font-medium text-[var(--l-100)]">{title}</p>
        </div>
        {app ? (
          <span className={`mono flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[0.54rem] tracking-[0.14em] ${app.status === "pending" ? "bg-[rgba(239,230,209,0.08)] text-[var(--noor)]" : app.status === "approved" ? "bg-[rgba(126,217,163,0.12)] text-[#7ed9a3]" : "bg-[rgba(255,255,255,0.04)] text-[var(--l-40)]"}`}>
            {app.status === "pending" && <Clock size={11} strokeWidth={1.8} />}
            {app.status === "approved" && <CheckCircle2 size={11} strokeWidth={1.8} />}
            {app.status.toUpperCase()}
          </span>
        ) : null}
      </div>
      {app ? (
        <p className="mt-3 text-[0.84rem] leading-[1.7] text-[var(--l-40)]">
          {app.status === "pending" && `Submitted ${fmt(app.submittedAt)} — the platform's review is quiet work, not a queue you wait in the dark. You will hear it here first.`}
          {app.status === "approved" && `Approved${app.reviewedBy ? ` by ${app.reviewedBy}` : ""} — the desk is yours.`}
          {app.status === "declined" && (app.reviewNote ? `Returned with a note: ${app.reviewNote}` : "Returned by the review — refine and apply again whenever you are ready.")}
        </p>
      ) : (
        <>
          <p className="mt-3 text-[0.88rem] leading-[1.7] text-[var(--l-60)]">{note}</p>
          <button
            onClick={onApply}
            className="mono mt-4 flex min-h-[44px] items-center justify-center rounded-full border border-[rgba(239,230,209,0.3)] px-6 text-[0.58rem] tracking-[0.16em] text-[var(--noor)] transition-all duration-300 hover:bg-[rgba(239,230,209,0.08)]"
          >
            APPLY — {stateLabel}
          </button>
        </>
      )}
    </div>
  );
}
