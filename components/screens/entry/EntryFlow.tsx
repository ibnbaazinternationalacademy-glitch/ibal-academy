"use client";

import EntryFlowV2, { type EntryResult } from "@/components/labs/entry-flow";
import { useIBAL, type User } from "@/lib/store";

/* ============================================================
   ENTRY — production mount of the First Light.
   The journey itself was prototyped and reviewed in the
   Onboarding Laboratory (/design); this wrapper is the only
   thing production adds: the moment the hand chooses Enter,
   the choices become the user, the preferences become the
   app, and the shelf is placed — or deliberately left clean.
   ============================================================ */

export default function EntryFlow() {
  const {
    completeOnboarding, setReduceMotion, setAmbientOn,
    setTextLarge, setNotifs, toast,
  } = useIBAL();

  const apply = (r: EntryResult) => {
    const finalName = r.name.trim() || "Idris Karim";
    const u: User = {
      name: finalName,
      initials: finalName.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase(),
      ar: r.guest ? "إدريس كريم" : "",
      role: r.role,
      interests: r.interests,
      arabicLevel: r.level,
      goalMinutes: r.goalMinutes,
      institution: r.institution,
      intention: r.intention,
    };
    setReduceMotion(r.prefs.calmMotion);
    setAmbientOn(r.prefs.ambient);
    setTextLarge(r.prefs.textLarge);
    setNotifs(r.prefs.notifs);
    completeOnboarding(u, { sample: r.prefs.sample });
    if (r.guest) setTimeout(() => window.dispatchEvent(new CustomEvent("ibal:guest")), 600);
    else toast(`Welcome, ${finalName.split(" ")[0]} — your home is lit`, "noor");
  };

  return <EntryFlowV2 onComplete={apply} />;
}
