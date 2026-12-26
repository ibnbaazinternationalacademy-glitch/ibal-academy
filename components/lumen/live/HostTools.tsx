"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3, Crown, Eye, Hand, MessageSquareX, MicOff,
  Radio, Shield, Star, Users, X,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { Sheet, Toggle } from "@/components/app/kit";
import { ShareDoorChip } from "@/components/lumen/live/BroadcastDesk";

/* ============================================================
   HOST TOOLS — the quiet side of authority.
   One drawer, four concerns: the house (who is in, who waits),
   the stage (who is seen, who is heard), the moderation (what
   is spoken, who may speak) and the polls (what the room is
   asked). Nothing here shouts; authority in IBAL is soft
   light, not a red button.
   ------------------------------------------------------------
   BORN IN /design (Live Laboratory) · PROMOTED TO PRODUCTION
   ============================================================ */

export type HostHand = { id: string; n: string; note: string; min: number };
/* a seat on the stage — a place in the room's own record. There is
   no per-seat audio path in this room, so no seat carries a mic
   claim; what the host can truly do is hold the light (spotlight),
   share the door (co-host), rest their words (the room's real
   mute), or bring them back to the seats. */
export type StageSeat = { id: string; n: string; spotlight?: boolean; cohost?: boolean };
export type HostPoll = { q: string; options: string[]; votes: number[]; open: boolean } | null;

type Tab = "house" | "stage" | "moderation" | "polls";

export type HostToolsProps = {
  open: boolean;
  onClose: () => void;
  audience: number;
  /* a door queue is optional — a room without one (the Live desk)
     passes nothing and the house tab stays honest */
  waiting?: number;
  hands: HostHand[];
  stage: StageSeat[];
  /* the room's words — each carries its author's own bus id when the
     author is a live hand, so moderation can reach the real person */
  chat: { id: string; who: string | null; text: string; busId?: string | null }[];
  slowMode: boolean;
  poll: HostPoll;
  recording?: boolean;
  /* THE SIMULATED HALL (internal demo) — the owner may rehearse the
     room at a 500-hand scale. The engine is this device's own; the
     drawer holds its switches and every surface it lights says
     SIMULATED. It never touches the room's real counts. */
  simRunning?: boolean;
  simSize?: number;
  onSimStart?: (n: number) => void;
  onSimStop?: () => void;
  onToast: (t: string, tone?: "ok" | "noor" | "live") => void;
  onAdmitHand: (id: string) => void;
  onLowerHand: (id: string) => void;
  onSpotlight: (id: string) => void;
  onPromote: (id: string) => void;
  /* rest a seated hand's words in the room (the real bus mute) */
  onMuteStage: (id: string) => void;
  onRemoveStage: (id: string) => void;
  onDeleteMsg: (id: string) => void;
  /* mute the author of a message — receives the author's real bus id */
  onMuteAuthor: (busId: string) => void;
  onSlowMode: (v: boolean) => void;
  onLaunchPoll: (p: { q: string; options: string[] }) => void;
  onClosePoll: () => void;
  /* SHELVE THE REPLAY — the real act: stop the recorder and send its
     bytes to the session's own shelf. The parent answers honestly
     when no recording is being kept. */
  onShelveReplay?: () => void;
};

const TABS: { k: Tab; label: string; icon: typeof Users }[] = [
  { k: "house", label: "HOUSE", icon: Users },
  { k: "stage", label: "STAGE", icon: Star },
  { k: "moderation", label: "MODERATION", icon: Shield },
  { k: "polls", label: "POLLS", icon: BarChart3 },
];

export default function HostTools(p: HostToolsProps) {
  const [tab, setTab] = useState<Tab>("house");

  /* draft poll */
  const [q, setQ] = useState("");
  const [opts, setOpts] = useState<string[]>(["", ""]);

  const say = p.onToast;

  const launch = () => {
    const options = opts.map((o) => o.trim()).filter(Boolean);
    if (!q.trim() || options.length < 2) { say("A poll needs a question and two paths", "ok"); return; }
    p.onLaunchPoll({ q: q.trim(), options });
    setQ(""); setOpts(["", ""]);
  };

  const total = p.poll ? p.poll.votes.reduce((a, b) => a + b, 0) : 0;

  return (
    <Sheet open={p.open} onClose={p.onClose} title="The host's drawer">
      {/* tabs */}
      <div className="flex items-center gap-1.5" role="tablist" aria-label="Host tools">
        {TABS.map((t) => (
          <button
            key={t.k}
            onClick={() => setTab(t.k)}
            role="tab"
            aria-selected={tab === t.k}
            className={`mono flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-[0.54rem] tracking-[0.12em] transition-colors ${tab === t.k ? "text-[var(--noor)]" : "text-[var(--l-40)] hover:text-[var(--l-80)]"}`}
            style={tab === t.k ? { boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.25)", background: "rgba(239,230,209,0.07)" } : { boxShadow: "inset 0 0 0 1px var(--l-06)" }}
          >
            <t.icon size={11} /> {t.label}
          </button>
        ))}
      </div>

      <div className="mt-5 min-h-[300px] pb-4">
        <AnimatePresence mode="wait">
          {/* ---- HOUSE ------------------------------------------------ */}
          {tab === "house" && (
            <motion.div key="house" {...tabAnim} className="flex flex-col gap-4">
              <div className="flex items-center justify-between rounded-[var(--r-md)] px-5 py-4.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}>
                <span className="flex items-center gap-3">
                  <Users size={15} color="var(--noor)" />
                  <span>
                    <span className="block text-[1.15rem] font-medium text-[var(--l-100)]">{p.audience} gathered</span>
                    <span className="mono mt-0.5 block text-[0.52rem] tracking-[0.14em] text-[var(--l-20)]">IN THE ROOM RIGHT NOW</span>
                  </span>
                </span>
                <span className="h-2 w-2 rounded-full anim-glow-pulse" style={{ background: "var(--ok)" }} aria-hidden />
              </div>

              {(p.waiting ?? 0) > 0 && (
                <div className="flex items-center justify-between rounded-[var(--r-md)] px-5 py-4.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}>
                  <span>
                    <span className="block text-[0.95rem] text-[var(--l-100)]">Waiting at the door</span>
                    <span className="mono mt-0.5 block text-[0.52rem] tracking-[0.14em] text-[var(--l-20)]">SEATED QUIETLY, ONE TAP FROM IN</span>
                  </span>
                  <span className="mono text-[1.05rem] text-[var(--noor-deep)]">{p.waiting}</span>
                </div>
              )}

              {/* THE MESH'S OWN HONEST CEILING — one publisher, one peer
                  connection per viewer. The real number this room's own
                  transport can carry today, told plainly (see docs/SCALE.md);
                  a bigger hall needs the SFU path the runbook names. */}
              <div className="rounded-[var(--r-md)] px-5 py-4" style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}>
                <span className="flex items-center justify-between">
                  <span className="mono text-[0.56rem] tracking-[0.14em] text-[var(--l-60)]">MESH CAPACITY · THIS TRANSPORT</span>
                  <span className="mono text-[0.7rem]" style={{ color: p.audience > 20 ? "var(--warn)" : "var(--l-40)" }}>{p.audience} / ~20</span>
                </span>
                <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-[rgba(255,255,255,0.06)]" role="img" aria-label={`Real mesh capacity: ${p.audience} of about 20 viewers`}>
                  <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(100, (p.audience / 20) * 100)}%`, background: p.audience > 20 ? "var(--warn)" : "var(--noor)" }} />
                </div>
                <p className="mono mt-2 text-[0.48rem] leading-[1.7] tracking-[0.1em] text-[var(--l-20)]">
                  THE ROOM&apos;S OWN COUNT IS REAL AND SEPARATE — SIMULATION NEVER FEEDS IT. A HALL BEYOND ~20 NEEDS THE SFU PATH (RUNBOOK §SCALE).
                </p>
              </div>

              {/* THE SIMULATED HALL — internal demo, this device only */}
              {p.onSimStart && (
                <div className="rounded-[var(--r-md)] px-5 py-4" style={{ boxShadow: "inset 0 0 0 1px rgba(217,198,155,0.35)", background: "linear-gradient(180deg, rgba(217,198,155,0.05), transparent)" }}>
                  <span className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2">
                      <Users size={14} color="var(--warn)" />
                      <span className="mono text-[0.56rem] tracking-[0.14em] text-[var(--l-60)]">AUDIENCE SIMULATION · INTERNAL DEMO</span>
                    </span>
                    {p.simRunning && <span className="mono animate-pulse rounded-full px-2 py-0.5 text-[0.48rem] tracking-[0.14em]" style={{ color: "var(--warn)", boxShadow: "inset 0 0 0 1px var(--warn)" }}>SIMULATED · ON</span>}
                  </span>
                  <p className="mono mt-2.5 text-[0.48rem] leading-[1.8] tracking-[0.1em] text-[var(--l-20)]">
                    REHEARSES THE ROOM AT SCALE — A CROWD LABELLED SIMULATED ON THIS SCREEN ONLY. NEVER A REAL PARTICIPANT, NEVER IN COUNTS, ANALYTICS OR THE KEPT RECORD.
                  </p>
                  <span className="mt-3 flex flex-wrap items-center gap-2">
                    {!p.simRunning ? ([100, 250, 500] as const).map((n) => (
                      <button
                        key={n}
                        onClick={() => { p.onSimStart?.(n); say(`Simulated audience of ${n} rehearsing on this screen — labelled, never real`, "ok"); }}
                        className="mono min-h-[40px] rounded-full px-3.5 text-[0.54rem] tracking-[0.12em] text-[var(--l-80)] transition-colors hover:text-[var(--noor)]"
                        style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}
                      >
                        SIM {n}
                      </button>
                    )) : (
                      <button
                        onClick={() => { p.onSimStop?.(); say("The simulated hall dispersed — the room holds only real hands again", "ok"); }}
                        className="mono min-h-[40px] rounded-full px-4 text-[0.54rem] tracking-[0.12em] text-[var(--live)]"
                        style={{ boxShadow: "inset 0 0 0 1px rgba(226,138,118,0.4)" }}
                      >
                        END SIMULATION
                      </button>
                    )}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between rounded-[var(--r-md)] px-5 py-3.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}>
                <span className="mono text-[0.56rem] tracking-[0.14em] text-[var(--l-60)]">THE ROOM&apos;S DOOR</span>
                <ShareDoorChip room="This room" />
              </div>

              {p.onShelveReplay && (
                <button
                  onClick={() => p.onShelveReplay?.()}
                  className="flex min-h-[48px] items-center justify-center gap-2.5 rounded-full text-[0.84rem] text-[var(--noor)] transition-all hover:bg-[rgba(239,230,209,0.07)]"
                  style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.25)" }}
                >
                  <Radio size={13} /> {p.recording ? "SHELVE THE REPLAY NOW" : "SHELVE THE REPLAY"}
                </button>
              )}
            </motion.div>
          )}

          {/* ---- STAGE ------------------------------------------------ */}
          {tab === "stage" && (
            <motion.div key="stage" {...tabAnim} className="flex flex-col gap-2.5">
              <p className="mono text-[0.54rem] leading-[1.8] tracking-[0.14em] text-[var(--l-20)]">
                THE HANDS THE ROOM HONOURS. THE STAGE IS THE ROOM&apos;S OWN RECORD — EVERY DEVICE SEES THE SAME SEATS; SPOTLIGHT HOLDS ONE LIGHT HIGH; A RESTED VOICE IS THE ROOM&apos;S REAL MUTE, TEN QUIET MINUTES.
              </p>
              {p.stage.length === 0 && (
                <p className="mono px-1 py-3 text-[0.56rem] tracking-[0.12em] text-[var(--l-20)]">NO ONE IS ON STAGE — ADMIT A RAISED HAND FROM THE MODERATION TAB</p>
              )}
              {p.stage.map((s) => (
                <div key={s.id} className="rounded-[var(--r-md)] px-4.5 py-3.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-10)", background: s.spotlight ? "linear-gradient(180deg, rgba(239,230,209,0.06), transparent)" : "rgba(255,255,255,0.015)" }}>
                  <div className="flex items-center gap-3">
                    {s.cohost ? <Crown size={13} color="var(--noor-deep)" /> : <Eye size={13} color="var(--l-40)" />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.9rem] text-[var(--l-100)]">{s.n}{s.spotlight && <span className="mono ml-2 text-[0.5rem] tracking-[0.14em] text-[var(--noor-deep)]">SPOTLIT</span>}</span>
                      <span className="mono mt-0.5 block text-[0.52rem] tracking-[0.12em] text-[var(--l-20)]">{s.cohost ? "CO-HOST · KEEPS THE DOOR WITH YOU" : "ON STAGE · THE ROOM'S RECORD"}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1">
                      <ActBtn label={s.spotlight ? "Unspotlight" : "Spotlight"} onClick={() => p.onSpotlight(s.id)}>
                        <Star size={12} color={s.spotlight ? "var(--noor)" : "var(--l-40)"} />
                      </ActBtn>
                      <ActBtn label={s.cohost ? "Remove co-host" : "Promote to co-host"} onClick={() => p.onPromote(s.id)}>
                        <Crown size={12} color={s.cohost ? "var(--noor)" : "var(--l-40)"} />
                      </ActBtn>
                      <ActBtn label="Rest their words — ten quiet minutes" onClick={() => p.onMuteStage(s.id)}>
                        <MicOff size={12} color="var(--l-40)" />
                      </ActBtn>
                      <ActBtn label="Bring off the stage" onClick={() => p.onRemoveStage(s.id)}>
                        <X size={12} color="var(--l-40)" />
                      </ActBtn>
                    </span>
                  </div>
                </div>
              ))}
            </motion.div>
          )}

          {/* ---- MODERATION ------------------------------------------- */}
          {tab === "moderation" && (
            <motion.div key="mod" {...tabAnim} className="flex flex-col gap-4">
              {/* hands */}
              <div>
                <p className="mono flex items-center gap-2 text-[0.54rem] tracking-[0.16em] text-[var(--l-40)]">
                  <Hand size={11} color="var(--warn)" /> RAISED HANDS · {p.hands.length}
                </p>
                <div className="mt-2.5 flex flex-col gap-2">
                  {p.hands.length === 0 && (
                    <p className="mono px-1 py-3 text-[0.56rem] tracking-[0.12em] text-[var(--l-20)]">NO HANDS UP — THE ROOM IS LISTENING</p>
                  )}
                  {p.hands.map((h) => (
                    <div key={h.id} className="flex items-center gap-3 rounded-[var(--r-md)] px-4.5 py-3" style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[0.86rem] text-[var(--l-100)]">{h.n}</span>
                        <span className="mono mt-0.5 block truncate text-[0.52rem] tracking-[0.1em] text-[var(--l-20)]">{h.note.toUpperCase()} · {h.min} MIN</span>
                      </span>
                      <button onClick={() => p.onAdmitHand(h.id)} className="mono min-h-[40px] rounded-full px-3.5 text-[0.54rem] tracking-[0.12em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]" style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.28)" }}>
                        TO STAGE
                      </button>
                      <button onClick={() => p.onLowerHand(h.id)} className="flex min-h-[40px] w-10 items-center justify-center rounded-full text-[var(--l-20)] transition-colors hover:text-[var(--l-60)]" aria-label={`Lower ${h.n}'s hand`}>
                        <X size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* the room's words */}
              <div>
                <p className="mono flex items-center gap-2 text-[0.54rem] tracking-[0.16em] text-[var(--l-40)]">
                  <Radio size={11} /> THE ROOM&apos;S WORDS · RECENT
                </p>
                <div className="mt-2.5 flex flex-col gap-2">
                  {p.chat.slice(-4).reverse().map((c) => (
                    <div key={c.id} className="flex items-center gap-3 rounded-[var(--r-sm)] px-4 py-2.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
                      <span className="min-w-0 flex-1">
                        <span className="mono block text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">{(c.who ?? "room").toUpperCase()}</span>
                        <span className="block truncate text-[0.8rem] text-[var(--l-60)]">{c.text}</span>
                      </span>
                      <ActBtn label="Remove this message" onClick={() => { p.onDeleteMsg(c.id); say("The words were lifted — gently", "ok"); }}>
                        <MessageSquareX size={12} color="var(--l-40)" />
                      </ActBtn>
                      {c.busId ? (
                        <ActBtn label="Rest their words — ten quiet minutes" onClick={() => p.onMuteAuthor(c.busId as string)}>
                          <MicOff size={12} color="var(--l-40)" />
                        </ActBtn>
                      ) : (
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center" title="This voice is not a live hand in the room" aria-label="This voice is not a live hand in the room">
                          <MicOff size={12} color="var(--l-06)" />
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* slow mode */}
              <div className="flex items-center justify-between rounded-[var(--r-md)] px-5 py-3.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}>
                <span>
                  <span className="block text-[0.9rem] text-[var(--l-100)]">Slow mode</span>
                  <span className="mono mt-0.5 block text-[0.52rem] tracking-[0.14em] text-[var(--l-20)]">ONE WORD EVERY TEN SECONDS</span>
                </span>
                <Toggle on={p.slowMode} onChange={p.onSlowMode} label="Slow mode" />
              </div>
            </motion.div>
          )}

          {/* ---- POLLS ------------------------------------------------- */}
          {tab === "polls" && (
            <motion.div key="polls" {...tabAnim} className="flex flex-col gap-4">
              {p.poll ? (
                <div className="rounded-[var(--r-md)] px-5 py-4.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}>
                  <p className="mono flex items-center justify-between text-[0.54rem] tracking-[0.16em] text-[var(--l-40)]">
                    <span>OPEN TO THE ROOM</span>
                    <span className="text-[var(--noor-deep)]">{total} VOTES</span>
                  </p>
                  <p className="mt-2.5 text-[0.92rem] leading-[1.6] text-[var(--l-100)]">{p.poll.q}</p>
                  <div className="mt-3.5 flex flex-col gap-2">
                    {p.poll.options.map((o, i) => {
                      const pct = total ? Math.round((p.poll!.votes[i] / total) * 100) : 0;
                      return (
                        <div key={o} className="relative min-h-[40px] overflow-hidden rounded-[var(--r-sm)] px-3.5 py-2.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
                          <motion.div
                            className="absolute inset-y-0 left-0"
                            style={{ background: "rgba(239,230,209,0.10)" }}
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: DUR.glide, ease: EASE.glide }}
                          />
                          <span className="relative flex items-center justify-between text-[0.8rem] text-[var(--l-60)]">
                            <span>{o}</span>
                            <span className="mono text-[0.6rem] text-[var(--noor-deep)]">{pct}%</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <button
                    onClick={() => { p.onClosePoll(); say("The poll closed — its answer stays in the record", "noor"); }}
                    className="mono mt-4 min-h-[44px] w-full rounded-full text-[0.56rem] tracking-[0.16em] text-[var(--l-60)] transition-colors hover:text-[var(--l-100)]"
                    style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}
                  >
                    CLOSE THE POLL
                  </button>
                </div>
              ) : (
                <p className="mono px-1 text-[0.56rem] leading-[1.8] tracking-[0.12em] text-[var(--l-20)]">NO POLL IN THE ROOM. ASK IT SOMETHING — THE ANSWER STAYS IN THE RECORD.</p>
              )}

              <div className="rounded-[var(--r-md)] px-5 py-4.5" style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}>
                <p className="mono text-[0.54rem] tracking-[0.16em] text-[var(--l-40)]">ASK THE ROOM</p>
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="The question, in one line"
                  aria-label="Poll question"
                  className="mt-3 w-full rounded-[var(--r-sm)] bg-[var(--s-2)] px-4 py-3 text-[0.9rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
                  style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
                />
                <div className="mt-2.5 flex flex-col gap-2">
                  {opts.map((o, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <input
                        value={o}
                        onChange={(e) => setOpts((os) => os.map((x, j) => (j === i ? e.target.value : x)))}
                        placeholder={`Path ${i + 1}`}
                        aria-label={`Poll option ${i + 1}`}
                        className="min-w-0 flex-1 rounded-[var(--r-sm)] bg-[var(--s-2)] px-4 py-2.5 text-[0.86rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
                        style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
                      />
                      {opts.length > 2 && (
                        <button onClick={() => setOpts((os) => os.filter((_, j) => j !== i))} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--l-20)] hover:text-[var(--l-60)]" aria-label={`Remove path ${i + 1}`}>
                          <X size={12} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between">
                  {opts.length < 4 ? (
                    <button onClick={() => setOpts((os) => [...os, ""])} className="mono min-h-[40px] rounded-full px-3 text-[0.54rem] tracking-[0.14em] text-[var(--l-40)] hover:text-[var(--l-100)]">
                      + ADD PATH
                    </button>
                  ) : <span />}
                  <button
                    onClick={launch}
                    className="mono min-h-[44px] rounded-full px-5 text-[0.56rem] tracking-[0.16em] text-[var(--noor)] transition-all hover:bg-[rgba(239,230,209,0.08)]"
                    style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.28)" }}
                  >
                    LAUNCH TO THE ROOM
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Sheet>
  );
}

const tabAnim = {
  initial: { opacity: 0, y: 8, filter: "blur(4px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, y: -6, transition: { duration: 0.15 } },
  transition: { duration: DUR.glide, ease: EASE.rise },
};

function ActBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.06)]"
    >
      {children}
    </button>
  );
}
