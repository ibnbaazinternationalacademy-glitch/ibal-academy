"use client";

import { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Calendar, Check, FileText, Pin, Send, ShieldCheck, Users } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { can } from "@/lib/roles";
import { GROUPS, GROUP_EVENTS, GROUP_RESOURCES, GROUP_THREADS, PEOPLE } from "@/lib/data";
import { Avatar } from "@/components/ui/controls";
import { BackButton, EmptyState, StatNum, Tabs } from "@/components/app/kit";

/* ============================================================
   GROUP PAGE — a small society: discussion, resources, events,
   members. Threads open where they live; moderation rests
   quietly at the bottom for hosts.
   ============================================================ */

type Reply = { id: string; body: string; time: string };

export default function GroupDetail({ id }: { id: string }) {
  const { toast, user } = useIBAL();
  const group = GROUPS.find((g) => g.id === id);
  const [tab, setTab] = useState("Discussion");
  const [openThread, setOpenThread] = useState<string | null>(null);
  const [replies, setReplies] = useState<Record<string, Reply[]>>({});
  const [draft, setDraft] = useState("");
  const [going, setGoing] = useState<Record<string, boolean>>({});
  const replyRef = useRef<HTMLInputElement>(null);

  if (!group) {
    return (
      <div className="flex flex-col gap-8 pt-6">
        <BackButton to="groups" label="Groups" />
        <EmptyState
          title="That circle has not gathered"
          hint="The group you sought is either private or has not been founded yet. Other circles are open in Groups."
          action="See open circles"
          onAction={() => toast("The circles you can join are waiting in Groups", "ok")}
        />
      </div>
    );
  }

  const host = PEOPLE[group.host] ?? { initials: group.name.slice(0, 2).toUpperCase(), name: group.name };

  const submitReply = (threadId: string) => {
    if (!draft.trim()) return;
    setReplies((r) => ({
      ...r,
      [threadId]: [...(r[threadId] ?? []), { id: `me-${Date.now()}`, body: draft.trim(), time: "now" }],
    }));
    setDraft("");
    toast("Your reply joined the thread", "noor");
  };

  const toggleGoing = (eventId: string, title: string) => {
    const next = !going[eventId];
    setGoing((g) => ({ ...g, [eventId]: next }));
    toast(next ? `You are counted among the going — ${title}` : "Your seat was released", next ? "noor" : "ok");
  };

  return (
    <div className="flex flex-col gap-8 pt-1">
      <div className="flex items-center justify-between">
        <BackButton to="groups" />
        <span className="mono rounded-full border border-[rgba(239,230,209,0.25)] px-4 py-2 text-[0.56rem] tracking-[0.16em] text-[var(--noor-deep)]">{group.kind.toUpperCase()}</span>
      </div>

      {/* cover */}
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.rise, ease: EASE.rise }} className="glass glass--prism grain relative overflow-hidden rounded-[var(--r-xl)] p-7 md:p-9">
        <div aria-hidden className="absolute inset-x-0 top-0 h-40" style={{ background: "radial-gradient(70% 100% at 50% 0%, rgba(239,230,209,0.09), transparent 75%)" }} />
        <div className="relative">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="min-w-0">
              <h1 className="serif text-[2rem] text-[var(--l-100)]">{group.name}</h1>
              <p className="ar mt-1.5 text-[1.2rem] text-[var(--l-40)]">{group.ar}</p>
            </div>
            <div className="flex items-center">
              <StatNum n={group.members} l="MEMBERS" border={false} />
              <StatNum n={group.posts.split(" ")[0]} l="POSTS / WEEK" />
            </div>
          </div>
          <p className="mt-5 max-w-[60ch] text-[0.9rem] leading-[1.75] text-[var(--l-60)]">{group.about}</p>
          <div className="mt-6 flex items-center gap-3.5">
            <Avatar initials={host.initials} size={34} tone="noor" />
            <p className="text-[0.82rem] text-[var(--l-60)]">
              Kept by <span className="font-medium text-[var(--l-100)]">{host.name}</span>
            </p>
          </div>
        </div>
      </motion.section>

      {/* on a desk: the conversation holds the left, the circle's
          context never leaves the right — Discord's law */}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-10">
      <div className="flex min-w-0 flex-col gap-8">
      <Tabs id="group" items={["Discussion", "Resources", "Events", "People"]} value={tab} onChange={setTab} />

      {tab === "Discussion" && (
        <div className="flex flex-col gap-3">
          {GROUP_THREADS.map((t, i) => {
            const open = openThread === t.id;
            const threadReplies = replies[t.id] ?? [];
            return (
              <motion.div key={t.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05, duration: DUR.glide, ease: EASE.rise }}>
                <div className="rounded-[var(--r-md)] transition-colors duration-300" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
                  <button
                    onClick={() => { setOpenThread(open ? null : t.id); setDraft(""); }}
                    aria-expanded={open}
                    className="w-full px-5 py-4.5 text-left"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar initials={PEOPLE[t.author]?.initials ?? t.author.slice(0, 2).toUpperCase()} size={30} />
                      <span className="text-[0.82rem] font-medium text-[var(--l-100)]">{PEOPLE[t.author]?.name ?? t.author}</span>
                      <span className="mono text-[0.56rem] text-[var(--l-40)]">{t.time}</span>
                      {i === 0 && <Pin size={12} color="var(--noor)" />}
                      <span className="mono ml-auto text-[0.58rem] tracking-[0.14em] text-[var(--l-40)]">{t.replies + threadReplies.length} REPLIES {open ? "· CLOSE" : "· OPEN"}</span>
                    </div>
                    <p className="mt-3 text-[0.94rem] font-medium text-[var(--l-100)]">{t.title}</p>
                    {!open && <p className="mt-1.5 max-w-[62ch] text-[0.86rem] leading-[1.7] text-[var(--l-40)]">{t.body}</p>}
                  </button>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: DUR.glide, ease: EASE.rise }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 pb-5">
                          <p className="max-w-[62ch] text-[0.9rem] leading-[1.8] text-[var(--l-80)]">{t.body}</p>
                          <div className="hairline my-5" />
                          {threadReplies.map((r) => (
                            <div key={r.id} className="mb-3 flex items-start gap-3">
                              <Avatar initials={user?.initials ?? "—"} size={26} />
                              <div className="min-w-0 flex-1">
                                <p className="text-[0.8rem] font-medium text-[var(--l-100)]">{user?.name ?? "You"} <span className="mono ml-2 text-[0.52rem] tracking-[0.12em] text-[var(--l-20)]">JUST NOW</span></p>
                                <p className="mt-0.5 text-[0.86rem] leading-[1.7] text-[var(--l-60)]">{r.body}</p>
                              </div>
                            </div>
                          ))}
                          {threadReplies.length === 0 && (
                            <p className="text-[0.84rem] italic text-[var(--l-20)]">No replies yet — the thread waits for a voice.</p>
                          )}
                          <div className="mt-4 flex items-center gap-2 rounded-full border border-[var(--l-06)] bg-[var(--s-2)] px-3 py-2 focus-within:border-[rgba(239,230,209,0.3)]">
                            <input
                              ref={replyRef}
                              value={draft}
                              onChange={(e) => setDraft(e.target.value)}
                              onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) submitReply(t.id); }}
                              placeholder="Reply to the thread…"
                              aria-label="Reply to thread"
                              className="min-w-0 flex-1 bg-transparent px-1.5 py-1.5 text-[1rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
                            />
                            <button
                              onClick={() => submitReply(t.id)}
                              disabled={!draft.trim()}
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all disabled:opacity-30"
                              style={{ background: draft.trim() ? "var(--noor)" : "transparent" }}
                              aria-label="Send reply"
                            >
                              <Send size={13} color={draft.trim() ? "var(--s-2)" : "var(--l-20)"} />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {tab === "Resources" && (
        <div className="flex flex-col gap-3">
          {GROUP_RESOURCES.map((r) => (
            <button
              key={r.id}
              onClick={() => toast("Saved to your library shelf", "noor")}
              className="group flex min-h-[60px] items-center gap-4.5 rounded-[var(--r-md)] px-5 py-4 text-left transition-colors duration-300 hover:bg-[rgba(255,255,255,0.045)] active:scale-[0.995]"
              style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
            >
              <span className="glass glass--veil flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
                <FileText size={14} color="var(--noor)" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.9rem] font-medium text-[var(--l-100)]">{r.title}</span>
                <span className="mono mt-1 block text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">{r.kind.toUpperCase()}</span>
              </span>
              <span className="shrink-0 text-[var(--l-20)] transition-colors group-hover:text-[var(--noor)]">→</span>
            </button>
          ))}
        </div>
      )}

      {tab === "Events" && (
        <div className="flex flex-col gap-3">
          {GROUP_EVENTS.map((e) => (
            <div key={e.id} className="glass glass--veil flex items-center gap-4.5 rounded-[var(--r-md)] px-5 py-4.5">
              <span className="glass flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
                <Calendar size={15} color="var(--noor)" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.92rem] font-medium text-[var(--l-100)]">{e.title}</p>
                <p className="mono mt-1 text-[0.58rem] tracking-[0.14em] text-[var(--l-40)]">
                  {e.when.toUpperCase()} · {going[e.id] ? "YOU + " : ""}{e.going.toUpperCase()}
                </p>
              </div>
              <button
                onClick={() => toggleGoing(e.id, e.title)}
                aria-pressed={!!going[e.id]}
                className={`mono flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border px-4.5 text-[0.6rem] tracking-[0.14em] transition-colors ${going[e.id] ? "border-[rgba(239,230,209,0.5)] text-[var(--noor)] glow-warm" : "border-[rgba(239,230,209,0.3)] text-[var(--noor)] hover:bg-[rgba(239,230,209,0.08)]"}`}
              >
                {going[e.id] && <Check size={12} />} {going[e.id] ? "GOING" : "ATTEND"}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === "People" && (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4">
          {Object.values(PEOPLE).slice(0, 8).map((p) => (
            <div key={p.id} className="glass glass--veil flex flex-col items-center rounded-[var(--r-md)] p-4 text-center">
              <Avatar initials={p.initials} size={44} tone={p.verified ? "noor" : "default"} />
              <p className="mt-3 truncate text-[0.78rem] font-medium text-[var(--l-100)]">{p.name}</p>
              <p className="mono mt-1 truncate text-[0.52rem] tracking-[0.12em] text-[var(--l-40)]">{p.title.toUpperCase()}</p>
            </div>
          ))}
        </div>
      )}

      {/* moderation — visible to hosts, quiet to guests */}
      {can(user?.role, "teach") ? (
        <div className="glass glass--veil flex flex-wrap items-center gap-x-7 gap-y-3 rounded-[var(--r-md)] px-5.5 py-4">
          <span className="mono flex items-center gap-2 text-[0.58rem] tracking-[0.14em] text-[var(--l-40)]">
            <ShieldCheck size={13} /> MODERATION
          </span>
          <span className="mono text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">SLOW MODE · OFF</span>
          <span className="mono text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">REPORTS · NONE</span>
          <span className="mono text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">PINS · 1</span>
          <span className="mono text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">
            <Users size={12} className="mr-2 inline" />2 MODS
          </span>
        </div>
      ) : (
        <p className="mono text-center text-[0.56rem] tracking-[0.16em] text-[var(--l-20)]">KEPT GENTLE BY TWO MODERATORS</p>
      )}
      </div>

      {/* ---- the circle's standing context ---------------------- */}
      <aside className="sticky top-24 hidden flex-col gap-5 lg:flex" aria-label="About this circle">
        <div className="rounded-[var(--r-lg)] p-5" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)", background: "rgba(255,255,255,0.015)" }}>
          <p className="mono text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">THIS CIRCLE</p>
          <p className="mt-3.5 text-[0.86rem] leading-[1.75] text-[var(--l-60)]">{group.about}</p>
          <div className="hairline my-4.5" />
          <div className="flex items-center gap-3">
            <Avatar initials={host.initials} size={34} tone="noor" />
            <div className="min-w-0">
              <p className="truncate text-[0.82rem] font-medium text-[var(--l-100)]">{host.name}</p>
              <p className="mono mt-0.5 text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">KEEPS THIS CIRCLE</p>
            </div>
          </div>
        </div>

        {GROUP_EVENTS[0] && (
          <div className="rounded-[var(--r-lg)] p-5" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)", background: "rgba(255,255,255,0.015)" }}>
            <p className="mono text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">GATHERING SOON</p>
            <p className="mt-3 text-[0.92rem] font-medium leading-snug text-[var(--l-100)]">{GROUP_EVENTS[0].title}</p>
            <p className="mono mt-2 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">
              {GROUP_EVENTS[0].when.toUpperCase()} · {going[GROUP_EVENTS[0].id] ? "YOU + " : ""}{GROUP_EVENTS[0].going.toUpperCase()}
            </p>
            <button
              onClick={() => toggleGoing(GROUP_EVENTS[0].id, GROUP_EVENTS[0].title)}
              aria-pressed={!!going[GROUP_EVENTS[0].id]}
              className={`mono mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border text-[0.6rem] tracking-[0.14em] transition-colors ${going[GROUP_EVENTS[0].id] ? "border-[rgba(239,230,209,0.5)] text-[var(--noor)] glow-warm" : "border-[rgba(239,230,209,0.3)] text-[var(--noor)] hover:bg-[rgba(239,230,209,0.08)]"}`}
            >
              {going[GROUP_EVENTS[0].id] && <Check size={12} />} {going[GROUP_EVENTS[0].id] ? "GOING" : "ATTEND"}
            </button>
          </div>
        )}

        <div className="rounded-[var(--r-lg)] p-5" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)", background: "rgba(255,255,255,0.015)" }}>
          <div className="flex items-baseline justify-between">
            <p className="mono text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">THE PEOPLE</p>
            <p className="mono text-[0.54rem] tracking-[0.12em] text-[var(--l-20)]">{group.members}</p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {Object.values(PEOPLE).slice(0, 7).map((p) => (
              <Avatar key={p.id} initials={p.initials} size={38} tone={p.verified ? "noor" : "default"} />
            ))}
            <span className="mono flex h-[38px] items-center text-[0.56rem] tracking-[0.12em] text-[var(--l-20)]">+{group.members}</span>
          </div>
          <button onClick={() => setTab("People")} className="mono mt-4 text-[0.56rem] tracking-[0.14em] text-[var(--l-20)] transition-colors hover:text-[var(--l-60)]">
            SEE EVERYONE →
          </button>
        </div>
      </aside>
      </div>
    </div>
  );
}
