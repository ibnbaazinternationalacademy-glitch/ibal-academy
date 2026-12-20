"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Calendar, GraduationCap, ShieldCheck, Users } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { COURSES, INSTITUTION, PEOPLE } from "@/lib/data";
import { Avatar, Chip } from "@/components/ui/controls";
import { BackButton, LightBar, StatNum, Tabs } from "@/components/app/kit";

/* ============================================================
   INSTITUTION — a whole academy hosted in light.
   Public face: profile, courses, teachers, events.
   Admin face: requests, students, the institute's pulse.
   ============================================================ */

export default function InstitutionScreen() {
  const { toast, go, user } = useIBAL();
  const isAdmin = user?.role === "institution" || user?.role === "teacher";
  const [tab, setTab] = useState("Overview");
  const [requests, setRequests] = useState(INSTITUTION.admin.requests);
  const [admitted, setAdmitted] = useState<string[]>([]);
  const inst = { ...INSTITUTION, admin: { ...INSTITUTION.admin, pending: INSTITUTION.admin.requests.filter((r) => !admitted.includes(r.id)).length } };

  return (
    <div className="flex flex-col gap-9 pt-1">
      <div className="flex items-center justify-between">
        <BackButton />
        <Chip tone="noor">VERIFIED INSTITUTION</Chip>
      </div>

      {/* cover */}
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.rise, ease: EASE.rise }} className="glass glass--prism grain relative overflow-hidden rounded-[var(--r-xl)] p-7 md:p-9">
        <div aria-hidden className="absolute inset-x-0 top-0 h-44" style={{ background: "radial-gradient(70% 100% at 50% 0%, rgba(170,195,216,0.10), transparent 75%)" }} />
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
              {inst.stats.map(([n, l], i) => (
                <StatNum key={l} n={n} l={l} border={i !== 0} />
              ))}
            </div>
          </div>
        </div>
      </motion.section>

      <Tabs id="inst" items={isAdmin ? ["Overview", "Courses", "Teachers", "Events", "Administration"] : ["Overview", "Courses", "Teachers", "Events"]} value={tab} onChange={setTab} />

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
                  <span className="mono mt-1 block text-[0.58rem] tracking-[0.14em] text-[var(--l-40)]">{c.lessonsCount} LESSONS · {c.students} STUDENTS · {PEOPLE[c.teacher]?.name?.toUpperCase() ?? ""}</span>
                </span>
                <span className="shrink-0 text-[var(--l-20)] transition-colors group-hover:text-[var(--noor)]">→</span>
              </button>
            );
          })}
        </div>
      )}

      {tab === "Teachers" && (
        <div className="grid gap-3.5 sm:grid-cols-2">
          {["mk", "kr", "od", "kn"].map((pid) => {
            const p = PEOPLE[pid];
            return (
              <button key={pid} onClick={() => go(`social/profile/${pid}`)} className="glass glass--veil flex items-center gap-4.5 rounded-[var(--r-md)] p-5 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)]">
                <Avatar initials={p.initials} size={46} tone="noor" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.92rem] font-medium text-[var(--l-100)]">{p.name}</p>
                  <p className="mono mt-1 truncate text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">{p.title.toUpperCase()} · {p.students} STUDENTS</p>
                </div>
              </button>
            );
          })}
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

      {tab === "Administration" && isAdmin && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="glass grain rounded-[var(--r-lg)] p-6.5">
            <div className="flex items-center justify-between">
              <span className="kicker !text-[0.6rem]">THE INSTITUTE'S PULSE</span>
              <span className="mono flex items-center gap-2 text-[0.56rem] tracking-[0.14em] text-[var(--ok)]">
                <ShieldCheck size={12} /> ADMIN VIEW
              </span>
            </div>
            <div className="mt-5 grid gap-5">
              {[
                { label: "PENDING REQUESTS", value: String(inst.admin.pending), note: "APPLICATIONS & VERIFICATIONS" },
                { label: "NEW STUDENTS · MONTH", value: String(inst.admin.newStudents), note: "38 JOINED COHORTS" },
                { label: "MEAN COMPLETION", value: `${inst.admin.completion}%`, note: `ATTENDANCE ${inst.admin.attendance}%` },
              ].map((s) => (
                <div key={s.label} className="rounded-[var(--r-md)] px-5 py-4" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
                  <p className="serif italic text-[1.9rem] text-[var(--noor-deep)]">{s.value}</p>
                  <p className="mono mt-1.5 text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">{s.label}</p>
                  <p className="mono mt-1 text-[0.54rem] tracking-[0.12em] text-[var(--l-20)]">{s.note}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="glass glass--veil rounded-[var(--r-lg)] p-6.5">
            <span className="kicker !text-[0.6rem]">AWAITING A DECISION</span>
            {requests.filter((r) => !admitted.includes(r.id)).length === 0 ? (
              <p className="mt-4 text-[0.88rem] leading-[1.7] text-[var(--l-40)]">
                The desk is clear — every request has been answered. New applications gather here as they arrive.
              </p>
            ) : (
              <div className="mt-4 flex flex-col gap-2.5">
                {requests.filter((r) => !admitted.includes(r.id)).map((r) => (
                  <div key={r.id} className="flex items-center gap-4 rounded-[var(--r-md)] px-4.5 py-3.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
                    <Users size={14} color="var(--l-40)" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.88rem] text-[var(--l-100)]">{r.who}</p>
                      <p className="mono mt-1 text-[0.56rem] tracking-[0.12em] text-[var(--l-40)]">{r.what.toUpperCase()}</p>
                    </div>
                    <button
                      onClick={() => { setAdmitted((a) => [...a, r.id]); toast(`${r.who} admitted — welcome message sent`, "noor"); }}
                      className="mono min-h-[44px] shrink-0 rounded-full border border-[rgba(239,230,209,0.3)] px-4 text-[0.56rem] tracking-[0.14em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]"
                    >
                      ADMIT
                    </button>
                    <button
                      onClick={() => { setRequests((rs) => rs.filter((x) => x.id !== r.id)); toast("Request gently declined", "ok"); }}
                      className="mono min-h-[44px] shrink-0 rounded-full border border-[var(--l-10)] px-4 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
                    >
                      DECLINE
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass glass--veil rounded-[var(--r-lg)] p-6.5">
            <span className="kicker !text-[0.6rem]">COHORT HEALTH</span>
            {TEACHER_COURSES_MAP.map((c) => (
              <div key={c.label} className="py-3.5">
                <div className="mb-2.5 flex items-baseline justify-between">
                  <span className="text-[0.86rem] text-[var(--l-80)]">{c.label}</span>
                  <span className="serif italic text-[1.05rem] text-[var(--noor-deep)]">{c.pct}%</span>
                </div>
                <LightBar value={c.pct} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const TEACHER_COURSES_MAP = [
  { label: "Arabic Morphology — Cohort 7", pct: 71 },
  { label: "Arabic Foundations — Weekend", pct: 58 },
  { label: "Reading Room: al-Jāḥiẓ", pct: 83 },
];
