"use client";

import { useState } from "react";
import { useIBAL, type Role } from "@/lib/store";
import { BackButton, Row, SectionTitle, Sheet, Toggle } from "@/components/app/kit";
import {
  Bell, Globe, Landmark, Moon, Palette, ScrollText, ShieldCheck, Sparkles, User, Volume2,
} from "lucide-react";

/* ============================================================
   SETTINGS — every switch answers; nothing is buried.
   The design language itself is one row: Lumen is law.
   ============================================================ */

export default function SettingsScreen() {
  const { user, toast, go, updateUser, reduceMotion, setReduceMotion, ambientOn, setAmbientOn } = useIBAL();
  const [toggles, setToggles] = useState<Record<string, boolean>>({
    quiet: true, notifPush: true, notifLive: true, arabicNumerals: true, audioVoice: true,
  });
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const flip = (k: string, label: string) => {
    setToggles((t) => ({ ...t, [k]: !t[k] }));
    toast(`${label} ${toggles[k] ? "off" : "on"}`, "ok");
  };

  const setRole = (r: Role) => {
    updateUser({ role: r });
    toast(`IBAL now greets you as a ${r} — the school adjusts its doors`, "noor");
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
    <div className="flex flex-col gap-9 pt-1">
      <div className="flex items-center justify-between">
        <BackButton to="profile" />
        <span className="kicker">SETTINGS</span>
      </div>

      <section>
        <SectionTitle kicker="WHO IBAL SERVES" title="Account" />
        <div className="flex flex-col gap-2.5">
          <Row icon={User} title={user?.name ?? "—"} meta={`${(user?.role ?? "student").toUpperCase()} · ${user?.arabicLevel.toUpperCase()}`} onClick={() => go("profile")} />
          <div className="glass glass--veil rounded-[var(--r-md)] px-5.5 py-4.5">
            <p className="mono mb-3.5 text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">ROLE</p>
            <div className="flex flex-wrap gap-2.5">
              {(["student", "teacher", "creator", "institution"] as Role[]).map((r) => (
                <button
                  key={r}
                  onClick={() => setRole(r)}
                  aria-pressed={user?.role === r}
                  className={`mono min-h-[44px] rounded-full border px-4.5 text-[0.58rem] tracking-[0.14em] transition-all duration-300 ${user?.role === r ? "border-[rgba(239,230,209,0.45)] bg-[rgba(239,230,209,0.1)] text-[var(--noor)] glow-warm" : "border-[var(--l-10)] text-[var(--l-40)] hover:text-[var(--l-100)]"}`}
                >
                  {r.toUpperCase()}
                </button>
              ))}
            </div>
            <p className="mono mt-3.5 text-[0.54rem] leading-[1.8] tracking-[0.12em] text-[var(--l-20)]">
              THE CLASSROOM AND THE INSTITUTION OPEN THEIR DESKS TO MATCH
            </p>
          </div>
        </div>
      </section>

      <section>
        <SectionTitle kicker="HOW LIGHT BEHAVES" title="Appearance & sound" />
        <div className="flex flex-col gap-2.5">
          <SwitchRow icon={Moon} label="Prayer-time quiet mode" note="The interface stills itself at the five hours" on={toggles.quiet} onFlip={() => flip("quiet", "Quiet mode")} />
          <SwitchRow icon={Palette} label="Ambient intensity" note="How strongly each room holds its hue" on={ambientOn} onFlip={flipAmbient} />
          <SwitchRow icon={ScrollText} label="Arabic numerals in dates" note="٢٠٢٦ rendered alongside 2026" on={toggles.arabicNumerals} onFlip={() => flip("arabicNumerals", "Arabic numerals")} />
          <SwitchRow icon={Volume2} label="Noor's voice" note="Spoken answers, not just written ones" on={toggles.audioVoice} onFlip={() => flip("audioVoice", "Noor's voice")} />
        </div>
      </section>

      <section>
        <SectionTitle kicker="WHEN IBAL MAY SPEAK" title="Notifications" />
        <div className="flex flex-col gap-2.5">
          <SwitchRow icon={Bell} label="Push notifications" note="Only what is worth waking for" on={toggles.notifPush} onFlip={() => flip("notifPush", "Push notifications")} />
          <SwitchRow icon={Bell} label="Live halaqah reminders" note="Ten minutes before the room opens" on={toggles.notifLive} onFlip={() => flip("notifLive", "Halaqah reminders")} />
        </div>
      </section>

      <section>
        <SectionTitle kicker="STILLNESS BY CHOICE" title="Motion & access" />
        <div className="flex flex-col gap-2.5">
          <SwitchRow icon={Moon} label="Reduce motion" note="The language stills; meaning remains" on={reduceMotion} onFlip={flipMotion} />
          <Row icon={Globe} title="Interface language" meta="ENGLISH · ARABIC BLENDED BY YOUR LEVEL" onClick={() => go("profile")} />
        </div>
      </section>

      <section>
        <SectionTitle kicker="THE FOUNDATION UNDER EVERYTHING" title="Design" />
        <div className="flex flex-col gap-2.5">
          <Row icon={Sparkles} title="Design Laboratory — Lumen v1.0" meta="THE LIVING SPECIFICATION · /DESIGN" onClick={() => window.open("/design", "_blank")} />
          <Row icon={ShieldCheck} title="Privacy" meta="Your notes are yours; Noor reads only when asked" onClick={() => setPrivacyOpen(true)} />
          <Row icon={Landmark} title="About IBAL" meta="An ecosystem for learning, community and knowledge" onClick={() => toast("Built on Lumen v1.0 — the design system is the law", "noor")} />
        </div>
      </section>

      <p className="mono pb-4 text-center text-[0.56rem] leading-[1.9] tracking-[0.2em] text-[var(--l-20)]">
        IBAL · LUMEN V1.0<br />NOOR IS ALWAYS WITH YOU
      </p>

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
            <p>· Clearing this browser's storage ends the record completely — nothing lingers anywhere.</p>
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
