"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Users } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { GROUPS, PEOPLE } from "@/lib/data";
import { Avatar, Chip } from "@/components/ui/controls";
import { SearchBar, SectionTitle } from "@/components/app/kit";

/* ============================================================
   GROUPS — the circles where study becomes company.
   ============================================================ */

export default function GroupsScreen() {
  const { go, follows, toast } = useIBAL();
  const [joined, setJoined] = useState<Record<string, boolean>>(
    Object.fromEntries(GROUPS.map((g) => [g.id, !!g.joined]))
  );

  const mine = GROUPS.filter((g) => joined[g.id]);
  const rest = GROUPS.filter((g) => !joined[g.id]);

  return (
    <div className="flex flex-col gap-11 pt-2">
      <div>
        <span className="kicker">COMPANY ON THE PATH</span>
        <h1 className="serif mt-2 text-[length:var(--t-h2)] text-[var(--l-100)]">Groups</h1>
      </div>

      <SearchBar placeholder="Find a circle by name, science or host…" />

      {mine.length > 0 && (
        <section>
          <SectionTitle kicker="WHERE YOU ARE KNOWN" title="Your circles" />
          <div className="flex flex-col gap-3.5">
            {mine.map((g, i) => (
              <GroupRow key={g.id} group={g} i={i} onClick={() => go(`groups/detail/${g.id}`)} joined />
            ))}
          </div>
        </section>
      )}

      <section>
        <SectionTitle kicker="OPEN DOORS" title="Discover circles" />
        <div className="flex flex-col gap-3.5">
          {rest.map((g, i) => (
            <GroupRow
              key={g.id}
              group={g}
              i={i}
              joined={false}
              onClick={() => go(`groups/detail/${g.id}`)}
              onJoin={() => {
                setJoined((s) => ({ ...s, [g.id]: true }));
                toast(`You joined ${g.name}`, "noor");
              }}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

function GroupRow({
  group: g, i, joined, onClick, onJoin,
}: {
  group: (typeof GROUPS)[number];
  i: number;
  joined: boolean;
  onClick: () => void;
  onJoin?: () => void;
}) {
  const { follows } = useIBAL();
  void follows;
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05, duration: DUR.glide, ease: EASE.rise }}>
      <div className="glass grain flex items-center gap-5 rounded-[var(--r-md)] p-5">
        <button onClick={onClick} className="flex min-w-0 flex-1 items-center gap-4.5 text-left">
          <span className="glass glass--veil flex h-13 w-13 shrink-0 items-center justify-center rounded-[var(--r-md)]">
            <Users size={18} strokeWidth={1.5} color="var(--noor)" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline gap-3">
              <span className="truncate text-[0.98rem] font-medium text-[var(--l-100)]">{g.name}</span>
              <span className="ar shrink-0 text-[0.95rem] text-[var(--l-40)]">{g.ar}</span>
            </span>
            <span className="mono mt-1.5 block truncate text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">
              {g.kind.toUpperCase()} · {g.members} MEMBERS · {g.posts.toUpperCase()} · HOST {PEOPLE[g.host].name.toUpperCase()}
            </span>
            <span className="mt-2 block truncate text-[0.82rem] text-[var(--l-40)]">{g.about}</span>
          </span>
        </button>
        <button
          onClick={joined ? onClick : onJoin}
          className={`mono shrink-0 rounded-full px-5 py-2.5 text-[0.6rem] tracking-[0.16em] transition-all duration-300 ${joined ? "glass glass--veil text-[var(--noor)]" : "border border-[rgba(239,230,209,0.3)] text-[var(--noor)] hover:bg-[rgba(239,230,209,0.08)]"}`}
        >
          {joined ? "OPEN" : "JOIN"}
        </button>
      </div>
    </motion.div>
  );
}
