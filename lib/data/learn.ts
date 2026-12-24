import type { QuizQ } from "@/lib/data-core";

/* ============================================================
   THE HONESTY LAW OF LEARN BANKS (production contract):
   - No lesson transcript exists until a real teacher publishes
     a real lesson with real media.
   - No quiz exists until it belongs to a real lesson.
   - The learn pillar renders its honest empty state.
   ============================================================ */

export const TRANSCRIPT: { t: string; text: string }[] = [];
export const QUIZ: QuizQ[] = [];
