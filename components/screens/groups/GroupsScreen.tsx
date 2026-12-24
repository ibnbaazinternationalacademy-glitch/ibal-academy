"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Users } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { usePullToRefresh } from "@/components/app/gestures";
import { GROUPS, PEOPLE } from "@/lib/data";
import { Avatar, Chip } from "@/components/ui/controls";
import { SearchBar, SectionTitle } from "@/components/app/kit";
import { InviteSheet, InviteDoorButton } from "@/components/lumen/Invite";

/* ============================================================
   GROUPS — the circles where study becomes company.
   ============================================================ */

export default function GroupsScreen() {
  const { go, follows, toast } = useIBAL();
  const [inviteOpen, setInviteOpen] = useState(false);
  const { indicator: pullHint } = usePullToRefresh(async () => {
    await new Promise((r) => setTimeout(r, 900));
    toast("The circles renewed", "noor");
  });

  /* joining is real — the account's own record, kept. A circle's
     members arrive by joining; no count is claimed for them. */
  const isJoined = (id: string) => !!follows[`group:${id}`];
  const mine = GROUPS.filter((g) => isJoined(g.id));
  const rest = GROUPS.filter((g) => !isJoined(g.id));

  return (
    <>
    {pullHint}
    <div className="flex flex-col gap-11 pt-2">
      <div>
        <span className="kicker">COMPANY ON THE PATH</span>
        <h1 className="serif mt-2 text-[length:var(--t-h2)] text-[var(--l-100)]">Groups</h1>
        <div className="mt-5">
          <InviteDoorButton onClick={() => setInviteOpen(true)} label="Call someone to your circle" />
        </div>
      </div>

      <SearchBar placeholder="Find a circle by name, science or host…" />

      {mine.length > 0 && (
        <section>
          <SectionTitle kicker="WHERE YOU ARE KNOWN" title="Your circles" />
          <div className="flex flex-col gap-3.5">
            {mine.map((g, i) => (
              <GroupRow key={g.id} group={g} i={i} onClick={() => go(`groups/detail/${g.id}`)} />
            ))}
          </div>
        </section>
      )}

      <section>
        <SectionTitle kicker="OPEN DOORS" title="Discover circles" />
        <div className="flex flex-col gap-3.5">
          {rest.length === 0 && (
            <p className="glass glass--veil rounded-[var(--r-md)] px-5 py-6 text-[0.88rem] leading-[1.8] text-[var(--l-40)]">
              No circle has been founded yet. When real hands found study circles, their doors gather here — none is invented.
            </p>
          )}
          {rest.map((g, i) => (
            <GroupRow
              key={g.id}
              group={g}
              i={i}
              onClick={() => go(`groups/detail/${g.id}`)}
            />
          ))}
        </div>
      </section>
    </div>
    <InviteSheet open={inviteOpen} onClose={() => setInviteOpen(false)} initialAudience="classmate" />
    </>
  );
}

function GroupRow({
  group: g, i, onClick,
}: {
  group: (typeof GROUPS)[number];
  i: number;
  onClick: () => void;
}) {
  const { follows, toggleFollow } = useIBAL();
  /* the honest join — the account's own record, keyed to the circle */
  const joined = !!follows[`group:${g.id}`];
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05, duration: DUR.glide, ease: EASE.rise }}>
      <div className="glass grain flex items-center gap-4 rounded-[var(--r-md)] p-4.5">
        <button onClick={onClick} className="flex min-w-0 flex-1 items-center gap-4 text-left">
          <span className="glass glass--veil flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--r-md)]">
            <Users size={17} strokeWidth={1.5} color="var(--noor)" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline gap-3">
              <span className="min-w-0 flex-1 truncate text-[0.98rem] font-medium text-[var(--l-100)]">{g.name}</span>
              <span className="ar shrink-0 text-[0.95rem] text-[var(--l-40)]">{g.ar}</span>
            </span>
            <span className="mono mt-1.5 block truncate text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">
              {g.kind.toUpperCase()} · HOST {PEOPLE[g.host]?.name?.toUpperCase() ?? ""}
            </span>
            <span className="mt-2 line-clamp-2 block text-[0.82rem] leading-snug text-[var(--l-40)]">{g.about}</span>
          </span>
        </button>
        <button
          onClick={() => toggleFollow(`group:${g.id}`, g.name)}
          aria-pressed={joined}
          className={`mono shrink-0 self-center rounded-full border px-4.5 py-2.5 text-[0.6rem] tracking-[0.16em] transition-all duration-300 ${joined ? "border-[rgba(239,230,209,0.5)] text-[var(--noor)] glow-warm" : "border-[rgba(239,230,209,0.3)] text-[var(--noor)] hover:bg-[rgba(239,230,209,0.08)]"}`}
        >
          {joined ? "JOINED" : "JOIN"}
        </button>
      </div>
    </motion.div>
  );
}
