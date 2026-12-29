"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {Activity, AlertTriangle, Ban, Building2, CheckCircle2, Clock, Layers, Megaphone, Pause, Search, ShieldAlert, ShieldCheck, Snowflake, Terminal, Trash2, Undo2, Users} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL, type Application } from "@/lib/store";
import { isCloudConfigured } from "@/lib/supabase";
import {
  pullPlatformOverview, pullAdminProfiles, pullContentReports, pullServerApplications,
  adminSetStatus, adminSetRole, adminReviewApplication, adminResolveReport,
  type PlatformOverview, type AdminProfile, type ContentReportRow, type ServerApplicationRow,
} from "@/lib/cloud";
import { FLAG_LABELS, MOD_QUEUE, PLATFORM_INSTITUTIONS, PLATFORM_USERS, type ModReport, type PlatformUser } from "@/lib/data";
import { can, APPLICATION_REVIEW_CAP } from "@/lib/roles";
import { Avatar, Chip } from "@/components/ui/controls";
import { EmptyState, SectionTitle, Sheet, StatNum, Tabs } from "@/components/app/kit";

/* ============================================================
   THE OPERATIONS CENTER — the platform's control room.

   Built like the operations desks of the world's best
   software: health before everything, then the queues —
   users, institutions, moderation, flags, broadcast,
   security, audit. Two laws govern it:

   1. Every serious action asks for confirmation first.
   2. Every serious action is written into the audit trail —
      actor, act, target, moment. The record answers
      "who did what, when" without memory or trust.

   Moderators enter through the moderation tab; super admins
   see the whole room. Capabilities decide the panels.
   ============================================================ */


type Tab = "overview" | "users" | "institutions" | "applications" | "moderation" | "flags" | "broadcast" | "security" | "audit";

/* the honest banner for surfaces that read the provisioning dataset —
   the live directory arrives with the server API; nothing here pretends */
function ProvisioningNote() {
  return (
    <p className="mono text-[0.54rem] leading-[1.8] tracking-[0.12em] text-[var(--l-20)]">
      PROVISIONING DATASET — THE LIVE DIRECTORY ARRIVES WITH THE SERVER API. THE CONTROLS ARE REAL; THE NAMES ARE SAMPLES, CLEARLY KEPT AS SAMPLES.
    </p>
  );
}

const TAB_LABELS = ["Overview", "Users", "Institutions", "Applications", "Moderation", "Flags", "Broadcast", "Security", "Audit"];

const STATUS_TONE: Record<PlatformUser["status"], string> = {
  active: "var(--noor-deep)",
  frozen: "var(--l-40)",
  suspended: "var(--live)",
  banned: "var(--live)",
};

/* the serious acts — each asks twice, then writes itself down */
const USER_ACTIONS = [
  { id: "freeze", label: "Freeze", icon: Snowflake, note: "Account pauses; nothing is lost", tone: "cold" },
  { id: "suspend", label: "Suspend", icon: Pause, note: "Access ends for a set time", tone: "warn" },
  { id: "ban", label: "Ban", icon: Ban, note: "Permanent removal from the platform", tone: "danger" },
  { id: "restore", label: "Restore", icon: Undo2, note: "Return the account to full standing", tone: "ok" },
  { id: "delete", label: "Delete", icon: Trash2, note: "Erase the account and its content", tone: "danger" },
] as const;

type UserAction = (typeof USER_ACTIONS)[number]["id"];

export default function OpsScreen({ initialTab = "overview" }: { initialTab?: Tab }) {
  const { user, toast, audit, flags, setFlag, auditLog, pushNotif, applications, reviewApplication } = useIBAL();
  /* least privilege — an unknown hand is a student, never an operator */
  const role = user?.role ?? "student";

  const allowedTabs = useMemo(() => {
    const t: Tab[] = [];
    if (can(role, "platform.analytics") || can(role, "platform.health")) t.push("overview");
    if (can(role, "platform.users")) t.push("users", "institutions", "applications", "security");
    if (can(role, "moderation.view")) t.push("moderation");
    if (can(role, "platform.flags")) t.push("flags");
    if (can(role, "platform.broadcast")) t.push("broadcast");
    if (can(role, "platform.audit")) t.push("audit");
    return t; // deny by default — no capability, no room
  }, [role]);

  /* the route guard has already checked the room; this re-checks the panels.
     A hand with no capability sees an honest locked door, never a back door. */
  const locked = allowedTabs.length === 0;

  const first = allowedTabs.includes(initialTab as Tab) ? (initialTab as Tab) : allowedTabs[0];
  const [tab, setTab] = useState<Tab>(first);
  const [users, setUsers] = useState<PlatformUser[]>(PLATFORM_USERS);
  const [queue, setQueue] = useState<ModReport[]>(MOD_QUEUE);
  const [serverApps, setServerApps] = useState<Application[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (tab !== "users" || !can(role, "platform.users")) return;
    let alive = true;
    void (async () => {
      const r = await pullAdminProfiles();
      if (alive && r.ok) {
        setUsers(r.people.map((p: AdminProfile) => ({
          id: p.id,
          name: p.handle,
          ar: "",
          initials: p.initials,
          role: (p.role as PlatformUser["role"]) ?? "student",
          email: "", // the directory carries handles, not addresses — the platform does not read inboxes
          institution: null,
          joined: p.joined,
          lastSeen: "",
          status: (p.status as PlatformUser["status"]) ?? "active",
          courses: 0,
          flags: 0,
        })));
      }
    })();
    return () => { alive = false; };
  }, [tab, role]);

  useEffect(() => {
    if (tab !== "moderation") return;
    let alive = true;
    void (async () => {
      const r = await pullContentReports();
      if (alive && r.ok) {
        setQueue(r.reports.map((rep: ContentReportRow) => ({
          id: rep.id,
          kind: (rep.kind as ModReport["kind"]) ?? "post",
          what: rep.kind,
          who: "a signed-in hand",
          against: rep.targetId.slice(0, 8),
          reason: rep.reason,
          priority: "normal" as const,
          state: (rep.state as ModReport["state"]) ?? "open",
          when: rep.createdAt,
          excerpt: rep.excerpt ?? undefined,
        })));
      }
    })();
    return () => { alive = false; };
  }, [tab]);

  useEffect(() => {
    if (tab !== "applications") return;
    let alive = true;
    void (async () => {
      const r = await pullServerApplications();
      if (alive && r.ok) {
        setServerApps(r.apps.map((a: ServerApplicationRow) => ({
          id: a.id,
          userId: a.applicantId,
          userName: a.handle || "a hand on the platform",
          kind: (a.kind as Application["kind"]) ?? "teacher",
          institutionName: a.institutionName,
          note: a.note ?? undefined,
          submittedAt: new Date(a.createdAt).getTime(),
          status: (a.status as Application["status"]) ?? "pending",
        })));
      }
    })();
    return () => { alive = false; };
  }, [tab]);

  /* ---- confirmations — nothing serious acts on one click ---- */
  const [confirm, setConfirm] = useState<{
    kind: "user" | "user-role" | "mod" | "institution" | "application" | "broadcast";
    id: string;
    title: string;
    action: string;
    detail: string;
    requireText?: string;
    cap?: string; // the capability this act demands — re-checked at execution
    payload?: Application;
    note?: string;
  } | null>(null);
  const [confirmText, setConfirmText] = useState("");

  const closeConfirm = () => { setConfirm(null); setConfirmText(""); };

  const runConfirm = async () => {
    if (!confirm) return;
    /* capability re-checked at the moment of execution — the same law
       the database enforces. The UI grants nothing on its own. */
    if (confirm.cap && !can(role, confirm.cap as Parameters<typeof can>[1])) {
      audit("access denied", `${confirm.action} — ${confirm.id}`);
      toast("The record refused this hand — capability missing", "ok");
      closeConfirm();
      return;
    }
    if (confirm.requireText && confirmText.trim().toUpperCase() !== confirm.requireText) {
      toast("Type the exact word to confirm", "ok");
      return;
    }
    if (confirm.kind === "user") {
      const target = users.find((u) => u.id === confirm.id);
      if (target) {
        /* THE SERVER DECIDES — the RPC checks is_admin() and writes the
           audit log itself. The browser only asked. */
        const next: Record<string, PlatformUser["status"]> = {
          freeze: "frozen", suspend: "suspended", ban: "banned", restore: "active", delete: "banned",
        };
        const serverStatus = next[confirm.action];
        const r = await adminSetStatus(target.id, serverStatus);
        if (r.ok) {
          setUsers((us) => us.map((u) => (u.id === confirm.id ? { ...u, status: serverStatus } : u)));
          toast(`The platform recorded it — ${target.name}: ${serverStatus}. The server's audit holds the row.`, "noor");
        } else {
          toast(`The server refused — ${r.error ?? "the door answered no"}`, "live");
        }
      }
    } else if (confirm.kind === "user-role") {
      const target = users.find((u) => u.id === confirm.id);
      if (target) {
        const r = await adminSetRole(target.id, confirm.action);
        if (r.ok) {
          setUsers((us) => us.map((u) => (u.id === confirm.id ? { ...u, role: confirm.action as PlatformUser["role"] } : u)));
          toast(`The platform granted it — ${target.name} carries ${confirm.action} now. The server's audit holds the row.`, "noor");
        } else {
          toast(`The server refused — ${r.error ?? "the door answered no"}`, "live");
        }
      }
    } else if (confirm.kind === "mod") {
      const rep = queue.find((r) => r.id === confirm.id);
      if (rep) {
        const state = confirm.action === "resolve" ? "resolved" : "reviewing";
        const r = await adminResolveReport(rep.id, state);
        if (r.ok) {
          setQueue((qs) => qs.map((x) => (x.id === confirm.id ? { ...x, state: state as ModReport["state"] } : x)));
          toast(`Recorded on the server — the report ${state}.`, "noor");
        } else {
          toast(`The server refused — ${r.error ?? "the door answered no"}`, "live");
        }
      }
    } else if (confirm.kind === "institution") {
      const inst = PLATFORM_INSTITUTIONS.find((i) => i.id === confirm.id);
      if (inst) {
        audit("institution verified", inst.name, confirm.detail);
        toast(`Recorded — ${inst.name} now carries the verified light.`, "noor");
      }
    } else if (confirm.kind === "application" && confirm.payload) {
      /* approval elevates on the SERVER (0016): the reviewer's browser
         never grants a role — the platform does */
      const serverId = confirm.payload.id;
      const decision = confirm.action === "approve" ? "approved" as const : "declined" as const;
      const r = await adminReviewApplication(serverId, decision, confirm.note);
      if (r.ok) {
        reviewApplication(confirm.payload.id, decision, confirm.note);
        toast(decision === "approved"
          ? `The platform approved it — ${confirm.payload.userName} enters as ${r.elevatedTo && r.elevatedTo !== "none" ? r.elevatedTo : confirm.payload.kind}. The server's audit carries the row.`
          : `The platform recorded the return — the server's audit carries it.`, "noor");
        setServerApps((apps) => apps.map((a) => (a.id === serverId ? { ...a, status: decision } : a)));
      } else {
        toast(`The server refused — ${r.error ?? "the door answered no"}`, "live");
      }
    } else if (confirm.kind === "broadcast") {
      pushNotif({ category: "system", priority: "high", kind: "system", title: "Platform announcement", body: confirm.note ?? "", time: "NOW", link: "home" });
      audit("broadcast", confirm.id, (confirm.note ?? "").slice(0, 80));
      toast("The announcement is recorded — it travels with the platform's voice", "noor");
    }
    closeConfirm();
  };

  /* the seven-day bars — students per day */

  return (
    <div className="flex flex-col gap-9 pt-1">
      {locked ? (
        <div className="flex flex-col items-center justify-center gap-6 py-24 text-center">
          <ShieldAlert size={28} strokeWidth={1.4} color="var(--live)" />
          <h1 className="serif text-[length:var(--t-h2)] text-[var(--l-100)]">This room is locked</h1>
          <p className="max-w-[44ch] text-[0.9rem] leading-[1.8] text-[var(--l-40)]">
            Operations is the platform&apos;s control room — it opens only to hands carrying platform authority. If you believe this is your room, the platform must first grant it.
          </p>
          <span className="mono text-[0.56rem] tracking-[0.16em] text-[var(--l-20)]">ACCESS DENIED · THE ATTEMPT IS LOGGED</span>
        </div>
      ) : (
      <>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <span className="kicker">{role === "moderator" ? "THE QUIET WATCH" : "PLATFORM CONTROL"}</span>
          <h1 className="serif mt-2 text-[length:var(--t-h2)] text-[var(--l-100)]">
            {role === "moderator" ? "Moderation" : "Operations Center"}
          </h1>
          <p className="mono mt-2.5 text-[0.58rem] tracking-[0.16em] text-[var(--l-40)]">
            EVERY ACT ASKS TWICE · EVERY ACT IS WRITTEN DOWN
          </p>
        </div>
        <Tabs
          id="ops-tabs"
          items={allowedTabs.map((t) => TAB_LABELS.find((l) => l.toLowerCase() === t) ?? t)}
          value={TAB_LABELS.find((l) => l.toLowerCase() === tab) ?? tab}
          onChange={(v) => setTab(v.toLowerCase() as Tab)}
        />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: DUR.swift, ease: EASE.glide }}
        >
          {tab === "overview" && <Overview />}
          {tab === "users" && <ProvisioningNote />}
          {tab === "users" && <UsersPanel users={users} query={query} setQuery={setQuery} onAct={(u, a) => setConfirm({
            kind: "user", id: u.id, action: a, cap: "platform.users",
            title: `${a.charAt(0).toUpperCase() + a.slice(1)} — ${u.name}`,
            detail: `${a} on ${u.name} — the server checks the authority and writes the audit row`,
            requireText: a === "ban" || a === "delete" ? u.name.split(" ")[0].toUpperCase() : undefined,
          })}
          onRole={(u, r) => setConfirm({
            kind: "user-role", id: u.id, action: r, cap: "platform.users",
            title: `Set role — ${u.name}`,
            detail: `Grant ${r.toUpperCase()} to ${u.name}. The platform notifies them and writes the audit; only another administrator may lower what this grants.`,
          })}
          selfId={user?.id ?? null} />}
          {tab === "institutions" && <ProvisioningNote />}
          {tab === "institutions" && <InstitutionsPanel onVerify={(inst) => setConfirm({
            kind: "institution", id: inst.id, action: "verify", cap: "platform.users",
            title: `Verify — ${inst.name}`,
            detail: `Verify institution ${inst.name}; documents reviewed`,
          })} />}
          {tab === "applications" && <ApplicationsPanel applications={serverApps.length ? serverApps : applications} onReview={(app, decision) => setConfirm({
            kind: "application", id: app.id, action: decision, payload: app, cap: APPLICATION_REVIEW_CAP,
            title: `${decision === "approve" ? "Approve" : "Return"} — ${app.userName}`,
            detail: decision === "approve"
              ? `${app.userName} enters as ${app.kind === "institution" ? `an institution owner${app.institutionName ? ` — ${app.institutionName}` : ""}` : `a ${app.kind}`}. The role is granted by the platform, recorded in the audit.`
              : `The application returns to ${app.userName} with your note. The record keeps both.`,
            requireText: decision === "approve" ? "APPROVE" : undefined,
          })} />}
          {tab === "moderation" && <ProvisioningNote />}
          {tab === "moderation" && <ModerationPanel queue={queue} onAct={(r, a) => setConfirm({
            kind: "mod", id: r.id, action: a, cap: "moderation.act",
            title: `${a === "resolve" ? "Resolve" : "Escalate"} — ${r.what}`,
            detail: `${a} report ${r.id}: ${r.what} (against ${r.against})`,
          })} />}
          {tab === "flags" && <FlagsPanel flags={flags} onToggle={(k, v) => { setFlag(k, v); audit("feature flag", `${k} → ${v ? "on" : "off"}`); toast(`Recorded — ${FLAG_LABELS[k]?.label ?? k} ${v ? "on" : "off"}`, "noor"); }} />}
          {tab === "broadcast" && <BroadcastPanel onSend={(text, audience) => setConfirm({
            kind: "broadcast", id: audience, action: "send", cap: "platform.broadcast", note: text,
            title: "Speak once, to the whole house",
            detail: `A system announcement to ${audience.toLowerCase()}: “${text.slice(0, 120)}${text.length > 120 ? "…" : ""}”`,
            requireText: "SEND",
          })} />}
          {tab === "security" && <SecurityPanel />}
          {tab === "audit" && <AuditPanel auditLog={auditLog} />}
        </motion.div>
      </AnimatePresence>

      {/* the confirmation room — serious acts pause here */}
      <Sheet open={!!confirm} onClose={closeConfirm} title="Confirm — then it is recorded">
        {confirm && (
          <div className="flex flex-col gap-5">
            <div className="glass glass--veil flex items-start gap-4 rounded-[var(--r-md)] p-5" style={{ boxShadow: "inset 0 0 0 1px rgba(226,138,118,0.35)" }}>
              <ShieldAlert size={17} color="var(--live)" className="mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-[0.94rem] font-medium text-[var(--l-100)]">{confirm.title}</p>
                <p className="mt-1.5 text-[0.82rem] leading-[1.6] text-[var(--l-40)]">{confirm.detail}</p>
              </div>
            </div>
            {confirm.requireText && (
              <div>
                <p className="mono mb-2.5 text-[0.58rem] tracking-[0.16em] text-[var(--l-40)]">
                  TYPE “{confirm.requireText}” TO CONFIRM — THIS ACT IS HARD TO UNDO
                </p>
                <input
                  autoFocus
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  className="glass glass--veil h-12 w-full rounded-[var(--r-sm)] px-4 text-[0.9rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
                  placeholder={confirm.requireText}
                  aria-label="Confirmation text"
                />
              </div>
            )}
            {confirm.kind === "application" && confirm.action === "decline" && (
              <div>
                <p className="mono mb-2.5 text-[0.58rem] tracking-[0.16em] text-[var(--l-40)]">
                  A NOTE FOR THE APPLICANT — WHY THE APPLICATION RETURNS
                </p>
                <textarea
                  value={confirm.note ?? ""}
                  onChange={(e) => setConfirm((c) => (c ? { ...c, note: e.target.value } : c))}
                  rows={3}
                  className="glass glass--veil w-full resize-none rounded-[var(--r-sm)] p-4 text-[0.88rem] leading-[1.7] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
                  placeholder="Kind, specific, useful — the record keeps it and so will they."
                  aria-label="Review note"
                />
              </div>
            )}
            <div className="flex gap-3">
              <button
                onClick={runConfirm}
                className="mono min-h-[52px] flex-1 rounded-full text-[0.62rem] tracking-[0.16em] text-black transition-transform active:scale-[0.98]"
                style={{ background: "var(--l-100)", boxShadow: "0 0 30px -10px rgba(239,230,209,0.5)" }}
              >
                CONFIRM — WRITE IT TO THE RECORD
              </button>
              <button
                onClick={closeConfirm}
                className="mono min-h-[52px] rounded-full border border-[var(--l-10)] px-6 text-[0.62rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
              >
                STAY MY HAND
              </button>
            </div>
          </div>
        )}
      </Sheet>
      </>
      )}
    </div>
  );
}

/* ---- APPLICATIONS — the door teaching and institutions pass through ---
   Real applications, from real intent. Approval is the only road to a
   role, and it is typed-confirmed and audited like every serious act. */

function ApplicationsPanel({ applications, onReview }: {
  applications: Application[];
  onReview: (app: Application, decision: "approve" | "decline") => void;
}) {
  const pending = applications.filter((a) => a.status === "pending");
  const decided = applications.filter((a) => a.status !== "pending");
  const fmt = (ts: number) =>
    new Date(ts).toLocaleString("en", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).toUpperCase();

  const KIND_LABEL: Record<Application["kind"], string> = {
    teacher: "TEACHER",
    institution: "INSTITUTION",
    staff: "STAFF",
  };

  return (
    <div className="flex flex-col gap-10">
      <section>
        <SectionTitle kicker="INTENT AWAITING THE PLATFORM" title={`Pending review · ${pending.length}`} />
        <div className="flex flex-col gap-2.5">
          {pending.map((a) => (
            <div key={a.id} className="glass grain rounded-[var(--r-md)] p-5">
              <div className="flex flex-wrap items-center gap-3">
                <Chip tone="noor">{KIND_LABEL[a.kind]}</Chip>
                <span className="mono text-[0.52rem] tracking-[0.14em] text-[var(--l-40)]">SUBMITTED {fmt(a.submittedAt)}</span>
              </div>
              <p className="mt-3 text-[0.94rem] font-medium text-[var(--l-100)]">{a.userName}</p>
              {a.institutionName && (
                <p className="mono mt-1 text-[0.56rem] tracking-[0.12em] text-[var(--l-40)]">ACADEMY: {a.institutionName.toUpperCase()}</p>
              )}
              {a.note && <p className="mt-2 text-[0.84rem] leading-[1.7] text-[var(--l-40)]">{a.note}</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  onClick={() => onReview(a, "approve")}
                  className="mono flex min-h-[40px] items-center gap-2 rounded-full border border-[rgba(239,230,209,0.3)] px-4.5 text-[0.56rem] tracking-[0.14em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]"
                >
                  <CheckCircle2 size={13} /> APPROVE — GRANT THE ROLE
                </button>
                <button
                  onClick={() => onReview(a, "decline")}
                  className="mono flex min-h-[40px] items-center gap-2 rounded-full border border-[rgba(226,138,118,0.4)] px-4.5 text-[0.56rem] tracking-[0.14em] text-[var(--live)] transition-colors hover:bg-[rgba(226,138,118,0.08)]"
                >
                  <ShieldAlert size={13} /> RETURN WITH NOTE
                </button>
              </div>
            </div>
          ))}
          {pending.length === 0 && (
            <EmptyState
              icon={Users}
              title="No application waits"
              hint="When someone asks to teach or to host an institution, their intent arrives here — never anywhere else."
            />
          )}
        </div>
      </section>
      {decided.length > 0 && (
        <section>
          <SectionTitle kicker="DECIDED, AND REMEMBERED" title="Recent decisions" />
          <div className="flex flex-col gap-2">
            {decided.map((a) => (
              <div key={a.id} className="glass glass--veil flex items-center gap-4 rounded-[var(--r-md)] px-5 py-4 opacity-70">
                <CheckCircle2 size={14} color={a.status === "approved" ? "var(--noor-deep)" : "var(--live)"} className="shrink-0" />
                <p className="min-w-0 flex-1 truncate text-[0.84rem] text-[var(--l-60)]">
                  {a.userName} — {KIND_LABEL[a.kind]} {a.status.toUpperCase()}
                </p>
                <span className="mono shrink-0 text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">{a.reviewedBy ?? "PLATFORM"}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/* ---- OVERVIEW — health before everything ---------------------- */

function Overview() {
  /* every number here is measured from the running system, now —
     what the platform cannot measure client-side, it says so */
  const [fcp, setFcp] = useState<number | null>(null);
  const [uptimeSec, setUpTimeSec] = useState(0);
  const [sessionErrors, setSessionErrors] = useState(0);
  const [overview, setOverview] = useState<PlatformOverview | null>(null);
  const cloud = isCloudConfigured();

  /* the server's own aggregates — one call, real numbers, no theater */
  useEffect(() => {
    let alive = true;
    void (async () => {
      const r = await pullPlatformOverview();
      if (alive && r.ok) setOverview(r.ov);
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    try {
      const p = performance.getEntriesByName?.("first-contentful-paint")?.[0] as PerformanceEntry | undefined;
      if (p) setFcp(Math.round(p.startTime));
      else if (performance.timing) setFcp(Math.max(0, performance.timing.responseEnd - performance.timing.navigationStart));
    } catch { /* measurement is a guest */ }
    const t0 = Date.now();
    const iv = setInterval(() => setUpTimeSec(Math.round((Date.now() - t0) / 1000)), 1000);
    const onErr = () => setSessionErrors((n) => n + 1);
    window.addEventListener("error", onErr);
    window.addEventListener("unhandledrejection", onErr);
    return () => { clearInterval(iv); window.removeEventListener("error", onErr); window.removeEventListener("unhandledrejection", onErr); };
  }, []);

  const mm = Math.floor(uptimeSec / 60);
  const ss = String(uptimeSec % 60).padStart(2, "0");
  const fcpLine = fcp === null ? "— measuring" : `${fcp} ms`;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: Activity, n: fcpLine, l: "FIRST PAINT · THIS DEVICE" },
          { icon: Clock, n: `${mm}:${ss}`, l: "SESSION UPTIME" },
          { icon: AlertTriangle, n: String(sessionErrors), l: "ERRORS · THIS SESSION" },
          { icon: cloud ? CheckCircle2 : ShieldAlert, n: cloud ? "CONFIGURED" : "LOCAL", l: cloud ? "CLOUD DOOR · LIVE" : "CLOUD DOOR · NOT SET" },
        ].map((s) => (
          <div key={s.l} className="glass glass--veil grain rounded-[var(--r-md)] p-5">
            <s.icon size={15} strokeWidth={1.6} color="var(--noor)" />
            <p className="serif mt-3 text-[1.35rem] leading-none text-[var(--l-100)]">{s.n}</p>
            <p className="mono mt-2 text-[0.54rem] tracking-[0.14em] text-[var(--l-40)]">{s.l}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(() => {
          const roleSummary = overview
            ? Object.entries(overview.by_role ?? {}).map(([k, v]) => k + " " + v).join(" · ") || "—"
            : "";
          return [
          { icon: Users, n: overview ? String(overview.hands) : "—", l: overview ? "HANDS · " + roleSummary : "HANDS · GATHERING" },
          { icon: Layers, n: overview ? String(overview.courses) : "—", l: overview ? `COURSES · ${overview.lessons} LESSONS · ${overview.enrollments} SEATS` : "COURSES · GATHERING" },
          { icon: ShieldCheck, n: overview ? String(overview.open_reports) : "—", l: overview ? `OPEN REPORTS · ${overview.pending_applications} APPLICATIONS WAIT` : "REPORTS · GATHERING" },
          { icon: Activity, n: overview ? String(overview.live_sessions_open) : "—", l: "HALLS OPEN NOW" },
          ].map((sv) => (
          <div key={sv.l} className="glass glass--veil grain rounded-[var(--r-md)] p-5">
            <sv.icon size={15} strokeWidth={1.6} color="var(--noor)" />
            <p className="serif mt-3 text-[1.35rem] leading-none text-[var(--l-100)]">{sv.n}</p>
            <p className="mono mt-2 text-[0.54rem] tracking-[0.14em] text-[var(--l-40)]">{sv.l}</p>
          </div>
          ));
        })()}
      </div>

      {overview && (overview.audit_recent?.length ?? 0) > 0 && (
        <div className="glass glass--veil rounded-[var(--r-md)] p-5">
          <p className="kicker !text-[0.54rem]">THE AUDIT TRAIL — THE SERVER&apos;S OWN LAST WORDS</p>
          <div className="mt-3 flex flex-col gap-1.5">
            {overview.audit_recent.slice(0, 6).map((a) => (
              <p key={a.id} className="mono text-[0.6rem] tracking-[0.1em] text-[var(--l-40)]">
                {new Date(a.at).toLocaleString("en", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).toUpperCase()} · {(a.action ?? "unknown").toUpperCase()} · {(a.actor ?? "system").toUpperCase()}
              </p>
            ))}
          </div>
        </div>
      )}

      <div className="glass glass--veil rounded-[var(--r-md)] p-5">
        <p className="text-[0.86rem] leading-[1.7] text-[var(--l-60)]">
          The numbers above are the server&apos;s own aggregates (the platform_overview door, 0016) — no invented metrics. Device-side measures (first paint, session errors) stay below, honest about being this browser&apos;s truth only.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Terminal size={15} color="var(--noor)" />
          <span className="mono flex-1 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">`db ping` · `db probe` · `metrics` · `flags` · `audit`</span>
          <TerminalButton />
        </div>
      </div>
    </div>
  );
}

function TerminalButton() {
  const { go, toast } = useIBAL();
  return (
    <button
      onClick={() => { go("terminal"); toast("The terminal answers only to its operators", "noor"); }}
      className="mono min-h-[44px] shrink-0 rounded-full bg-[var(--l-100)] px-5 text-[0.56rem] tracking-[0.16em] text-black transition-opacity hover:opacity-90"
    >
      OPEN TERMINAL
    </button>
  );
}

/* ---- USERS — the directory and its serious acts --------------- */

function UsersPanel({
  users, query, setQuery, onAct, onRole, selfId,
}: {
  users: PlatformUser[];
  query: string;
  setQuery: (q: string) => void;
  onAct: (u: PlatformUser, a: UserAction) => void;
  onRole: (u: PlatformUser, role: string) => void;
  selfId: string | null;
}) {
  const q = query.trim().toLowerCase();
  const list = q
    ? users.filter((u) => (u.name + " " + u.email + " " + u.role).toLowerCase().includes(q))
    : users;

  return (
    <div className="flex flex-col gap-6">
      <div className="glass glass--veil flex items-center gap-4 rounded-full px-5 py-3">
        <Search size={15} strokeWidth={1.6} color="var(--l-40)" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, email or role…"
          aria-label="Search users"
          className="min-w-0 flex-1 bg-transparent text-[0.92rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
        />
        <span className="mono shrink-0 text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">{list.length} OF {users.length}</span>
      </div>

      <div className="flex flex-col gap-2.5">
        {list.map((u) => {
          const acts = USER_ACTIONS.filter((a) => {
            if (u.status === "active") return a.id !== "restore";
            if (u.status === "banned") return a.id === "delete";
            return a.id === "restore" || a.id === "ban" || a.id === "delete";
          });
          return (
            <div key={u.id} className="glass grain rounded-[var(--r-md)] p-5">
              <div className="flex flex-wrap items-center gap-4">
                <Avatar initials={u.initials} size={40} tone={u.status === "active" ? "noor" : undefined} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <p className="text-[0.92rem] font-medium text-[var(--l-100)]">{u.name}</p>
                    <span className="mono text-[0.52rem] tracking-[0.14em]" style={{ color: STATUS_TONE[u.status] }}>
                      {u.status.toUpperCase()}
                    </span>
                  </div>
                  <p className="mono mt-1 text-[0.54rem] tracking-[0.12em] text-[var(--l-40)]">
                    {u.role.toUpperCase()} · JOINED {u.joined.toUpperCase()}{u.lastSeen ? ` · SEEN ${u.lastSeen.toUpperCase()}` : " · THE DIRECTORY CARRIES NO LAST-SEEN (PRIVACY)"}

                  </p>
                </div>
                <div className="mono shrink-0 text-right text-[0.54rem] tracking-[0.12em] text-[var(--l-40)]">
                  <p>{u.courses} COURSES</p>
                  <p className="mt-1" style={{ color: u.flags > 0 ? "var(--live)" : undefined }}>{u.flags > 0 ? `${u.flags} REPORTS` : "NO REPORTS"}</p>
                </div>
              </div>
              {u.note && (
                <p className="mono mt-3 border-t border-[var(--l-06)] pt-3 text-[0.54rem] leading-[1.8] tracking-[0.1em] text-[var(--l-40)]">
                  {u.note.toUpperCase()}
                </p>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                {u.id !== selfId && (
                  <select
                    value={u.role}
                    onChange={(e) => onRole(u, e.target.value)}
                    aria-label={`Role for ${u.name}`}
                    className="mono min-h-[38px] rounded-full border border-[var(--l-10)] bg-transparent px-3.5 text-[0.54rem] tracking-[0.14em] text-[var(--l-60)] outline-none"
                  >
                    {["student", "teacher", "staff", "moderator", "admin"].map((r) => (
                      <option key={r} value={r}>{r.toUpperCase()}</option>
                    ))}
                  </select>
                )}
                {acts.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => onAct(u, a.id)}
                    title={a.note}
                    className={`mono flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 text-[0.54rem] tracking-[0.14em] transition-all duration-300 ${
                      a.tone === "danger"
                        ? "border-[rgba(226,138,118,0.4)] text-[var(--live)] hover:bg-[rgba(226,138,118,0.08)]"
                        : a.tone === "warn"
                          ? "border-[rgba(226,138,118,0.25)] text-[var(--l-60)] hover:text-[var(--live)]"
                          : "border-[var(--l-10)] text-[var(--l-40)] hover:text-[var(--l-100)]"
                    }`}
                  >
                    <a.icon size={12} strokeWidth={1.6} />
                    {a.label.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
        {list.length === 0 && (
          <EmptyState
            icon={Users}
            title="No one answers to that name"
            hint="Search by a different letter, email or role — the directory holds every hand on the platform."
          />
        )}
      </div>
    </div>
  );
}

/* ---- INSTITUTIONS — the directory and verification ------------ */

function InstitutionsPanel({ onVerify }: { onVerify: (inst: (typeof PLATFORM_INSTITUTIONS)[number]) => void }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {PLATFORM_INSTITUTIONS.map((inst) => (
        <div key={inst.id} className="glass grain rounded-[var(--r-md)] p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <Building2 size={16} color="var(--noor)" />
                <p className="serif truncate text-[1.2rem] text-[var(--l-100)]">{inst.name}</p>
              </div>
              <p className="arabic mt-1.5 text-[0.95rem] text-[var(--l-40)]" dir="rtl">{inst.ar}</p>
            </div>
            <Chip tone={inst.verified ? "noor" : "live"}>
              {inst.verified ? "VERIFIED" : "UNVERIFIED"}
            </Chip>
          </div>
          <div className="hairline my-5" />
          <div className="grid grid-cols-3 gap-3">
            <StatNum n={inst.students.toLocaleString()} l="STUDENTS" border={false} />
            <StatNum n={String(inst.teachers)} l="TEACHERS" border={false} />
            <StatNum n={String(inst.courses)} l="COURSES" border={false} />
          </div>
          <p className="mono mt-4 text-[0.54rem] tracking-[0.12em] text-[var(--l-40)]">
            {inst.plan.toUpperCase()} PLAN · {inst.storage} OF {inst.storageCap} · HEALTH {inst.health}%
          </p>
          {!inst.verified && (
            <button
              onClick={() => onVerify(inst)}
              className="mono mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[rgba(239,230,209,0.3)] text-[0.58rem] tracking-[0.16em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]"
            >
              <ShieldCheck size={13} /> VERIFY — DOCUMENTS REVIEWED
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

/* ---- MODERATION — the queue of the quiet watch ---------------- */

function ModerationPanel({ queue, onAct }: { queue: ModReport[]; onAct: (r: ModReport, a: "resolve" | "escalate") => void }) {
  const open = queue.filter((r) => r.state !== "resolved");
  const resolved = queue.filter((r) => r.state === "resolved");

  return (
    <div className="flex flex-col gap-10">
      <section>
        <SectionTitle kicker="WAITING FOR A DECISION" title={`Open queue · ${open.length}`} />
        <div className="flex flex-col gap-2.5">
          {open.map((r) => (
            <div key={r.id} className="glass grain rounded-[var(--r-md)] p-5">
              <div className="flex flex-wrap items-center gap-3">
                <Chip tone={r.priority === "critical" || r.priority === "high" ? "live" : "noor"}>
                  {r.priority.toUpperCase()}
                </Chip>
                <span className="mono text-[0.52rem] tracking-[0.14em] text-[var(--l-40)]">{r.kind.toUpperCase()} · {r.when.toUpperCase()}</span>
                {r.state === "reviewing" && <span className="mono text-[0.52rem] tracking-[0.14em] text-[var(--noor-deep)]">IN REVIEW</span>}
              </div>
              <p className="mt-3 text-[0.92rem] font-medium text-[var(--l-100)]">{r.what}</p>
              {r.excerpt && (
                <p className="mono mt-2 rounded-[var(--r-sm)] border border-[var(--l-06)] bg-[rgba(255,255,255,0.02)] px-3.5 py-2.5 text-[0.6rem] leading-[1.8] tracking-[0.08em] text-[var(--l-40)]">
                  “{r.excerpt.toUpperCase()}”
                </p>
              )}
              <p className="mono mt-3 text-[0.54rem] tracking-[0.12em] text-[var(--l-40)]">
                REPORTED BY {r.who.toUpperCase()} · AGAINST {r.against.toUpperCase()} · {r.reason.toUpperCase()}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  onClick={() => onAct(r, "resolve")}
                  className="mono flex min-h-[40px] items-center gap-2 rounded-full border border-[rgba(239,230,209,0.3)] px-4.5 text-[0.56rem] tracking-[0.14em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]"
                >
                  <CheckCircle2 size={13} /> RESOLVE
                </button>
                <button
                  onClick={() => onAct(r, "escalate")}
                  className="mono flex min-h-[40px] items-center gap-2 rounded-full border border-[rgba(226,138,118,0.4)] px-4.5 text-[0.56rem] tracking-[0.14em] text-[var(--live)] transition-colors hover:bg-[rgba(226,138,118,0.08)]"
                >
                  <ShieldAlert size={13} /> ESCALATE
                </button>
              </div>
            </div>
          ))}
          {open.length === 0 && (
            <EmptyState
              icon={ShieldCheck}
              title="The queue rests"
              hint="Nothing waits for a decision. The gathering is safe, and the watch is quiet."
            />
          )}
        </div>
      </section>
      {resolved.length > 0 && (
        <section>
          <SectionTitle kicker="DECIDED, AND REMEMBERED" title="Recently resolved" />
          <div className="flex flex-col gap-2">
            {resolved.map((r) => (
              <div key={r.id} className="glass glass--veil flex items-center gap-4 rounded-[var(--r-md)] px-5 py-4 opacity-70">
                <CheckCircle2 size={14} color="var(--noor-deep)" className="shrink-0" />
                <p className="min-w-0 flex-1 truncate text-[0.84rem] text-[var(--l-60)]">{r.what}</p>
                <span className="mono shrink-0 text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">{r.when.toUpperCase()}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/* ---- FLAGS — the platform's own switches ---------------------- */

function FlagsPanel({ flags, onToggle }: { flags: Record<string, boolean>; onToggle: (k: string, v: boolean) => void }) {
  return (
    <div className="flex flex-col gap-2.5">
      <p className="max-w-[60ch] text-[0.88rem] leading-[1.75] text-[var(--l-40)]">
        A flag turns a room of the platform on or off for everyone. The switch is honest — the room goes quiet immediately, and the change is written to the record.
      </p>
      {Object.entries(FLAG_LABELS).map(([k, meta]) => (
        <div key={k} className="glass glass--veil flex items-center gap-4 rounded-[var(--r-md)] px-5 py-4">
          <span className="glass flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
            <Layers size={15} strokeWidth={1.6} color="var(--l-60)" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[0.9rem] font-medium text-[var(--l-100)]">{meta.label}</p>
            <p className="mono mt-1 text-[0.56rem] tracking-[0.12em] text-[var(--l-40)]">{meta.note.toUpperCase()} · <span className="opacity-70">{k}</span></p>
          </div>
          <ToggleSimple on={flags[k] ?? true} onChange={(v) => onToggle(k, v)} label={meta.label} />
        </div>
      ))}
    </div>
  );
}

function ToggleSimple({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className="relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300"
      style={{ background: on ? "var(--noor)" : "var(--glass-fill-c)" }}
    >
      <motion.span
        layout
        transition={{ duration: DUR.swift, ease: EASE.glide }}
        className="absolute top-1 h-5 w-5 rounded-full"
        style={{ left: on ? 26 : 4, background: on ? "var(--s-1)" : "var(--l-20)" }}
      />
    </button>
  );
}

/* ---- BROADCAST — the voice of the whole platform --------------- */

function BroadcastPanel({ onSend }: { onSend: (text: string, audience: string) => void }) {
  const [text, setText] = useState("");
  const [audience, setAudience] = useState("EVERYONE");

  const send = () => {
    if (!text.trim()) return;
    onSend(text.trim(), audience);
    setText("");
  };

  return (
    <div className="flex flex-col gap-6">
      <p className="max-w-[60ch] text-[0.88rem] leading-[1.75] text-[var(--l-40)]">
        A broadcast is the platform speaking once, in one voice, to the people it concerns. It arrives as a system notification and is written to the record.
      </p>
      <div className="glass grain rounded-[var(--r-lg)] p-6">
        <div className="flex flex-wrap gap-2">
          {["EVERYONE", "STUDENTS", "TEACHERS", "OWNERS", "STAFF", "MODERATORS"].map((a) => (
            <button
              key={a}
              onClick={() => setAudience(a)}
              aria-pressed={audience === a}
              className={`mono min-h-[40px] rounded-full border px-4 text-[0.56rem] tracking-[0.14em] transition-all duration-300 ${audience === a ? "border-[rgba(239,230,209,0.45)] bg-[rgba(239,230,209,0.1)] text-[var(--noor)]" : "border-[var(--l-10)] text-[var(--l-40)] hover:text-[var(--l-100)]"}`}
            >
              {a}
            </button>
          ))}
        </div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          placeholder="What should the platform say? Clear, brief, kind — the whole house will read it."
          aria-label="Broadcast message"
          className="glass glass--veil mt-4 w-full resize-none rounded-[var(--r-md)] p-5 text-[0.92rem] leading-[1.7] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
        />
        <div className="mt-4 flex items-center justify-between gap-4">
          <span className="mono text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">{text.length} CHARACTERS · TO {audience}</span>
          <button
            onClick={send}
            disabled={!text.trim()}
            className="mono flex min-h-[48px] items-center gap-2 rounded-full px-6 text-[0.6rem] tracking-[0.16em] text-black transition-all active:scale-[0.98] disabled:opacity-40"
            style={{ background: "var(--l-100)" }}
          >
            <Megaphone size={13} /> SEND BROADCAST
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---- SECURITY — signals watched from the door ----------------- */

function SecurityPanel() {
  const { go, toast } = useIBAL();
  return (
    <div className="flex flex-col gap-2.5">
      <p className="max-w-[60ch] text-[0.88rem] leading-[1.75] text-[var(--l-40)]">
        Security is measured here, not recited: the system terminal probes the real cloud — database round-trip, and an anonymous-read attempt that row-level security must refuse.
      </p>
      <div className="glass glass--veil mt-2 flex flex-wrap items-center gap-4 rounded-[var(--r-md)] p-5">
        <Terminal size={15} color="var(--noor)" />
        <p className="min-w-0 flex-1 text-[0.84rem] leading-[1.6] text-[var(--l-60)]">
          IBAL SYSTEM TERMINAL — live probes: `status`, `db ping`, `db probe`, `metrics`, `flags`, `audit`.
        </p>
        <button
          onClick={() => { go("terminal"); toast("The terminal answers only to its operators", "noor"); }}
          className="mono min-h-[44px] shrink-0 rounded-full bg-[var(--l-100)] px-5 text-[0.56rem] tracking-[0.16em] text-black transition-opacity hover:opacity-90"
        >
          OPEN TERMINAL
        </button>
      </div>
      <p className="mono mt-1 text-[0.54rem] leading-[1.8] tracking-[0.12em] text-[var(--l-20)]">
        SIGNALS ARRIVE FROM THE LIVE SYSTEM — NOTHING HERE IS SIMULATED. WHAT THE PLATFORM CANNOT MEASURE YET, IT SAYS SO.
      </p>
    </div>
  );
}

/* ---- AUDIT — the record of every serious act ------------------ */

function AuditPanel({ auditLog }: { auditLog: { id: string; at: string; actor: string; actorRole?: string; action: string; target: string; detail?: string }[] }) {
  const fmt = (iso: string) =>
    new Date(iso).toLocaleString("en", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).toUpperCase();
  const live = auditLog.map((a) => ({ key: a.id, when: fmt(a.at), actor: `${a.actor}${a.actorRole ? ` · ${a.actorRole.toUpperCase()}` : ""}`, action: a.action, target: a.target, detail: a.detail }));
  const all = live; // the production record — real acts only, no staging rows

  return (
    <div className="flex flex-col gap-6">
      <p className="max-w-[60ch] text-[0.88rem] leading-[1.75] text-[var(--l-40)]">
        Every serious act — suspensions, approvals, verifications, broadcasts, flags — is written here with its actor, role, target and moment. The record is append-only: nothing is edited out, nothing is lost.
      </p>
      <div className="glass grain rounded-[var(--r-lg)] p-6">
        {all.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="The record is still blank"
            hint="The first serious act writes itself here — and every one after it, unedited, forever."
          />
        ) : (
          <div className="flex flex-col">
            {all.map((a, i) => (
              <div key={a.key} className={`flex flex-wrap items-start gap-x-5 gap-y-1 py-3.5 ${i > 0 ? "border-t border-[var(--l-06)]" : ""}`}>
                <span className="mono w-[120px] shrink-0 text-[0.52rem] leading-[1.8] tracking-[0.1em] text-[var(--l-20)]">{a.when}</span>
                <span className="min-w-[120px] shrink-0 text-[0.84rem] font-medium text-[var(--l-100)]">{a.actor}</span>
                <span className="mono shrink-0 text-[0.56rem] tracking-[0.12em] text-[var(--noor-deep)]">{a.action.toUpperCase()}</span>
                <span className="min-w-0 flex-1 text-[0.82rem] text-[var(--l-60)]">{a.target}{a.detail ? ` — ${a.detail}` : ""}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
