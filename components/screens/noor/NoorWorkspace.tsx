"use client";

/* ============================================================
   NOOR — the route's threshold.
   The wrapper that reads the platform's real state once and
   hands it to the intelligence engine as the context Noor is
   allowed to speak from. Everything past this line belongs to
   the workspace in components/noor. Every number here is a
   ledger the account itself holds — nothing is invented.
   ============================================================ */

import { useMemo } from "react";
import NoorShell from "@/components/noor/NoorShell";
import { NoorProvider } from "@/lib/noor/store";
import { useIBAL } from "@/lib/store";
import { COURSES, LIVE, MULK_LESSONS, STUDENT_TASKS } from "@/lib/data-core";
import type { NoorContext } from "@/lib/noor/types";

/* today's minutes — the honest number, from the record of days */
function todayMinutes(): number {
  try {
    const raw = localStorage.getItem("ibal.state.v1");
    if (!raw) return 0;
    const s = JSON.parse(raw) as { activityDays?: Record<string, number> };
    const key = new Date().toISOString().slice(0, 10);
    return s.activityDays?.[key] ?? 0;
  } catch {
    return 0;
  }
}

export default function NoorWorkspace() {
  const { user, streak, lessonDone, saved, myPosts, notifItems, enrolled, quizBest, teacherCourses } = useIBAL();

  /* the real context Noor composes from — ledgers, never inventions */
  const ctx: NoorContext = useMemo(() => {
    const enrolledTitles = COURSES.filter((c) => enrolled[c.id]).map((c) => c.title);
    /* tasks the record can actually decide; the rest stay honestly open */
    const doneFor: Record<string, boolean> = {
      st1: !!quizBest["l12"],
      st3: MULK_LESSONS.some((l) => lessonDone[l.id]),
    };
    const openTasks = STUDENT_TASKS.filter((t) => !doneFor[t.id]).length;
    return {
      role: user?.role ?? "student",
      name: user?.name ?? "friend",
      streak: { current: streak?.current ?? 0, best: streak?.best ?? 0 },
      minutesToday: todayMinutes(),
      goalMinutes: user?.goalMinutes ?? 30,
      enrolled: enrolledTitles,
      lessonsDone: Object.keys(lessonDone ?? {}).length,
      savedCount: Object.keys(saved ?? {}).length,
      postsCount: (myPosts ?? []).length,
      unreadNotifs: (notifItems ?? []).filter((n) => !n.read).length,
      interests: user?.interests ?? [],
      arabicLevel: user?.arabicLevel ?? "reading",
      institution: user?.institution ?? null,
      classes: teacherCourses.slice(0, 2).map((c) => c.title),
      openTasks,
      gradingCount: 0,    /* the desk holds no invented submissions */
      instStats: null,    /* the house's numbers come from real records only */
      completion: null,   /* no completion rate exists until real cohorts make one */
      upcomingLive: LIVE.filter((l) => l.status === "soon").slice(0, 2).map((l) => l.title),
      now: Date.now(),
    };
  }, [user, streak, lessonDone, saved, myPosts, notifItems, enrolled, quizBest, teacherCourses]);

  return (
    <NoorProvider ctx={ctx}>
      <NoorShell />
    </NoorProvider>
  );
}
