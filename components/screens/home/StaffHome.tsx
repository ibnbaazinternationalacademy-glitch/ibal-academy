"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Bell, CalendarDays, ClipboardList, Clock as Clock_, FileUp, GraduationCap, Inbox, Landmark, LifeBuoy, MessagesSquare, Play, Radio, Search, ShieldCheck, Sparkles, Users, UsersRound, Bookmark,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { INSTITUTION, greetingFor } from "@/lib/data";
import { PORTALS } from "@/lib/roles";
import { Avatar, Chip } from "@/components/ui/controls";
import { EmptyState, LightBar, LoadingRows, NoorHint, SectionTitle, StatNum } from "@/components/app/kit";

/* ============================================================
   THE STAFF DESK — the working room of the institution.
   Applications become students, requests become content,
   schedules hold the day. Less ceremony than the owner's
   room — more hands. Everything here answers "what can I
   finish today?"
   ============================================================ */

const PORTAL_ICONS: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>> = {
  Bookmark, Radio, Users, UsersRound, GraduationCap, Clock_, Landmark, ShieldCheck,
};

const APPLICATIONS = [
  { id: "ap1", who: "Nadia Hamdani", what: "Applied — Arabic Foundations", when: "2H AGO", docs: "COMPLETE" },
  { id: "ap2", who: "Karim El-Sayed", what: "Applied — Morphology Cohort 8", when: "5H AGO", docs: "COMPLETE" },
  { id: "ap3", who: "Ruqayya Bello", what: "Applied — Qurʾān Circle", when: "YESTERDAY", docs: "1 MISSING" },
  { id: "ap4", who: "Uthman Diallo", what: "Applied — Fiqh Foundation", when: "YESTERDAY", docs: "COMPLETE" },
];

const CONTENT_REQUESTS = [
  { id: "cr1", from: "Ustadha Sumayyah", what: "Upload Ḥadīth Sciences deck (PDF, 32 pages)", state: "READY TO PUBLISH" },
  { id: "cr2", from: "Ustadh Kamal", what: "Replace Fiqh lecture 4 recording", state: "PROCESSING" },
  { id: "cr3", from: "Ustadha Lina", what: "Add conversation-week transcripts", state: "NEEDS REVIEW" },
];

const SUPPORT_QUEUE = [
  { id: "sq1", who: "Zayd Mansour", what: "Cannot access Morphology Cohort 7 recordings", priority: "HIGH" },
  { id: "sq2", who: "Hana Suleiman", what: "Certificate name spelled incorrectly", priority: "NORMAL" },
];

export default function StaffHome() {
  const { user, go, setNoorOpen, setSearchOpen, unreadNotifs, toast, audit } = useIBAL();
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());
  const [processed, setProcessed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 220);
    return () => clearTimeout(t);
  }, []);

  const firstName = user?.name.split(" ")[0] ?? "friend";
  const greeting = greetingFor(now.getHours());
  const portalList = PORTALS[user?.role ?? "staff"];
  const remaining = APPLICATIONS.length - Object.keys(processed).length;

  if (loading) {
    return (
      <div className="pt-4">
        <div className="glass glass--veil rounded-[var(--r-lg)] p-7">
          <div className="shimmer-text serif text-[1.6rem]">Opening the desk…</div>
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
    <div className="flex items-end justify-between gap-6">
      <div className="min-w-0">
        <h1 className="serif text-[length:var(--t-h2)] leading-tight text-[var(--l-100)]">
          {greeting}, {firstName}.
        </h1>
        <p className="mono mt-3 text-[0.62rem] tracking-[0.18em] text-[var(--l-40)]">
          {(INSTITUTION ? INSTITUTION.name.toUpperCase() : "THE HALLS OF LEARNING")} · {remaining} APPLICATIONS · {CONTENT_REQUESTS.length} REQUESTS · TODAY'S DUTY: ADMISSIONS
        </p>
      </div>
    </div>
  );

  const quickActions = (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
      {[
        { icon: Inbox, label: "Applications", note: `${remaining} waiting`, id: "institution" },
        { icon: FileUp, label: "Upload content", note: "Decks, recordings, texts", id: "institution" },
        { icon: CalendarDays, label: "Schedules", note: "This week's sessions", id: "classroom" },
        { icon: LifeBuoy, label: "Support desk", note: "2 open tickets", id: "messages" },
      ].map((a, i) => (
        <motion.button
          key={a.label}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.04 * i, duration: DUR.glide, ease: EASE.rise }}
          whileHover={{ y: -3 }}
          onClick={() => go(a.id)}
          className="glass glass--veil grain rounded-[var(--r-md)] p-4.5 text-left transition-colors duration-300 hover:bg-[rgba(255,255,255,0.05)]"
        >
          <a.icon size={16} strokeWidth={1.5} color="var(--noor)" />
          <p className="mt-2.5 text-[0.86rem] font-medium text-[var(--l-100)]">{a.label}</p>
          <p className="mono mt-1 truncate text-[0.54rem] tracking-[0.12em] text-[var(--l-20)]">{a.note.toUpperCase()}</p>
        </motion.button>
      ))}
    </div>
  );

  const applicationsCard = (
    <section>
      <SectionTitle kicker="THE DESK OF ARRIVALS" title="Applications" action="Open hall" onAction={() => go("institution")} />
      {remaining === 0 ? (
        <EmptyState
          icon={Inbox}
          title="The desk is clear"
          hint="Every application has its answer. New arrivals will find the desk exactly here."
        />
      ) : (
        <div className="flex flex-col gap-2.5">
          {APPLICATIONS.map((a) => (
            <div key={a.id} className={`glass rounded-[var(--r-md)] p-5 transition-opacity duration-500 ${processed[a.id] ? "opacity-45" : ""}`}>
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[0.9rem] font-medium text-[var(--l-100)]">{a.who}</p>
                  <p className="mono mt-0.5 text-[0.54rem] tracking-[0.12em] text-[var(--l-40)]">{a.what.toUpperCase()} · {a.when}</p>
                </div>
                <Chip tone={a.docs === "COMPLETE" ? "noor" : "live"}>{a.docs}</Chip>
              </div>
              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => { setProcessed((p) => ({ ...p, [a.id]: true })); toast(`Admitted — ${a.who}`, "noor"); audit("application processed", `${a.who} — ${a.what}`); }}
                  className="mono min-h-[40px] flex-1 rounded-full text-[0.56rem] tracking-[0.14em] text-black transition-transform active:scale-95"
                  style={{ background: "var(--l-100)" }}
                >
                  ADMIT
                </button>
                <button
                  onClick={() => { setProcessed((p) => ({ ...p, [a.id]: true })); toast(`Returned for documents — ${a.who}`, "ok"); audit("application returned", `${a.who}`, "missing documents"); }}
                  className="mono min-h-[40px] flex-1 rounded-full border border-[var(--l-10)] text-[0.56rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
                >
                  REQUEST DOCS
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );

  const contentCard = (
    <section>
      <SectionTitle kicker="CONTENT, MOVING THROUGH" title="Upload requests" />
      <div className="flex flex-col gap-2.5">
        {CONTENT_REQUESTS.map((c) => (
          <div key={c.id} className="glass glass--veil flex items-center gap-4 rounded-[var(--r-md)] p-5">
            <span className="glass flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
              <FileUp size={15} color="var(--noor)" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[0.88rem] font-medium text-[var(--l-100)]">{c.what}</p>
              <p className="mono mt-0.5 text-[0.54rem] tracking-[0.12em] text-[var(--l-40)]">FROM {c.from.toUpperCase()} · {c.state}</p>
            </div>
            <button
              onClick={() => { toast(`Published — the shelf updates itself`, "noor"); audit("content published", c.what); }}
              className="mono min-h-[40px] shrink-0 rounded-full border border-[rgba(239,230,209,0.3)] px-4 text-[0.56rem] tracking-[0.14em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]"
            >
              PUBLISH
            </button>
          </div>
        ))}
      </div>
    </section>
  );

  const supportCard = (
    <section>
      <SectionTitle kicker="HANDS THAT HELP" title="Support queue" action="Open messages" onAction={() => go("messages")} />
      <div className="flex flex-col gap-2.5">
        {SUPPORT_QUEUE.map((s) => (
          <motion.button
            key={s.id}
            whileHover={{ y: -2 }}
            transition={{ duration: DUR.swift, ease: EASE.glide }}
            onClick={() => go("messages")}
            className="glass glass--veil flex w-full items-center gap-4 rounded-[var(--r-md)] p-5 text-left"
          >
            <span className="glass flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
              <LifeBuoy size={15} color="var(--l-60)" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[0.88rem] font-medium text-[var(--l-100)]">{s.who}</p>
              <p className="mono mt-0.5 truncate text-[0.54rem] tracking-[0.12em] text-[var(--l-40)]">{s.what.toUpperCase()}</p>
            </div>
            <Chip tone={s.priority === "HIGH" ? "live" : "noor"}>{s.priority}</Chip>
          </motion.button>
        ))}
      </div>
    </section>
  );

  const statsCard = (
    <div className="glass grain rounded-[var(--r-lg)] p-6">
      <div className="grid grid-cols-3 gap-4">
        <StatNum n="38" l="NEW THIS WEEK" />
        <StatNum n="91%" l="ATTENDANCE" />
        <StatNum n="12" l="SESSIONS TODAY" />
      </div>
      <div className="hairline my-5" />
      <div className="flex items-center justify-between gap-4">
        <p className="mono text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">SEATS FILLED FOR COHORT 8</p>
        <p className="mono text-[0.56rem] tracking-[0.14em] text-[var(--noor-deep)]">142 OF 160</p>
      </div>
      <div className="mt-2.5"><LightBar value={89} /></div>
    </div>
  );

  const noorHintCard = (
    <section>
      <SectionTitle kicker="NOOR, QUIETLY" title="For the desk" />
      <NoorHint text="Ruqayya Bello's application is missing one document — the transcript. I can draft the request note in her language." />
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

  const askNoor = (
    <button
      onClick={() => setNoorOpen(true)}
      className="glass glass--veil flex min-h-[60px] w-full items-center gap-4 rounded-full px-6 text-left transition-all duration-300 hover:bg-[rgba(255,255,255,0.05)] active:scale-[0.99]"
      style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.18)" }}
    >
      <Sparkles size={16} color="var(--noor)" />
      <span className="flex-1 text-[0.88rem] text-[var(--l-60)]">Ask Noor to draft a document request or schedule note</span>
      <span className="mono text-[0.58rem] tracking-[0.16em] text-[var(--noor)]">ASK NOOR</span>
    </button>
  );

  return (
    <div className="flex flex-col gap-10">
      {headerRow}
      {greetingBlock}
      {quickActions}
      {statsCard}

      <div className="lg:grid lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_340px] lg:gap-12 lg:items-start">
        <div className="flex min-w-0 flex-col gap-10">
          {applicationsCard}
          {contentCard}
          <div className="lg:hidden flex flex-col gap-10">
            {supportCard}
            {noorHintCard}
            <section>
              <SectionTitle kicker="THE INSTITUTION'S ROOMS" title="Rooms of your day" />
              {portalsGrid(false)}
            </section>
            {askNoor}
          </div>
        </div>

        <aside className="hidden flex-col gap-10 lg:flex">
          {supportCard}
          {noorHintCard}
          <section>
            <SectionTitle kicker="THE INSTITUTION'S ROOMS" title="Rooms of your day" />
            {portalsGrid(true)}
          </section>
        </aside>
      </div>

      <div className="lg:hidden">{askNoor}</div>
      <div className="hidden lg:block">{askNoor}</div>
    </div>
  );
}
