"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {Award, BadgeCheck, BookOpen, CalendarCheck, Camera, Flame, GraduationCap, Image as ImageIcon, Mic, Radio, Scroll, Settings, Share2, Sparkles, ScrollText, Users} from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL, type Role } from "@/lib/store";
import { fmtDate } from "@/lib/numerals";
import { can } from "@/lib/roles";
import { ACHIEVEMENTS, COURSES, LIBRARY, MULK_LESSONS, POSTS, QUIZ } from "@/lib/data";
import { NUR_LEVELS, levelFor, nurFrom } from "@/lib/progress";
import { compressImage, pickFiles, putMedia } from "@/lib/media";
import { revokeURL } from "@/lib/vault";
import { Avatar } from "@/components/ui/controls";
import { BackButton, EmptyState, LightBar, Ring, Sheet, StatNum, Tabs } from "@/components/app/kit";
import CameraSheet, { type CameraResult } from "@/components/app/CameraSheet";
import PostCard from "@/components/screens/social/PostCard";
import { ShareCardSheet } from "@/components/lumen/ShareCard";
import { InviteSheet } from "@/components/lumen/Invite";
import type { ShareSpec } from "@/lib/celebrate";

/* ============================================================
   PROFILE — identity held in light: streak, achievements,
   certificates, saved things, your voice in the Circle.
   Every number on this page comes from the record, not from
   a template.
   ============================================================ */

const ROLE_LABELS: Record<Role, string> = {
  student: "STUDENT OF THE SCIENCES",
  teacher: "TEACHER — A CLASSROOM HELD IN LIGHT",
  owner: "INSTITUTION OWNER — BAYT AL-ʿULŪM",
  staff: "INSTITUTION STAFF — THE WORKING DESK",
  moderator: "MODERATOR — TRUST, KEPT QUIETLY",
  admin: "SUPER ADMIN — THE WHOLE CAMPUS, KEPT",
};

const ACH_ICONS: Record<string, React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>> = {
  ac1: Flame,
  ac2: Award,
  ac3: BookOpen,
  ac4: GraduationCap,
  ac5: CalendarCheck,
  ac6: Mic,
};

/* a certificate is not a row in a table — it is earned, and only
   then written here. Shaped for the card and the light-ledger sheet. */
type EarnedCert = { id: string; title: string; issuer: string; note: string; serial?: string };

export default function ProfileScreen() {
  const { user, go, saved, likes, follows, enrolled, myPosts, feedPosts, toast, streak, activityDays, quizBest, lessonDone, updateUser, certificates: cloudCerts , arabicNumerals } = useIBAL();
  const [tab, setTab] = useState("Achievements");
  const [certOpen, setCertOpen] = useState<EarnedCert | null>(null);
  const [cardSpec, setCardSpec] = useState<ShareSpec | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);

  /* ---- the hand's own photograph -------------------------------
     Camera or gallery, compressed in the browser, kept in the
     vault; the record carries the key, the screen carries the
     light. What fails, fails honestly. */
  const [camOpen, setCamOpen] = useState(false);
  const [photoMenu, setPhotoMenu] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  useEffect(() => {
    let url: string | null = null;
    let alive = true;
    const load = async () => {
      const key = user?.avatarKey;
      if (!key) { setAvatarUrl(null); return; }
      const { vaultURL } = await import("@/lib/vault");
      const u = await vaultURL(key);
      if (!alive) { if (u) revokeURL(u); return; }
      url = u;
      setAvatarUrl(u);
    };
    void load();
    return () => { alive = false; if (url) revokeURL(url); };
  }, [user?.avatarKey]);

  const acceptPhoto = async (r: CameraResult) => {
    setCamOpen(false);
    setPhotoBusy(true);
    try {
      const put = await putMedia(r.blob, { name: "avatar.jpg", mime: "image/jpeg", w: r.w, h: r.h });
      if (!put) {
        toast("The photograph could not be kept — the vault stayed closed", "ok");
        return;
      }
      updateUser({ avatarKey: put.key });
      toast("Your photograph is kept — the light of the house, worn by you", "noor");
    } finally {
      setPhotoBusy(false);
    }
  };

  const chooseFromGallery = async () => {
    const picked = await pickFiles({ accept: "image/*" });
    const file = picked[0]?.file;
    if (!file) return;
    setPhotoBusy(true);
    try {
      const c = await compressImage(file, 1024, 0.86);
      const put = await putMedia(c.blob, { name: "avatar.jpg", mime: "image/jpeg", w: c.w, h: c.h });
      if (!put) {
        toast("The photograph could not be kept — the vault stayed closed", "ok");
        return;
      }
      updateUser({ avatarKey: put.key });
      toast("Your photograph is kept", "noor");
    } finally {
      setPhotoBusy(false);
    }
  };

  /* a small sheet of honest ways to arrive at a photo */
  const photoSheet = (
    <Sheet open={photoMenu} onClose={() => setPhotoMenu(false)} title="Your photograph">
      <div className="flex flex-col gap-2.5 pb-2">
        <button
          onClick={() => { setPhotoMenu(false); setCamOpen(true); }}
          className="flex min-h-[56px] items-center gap-4 rounded-[var(--r-md)] px-4.5 py-3.5 text-left transition-colors hover:bg-[rgba(255,255,255,0.045)]"
          style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
        >
          <span className="glass glass--veil flex h-10 w-10 items-center justify-center rounded-full"><Camera size={15} strokeWidth={1.6} color="var(--noor)" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-[0.9rem] font-medium text-[var(--l-100)]">Take a photograph</span>
            <span className="mono mt-1 block text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">THE LENS OPENS — FRONT OR BACK</span>
          </span>
        </button>
        <button
          onClick={() => { setPhotoMenu(false); void chooseFromGallery(); }}
          className="flex min-h-[56px] items-center gap-4 rounded-[var(--r-md)] px-4.5 py-3.5 text-left transition-colors hover:bg-[rgba(255,255,255,0.045)]"
          style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
        >
          <span className="glass glass--veil flex h-10 w-10 items-center justify-center rounded-full"><ImageIcon size={15} strokeWidth={1.6} color="var(--l-60)" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-[0.9rem] font-medium text-[var(--l-100)]">Choose from the gallery</span>
            <span className="mono mt-1 block text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">COMPRESSED HERE, NEVER ELSEWHERE</span>
          </span>
        </button>
        {user?.avatarKey && (
          <button
            onClick={() => { setPhotoMenu(false); updateUser({ avatarKey: null }); toast("The photograph was lifted — initials return", "ok"); }}
            className="mono min-h-[44px] rounded-full px-4 text-[0.56rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--live)]"
          >
            REMOVE PHOTOGRAPH
          </button>
        )}
      </div>
    </Sheet>
  );

  /* everything here is counted, not invented */
  const allPosts = [...myPosts, ...feedPosts, ...POSTS];
  const savedPostIds = Object.keys(saved).filter((id) => allPosts.some((p) => p.id === id));
  const savedLibIds = Object.keys(saved).filter((id) => LIBRARY.some((l) => l.id === id));
  const savedSurahIds = Object.keys(saved).filter((id) => id.startsWith("surah-"));
  const savedCount = savedPostIds.length + savedLibIds.length + savedSurahIds.length;
  const courseCount = Object.keys(enrolled).filter((k) => enrolled[k]).length;
  const lessonsDone = Object.values(lessonDone).filter(Boolean).length;
  const friendsCount = Object.keys(follows).length;

  /* ---- certificates: written only by the record. The platform's
     one full curriculum is al-Mulk; its bar is the quiz — every
     lesson answered whole (the pass mark is the quiz's own length:
     a 4-question quiz is passed at 4 of 4). Nothing else is claimed. ---- */
  const mulkCourse = COURSES.find((c) => c.id === "mulk");
  const passMark = QUIZ.length; // quizBest keeps raw best scores — passing means a whole answer
  const mulkPassed = MULK_LESSONS.length > 0 && MULK_LESSONS.every((l) => (quizBest[l.id] ?? 0) >= passMark);
  const certificates: EarnedCert[] = [
    ...(mulkPassed && mulkCourse
      ? [{ id: "mulk", title: mulkCourse.title, issuer: "IBAL", note: "every lesson's quiz answered whole" }]
      : []),
    ...cloudCerts.map((c) => ({ id: c.serial, title: c.title, issuer: "IBAL", note: `serial ${c.serial}`, serial: c.serial })),
  ];

  /* achievements are earned from the record or not yet reached —
     nothing here is granted by seed, and halaqah attendance is
     not tracked on this device, so its lamp stays honestly dim */
  const earnedMap: Record<string, boolean> = {
    ac1: streak.current >= 12,
    ac2: certificates.length > 0,
    ac3: (quizBest["l1"] ?? 0) >= passMark || (quizBest["l2"] ?? 0) >= passMark,
    ac4: lessonsDone >= 30,
    ac5: false, // counted with the server — attendance is not kept locally
    ac6: myPosts.length >= 1,
  };
  const earnedCount = ACHIEVEMENTS.filter((a) => earnedMap[a.id]).length;
  const noteFor = (a: (typeof ACHIEVEMENTS)[number]) => (a.id === "ac5" ? "counted with the server" : a.note);

  /* today's minutes are the record of today, nothing more */
  const dayKeyOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const minutesToday = activityDays[dayKeyOf(new Date())] ?? 0;
  const todayPct = Math.min(100, Math.round((minutesToday / (user?.goalMinutes ?? 30)) * 100));
    const mySavedPosts = allPosts.filter((p) => savedPostIds.includes(p.id));

  /* the journey of light — one honest arithmetic over the record */
  const nur = nurFrom({
    lessonsDone,
    courses: courseCount,
    streakDays: streak.current,
    certificates: certificates.length,
    achievements: earnedCount,
    saved: savedCount,
    posts: myPosts.length,
    following: friendsCount,
  });
  const prog = levelFor(nur);

  /* ---- the record of days — real per-day minutes, the only source ---- */
  const heatColor = (level: number, max: number) =>
    level === 0 ? "var(--l-06)"
      : `color-mix(in srgb, var(--noor) ${Math.round((level / max) * 82 + 12)}%, var(--s-2))`;

  const heatmapWeeks = (() => {
    const weeks: { label: string; level: number; color: string }[][] = [];
    const today = new Date();
    const start = new Date(today.getTime() - (18 * 7 - 1) * 86400000);
    /* align the grid so every column is a full week (Mon..Sun) */
    while (start.getDay() !== 1) start.setDate(start.getDate() - 1);
    const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    for (let w = 0; w < 18; w++) {
      const week: { label: string; level: number; color: string }[] = [];
      for (let d = 0; d < 7; d++) {
        const cur = new Date(start.getTime() + (w * 7 + d) * 86400000);
        const future = cur.getTime() > today.getTime();
        const min = future ? 0 : activityDays[key(cur)] ?? 0;
        const level = future ? -1 : min === 0 ? 0 : min < 15 ? 1 : min < 30 ? 2 : min < 45 ? 3 : 4;
        week.push({
          label: future ? "" : `${fmtDate(cur, arabicNumerals)} — ${min} min`,
          level: Math.max(0, level),
          color: future ? "transparent" : heatColor(Math.max(0, level), 4),
        });
      }
      weeks.push(week);
    }
    return weeks;
  })();
  const weekMinutes = (() => {
    /* the trailing week, summed from the record's own day keys */
    const now = new Date();
    let sum = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date(now.getTime() - i * 86400000);
      sum += activityDays[dayKeyOf(d)] ?? 0;
    }
    return sum;
  })();
  const activeDaysCount = Object.keys(activityDays).length;

  /* the circle's light — your row only: minutes you actually kept.
     Other hands arrive when the cohort grows on the server. */
  const board = [
    { id: "me", minutes: weekMinutes, me: true, initials: user?.initials ?? "IB", name: user?.name ?? "You" },
  ];

  /* the teacher's desk — a real teacher's surface, not a reskinned student.
     The capability decides, not a role string. */
  const isTeacher = can(user?.role, "teach");

  return (
    <div className="flex flex-col gap-9 pt-1">
      <div className="flex items-center justify-between">
        <BackButton />
        <button
          onClick={() => go("profile/settings")}
          className="glass glass--veil flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)]"
          aria-label="Settings"
        >
          <Settings size={15} color="var(--l-60)" />
        </button>
      </div>

      {/* on a desk: the self holds the left, the work holds the right */}
      <div className="lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start lg:gap-12 lg:row-start-1">
      <div className="flex min-w-0 flex-col gap-9 lg:sticky lg:top-6 lg:self-start">

      {/* identity */}
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.rise, ease: EASE.rise }} className="glass glass--prism grain relative overflow-hidden rounded-[var(--r-xl)] p-7 text-center md:p-9">
        <div aria-hidden className="absolute inset-x-0 top-0 h-44" style={{ background: "radial-gradient(70% 100% at 50% 0%, rgba(239,230,209,0.10), transparent 75%)" }} />
        <div className="relative flex flex-col items-center">
          <div className="relative">
            <Avatar initials={user?.initials ?? "—"} size={88} tone="noor" src={avatarUrl} />
            <button
              onClick={() => setPhotoMenu(true)}
              className="glass glass--veil absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full transition-all duration-300 hover:scale-105 active:scale-95"
              aria-label={avatarUrl ? "Change your photograph" : "Add your photograph"}
              title={avatarUrl ? "Change your photograph" : "Add your photograph"}
            >
              <Camera size={14} strokeWidth={1.7} color="var(--noor)" />
            </button>
          </div>
          <h1 className="serif mt-5 text-[1.9rem] text-[var(--l-100)]">{user?.name}</h1>
          <p className="ar mt-1 text-[1.1rem] text-[var(--l-40)]">{user?.ar}</p>
          <p className="mono mt-3 flex items-center gap-2 text-[0.6rem] tracking-[0.2em] text-[var(--l-40)]">
            {ROLE_LABELS[user?.role ?? "student"]}
            {user?.role === "student" && <BadgeCheck size={12} color="var(--noor)" />}
          </p>

          <div className="mt-7 flex items-center justify-center">
            {/* counted, never invented — a number that is still zero
                does not deserve headline status */}
            <StatNum n={String(streak.current)} l={streak.current === 1 ? "DAY — IT STARTS NOW" : "DAY STREAK"} border={false} />
            {lessonsDone > 0 && <StatNum n={String(lessonsDone)} l={lessonsDone === 1 ? "LESSON" : "LESSONS"} />}
            {courseCount > 0 && <StatNum n={String(courseCount)} l={courseCount === 1 ? "COURSE" : "COURSES"} />}
            {friendsCount > 0 && (
              <StatNum n={friendsCount >= 1000 ? `${(friendsCount / 1000).toFixed(1)}K` : String(friendsCount)} l="FOLLOWING" />
            )}
          </div>

          <div className="mt-8 flex w-full flex-wrap items-center justify-center gap-8 rounded-[var(--r-md)] px-6 py-5" style={{ background: "rgba(255,255,255,0.03)", boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
            <div className="flex items-center gap-4">
              <Ring value={todayPct} size={64} label="Daily goal">
                <span className="mono text-[0.5rem] tracking-[0.14em] text-[var(--noor-deep)]">TODAY</span>
              </Ring>
              <div className="text-left">
                <p className="mono text-[0.58rem] tracking-[0.16em] text-[var(--l-40)]">DAILY GOAL</p>
                <p className="serif italic mt-1 text-[1.3rem] text-[var(--noor-deep)]">{minutesToday} / {user?.goalMinutes ?? 30} MIN</p>
              </div>
            </div>
            <div className="hidden h-12 md:block"><div className="h-full w-px bg-[var(--l-10)]" /></div>
            <div className="text-left">
              <p className="mono text-[0.58rem] tracking-[0.16em] text-[var(--l-40)]">LESSONS KEPT · THE RECORD</p>
              <p className="serif italic mt-1 text-[1.3rem] text-[var(--noor-deep)]">{lessonsDone}{MULK_LESSONS.length > 0 ? ` / ${MULK_LESSONS.length}` : ""}</p>
            </div>
          </div>

          {/* the journey of light — five lamps, one honest arithmetic */}
          <div className="mt-4 w-full rounded-[var(--r-md)] px-6 py-5 text-left" style={{ background: "rgba(255,255,255,0.03)", boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <p className="mono text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">THE JOURNEY OF LIGHT</p>
                <p className="serif italic mt-1 text-[1.3rem] text-[var(--noor-deep)]">
                  {prog.level.name} <span className="ar not-italic text-[1.1rem] text-[var(--l-40)]">· {prog.level.ar}</span>
                </p>
              </div>
              <p className="mono text-[0.54rem] tracking-[0.16em] text-[var(--l-40)]"><span className="text-[var(--noor-deep)]">{nur}</span> NŪR · {prog.level.note.toUpperCase()}</p>
            </div>
            <div className="mt-4 flex items-end gap-2" aria-hidden>
              {NUR_LEVELS.map((lv, i) => (
                <div key={lv.at} className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span
                    className="h-1 rounded-full transition-colors duration-500"
                    style={{ background: i <= prog.index ? "var(--noor)" : "var(--l-08)", boxShadow: i <= prog.index ? "0 0 8px rgba(239,230,209,0.5)" : "none" }}
                  />
                  <span className="ar truncate text-center text-[0.72rem]" style={{ color: i <= prog.index ? "var(--noor-deep)" : "var(--l-20)" }}>{lv.ar}</span>
                </div>
              ))}
            </div>
            <p className="mono mt-3 text-[0.5rem] tracking-[0.14em] text-[var(--l-20)]">
              {prog.next
                ? `${prog.pct}% TOWARD ${prog.next.name.toUpperCase()} · ${prog.toNext} NŪR TO GO`
                : "THE FIVE LAMPS BURN — KEEP THE LIGHT BURNING"}
            </p>
          </div>

          {/* the growth loop begins here — one lamp lights another */}
          <button
            onClick={() => setInviteOpen(true)}
            className="glass glass--veil mt-5 flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-full text-[0.84rem] text-[var(--l-100)] transition-all hover:bg-[rgba(255,255,255,0.08)] active:scale-[0.99]"
          >
            <Sparkles size={13} color="var(--noor)" /> Invite someone to walk beside you
          </button>
        </div>
      </motion.section>
      </div>

      <div className="flex min-w-0 flex-col gap-8 lg:col-start-2 lg:row-start-1">

      {/* ---- the teacher's desk — its own ecosystem, not a reskin.
          Student counts and attendance belong to the rooms' own
          records, never to a page that cannot see the room. ---- */}
      {isTeacher && (
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.rise, ease: EASE.rise }} className="glass glass--prism grain rounded-[var(--r-xl)] p-6.5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="kicker !text-[0.6rem]">THE TEACHING DESK</span>
              <h2 className="serif mt-2 text-[1.5rem] text-[var(--l-100)]">Your classroom, held in light</h2>
            </div>
          </div>
          <div className="mt-5 flex flex-col gap-2.5">
            <div className="flex items-center gap-4 rounded-[var(--r-md)] px-4.5 py-3.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
              <Radio size={14} color="var(--live)" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.88rem] text-[var(--l-100)]">Morphology halaqah — Forms V &amp; VI</span>
                <span className="mono mt-0.5 block text-[0.52rem] tracking-[0.12em] text-[var(--l-20)]">TONIGHT · 20:00 · THE HALL OF LETTERS</span>
              </span>
              <button onClick={() => go("live/waiting")} className="mono min-h-[44px] shrink-0 rounded-full border border-[rgba(239,230,209,0.3)] px-4 text-[0.56rem] tracking-[0.14em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]">
                OPEN ROOM
              </button>
            </div>
            <div className="flex items-center gap-4 rounded-[var(--r-md)] px-4.5 py-3.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
              <Users size={14} color="var(--noor)" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.88rem] text-[var(--l-100)]">Bring your cohort&apos;s colleagues into IBAL</span>
                <span className="mono mt-0.5 block text-[0.52rem] tracking-[0.12em] text-[var(--l-20)]">TEACHERS AND INSTITUTIONS ANSWER WITHIN A DAY</span>
              </span>
              <button onClick={() => setInviteOpen(true)} className="mono min-h-[44px] shrink-0 rounded-full border border-[rgba(239,230,209,0.3)] px-4 text-[0.56rem] tracking-[0.14em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]">
                INVITE
              </button>
            </div>
          </div>
        </motion.section>
      )}

      {/* ---- the record of days — the heatmap is earned, never invented ---- */}
      <motion.section
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.rise, ease: EASE.rise }}
        className="glass grain rounded-[var(--r-xl)] p-6.5"
        aria-label="The record of days"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <span className="kicker !text-[0.6rem]">THE RECORD OF DAYS</span>
            <h2 className="serif mt-2 text-[1.4rem] text-[var(--l-100)]">Eighteen weeks, kept in light</h2>
          </div>
          <p className="mono text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">
            {weekMinutes} MIN · LAST 7 DAYS · {activeDaysCount} DAYS STUDIED
          </p>
        </div>
        <div className="mt-5 overflow-x-auto pb-1">
          <div className="flex gap-[3px]" role="img" aria-label={`Study activity for the last eighteen weeks, ${activeDaysCount} active days`}>
            {heatmapWeeks.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-[3px]">
                {week.map((d, di) => (
                  <span
                    key={di}
                    title={d.label}
                    className="h-[11px] w-[11px] rounded-[3px] transition-colors duration-300"
                    style={{ background: d.color, boxShadow: d.level >= 3 ? "0 0 6px var(--noor-glow)" : "none" }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between">
          <p className="mono text-[0.5rem] tracking-[0.14em] text-[var(--l-20)]">18 WEEKS AGO</p>
          <div className="flex items-center gap-1.5" aria-hidden>
            <span className="mono text-[0.5rem] tracking-[0.14em] text-[var(--l-20)]">LESS</span>
            {[0, 1, 2, 3, 4].map((lv) => (
              <span key={lv} className="h-[10px] w-[10px] rounded-[3px]" style={{ background: heatColor(lv, 4) }} />
            ))}
            <span className="mono text-[0.5rem] tracking-[0.14em] text-[var(--l-20)]">MORE</span>
          </div>
          <p className="mono text-[0.5rem] tracking-[0.14em] text-[var(--l-20)]">TODAY</p>
        </div>
      </motion.section>

      {/* ---- the circle's light — your row, earned from the record.
          Other hands arrive when the cohort grows on the server. ---- */}
      <motion.section
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.rise, ease: EASE.rise }}
        className="glass grain rounded-[var(--r-xl)] p-6.5"
        aria-label="The circle's light — your row of the board"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <span className="kicker !text-[0.6rem]">THE CIRCLE&apos;S LIGHT</span>
            <h2 className="serif mt-2 text-[1.4rem] text-[var(--l-100)]">Your week, in minutes</h2>
          </div>
          <p className="mono text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">MINUTES · LAST 7 DAYS</p>
        </div>
        <ol className="mt-4 flex flex-col gap-1">
          {board.map((row) => (
            <li
              key={row.id}
              className="flex items-center gap-3.5 rounded-[var(--r-sm)] px-3.5 py-2.5 glow-warm"
              style={{ background: "rgba(239,230,209,0.07)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.22)" }}
            >
              <Avatar initials={row.initials} size={30} tone="noor" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.86rem] font-medium text-[var(--l-100)]">
                  {row.name}{row.me ? " — you" : ""}
                </span>
              </span>
              <span className="mono shrink-0 text-[0.72rem] text-[var(--l-60)]">{row.minutes} MIN</span>
            </li>
          ))}
        </ol>
        <p className="mono mt-3 text-[0.5rem] tracking-[0.14em] text-[var(--l-20)]">
          THE BOARD FILLS WITH REAL HANDS AS THE COHORT GROWS — YOUR ROW IS THE RECORD YOU MADE
        </p>
      </motion.section>

      <Tabs id="profile" items={["Achievements", "Certificates", "Saved", "Posts"]} value={tab} onChange={setTab} />

      {tab === "Achievements" && (
        <div className="grid grid-cols-3 gap-3.5 sm:grid-cols-6">
          {ACHIEVEMENTS.map((a, i) => {
            const Icon = ACH_ICONS[a.id] ?? Sparkles;
            const earned = !!earnedMap[a.id];
            const note = noteFor(a);
            return (
              <motion.div
                key={a.id}
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05, duration: DUR.glide, ease: EASE.rise }}
                className={`glass grain group relative flex flex-col items-center rounded-[var(--r-md)] p-4 text-center ${earned ? "" : "opacity-50"}`}
              >
                {earned && (
                  <button
                    onClick={() => setCardSpec({ id: `ach-${a.id}`, eyebrow: "AN ACHIEVEMENT KEPT", title: a.label, sub: note.charAt(0).toUpperCase() + note.slice(1) + " — counted by the record, not the mood.", statLabel: "IBAL · KEPT IN LIGHT" })}
                    aria-label={`Make a share card for ${a.label}`}
                    className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full text-[var(--l-20)] opacity-0 transition-all hover:bg-[rgba(255,255,255,0.07)] hover:text-[var(--noor)] focus-visible:opacity-100! group-hover:opacity-100! max-lg:opacity-100!"
                  >
                    <Share2 size={11} />
                  </button>
                )}
                <span className={`flex h-11 w-11 items-center justify-center rounded-full ${earned ? "glow-warm" : ""}`} style={{ background: "rgba(239,230,209,0.08)" }}>
                  <Icon size={16} color={earned ? "var(--noor)" : "var(--l-20)"} />
                </span>
                <p className={`mt-3 text-[0.76rem] font-medium leading-tight ${earned ? "text-[var(--l-100)]" : "text-[var(--l-20)]"}`}>{a.label}</p>
                <p className="mono mt-1.5 text-[0.5rem] tracking-[0.1em] text-[var(--l-20)]">{note.toUpperCase()}</p>
              </motion.div>
            );
          })}
        </div>
      )}

      {tab === "Certificates" && (
        <div className="flex flex-col gap-3.5">
          {certificates.length === 0 ? (
            <EmptyState
              icon={Award}
              title="No certificates kept yet"
              hint="Certificates are earned, not given — finish a course and it is written here."
            />
          ) : (
            certificates.map((c) => (
              <div key={c.id} className="glass grain flex flex-wrap items-center gap-6 rounded-[var(--r-lg)] p-6">
                <span className="serif flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-[1.3rem] italic glow-warm" style={{ background: "rgba(239,230,209,0.08)", color: "var(--noor)" }}>
                  {c.issuer[0]}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="serif text-[1.2rem] text-[var(--l-100)]">{c.title}</p>
                  <p className="mono mt-1.5 text-[0.58rem] tracking-[0.14em] text-[var(--l-40)]">{c.issuer.toUpperCase()} · {c.note.toUpperCase()}</p>
                </div>
                <button
                  onClick={() => setCertOpen(c)}
                  className="mono min-h-[44px] shrink-0 rounded-full border border-[rgba(239,230,209,0.3)] px-5 text-[0.58rem] tracking-[0.16em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]"
                >
                  VIEW
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "Saved" && (
        <div className="flex flex-col gap-3.5">
          {savedCount === 0 ? (
            <EmptyState
              icon={ScrollText}
              title="Nothing kept yet"
              hint="Tap save on a post, a book or a sūrah — everything you keep gathers here, quietly."
              action="Wander the Circle"
              onAction={() => go("social")}
            />
          ) : (
            <>
              {savedLibIds.map((id) => {
                const l = LIBRARY.find((x) => x.id === id)!;
                return (
                  <button key={id} onClick={() => go(`library/reader/${l.id}`)} className="glass glass--veil flex min-h-[64px] items-center gap-4 rounded-[var(--r-md)] px-5 py-4 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)]">
                    <Scroll size={15} color="var(--noor)" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.9rem] font-medium text-[var(--l-100)]">{l.title}</span>
                      <span className="mono mt-1 block text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">{l.kind.toUpperCase()} · {l.author.toUpperCase()}</span>
                    </span>
                    <span className="text-[var(--l-20)]">→</span>
                  </button>
                );
              })}
              {mySavedPosts.map((p) => (
                <div key={p.id} className="glass glass--veil rounded-[var(--r-md)] p-5">
                  <p className="mono text-[0.56rem] tracking-[0.16em] text-[var(--noor-deep)]">#{p.tag?.toUpperCase()} · FROM THE CIRCLE</p>
                  <p className="mt-3 line-clamp-3 text-[0.88rem] leading-[1.7] text-[var(--l-60)]">{p.body}</p>
                </div>
              ))}
              {savedSurahIds.length > 0 && (
                <p className="mono text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">
                  {savedSurahIds.length} SŪRAH BOOKMARK{savedSurahIds.length > 1 ? "S" : ""} IN THE QURʾĀN
                </p>
              )}
              <LightBar value={Math.min(100, savedCount * 12)} />
              <p className="mono text-center text-[0.56rem] tracking-[0.18em] text-[var(--l-20)]">
                {savedCount} ITEM{savedCount === 1 ? "" : "S"} KEPT ACROSS THE CIRCLE, THE LIBRARY AND THE QURʾĀN
              </p>
            </>
          )}
        </div>
      )}

      {tab === "Posts" && (
        <div className="flex flex-col gap-5">
          {myPosts.length > 0 ? (
            myPosts.map((p) => <PostCard key={p.id} post={p} />)
          ) : (
            <EmptyState
              icon={Mic}
              title="Your voice has not spoken here yet"
              hint="Everything you post in the Circle gathers on this shelf — your words, kept with your name."
              action="Write in the Circle"
              onAction={() => go("social")}
            />
          )}
          {likes && Object.keys(likes).length > 0 && myPosts.length === 0 && (
            <p className="mono text-center text-[0.56rem] tracking-[0.16em] text-[var(--l-20)]">
              {Object.keys(likes).length} POST{Object.keys(likes).length > 1 ? "S" : ""} LIKED · LIKES STAY WITH THE POSTS THEMSELVES
            </p>
          )}
        </div>
      )}

      {/* the two quiet doors — one card, one invitation */}
      <ShareCardSheet open={!!cardSpec} onClose={() => setCardSpec(null)} spec={cardSpec} />
      <InviteSheet open={inviteOpen} onClose={() => setInviteOpen(false)} />
      {photoSheet}
      <CameraSheet open={camOpen} onClose={() => setCamOpen(false)} onCapture={(r) => void acceptPhoto(r)} label="Your photograph" />
      {photoBusy && (
        <div className="fixed inset-x-0 bottom-6 z-[60] flex justify-center" role="status">
          <span className="glass glass--prism mono rounded-full px-5 py-3 text-[0.56rem] tracking-[0.16em] text-[var(--l-80)]">
            KEEPING THE PHOTOGRAPH…
          </span>
        </div>
      )}

      {/* certificate — a document held in light, not a dead link */}
      </div>
      </div>

      <Sheet open={certOpen !== null} onClose={() => setCertOpen(null)} title={certOpen ? certOpen.title : "Certificate"}>
        {certOpen && (
          <div className="flex flex-col gap-5">
            <div
              className="grain relative overflow-hidden rounded-[var(--r-lg)] px-7 py-10 text-center"
              style={{
                background: "linear-gradient(180deg, var(--s-2), var(--s-void))",
                boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.4), inset 0 0 0 9px rgba(2,2,3,0.92), inset 0 0 0 10px rgba(239,230,209,0.22), 0 30px 90px -30px rgba(0,0,0,0.9)",
              }}
            >
              {/* corner light — quiet, architectural */}
              <div aria-hidden className="absolute inset-0" style={{ background: "radial-gradient(52% 40% at 50% 0%, rgba(239,230,209,0.10), transparent 70%)" }} />
              <div className="relative">
                <p className="mono text-[0.56rem] tracking-[0.3em] text-[var(--noor-deep)]">IBAL · CERTIFICATE OF COMPLETION</p>
                <p className="mono mt-6 text-[0.54rem] tracking-[0.24em] text-[var(--l-40)]">THIS CERTIFIES THAT</p>
                <p className="serif mt-3.5 text-[1.9rem] leading-tight text-[var(--l-100)]">{user?.name}</p>
                <p className="ar mt-1.5 text-[1.15rem] text-[var(--l-40)]">{user?.ar}</p>
                <div className="mx-auto my-6 flex items-center gap-4" aria-hidden>
                  <span className="hairline w-16" />
                  <NoorSealDot />
                  <span className="hairline w-16" />
                </div>
                <p className="text-[0.92rem] leading-[1.85] text-[var(--l-60)]">
                  has completed <span className="font-medium text-[var(--l-100)]">{certOpen.title}</span> with {certOpen.issuer}, {certOpen.note.toLowerCase()}.
                </p>
                <div className="mono mt-7 flex flex-wrap items-center justify-center gap-x-7 gap-y-2.5 text-[0.54rem] tracking-[0.18em] text-[var(--l-40)]">
                  <span>{certOpen.issuer.toUpperCase()}</span>
                  <span style={{ color: "var(--noor-deep)" }}>SERIAL · {certOpen.serial ?? certId(certOpen.id, user?.name ?? "")}</span>
                </div>
                <span className="mx-auto mt-7 flex h-16 w-16 items-center justify-center rounded-full glow-warm" style={{ background: "rgba(239,230,209,0.08)" }} aria-hidden>
                  <Award size={24} color="var(--noor)" />
                </span>
                <p className="mono mt-3.5 text-[0.5rem] tracking-[0.2em] text-[var(--l-20)]">{certOpen.serial ? "VERIFIED AT THE DESK · /#/VERIFY · THE PLATFORM'S OWN LEDGER" : "KEPT ON THIS DEVICE · A SERIAL IS MINTED WHEN THE COURSE IS THE PLATFORM'S OWN"}</p>
              </div>
            </div>
            {certOpen.serial ? (
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(`${window.location.origin}/#/verify/${certOpen.serial}`);
                    setCertOpen(null);
                    toast("Verification link copied — anyone may check the serial at the desk", "ok");
                  } catch {
                    toast("Copying is held back by the browser", "live");
                  }
                }}
                className="mono flex min-h-[52px] w-full items-center justify-center gap-3 rounded-full border border-[rgba(239,230,209,0.3)] text-[0.62rem] tracking-[0.16em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]"
              >
                <Share2 size={13} /> COPY THE VERIFICATION LINK — ANYONE MAY CHECK
              </button>
            ) : (
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(`${window.location.origin}/#/profile`);
                    setCertOpen(null);
                    toast("Profile link copied — your credentials travel with it", "ok");
                  } catch {
                    toast("Copying is held back by the browser", "live");
                  }
                }}
                className="mono flex min-h-[52px] w-full items-center justify-center gap-3 rounded-full border border-[rgba(239,230,209,0.3)] text-[0.62rem] tracking-[0.16em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]"
              >
                <Share2 size={13} /> COPY YOUR PROFILE LINK — CREDENTIALS TRAVEL WITH IT
              </button>
            )}
          </div>
        )}
      </Sheet>
    </div>
  );
}

/* the certificate's identity — deterministic, legible, honest */
function certId(id: string, name: string): string {
  let h = 0;
  const seed = id + "|" + name;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const block = (n: number) => String(h % Math.pow(36, n)).padStart(n, "0").replace(/[^0-9A-Z]/gi, "X").toUpperCase().slice(0, n);
  return `IBAL-26-${block(4)}-${block(4)}`;
}

/* the seal — one breathing dot of light between two rules */
function NoorSealDot() {
  return (
    <span
      className="anim-breathe inline-block h-2.5 w-2.5 rounded-full"
      style={{
        background: "radial-gradient(circle at 35% 30%, #ffffff, var(--noor) 55%, rgba(217,198,155,0.6) 100%)",
        boxShadow: "0 0 14px rgba(239,230,209,0.7)",
      }}
      aria-hidden
    />
  );
}
