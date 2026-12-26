"use client";

/* ============================================================
   NOOR'S VOICE — the browser's speech, one shared door.
   The READ ALOUD button (components/noor/Message.tsx) and the
   settings' spoken-answers preference (lib/noor/store) speak
   through this one module — one markdown-stripping law, one
   cancel door, so two voices can never talk over each other.
   ============================================================ */

/** markdown stripped for the browser's voice */
export function speakable(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, " (code block) ")
    .replace(/\|/g, " ")
    .replace(/[#*_>`~]/g, "")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .slice(0, 900);
}

/** True when this engine offers a voice at all. */
export function voiceAvailable(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/** Speak a text; returns true when the voice actually answered. */
export function speak(text: string): boolean {
  if (!voiceAvailable()) return false;
  try {
    const u = new SpeechSynthesisUtterance(speakable(text));
    u.rate = 1.02;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
    return true;
  } catch {
    return false;
  }
}

/** Silence the voice (a new ask, a departure, a stop). */
export function hush(): void {
  try {
    if (voiceAvailable()) window.speechSynthesis.cancel();
  } catch {
    /* the voice never opened */
  }
}
