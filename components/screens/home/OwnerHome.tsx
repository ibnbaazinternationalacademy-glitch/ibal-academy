"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowUpRight, BadgeCheck, Bell, Building2, CalendarDays, ClipboardList, GraduationCap, Landmark, Megaphone, MessagesSquare, Search, ShieldCheck, Sparkles, Users,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { INSTITUTION, PEOPLE, greetingFor } from "@/lib/data";
import { PORTALS } from "@/lib/roles";
import { Avatar, Chip } from "@/components/ui/controls";
import { LightBar, LoadingRows, NoorHint, SectionTitle, StatNum } from "@/components/app/kit";

/* ============================================================
   THE OWNER'S ROOM — the institution's own morning room.
   It answers one question first: "How is my institution
   performing?" Growth, people, requests and the pulse of the
   house — the CEO's view, not a school page.
   ============================================================ */

const PORTAL_ICONS: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>> = {
  Bookmark, Radio, Users, UsersRound, GraduationCap, Clock_, Play, MessagesSquare, Landmark, ShieldCheck,
};
import { Bookmark, Clock as Clock_, Play, Radio, UsersRound } from "lucide-react";

/* the week's growth — new students per day, hand-set to tell
   the story honestly rather than a fake sparkline */
const GROWTH_7D = [
  { day: "MON", n: 4 }, { day: "TUE", n: 6 }, { day: "WED", n: 3 },
  { day: "THU", n: 7 }, { day: "FRI", n: 9 }, { day: "SAT", n: 6 }, { day: "SUN", n: 3 },
];

const TIMELINE = [
  { id: "tl1", at: "2H", what: "Hana Suleiman joined Arabic Foundations", kind: "student" },
  { id: "tl2", at: "3H", what: "Cohort 7 held its morphology halaqah — 64 attended", kind: "live" },
  { id: "tl3", at: "5H", what: "Bilal Keshavjee uploaded Lesson 9 — Reading Room", kind: "content" },
  { id: "tl4", at: "1D", what: "Faisal Nurdeen completed Tajwīd Studio quiz", kind: "learn" },
  { id: "tl5", at: "1D", what: "Weekly report generated for the board", kind: "system" },
];

export default function OwnerHome() {
  const { user, go, setNoorOpen, setSearchOpen, unreadNotifs, toast, audit, pushNotif } = useIBAL();
  /* a founder's own academy is pending verification until the platform says otherwise */
  const ownHouse = !!user?.institution && user.institution !== INSTITUTION.name;
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 220);
    return () => clearTimeout(t);
  }, []);

  const firstName = user?.name.split(" ")[0] ?? "friend";
  const greeting = greetingFor(now.getHours());
  const portalList = PORTALS[user?.role ?? "owner"];
  const admin = INSTITUTION.admin;
  const maxGrowth = Math.max(...GROWTH_7D.map((g) => g.n));

  if (loading) {
    return (
      <div className="pt-4">
        <div className="glass glass--veil rounded-[var(--r-lg)] p-7">
          <div className="shimmer-text serif text-[1.6rem]">Opening the house…</div>
        </div>
        <div className="mt-6"><LoadingRows n={3} /></div>
      </div>
    );
  }

  const headerRow = (
    <div className="flex items-center justify-between">
      <span className="kicker">{now.toLocaleDateString("en", { weekday: "long", day: "numeric", month: "long" }).toUpperCase()}</span>
      <div className="flex items-center gap-0.5 lg:hidden">
        <button
          onClick={() => setSearchOpen(true)}
          aria-label="Search"
          className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.06)] active:scale-95"
        >
          <Search size={18} strokeWidth={1.6} color="var(--l-60)" />
        </button>
        <button
          onClick={() => go("messages")}
          aria-label="Messages"
          className="relative flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.06)] active:scale-95"
        >
          <MessagesSquare size={18} strokeWidth={1.6} color="var(--l-60)" />
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full" style={{ background: "var(--noor)", boxShadow: "0 0 8px 1px rgba(239,230,209,0.8)" }} />
        </button>
        <button
          onClick={() => window.dispatchEvent(new CustomEvent("ibal:notifs"))}
          aria-label={unreadNotifs ? `Notifications — ${unreadNotifs} unread` : "Notifications"}
          className="relative flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.06)] active:scale-95"
        >
          <Bell size={18} strokeWidth={1.6} color="var(--l-60)" />
          {unreadNotifs > 0 && (
            <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full" style={{ background: "var(--noor)", boxShadow: "0 0 8px 1px rgba(239,230,209,0.8)" }} />
          )}
        </button>
        <button
          onClick={() => go("profile")}
          aria-label={`Profile — ${user?.name ?? "account"}`}
          className="ml-1 flex h-10 w-10 items-center justify-center rounded-full transition-transform hover:scale-105 active:scale-95"
        >
          <Avatar initials={user?.initials ?? "—"} size={34} tone="noor" />
        </button>
      </div>
    </div>
  );

  const greetingBlock = (
    <div className="flex flex-wrap items-end justify-between gap-5">
      <div className="min-w-0">
        <div className="flex items-center gap-3">
          <h1 className="serif text-[length:var(--t-h2)] leading-tight text-[var(--l-100)]">{greeting}, {firstName}.</h1>
          <span className="glass glass--veil flex items-center gap-1.5 rounded-full px-3 py-1.5">
            <BadgeCheck size={12} color="var(--noor)" />
            <span className="mono text-[0.52rem] tracking-[0.14em] text-[var(--noor)]">ownHouse ? "YOUR HOUSE — VERIFICATION PENDING" : "VERIFIED INSTITUTION"</span>
          </span>
        </div>
        <p className="mono mt-3 text-[0.62rem] tracking-[0.18em] text-[var(--l-40)]">
          {user?.institution ?? INSTITUTION.name.toUpperCase()} · {INSTITUTION.est.toUpperCase()} · {admin.attendance}% ATTENDANCE THIS WEEK
        </p>
      </div>
      <button
        onClick={() => go("institution")}
        className="glass glass--veil mono flex min-h-[44px] items-center gap-2 rounded-full px-5 text-[0.58rem] tracking-[0.16em] text-[var(--l-60)] transition-all duration-300 hover:text-[var(--l-100)]"
      >
        OPEN THE HALLS <ArrowUpRight size={13} />
      </button>
    </div>
  );

  const kpiRow = (
    <div className="glass grain rounded-[var(--r-lg)] p-6">
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
        {INSTITUTION.stats.map(([n, l]) => (
          <StatNum key={l} n={n} l={l} />
        ))}
      </div>
    </div>
  );

  const performanceCard = (
    <section>
      <SectionTitle kicker="HOW IS THE HOUSE?" title="Institution performance" />
      <div className="glass grain rounded-[var(--r-lg)] p-6">
        <div className="grid gap-5 sm:grid-cols-2">
          {[
            { l: "COMPLETION", v: admin.completion, note: "UP 4 PTS THIS MONTH", good: true },
            { l: "ATTENDANCE", v: admin.attendance, note: "HALAQAH ROOMS HOLD STEADY", good: true },
            { l: "APPLICATIONS PENDING", v: Math.round((admin.pending / 40) * 100), note: `${admin.pending} AWAITING A DECISION`, good: false, raw: `${admin.pending}` },
            { l: "NEW STUDENTS · 7 DAYS", v: 72, note: "+38 THIS WEEK", good: true, raw: "38" },
          ].map((m) => (
            <div key={m.l}>
              <div className="flex items-baseline justify-between">
                <p className="mono text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">{m.l}</p>
                <p className="serif text-[1.35rem] text-[var(--l-100)]">{m.raw ?? `${m.v}%`}</p>
              </div>
              <div className="mt-2.5"><LightBar value={m.v} /></div>
              <p className="mono mt-2 text-[0.5rem] tracking-[0.12em]" style={{ color: m.good ? "var(--noor-deep)" : "var(--live)" }}>
                {m.note}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );

  const growthCard = (
    <section>
      <SectionTitle kicker="GATHERING MOMENTUM" title="Growth this week" />
      <div className="glass grain rounded-[var(--r-lg)] p-6">
        <div className="flex h-28 items-end gap-3" role="img" aria-label="New students per day this week, 38 total">
          {GROWTH_7D.map((g) => (
            <div key={g.day} className="flex min-w-0 flex-1 flex-col items-center gap-2">
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: `${(g.n / maxGrowth) * 84}px` }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                className="w-full max-w-[34px] rounded-t-[6px]"
                style={{ background: "linear-gradient(180deg, rgba(239,230,209,0.5), rgba(239,230,209,0.08))" }}
              />
              <span className="mono text-[0.48rem] tracking-[0.1em] text-[var(--l-20)]">{g.day}</span>
            </div>
          ))}
        </div>
        <p className="mono mt-4 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">38 NEW STUDENTS · FRIDAY WAS THE HOUSE'S LOUDEST DAY</p>
      </div>
    </section>
  );

  const requestsCard = (
    <section>
      <SectionTitle kicker="THE DESK OF DECISIONS" title="Applications & requests" action="Institution" onAction={() => go("institution")} />
      <div className="flex flex-col gap-2.5">
        {admin.requests.map((r) => (
          <div key={r.id} className="glass glass--veil flex items-center gap-4 rounded-[var(--r-md)] p-5">
            <span className="glass flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
              {r.what.startsWith("Teacher") ? <GraduationCap size={15} color="var(--noor)" /> : <ClipboardList size={15} color="var(--l-60)" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[0.88rem] font-medium text-[var(--l-100)]">{r.who}</p>
              <p className="mono mt-0.5 text-[0.54rem] tracking-[0.12em] text-[var(--l-40)]">{r.what.toUpperCase()}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                onClick={() => {
                  toast(`Accepted — ${r.who}`, "noor");
                  audit("application accepted", `${r.who} — ${r.what}`);
                  pushNotif({ category: "institution", priority: "normal", kind: "apply", title: "Application accepted", body: `${r.who} — ${r.what}. The desk is quieter by one.`, time: "NOW", link: "institution" });
                }}
                className="mono min-h-[40px] rounded-full px-4 text-[0.56rem] tracking-[0.14em] text-black transition-transform active:scale-95"
                style={{ background: "var(--l-100)" }}
              >
                ACCEPT
              </button>
              <button
                onClick={() => {
                  toast(`Declined — ${r.who}`, "ok");
                  audit("application declined", `${r.who} — ${r.what}`);
                }}
                className="mono min-h-[40px] rounded-full border border-[var(--l-10)] px-4 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
              >
                DECLINE
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );

  const timelineCard = (
    <section>
      <SectionTitle kicker="THE HOUSE'S MEMORY" title="Activity timeline" />
      <div className="glass grain rounded-[var(--r-lg)] p-6">
        <div className="flex flex-col gap-0">
          {TIMELINE.map((t, i) => (
            <div key={t.id} className={`flex items-start gap-4 py-3.5 ${i > 0 ? "border-t border-[var(--l-06)]" : ""}`}>
              <span className="mono w-9 shrink-0 pt-0.5 text-[0.54rem] tracking-[0.1em] text-[var(--l-20)]">{t.at}</span>
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: "var(--noor)", opacity: 0.7 }} />
              <p className="min-w-0 flex-1 text-[0.86rem] leading-[1.6] text-[var(--l-60)]">{t.what}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );

  const portalsGrid = (compact = false) => (
    <div className={`grid ${compact ? "grid-cols-2 gap-2.5" : "grid-cols-2 gap-3.5 sm:grid-cols-3"}`}>
      {portalList.map((p, i) => {
        const PIcon = PORTAL_ICONS[p.icon] ?? Bookmark;
        return (
          <motion.button
            key={p.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 * i, duration: DUR.glide, ease: EASE.rise }}
            whileHover={{ y: -3 }}
            onClick={() => go(p.id)}
            className={`glass glass--veil grain group rounded-[var(--r-md)] text-left transition-colors duration-300 hover:bg-[rgba(255,255,255,0.05)] ${compact ? "p-4" : "p-5"}`}
          >
            <PIcon size={compact ? 15 : 17} strokeWidth={1.5} color="var(--noor)" />
            <p className={`mt-3 font-medium text-[var(--l-100)] ${compact ? "text-[0.84rem]" : "text-[0.92rem]"}`}>{p.label}</p>
            <p className="mono mt-1 truncate text-[0.56rem] tracking-[0.14em] text-[var(--l-20)]">{p.note.toUpperCase()}</p>
          </motion.button>
        );
      })}
    </div>
  );

  const noorHintCard = (
    <section>
      <SectionTitle kicker="NOOR, QUIETLY" title="For the institution" />
      <NoorHint text="Attendance dips 9% on Thursday evenings across cohorts. Moving the review session to Wednesday could recover most of it — shall I draft the announcement?" />
    </section>
  );

  const announceCard = (
    <section>
      <SectionTitle kicker="SPEAK TO THE WHOLE HOUSE" title="Announcements" action="Compose" onAction={() => go("institution")} />
      <button
        onClick={() => go("institution")}
        className="glass glass--veil grain w-full rounded-[var(--r-md)] p-5 text-left transition-colors duration-300 hover:bg-[rgba(255,255,255,0.05)]"
      >
        <div className="flex items-center gap-4">
          <span className="glass flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
            <Megaphone size={15} strokeWidth={1.6} color="var(--noor)" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[0.9rem] font-medium text-[var(--l-100)]">Announce to teachers, staff or students</p>
            <p className="mono mt-1 text-[0.56rem] tracking-[0.12em] text-[var(--l-40)]">THE LAST ONE REACHED 2,400 PEOPLE IN MINUTES</p>
          </div>
          <Chip tone="noor">COMPOSE</Chip>
        </div>
      </button>
    </section>
  );

  const askNoor = (
    <button
      onClick={() => setNoorOpen(true)}
      className="glass glass--veil flex min-h-[60px] w-full items-center gap-4 rounded-full px-6 text-left transition-all duration-300 hover:bg-[rgba(255,255,255,0.05)] active:scale-[0.99]"
      style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.18)" }}
    >
      <Sparkles size={16} color="var(--noor)" />
      <span className="flex-1 text-[0.88rem] text-[var(--l-60)]">Ask Noor for a board report or a term summary</span>
      <span className="mono text-[0.58rem] tracking-[0.16em] text-[var(--noor)]">ASK NOOR</span>
    </button>
  );

  return (
    <div className="flex flex-col gap-10">
      {headerRow}
      {greetingBlock}
      {kpiRow}

      <div className="lg:grid lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_340px] lg:gap-12 lg:items-start">
        <div className="flex min-w-0 flex-col gap-10">
          {performanceCard}
          {requestsCard}
          {growthCard}
          <div className="lg:hidden flex flex-col gap-10">
            {timelineCard}
            {noorHintCard}
            <section>
              <SectionTitle kicker="THE HOUSE'S ROOMS" title="Rooms you keep" />
              {portalsGrid(false)}
            </section>
            {announceCard}
            {askNoor}
          </div>
        </div>

        <aside className="hidden flex-col gap-10 lg:flex">
          {noorHintCard}
          <section>
            <SectionTitle kicker="THE HOUSE'S ROOMS" title="Rooms you keep" />
            {portalsGrid(true)}
          </section>
          {timelineCard}
          {announceCard}
        </aside>
      </div>

      <div className="lg:hidden">{askNoor}</div>
      <div className="hidden lg:block">{askNoor}</div>
    </div>
  );
}
