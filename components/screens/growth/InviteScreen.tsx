"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  BadgeCheck, Check, Copy, Gift, GraduationCap, Landmark, Link2, Mail, Share2, Sparkles, TrendingUp, User as UserIcon, Users,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { INVITE_AUDIENCES, REFERRAL_STATS } from "@/lib/data";
import { can } from "@/lib/roles";
import { Avatar } from "@/components/ui/controls";
import { CoverArt, SectionTitle, StatNum } from "@/components/app/kit";

/* ============================================================
   THE GROWTH ROOM — sharing as an act of generosity, not a
   referral funnel. Every milestone becomes a card worth
   keeping; every invitation is a personal letter, not a
   code pasted into a void. The room answers: "whom will you
   bring with you?"
   ============================================================ */

const AUDIENCE_ICONS: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>> = {
  friend: UserIcon, classmate: Users, teacher: GraduationCap, institution: Landmark,
};

export default function InviteScreen() {
  const { user, toast } = useIBAL();
  const [audienceId, setAudienceId] = useState(INVITE_AUDIENCES[0].id);
  const [copied, setCopied] = useState<"link" | "message" | null>(null);

  const audience = INVITE_AUDIENCES.find((a) => a.id === audienceId) ?? INVITE_AUDIENCES[0];
  const code = useMemo(() => `${(user?.name ?? "ibal").slice(0, 2).toUpperCase()}${user?.name?.length ?? 4}Q2`.replace(/\s/g, ""), [user]);
  const link = `ibal.app/i/${code}`;

  const message = `${audience.seed}\n\n${link}`;

  const copy = async (what: "link" | "message") => {
    const text = what === "link" ? link : message;
    try {
      if (navigator.share && what === "message") {
        await navigator.share({ title: "IBAL — Learning in the Light", text: message });
        toast("The letter travels with you — share it where your people are", "noor");
        return;
      }
      await navigator.clipboard.writeText(text);
    } catch {
      /* clipboard may refuse — the code is short enough to keep by hand */
    }
    setCopied(what);
    toast(what === "link" ? "Link kept to the clipboard" : "Letter kept to the clipboard", "noor");
    setTimeout(() => setCopied(null), 2400);
  };

  const r = REFERRAL_STATS;

  return (
    <div className="flex flex-col gap-10 pt-1">
      <div>
        <span className="kicker">GROWTH, GENTLY</span>
        <h1 className="serif mt-2 text-[length:var(--t-h2)] text-[var(--l-100)]">Bring someone with you</h1>
        <p className="mt-3 max-w-[62ch] text-[0.92rem] leading-[1.75] text-[var(--l-40)]">
          The best thing about IBAL is the person you study beside. Every invitation here is a personal letter — and every milestone you reach becomes a card worth keeping.
        </p>
      </div>

      {/* ---- the invitation letter ---- */}
      <section>
        <SectionTitle kicker="A PERSONAL LETTER" title="Choose whom you are inviting" />
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {INVITE_AUDIENCES.map((a) => {
            const Icon = AUDIENCE_ICONS[a.id] ?? UserIcon;
            return (
              <button
                key={a.id}
                onClick={() => setAudienceId(a.id)}
                aria-pressed={audienceId === a.id}
                className={`glass grain rounded-[var(--r-md)] p-5 text-left transition-all duration-400 ${audienceId === a.id ? "glow-warm" : ""}`}
                style={audienceId === a.id ? { background: "linear-gradient(180deg, rgba(239,230,209,0.08), rgba(239,230,209,0.02))" } : undefined}
              >
                <div className="flex items-center justify-between">
                  <span className="glass glass--veil flex h-10 w-10 items-center justify-center rounded-full">
                    <Icon size={15} strokeWidth={1.6} color={audienceId === a.id ? "var(--noor)" : "var(--l-60)"} />
                  </span>
                  {audienceId === a.id && <Check size={15} color="var(--noor)" />}
                </div>
                <p className="mt-3 text-[0.9rem] font-medium text-[var(--l-100)]">{a.label}</p>
                <p className="mono mt-1 text-[0.52rem] tracking-[0.12em] text-[var(--l-20)]">{a.note.toUpperCase()}</p>
              </button>
            );
          })}
        </div>

        <div className="glass grain mt-5 rounded-[var(--r-lg)] p-6">
          <p className="mono text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">THE LETTER, IN YOUR VOICE</p>
          <p className="mt-3 whitespace-pre-line text-[0.92rem] leading-[1.8] text-[var(--l-80)]">{message}</p>
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => copy("message")}
              className="mono flex min-h-[48px] items-center gap-2.5 rounded-full px-6 text-[0.6rem] tracking-[0.16em] text-black transition-transform active:scale-[0.98]"
              style={{ background: "var(--l-100)", boxShadow: "0 0 30px -10px rgba(239,230,209,0.5)" }}
            >
              {copied === "message" ? <Check size={14} /> : <Share2 size={14} />}
              {copied === "message" ? "COPIED — SEND IT" : "SHARE THE LETTER"}
            </button>
            <button
              onClick={() => copy("link")}
              className="mono flex min-h-[48px] items-center gap-2.5 rounded-full border border-[var(--l-10)] px-5 text-[0.58rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
            >
              {copied === "link" ? <Check size={13} /> : <Link2 size={13} />}
              {link}
            </button>
          </div>
        </div>
      </section>

      {/* ---- the trail of your invitations ---- */}
      <section>
        <SectionTitle kicker="THE TRAIL YOU LEAVE" title="Your invitations" />
        <div className="glass grain rounded-[var(--r-lg)] p-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <StatNum n={String(r.invitesSent)} l="LETTERS SENT" />
            <StatNum n={String(r.joined)} l="WALKED THROUGH" />
            <StatNum n={String(r.pending)} l="STILL CONSIDERING" border={false} />
            <StatNum n={`${Math.round((r.joined / Math.max(1, r.invitesSent)) * 100)}%`} l="CAME TO LEARN" border={false} />
          </div>
          <div className="hairline my-5" />
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
            {[
              { icon: UserIcon, label: `${r.students} STUDENTS` },
              { icon: GraduationCap, label: `${r.teachers} TEACHERS` },
              { icon: Landmark, label: `${r.institutions} INSTITUTIONS` },
            ].map((x) => (
              <span key={x.label} className="mono flex items-center gap-2 text-[0.58rem] tracking-[0.14em] text-[var(--l-40)]">
                <x.icon size={13} color="var(--noor)" /> {x.label}
              </span>
            ))}
            <span className="mono ml-auto flex items-center gap-2 text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">
              <TrendingUp size={13} /> COUNTED WHEN YOU SEND — NEVER INVENTED
            </span>
          </div>
        </div>
      </section>

      {/* ---- share cards — milestones worth keeping ---- */}
      <section>
        <SectionTitle kicker="MOMENTS THAT CARRY PRIDE" title="Your cards" />
        <div className="grid gap-4 md:grid-cols-3">
          {r.shareMilestones.length === 0 && (
            <p className="glass glass--veil rounded-[var(--r-md)] px-5 py-6 text-[0.88rem] leading-[1.8] text-[var(--l-40)]">
              A card is earned by a real milestone — your first streak, your first certificate, the sūrah you mastered. None is pre-awarded.
            </p>
          )}
          {r.shareMilestones.map((m, i) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, duration: DUR.rise, ease: EASE.rise }}
            >
              <ShareCard title={m.title} when={m.when} claim={m.claim} name={user?.name || "Guest"} initials={user?.initials || "GU"} onShare={() => copy("link")} />
            </motion.div>
          ))}
        </div>
      </section>

      {/* ---- the community's milestone ---- */}
      <section>
        <SectionTitle kicker="WHAT WE ARE TOGETHER" title="Community milestones" />
        <div className="glass grain relative overflow-hidden rounded-[var(--r-lg)]">
          <CoverArt seed="community-milestone" className="h-36 w-full opacity-80" />
          <div className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-5">
              <div>
                <p className="mono text-[0.56rem] tracking-[0.16em] text-[var(--noor-deep)]">PLATFORM MILESTONE · REACHED THIS WEEK</p>
                <h3 className="serif mt-2.5 text-[1.5rem] text-[var(--l-100)]">100,000 students learning together</h3>
                <p className="mt-2 max-w-[56ch] text-[0.88rem] leading-[1.7] text-[var(--l-40)]">
                  A hundred thousand lights, and the room still feels like a circle — small cohorts, patient teachers, Noor beside everyone.
                </p>
              </div>
              <span className="glass glass--veil flex h-14 w-14 shrink-0 items-center justify-center rounded-full">
                <Gift size={20} color="var(--noor)" />
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

/* one share card — the shape of pride: identity, achievement,
   the platform's mark. Designed to be screenshotted without shame. */
function ShareCard({
  title, when, claim, name, initials, onShare,
}: {
  title: string;
  when: string;
  claim: string;
  name: string;
  initials: string;
  onShare: () => void;
}) {
  return (
    <div className="glass grain group relative overflow-hidden rounded-[var(--r-lg)]">
      <CoverArt seed={`card-${title}`} className="h-32 w-full" />
      <div className="absolute left-5 top-5">
        <Avatar initials={initials} size={44} tone="noor" />
      </div>
      <div className="p-6 pt-8">
        <p className="mono text-[0.54rem] tracking-[0.18em] text-[var(--noor-deep)]">{when.toUpperCase()}</p>
        <h3 className="serif mt-2.5 text-[1.5rem] leading-tight text-[var(--l-100)]">{title}</h3>
        <p className="mt-2.5 min-h-[3.2em] text-[0.86rem] leading-[1.7] text-[var(--l-40)]">{claim}</p>
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--l-06)] pt-4">
          <div className="min-w-0">
            <p className="truncate text-[0.82rem] font-medium text-[var(--l-100)]">{name}</p>
            <p className="mono mt-0.5 flex items-center gap-1.5 text-[0.5rem] tracking-[0.16em] text-[var(--l-20)]">
              <BadgeCheck size={11} color="var(--noor)" /> IBAL · LEARNING IN THE LIGHT
            </p>
          </div>
          <button
            onClick={onShare}
            aria-label={`Share the ${title} card`}
            className="mono flex min-h-[42px] shrink-0 items-center gap-2 rounded-full border border-[rgba(239,230,209,0.3)] px-4 text-[0.56rem] tracking-[0.14em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]"
          >
            <Share2 size={12} /> SHARE
          </button>
        </div>
      </div>
    </div>
  );
}
