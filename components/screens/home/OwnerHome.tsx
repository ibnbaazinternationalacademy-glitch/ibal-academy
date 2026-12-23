"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowUpRight, BadgeCheck, Bell, Building2, CalendarDays, ClipboardList, GraduationCap, Landmark, Megaphone, MessagesSquare, Search, ShieldCheck, Sparkles, Users,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { INSTITUTION, PEOPLE, greetingFor } from "@/lib/data";
import { PORTALS, can } from "@/lib/roles";
import { Avatar, Chip } from "@/components/ui/controls";
import { LoadingRows, NoorHint, SectionTitle, StatNum } from "@/components/app/kit";

/* ============================================================
   THE OWNER'S ROOM — the institution's own morning room.
   It answers one question honestly: what does this house
   actually hold? Applications on record, words that were sent,
   acts that were done — the ledger, never a projected crowd.
   ============================================================ */

const PORTAL_ICONS: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>> = {
  Bookmark, Radio, Users, UsersRound, GraduationCap, Clock_, Play, MessagesSquare, Landmark, ShieldCheck,
};
import { Bookmark, Clock as Clock_, Play, Radio, UsersRound } from "lucide-react";

export default function OwnerHome() {
  const { user, go, setNoorOpen, setSearchOpen, unreadNotifs, toast, audit, pushNotif, applications, reviewApplication, auditLog, announcements } = useIBAL();
  /* a founder's own academy is pending verification until the platform says otherwise */
  const ownHouse = !!user?.institution && user.institution !== INSTITUTION.name;
  /* the desk of decisions — only applications the record actually holds */
  const canReview = can(user?.role, "platform.users");
  const pendingApps = applications.filter((a) => a.status === "pending");
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 220);
    return () => clearTimeout(t);
  }, []);

  const firstName = user?.name.split(" ")[0] ?? "friend";
  const greeting = greetingFor(now.getHours());
  const portalList = PORTALS[user?.role ?? "owner"];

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
            <span className="mono text-[0.52rem] tracking-[0.14em] text-[var(--noor)]">{ownHouse ? "YOUR HOUSE — VERIFICATION PENDING" : "VERIFIED INSTITUTION"}</span>
          </span>
        </div>
        <p className="mono mt-3 text-[0.62rem] tracking-[0.18em] text-[var(--l-40)]">
          {user?.institution ?? INSTITUTION.name.toUpperCase()} · {INSTITUTION.est.toUpperCase()} · ARABIC & THE CLASSICAL SCIENCES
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
        {/* every number here is a record the house itself holds */}
        <StatNum n={String(pendingApps.length)} l="AWAITING REVIEW" />
        <StatNum n={String(applications.length)} l="APPLICATIONS ON RECORD" />
        <StatNum n={String(INSTITUTION.courses.length)} l="COURSES OF STUDY" />
        <StatNum n={String(INSTITUTION.events.length)} l="GATHERINGS POSTED" />
      </div>
    </div>
  );

  const performanceCard = (
    <section>
      <SectionTitle kicker="HOW IS THE HOUSE?" title="The house's ledger" />
      <div className="glass grain rounded-[var(--r-lg)] p-6">
        <div className="grid gap-5 sm:grid-cols-2">
          {[
            { l: "APPLICATIONS AWAITING REVIEW", v: String(pendingApps.length), note: "THEY GATHER HERE AS THEY ARRIVE" },
            { l: "APPLICATIONS ON RECORD", v: String(applications.length), note: "EVERY DECISION IS WRITTEN DOWN" },
            { l: "ANNOUNCEMENTS SENT", v: String(announcements.length), note: "KEPT WHERE THE HOUSE CAN READ THEM" },
            { l: "COURSES OF STUDY", v: String(INSTITUTION.courses.length), note: "OPEN IN THE HALLS TODAY" },
          ].map((m) => (
            <div key={m.l} className="rounded-[var(--r-md)] px-5 py-4" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
              <p className="mono text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">{m.l}</p>
              <p className="serif mt-1.5 text-[1.6rem] italic text-[var(--noor-deep)]">{m.v}</p>
              <p className="mono mt-1.5 text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">{m.note}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );

  const requestsCard = (
    <section>
      <SectionTitle kicker="THE DESK OF DECISIONS" title="Applications & requests" action="Institution" onAction={() => go("institution")} />
      {pendingApps.length === 0 ? (
        <div className="glass glass--veil rounded-[var(--r-md)] p-5">
          <p className="text-[0.88rem] leading-[1.7] text-[var(--l-40)]">
            No applications await review — they gather here as they arrive.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {pendingApps.map((r) => (
            <div key={r.id} className="glass glass--veil flex flex-wrap items-center gap-4 rounded-[var(--r-md)] p-5">
              <span className="glass flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
                {r.kind === "teacher" ? <GraduationCap size={15} color="var(--noor)" /> : <ClipboardList size={15} color="var(--l-60)" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[0.88rem] font-medium text-[var(--l-100)]">{r.userName}</p>
                <p className="mono mt-0.5 text-[0.54rem] tracking-[0.12em] text-[var(--l-40)]">
                  {r.kind.toUpperCase()} APPLICATION{r.institutionName ? ` · ${r.institutionName.toUpperCase()}` : ""}
                </p>
              </div>
              {canReview ? (
                <div className="flex shrink-0 gap-2">
                  <button
                    onClick={() => {
                      const ok = reviewApplication(r.id, "approved");
                      if (!ok) { toast("Review rests with the platform's desk", "ok"); return; }
                      toast(`Accepted — ${r.userName}`, "noor");
                      audit("application approved", `${r.userName} — ${r.kind}`);
                      pushNotif({ category: "institution", priority: "normal", kind: "apply", title: "Application approved", body: `${r.userName} — ${r.kind}. The desk is quieter by one.`, time: "NOW", link: "institution" });
                    }}
                    className="mono min-h-[40px] rounded-full px-4 text-[0.56rem] tracking-[0.14em] text-black transition-transform active:scale-95"
                    style={{ background: "var(--l-100)" }}
                  >
                    ACCEPT
                  </button>
                  <button
                    onClick={() => {
                      const ok = reviewApplication(r.id, "declined");
                      toast(ok ? `Declined — ${r.userName}` : "Review rests with the platform's desk", ok ? "ok" : "noor");
                    }}
                    className="mono min-h-[40px] rounded-full border border-[var(--l-10)] px-4 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
                  >
                    DECLINE
                  </button>
                </div>
              ) : (
                <span className="mono shrink-0 rounded-full border border-[var(--l-10)] px-3.5 py-2 text-[0.54rem] tracking-[0.14em] text-[var(--l-40)]">PENDING</span>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );

  const timelineCard = (
    <section>
      <SectionTitle kicker="THE HOUSE'S MEMORY" title="What has been done" />
      <div className="glass grain rounded-[var(--r-lg)] p-6">
        {auditLog.length === 0 ? (
          <p className="text-[0.88rem] leading-[1.7] text-[var(--l-40)]">
            Nothing has been done in this house yet — every serious act is written down here as it happens.
          </p>
        ) : (
          <div className="flex flex-col">
            {auditLog.slice(0, 6).map((t, i) => (
              <div key={t.id} className={`flex items-start gap-4 py-3.5 ${i > 0 ? "border-t border-[var(--l-06)]" : ""}`}>
                <span className="mono w-12 shrink-0 pt-0.5 text-[0.54rem] tracking-[0.1em] text-[var(--l-20)]">{new Date(t.at).toLocaleDateString("en", { day: "numeric", month: "short" }).toUpperCase()}</span>
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: "var(--noor)", opacity: 0.7 }} />
                <p className="min-w-0 flex-1 text-[0.86rem] leading-[1.6] text-[var(--l-60)]"><span className="text-[var(--l-100)]">{t.action}</span> — {t.target}</p>
              </div>
            ))}
          </div>
        )}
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
      <NoorHint text="I keep only what this house has actually done — its applications, its announcements, its record. Ask me for a summary drawn from the ledger, never from invention." />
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
            <p className="mono mt-1 text-[0.56rem] tracking-[0.12em] text-[var(--l-40)]">WRITTEN ONCE · KEPT · DELIVERED WHERE ADDRESSED</p>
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
