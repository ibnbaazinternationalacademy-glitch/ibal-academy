"use client";

/* ============================================================
   NOOR — the route's threshold.
   The wrapper that reads the platform's real state once and
   hands it to the intelligence engine as the context Noor is
   allowed to speak from. Everything past this line belongs to
   the workspace in components/noor.
   ============================================================ */

import { useMemo } from "react";
import NoorShell from "@/components/noor/NoorShell";
import { NoorProvider } from "@/lib/noor/store";
import { useIBAL } from "@/lib/store";
import { COURSES, LIVE, INSTITUTION, ASSIGNMENTS, STUDENT_TASKS, TEACHER_COURSES } from "@/lib/data-core";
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
  const { user, streak, lessonDone, saved, myPosts, notifItems } = useIBAL();

  /* the real context Noor composes from — ledgers, never inventions */
  const ctx: NoorContext = useMemo(() => {
    const enrolledTitles = COURSES.filter((c) => c.enrolled).map((c) => c.title);
    const grading = ASSIGNMENTS.reduce((n, a) => n + Math.max(0, a.submitted - a.graded), 0);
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
      classes: TEACHER_COURSES.slice(0, 2).map((c) => c.title),
      openTasks: STUDENT_TASKS.filter((t) => !t.done).length,
      gradingCount: grading,
      instStats: {
        students: INSTITUTION.stats[0]?.[0] ?? "—",
        teachers: INSTITUTION.stats[1]?.[0] ?? "—",
        courses: INSTITUTION.stats[2]?.[0] ?? "—",
      },
      completion: INSTITUTION.admin.completion,
      upcomingLive: LIVE.filter((l) => l.status !== "later").slice(0, 2).map((l) => l.title),
      now: Date.now(),
    };
  }, [user, streak, lessonDone, saved, myPosts, notifItems]);

  return (
    <NoorProvider ctx={ctx}>
      <NoorShell />
    </NoorProvider>
  );
}
