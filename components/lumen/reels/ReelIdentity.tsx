"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { BadgeCheck, Plus } from "lucide-react";

import { useIBALSafe } from "@/lib/store";
import { PEOPLE } from "@/lib/data";
import { Avatar } from "@/components/ui/controls";

/* ============================================================
   REEL IDENTITY — a creator is a person, not a username.
   The server's own roster speaks first (a real creator on the
   wall is a real hand with an account); the lab's seed people
   remain for the /design demo. Scholar halo for the verified,
   honest title, and a follow that answers in one breath.
   ------------------------------------------------------------
   BORN IN /design (Shorts Laboratory) · PROMOTED TO PRODUCTION
   ============================================================ */

export default function ReelIdentity({
  authorId,
  compact = false,
}: {
  authorId: string;
  compact?: boolean;
}) {
  const ctx = useIBALSafe();
  /* the Lab has no store — a local echo keeps the demo honest */
  const [demoFollow, setDemoFollow] = useState(false);
  /* the server's roster first — a real creator on the wall is a real
     hand; the static seed people serve only the design laboratory */
  const serverPerson = ctx?.people[authorId];
  const p = serverPerson
    ? { name: serverPerson.name, initials: serverPerson.initials, handle: serverPerson.handle, verified: false, title: "@" + serverPerson.handle }
    : PEOPLE[authorId];
  if (!p) return null;
  const following = ctx ? !!ctx.follows[authorId] : demoFollow;
  const follow = () => {
    if (ctx) ctx.toggleFollow(authorId, p.name);
    else setDemoFollow((f) => !f);
  };

  return (
    <div className="flex items-center gap-3">
      <span className="relative shrink-0">
        <Avatar initials={p.initials} size={compact ? 36 : 44} tone={p.verified ? "noor" : "default"} />
        {p.verified && (
          <motion.span
            aria-hidden
            className="absolute -inset-1.5 rounded-full"
            style={{ boxShadow: "0 0 0 1px rgba(217,198,155,0.35), 0 0 18px -4px rgba(217,198,155,0.35)" }}
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 3.8, repeat: Infinity, ease: "easeInOut" }}
          />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-[0.9rem] font-medium text-[var(--l-100)]">
          <span className="truncate">{p.name}</span>
          {p.verified && <BadgeCheck size={13} color="var(--noor-deep)" aria-label="Verified scholar" />}
        </p>
        {!compact && (
          <p className="mono mt-0.5 truncate text-[0.54rem] tracking-[0.14em] text-[var(--l-40)]">{p.title.toUpperCase()}</p>
        )}
      </div>
      <button
        onClick={follow}
        aria-pressed={following}
        className={`mono flex h-9 shrink-0 items-center gap-1 rounded-full text-[0.56rem] tracking-[0.14em] transition-all duration-300 active:scale-95 ${compact ? "px-3" : "px-3.5"} ${following ? "text-[var(--l-60)]" : "text-black"}`}
        style={following ? { boxShadow: "inset 0 0 0 1px var(--l-10)", background: "rgba(255,255,255,0.05)" } : { background: "var(--noor)", boxShadow: "0 0 20px -6px rgba(239,230,209,0.6)" }}
      >
        {following ? "FOLLOWING" : <><Plus size={12} /> FOLLOW</>}
      </button>
    </div>
  );
}
