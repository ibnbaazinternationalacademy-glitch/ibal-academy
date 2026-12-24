"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Calendar, GraduationCap, HeartHandshake, Share2, ShieldCheck, Sparkles, Users } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { can } from "@/lib/roles";
import { COURSES, INSTITUTION, PEOPLE } from "@/lib/data";
import { Avatar, Chip } from "@/components/ui/controls";
import { BackButton, ErrorState, Sheet, StatNum, Tabs } from "@/components/app/kit";
import { ShareCardSheet } from "@/components/lumen/ShareCard";
import { InviteSheet } from "@/components/lumen/Invite";
import type { ShareSpec } from "@/lib/celebrate";

/* ============================================================
   INSTITUTION — a whole academy hosted in light.
   Public face: profile, courses, teachers, events.
   Admin face: the real applications ledger — a number here is
   a record the account itself holds, never a projected crowd.
   ============================================================ */

export default function InstitutionScreen() {
  const { toast, go, user, applications, reviewApplication } = useIBAL();
  const isOwner = can(user?.role, "institution.manage");
  /* the platform's desk — where the decision's authority actually sits */
  const canReview = can(user?.role, "platform.users");
  const [tab, setTab] = useState("Overview");
  const [sustainOpen, setSustainOpen] = useState(false);
  const [tier, setTier] = useState<string | null>(null);
  const [cardSpec, setCardSpec] = useState<ShareSpec | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const inst = INSTITUTION;
  const pendingApps = applications.filter((a) => a.status === "pending");

  /* no institution is provisioned yet — the honest state. The
     platform's real answer to "which academy?": none, until one
     is actually chartered on the server. */
  if (!inst) {
    return (
      <div className="flex flex-col gap-9 pt-1">
        <div className="flex items-center justify-between">
          <BackButton />
        </div>
        <ErrorState
          title="No institution is hosted yet"
          hint="When a real academy is chartered on IBAL, its halls, courses and cohorts appear here. Applications a founder files are carried to the platform's review."
        />
        {isOwner && pendingApps.length > 0 && (
          <section className="glass grain rounded-[var(--r-lg)] p-6">
            <span className="kicker !text-[0.6rem]">THE DESK OF DECISIONS</span>
            <p className="mono mt-2 text-[0.62rem] tracking-[0.16em] text-[var(--l-40)]">
              {pendingApps.length} APPLICATION{pendingApps.length > 1 ? "S" : ""} AWAITING REVIEW — CARRIED FROM REAL HANDS
            </p>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-9 pt-1">
      <div className="flex items-center justify-between">
        <BackButton />
        <Chip tone="noor">VERIFIED INSTITUTION</Chip>
      </div>

      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.rise, ease: EASE.rise }} className="glass glass--prism grain relative overflow-hidden rounded-[var(--r-xl)] p-7 md:p-9">
        <div aria-hidden className="absolute inset-x-0 top-0 h-44 overflow-hidden" style={{ background: "radial-gradient(70% 100% at 50% 0%, rgba(170,195,216,0.18), transparent 75%)" }} />
        <div className="relative">
          <div className="flex items-start justify-between gap-6">
            <div className="min-w-0">
              <h1 className="serif text-[2rem] leading-tight text-[var(--l-100)]">{inst.name}</h1>
              <p className="ar mt-1.5 text-[1.25rem] text-[var(--l-40)]">{inst.ar}</p>
              <p className="mono mt-3 text-[0.6rem] tracking-[0.2em] text-[var(--l-20)]">{inst.est.toUpperCase()} · ARABIC & THE CLASSICAL SCIENCES</p>
            </div>
            <span className="glass flex h-16 w-16 shrink-0 items-center justify-center rounded-[var(--r-md)]" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.2)" }}>
              <GraduationCap size={26} color="var(--noor)" strokeWidth={1.4} />
            </span>
          </div>
          <p className="mt-5 max-w-[62ch] text-[0.92rem] leading-[1.8] text-[var(--l-60)]">{inst.about}</p>
          <div className="mt-7 flex flex-wrap items-center justify-between gap-5">
            <div className="flex items-center">
              {/* honest content attributes — what the house itself holds */}
              <StatNum n={String(inst.courses.length)} l="COURSES OF STUDY" border={false} />
              <StatNum n={String(inst.events.length)} l="GATHERINGS POSTED" />
            </div>
            <button
              onClick={() => setCardSpec({
                id: "institution-together",
                eyebrow: "AN INSTITUTION IN LIGHT",
                title: inst.name,
                sub: "Small cohorts, long patience, and teachers who answer questions after class — in one house of light.",
                stat: inst.est.replace("Est. ", ""),
                statLabel: `ESTABLISHED · ${inst.courses.length} COURSES OF STUDY`,
              })}
              className="mono flex min-h-[44px] items-center gap-2 rounded-full border border-[rgba(239,230,209,0.3)] px-4.5 text-[0.56rem] tracking-[0.14em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]"
            >
              <Share2 size={11} /> SHARE THE HOUSE
            </button>
          </div>
        </div>
      </motion.section>

      <Tabs id="inst" items={isOwner ? ["Overview", "Courses", "Teachers", "Events", "Administration"] : ["Overview", "Courses", "Teachers", "Events"]} value={tab} onChange={setTab} />

      {tab === "Overview" && (
        <div className="flex flex-col gap-6">
          <div className="glass glass--veil rounded-[var(--r-lg)] p-6.5">
            <span className="kicker !text-[0.6rem]">THIS WEEK AT THE INSTITUTE</span>
            <div className="mt-4 flex flex-col gap-3">
              {[
                { t: "TONIGHT", label: "Morphology halaqah — Forms V & VI", who: "Maryam Khalil" },
                { t: "SUNDAY", label: "Open lecture: How to read a manuscript", who: "Khadija Rahmoun" },
                { t: "JAN 12", label: "Cohort 8 applications close", who: "Admissions" },
              ].map((row) => (
                <div key={row.label} className="flex items-center gap-4.5 rounded-[var(--r-md)] px-4.5 py-3.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
                  <span className="mono w-16 shrink-0 text-[0.6rem] tracking-[0.1em] text-[var(--noor-deep)]">{row.t}</span>
                  <span className="min-w-0 flex-1 truncate text-[0.88rem] text-[var(--l-100)]">{row.label}</span>
                  <span className="mono hidden shrink-0 text-[0.56rem] tracking-[0.12em] text-[var(--l-20)] sm:block">{row.who.toUpperCase()}</span>
                </div>
              ))}
            </div>
          </div>

          {/* knowledge is sustained, never sold — the three doors of giving */}
          <div>
            <span className="kicker !text-[0.6rem]">SUSTAIN THE INSTITUTE</span>
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {[
                { id: "sadaqah", head: "Monthly sadaqah", note: "Keep the lights and the servers — any amount, cancelled any time", cta: "GIVE MONTHLY" },
                { id: "sponsor", head: "Sponsor a student", note: "One seat, one year — your name is never attached unless you wish", cta: "SPONSOR" },
                { id: "host", head: "Host an academy", note: "Your faculty on IBAL — priced by cohort size, never by student", cta: "ASK FOR A KEY" },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => { setTier(t.id); setSustainOpen(true); }}
                  className="glass glass--veil rounded-[var(--r-md)] p-5 text-left transition-colors duration-300 hover:bg-[rgba(255,255,255,0.05)]"
                >
                  <HeartHandshake size={15} color="var(--noor)" />
                  <p className="mt-3 text-[0.92rem] font-medium text-[var(--l-100)]">{t.head}</p>
                  <p className="mt-1.5 text-[0.78rem] leading-[1.65] text-[var(--l-40)]">{t.note}</p>
                  <span className="mono mt-3.5 inline-block text-[0.56rem] tracking-[0.16em] text-[var(--noor)]">{t.cta} →</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "Courses" && (
        <div className="flex flex-col gap-3">
          {inst.courses.map((cid) => {
            const c = COURSES.find((x) => x.id === cid)!;
            return (
              <button key={cid} onClick={() => go(`learn/course/${cid}`)} className="glass grain group flex items-center gap-5 rounded-[var(--r-md)] p-5 text-left transition-colors hover:bg-[rgba(255,255,255,0.045)]">
                <span className="glass glass--veil flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
                  <GraduationCap size={15} color="var(--noor)" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.94rem] font-medium text-[var(--l-100)]">{c.title}</span>
                  <span className="mono mt-1 block text-[0.58rem] tracking-[0.14em] text-[var(--l-40)]">{c.lessonsCount} LESSONS · {c.lessonMin} MIN EACH · {PEOPLE[c.teacher]?.name?.toUpperCase() ?? ""}</span>
                </span>
                <span className="shrink-0 text-[var(--l-20)] transition-colors group-hover:text-[var(--noor)]">→</span>
              </button>
            );
          })}
        </div>
      )}

      {tab === "Teachers" && (
        <div className="flex flex-col gap-3.5">
          <div className="grid gap-3.5 sm:grid-cols-2">
            {["mk", "kr", "od", "kn"].map((pid) => {
              const p = PEOPLE[pid];
              return (
                <button key={pid} onClick={() => go(`social/profile/${pid}`)} className="glass glass--veil flex items-center gap-4.5 rounded-[var(--r-md)] p-5 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)]">
                  <Avatar initials={p.initials} size={46} tone="noor" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.92rem] font-medium text-[var(--l-100)]">{p.name}</p>
                    <p className="mono mt-1 truncate text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">{p.title.toUpperCase()}</p>
                  </div>
                </button>
              );
            })}
          </div>
          {/* the invitation system — a faculty grows by being called */}
          <button
            onClick={() => setInviteOpen(true)}
            className="glass glass--prism grain group flex items-center gap-5 rounded-[var(--r-md)] p-5 text-left transition-colors hover:bg-[rgba(255,255,255,0.045)]"
          >
            <span className="glass glass--veil flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-transform duration-300 group-hover:scale-105">
              <Sparkles size={15} color="var(--noor)" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[0.94rem] font-medium text-[var(--l-100)]">Call a teacher to the house</span>
              <span className="mono mt-1 block text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">A PERSONAL INVITATION · THE STEWARD ANSWERS WITHIN A DAY</span>
            </span>
            <span className="shrink-0 text-[var(--l-20)] transition-colors group-hover:text-[var(--noor)]">→</span>
          </button>
        </div>
      )}

      {tab === "Events" && (
        <div className="flex flex-col gap-3">
          {inst.events.map((e) => (
            <div key={e.id} className="glass glass--veil flex items-center gap-4.5 rounded-[var(--r-md)] px-5 py-4.5">
              <Calendar size={15} color="var(--noor)" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.92rem] font-medium text-[var(--l-100)]">{e.title}</p>
                <p className="mono mt-1 text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">{e.when.toUpperCase()}</p>
              </div>
              <button onClick={() => toast("Your seat is held", "noor")} className="mono shrink-0 rounded-full border border-[rgba(239,230,209,0.3)] px-4.5 py-2.5 text-[0.58rem] tracking-[0.14em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]">
                RSVP
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === "Administration" && isOwner && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* the ledger — only what the account's own record holds */}
          <div className="glass grain rounded-[var(--r-lg)] p-6.5">
            <div className="flex items-center justify-between">
              <span className="kicker !text-[0.6rem]">THE INSTITUTE&apos;S LEDGER</span>
              <span className="mono flex items-center gap-2 text-[0.56rem] tracking-[0.14em] text-[var(--ok)]">
                <ShieldCheck size={12} /> ADMIN VIEW
              </span>
            </div>
            <div className="mt-5 grid gap-5">
              {[
                { label: "AWAITING REVIEW", value: String(pendingApps.length), note: "APPLICATIONS AT THIS DESK" },
                { label: "ON RECORD", value: String(applications.length), note: "EVERY APPLICATION KEPT" },
              ].map((s) => (
                <div key={s.label} className="rounded-[var(--r-md)] px-5 py-4" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
                  <p className="serif italic text-[1.9rem] text-[var(--noor-deep)]">{s.value}</p>
                  <p className="mono mt-1.5 text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">{s.label}</p>
                  <p className="mono mt-1 text-[0.54rem] tracking-[0.12em] text-[var(--l-20)]">{s.note}</p>
                </div>
              ))}
            </div>
          </div>

          {/* the desk of decisions — real applications, honestly held */}
          <div className="glass glass--veil rounded-[var(--r-lg)] p-6.5">
            <span className="kicker !text-[0.6rem]">AWAITING A DECISION</span>
            {pendingApps.length === 0 ? (
              <p className="mt-4 text-[0.88rem] leading-[1.7] text-[var(--l-40)]">
                No applications await review — they gather here as they arrive.
              </p>
            ) : (
              <div className="mt-4 flex flex-col gap-2.5">
                {pendingApps.map((r) => (
                  <div key={r.id} className="flex items-center gap-4 rounded-[var(--r-md)] px-4.5 py-3.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
                    {r.kind === "teacher" ? <GraduationCap size={14} color="var(--l-40)" /> : <Users size={14} color="var(--l-40)" />}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.88rem] text-[var(--l-100)]">{r.userName}</p>
                      <p className="mono mt-1 text-[0.56rem] tracking-[0.12em] text-[var(--l-40)]">
                        {r.kind.toUpperCase()} APPLICATION{r.institutionName ? ` · ${r.institutionName.toUpperCase()}` : ""}
                      </p>
                    </div>
                    {canReview ? (
                      <div className="flex shrink-0 gap-2">
                        <button
                          onClick={() => { const ok = reviewApplication(r.id, "approved"); toast(ok ? `${r.userName} admitted — the door is open` : "Review rests with the platform's desk", ok ? "noor" : "ok"); }}
                          className="mono min-h-[44px] shrink-0 rounded-full border border-[rgba(239,230,209,0.3)] px-4 text-[0.56rem] tracking-[0.14em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]"
                        >
                          ADMIT
                        </button>
                        <button
                          onClick={() => { const ok = reviewApplication(r.id, "declined"); toast(ok ? "Application gently declined" : "Review rests with the platform's desk", "ok"); }}
                          className="mono min-h-[44px] shrink-0 rounded-full border border-[var(--l-10)] px-4 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
                        >
                          DECLINE
                        </button>
                      </div>
                    ) : (
                      <span className="mono shrink-0 text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">PENDING</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* the house's own shelves — content attributes, not cohort fiction */}
          <div className="glass glass--veil rounded-[var(--r-lg)] p-6.5">
            <span className="kicker !text-[0.6rem]">THE INSTITUTE&apos;S COURSES</span>
            <div className="mt-3 flex flex-col">
              {inst.courses.map((cid) => {
                const c = COURSES.find((x) => x.id === cid);
                if (!c) return null;
                return (
                  <div key={cid} className="flex items-baseline justify-between gap-4 border-b border-[var(--l-06)] py-3.5 last:border-0">
                    <span className="min-w-0 truncate text-[0.86rem] text-[var(--l-80)]">{c.title}</span>
                    <span className="mono shrink-0 text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">{c.lessonsCount} LESSONS · {c.level.toUpperCase()}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ---- the giving flow — honest, quiet, reversible ---------- */}
      <Sheet
        open={sustainOpen}
        onClose={() => { setSustainOpen(false); setTier(null); }}
        title={tier === "host" ? "Host an academy" : tier === "sponsor" ? "Sponsor a student" : "Monthly sadaqah"}
      >
        {tier === "host" ? (
          <>
            <p className="text-[0.92rem] leading-[1.85] text-[var(--l-60)]">
              Your faculty receives its own rooms, rosters and records —
              priced by cohort size, never by student. Noor drafts the
              agreement; a human from the institute signs it.
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              {[
                { head: "A handful of students", note: "PRIVATE TUTOR · TIER ONE" },
                { head: "A halaqah that grew", note: "STUDY CIRCLE · TIER TWO" },
                { head: "A whole faculty, hosted", note: "ACADEMY · TIER THREE" },
              ].map((r) => (
                <div key={r.head} className="flex items-center gap-4 rounded-[var(--r-md)] px-5 py-4" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.9rem] font-medium text-[var(--l-100)]">{r.head}</span>
                    <span className="mono mt-1 block text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">{r.note}</span>
                  </span>
                  <span className="mono shrink-0 text-[0.56rem] tracking-[0.14em] text-[var(--noor)]">DISCUSSED, NOT CHARGED</span>
                </div>
              ))}
            </div>
            <button
              onClick={() => { setSustainOpen(false); setTier(null); toast("The institute's steward will write to you within a day", "noor"); }}
              className="mt-6 min-h-[52px] w-full rounded-full text-[0.88rem] font-medium text-black transition-all active:scale-[0.99]"
              style={{ background: "var(--l-100)", boxShadow: "0 0 30px -8px rgba(239,230,209,0.55)" }}
            >
              Ask for a key
            </button>
          </>
        ) : tier === "sponsor" ? (
          <>
            <p className="text-[0.92rem] leading-[1.85] text-[var(--l-60)]">
              A year of study for one student — courses, live gatherings,
              Noor&apos;s guidance and every certificate. The institute chooses
              the student; your name travels only if you allow it.
            </p>
            <div className="mt-5 rounded-[var(--r-md)] px-5 py-4" style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.14)", background: "linear-gradient(180deg, rgba(239,230,209,0.05), transparent)" }}>
              <p className="mono text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">ONE SEAT · ONE YEAR</p>
              <p className="serif italic mt-2 text-[1.6rem] text-[var(--noor-deep)]">$240</p>
              <p className="mono mt-1.5 text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">$20 A MONTH, GATHERED QUIETLY · CANCEL ANY TIME</p>
            </div>
            <button
              onClick={() => { setSustainOpen(false); setTier(null); toast("A seat is yours to give — the institute will place it with care", "noor"); }}
              className="mt-6 min-h-[52px] w-full rounded-full text-[0.88rem] font-medium text-black transition-all active:scale-[0.99]"
              style={{ background: "var(--l-100)", boxShadow: "0 0 30px -8px rgba(239,230,209,0.55)" }}
            >
              Sponsor the seat
            </button>
          </>
        ) : (
          <>
            <p className="text-[0.92rem] leading-[1.85] text-[var(--l-60)]">
              Knowledge at IBAL is free; the lamps are not. Your sadaqah
              keeps the servers, the scholars&apos; stipends and the archive
              open to every seeker.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              {["$10", "$25", "$50", "$120"].map((a) => (
                <span key={a} className="mono flex min-h-[44px] items-center rounded-full border border-[var(--l-10)] px-4.5 text-[0.62rem] tracking-[0.12em] text-[var(--l-60)]">{a}</span>
              ))}
              <span className="mono flex min-h-[44px] items-center rounded-full border border-[rgba(239,230,209,0.4)] px-4.5 text-[0.62rem] tracking-[0.12em] text-[var(--noor)]">CUSTOM</span>
            </div>
            <button
              onClick={() => { setSustainOpen(false); setTier(null); toast("Your sadaqah is received — may it meet you again as light", "noor"); }}
              className="mt-6 min-h-[52px] w-full rounded-full text-[0.88rem] font-medium text-black transition-all active:scale-[0.99]"
              style={{ background: "var(--l-100)", boxShadow: "0 0 30px -8px rgba(239,230,209,0.55)" }}
            >
              Give with a light heart
            </button>
          </>
        )}
      </Sheet>

      {/* the two quiet doors of the house */}
      <ShareCardSheet open={!!cardSpec} onClose={() => setCardSpec(null)} spec={cardSpec} />
      <InviteSheet open={inviteOpen} onClose={() => setInviteOpen(false)} initialAudience="teacher" />
    </div>
  );
}
