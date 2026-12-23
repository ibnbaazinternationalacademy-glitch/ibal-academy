"use client";

import EntryFlowV2, { type EntryResult } from "@/components/labs/entry-flow";
import { useIBAL, type User } from "@/lib/store";
import { INTENTS } from "@/lib/roles";
import { currentIdentity } from "@/lib/auth";

/* ============================================================
   ENTRY — production mount of the First Light.
   The journey itself was prototyped and reviewed in the
   Onboarding Laboratory (/design); this wrapper is the only
   thing production adds: the moment the hand chooses Enter,
   the choices become a real identity (id, email, guest flag),
   the preferences become the app, and a Teacher or Institution
   intent is handed to the platform as a pending application —
   never as authority. Authority arrives only through review.
   ============================================================ */

export default function EntryFlow() {
  const {
    completeOnboarding, setReduceMotion, setAmbientOn,
    setTextLarge, setNotifs, toast, submitApplication,
  } = useIBAL();

  const apply = (r: EntryResult) => {
    const finalName = r.name.trim() || "Guest";
    const build = (id: string, email: string | null, name: string) => {
      const u: User = {
        id,
        email,
        guest: r.guest,
        name,
        initials: name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase(),
        ar: "", /* no Arabic name is invented — the account earns its own words */
        role: "student", // the one law — every account begins a learner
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

      /* intent → application. The student keeps learning today either way. */
      const intentDef = INTENTS.find((i) => i.id === r.intent);
      if (!r.guest && intentDef?.applicationKind) {
        setTimeout(() => {
          submitApplication(intentDef.applicationKind as "teacher" | "institution", {
            institutionName: r.intent === "institution" ? r.institution : null,
          });
        }, 900);
      }

      if (r.guest) setTimeout(() => window.dispatchEvent(new CustomEvent("ibal:guest")), 600);
      else toast(`Welcome, ${name.split(" ")[0]} — your home is lit`, "noor");
    };
    /* when the door just verified this hand (sign up, sign in, Google),
       the platform's identity is the account's identity — the lamp keeps
       the studies, the session carries the name across every device */
    currentIdentity().then((id) => {
      if (id && !r.guest) {
        build(id.id, id.email, r.name.trim() || id.name || "Guest");
      } else {
        build(`u-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`, r.email.trim() || null, finalName);
      }
    });
  };

  return <EntryFlowV2 onComplete={apply} />;
}
