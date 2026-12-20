"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Hand, Mic, MicOff, Presentation, Radio, Send, Video, LogOut, BarChart3 } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { LIVE_CHAT, PEOPLE, TEACHER_QUESTIONS } from "@/lib/data";
import { Avatar } from "@/components/ui/controls";

/* ============================================================
   LIVE CLASSROOM — a gathering, held in light.
   Student view: tiles, chat, raised hands, polls.
   Teacher view: admits the waiting, reads the room, pins Noor.
   ============================================================ */

const TILES = [
  { id: "ya", n: "YUSUF A.", hand: false, mic: true },
  { id: "so", n: "SARA O.", hand: true, mic: false },
  { id: "od", n: "OMAR D.", hand: false, mic: false },
  { id: "lt", n: "LINA T.", hand: false, mic: true },
];

const POLL = { q: "Which register of the water verse lands with you?", options: ["Literal mercy", "The light of revelation", "Both, held together"], votes: [34, 28, 61] as number[] };

export default function LiveClassroom() {
  const { go, user, toast, setNoorOpen } = useIBAL();
  const isTeacher = user?.role === "teacher";
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(false);
  const [share, setShare] = useState(false);
  const [pollOpen, setPollOpen] = useState(true);
  const [hand, setHand] = useState(false);
  const [chat, setChat] = useState(LIVE_CHAT);
  const [chatDraft, setChatDraft] = useState("");
  const [voted, setVoted] = useState<number | null>(null);
  const [waitCount, setWaitCount] = useState(3);
  const [elapsed, setElapsed] = useState(862);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const iv = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [chat]);

  const mmss = `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")}`;

  const sendChat = () => {
    if (!chatDraft.trim()) return;
    setChat((c) => [...c, { id: `me-${c.length}`, who: "you", text: chatDraft }]);
    setChatDraft("");
  };

  const totalVotes = POLL.votes.reduce((a, b) => a + b, 0) + (voted !== null ? 1 : 0);

  return (
    <div className="flex flex-col gap-5 pt-1">
      {/* header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-2.5 rounded-full border border-[rgba(226,138,118,0.4)] px-4 py-2">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full opacity-60" style={{ background: "var(--live)", animation: "pulse-ring 1.6s ease-out infinite" }} />
              <span className="relative inline-flex h-2 w-2 rounded-full" style={{ background: "var(--live)", boxShadow: "0 0 10px rgba(226,138,118,0.8)" }} />
            </span>
            <span className="mono text-[0.6rem] tracking-[0.2em] text-[var(--live)]">LIVE · {mmss}</span>
          </span>
          <h1 className="serif text-[1.4rem] text-[var(--l-100)]">Halaqah — Arabic Morphology</h1>
        </div>
        <span className="mono text-[0.6rem] tracking-[0.18em] text-[var(--l-20)]">34 GATHERED · RECORDING · {waitCount} WAITING</span>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        {/* stage */}
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3">
            {/* host */}
            <div className="relative col-span-2 flex aspect-[16/10] flex-col items-center justify-center rounded-[var(--r-md)] bg-[var(--s-2)]" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.18), 0 0 0 1px rgba(239,230,209,0.22), 0 0 40px -14px rgba(239,230,209,0.28)" }}>
              <Avatar initials="MK" size={56} tone="noor" />
              <div className="absolute bottom-3 left-3.5 flex items-center gap-2.5">
                <span className="mono rounded-md bg-black/45 px-2.5 py-1 text-[0.56rem] tracking-[0.14em] text-[var(--l-80)] backdrop-blur-sm">MARYAM K. — TEACHING{share ? " · YOUR SCREEN SHARED" : ""}</span>
              </div>
              <span className="mono absolute right-3.5 top-3 rounded-md bg-black/45 px-2.5 py-1 text-[0.54rem] tracking-[0.14em] text-[var(--live)] backdrop-blur-sm">REC</span>
            </div>
            {TILES.map((p) => (
              <div key={p.id} className="relative flex aspect-[16/10] items-center justify-center rounded-[var(--r-md)] bg-[var(--s-2)]" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.12)" }}>
                <Avatar initials={p.id.toUpperCase()} size={40} />
                <span className="mono absolute bottom-3 left-3 rounded-md bg-black/45 px-2.5 py-1 text-[0.54rem] tracking-[0.14em] text-[var(--l-40)] backdrop-blur-sm">{p.n}</span>
                {p.hand && (
                  <span className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full" style={{ background: "rgba(216,184,120,0.16)", boxShadow: "0 0 0 1px rgba(216,184,120,0.4)" }}>
                    <Hand size={12} color="var(--warn)" />
                  </span>
                )}
                <span className="absolute bottom-3 right-3">{p.mic ? <Mic size={11} color="var(--ok)" /> : <MicOff size={11} color="var(--l-20)" />}</span>
              </div>
            ))}
            {/* your seat — camera state is honest light */}
            <div className={`relative flex aspect-[16/10] items-center justify-center rounded-[var(--r-md)] ${cam ? "bg-[var(--s-2)]" : "border border-dashed border-[var(--l-10)]"}`} style={cam ? { boxShadow: "inset 0 1px 0 rgba(255,255,255,0.14), 0 0 0 1px rgba(239,230,209,0.18)" } : undefined}>
              {cam ? <Avatar initials={user?.initials ?? "—"} size={40} tone="noor" /> : <Video size={14} color="var(--l-20)" />}
              <span className="mono absolute bottom-3 left-3 rounded-md bg-black/45 px-2.5 py-1 text-[0.54rem] tracking-[0.14em] text-[var(--l-40)] backdrop-blur-sm">YOU{hand ? " · HAND RAISED" : ""}</span>
              <span className="absolute bottom-3 right-3">
                {mic ? <Mic size={11} color="var(--ok)" /> : <MicOff size={11} color="var(--l-20)" />}
              </span>
              {hand && cam && (
                <span className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full" style={{ background: "rgba(216,184,120,0.16)", boxShadow: "0 0 0 1px rgba(216,184,120,0.4)" }}>
                  <Hand size={12} color="var(--warn)" />
                </span>
              )}
            </div>
            <div className="flex aspect-[16/10] items-center justify-center rounded-[var(--r-md)] border border-dashed border-[var(--l-10)]">
              <span className="mono text-[0.62rem] tracking-[0.18em] text-[var(--l-20)]">+29 GATHERED</span>
            </div>
          </div>

          {/* teacher tools */}
          {isTeacher && (
            <div className="glass glass--veil rounded-[var(--r-md)] p-5">
              <span className="kicker !text-[0.58rem]">HOST · THE ROOM OBEYS YOU</span>
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button onClick={() => { setWaitCount(0); toast("All waiting students admitted", "noor"); }} className="mono rounded-full border border-[rgba(239,230,209,0.3)] px-4.5 py-2.5 text-[0.6rem] tracking-[0.14em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]">
                  ADMIT {waitCount} WAITING
                </button>
                {TEACHER_QUESTIONS.map((q) => (
                  <span key={q.id} className="flex max-w-[300px] items-center gap-2.5 rounded-full px-4.5 py-2.5" style={{ background: "var(--s-3)", boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
                    <span className="mono shrink-0 text-[0.56rem] text-[var(--noor-deep)]">{q.who.toUpperCase()}</span>
                    <span className="truncate text-[0.74rem] text-[var(--l-40)]">{q.text}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* controls */}
          <div className="glass glass--prism flex flex-wrap items-center gap-2.5 rounded-full px-3.5 py-3">
            <button onClick={() => setMic(!mic)} className={`glass glass--veil flex h-11 items-center gap-2.5 rounded-full px-5 transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)] ${mic ? "glow-warm" : ""}`}>
              {mic ? <Mic size={15} color="var(--noor)" /> : <MicOff size={15} color="var(--l-40)" />}
              <span className="mono text-[0.6rem] tracking-[0.14em] text-[var(--l-60)]">{mic ? "YOU" : "MUTED"}</span>
            </button>
            {[
              { icon: Video, label: cam ? "CAMERA ON" : "CAMERA OFF", act: () => { setCam(!cam); toast(cam ? "Camera rests — your seat stays" : "Camera on — the room can see you", "ok"); }, on: cam, pressed: cam },
              { icon: Hand, label: hand ? "LOWER HAND" : "RAISE HAND", act: () => { setHand(!hand); toast(hand ? "Hand lowered" : "Your hand is raised — the teacher sees", "noor"); }, on: hand, pressed: hand },
              { icon: Presentation, label: share ? "STOP SHARING" : "SHARE", act: () => { setShare(!share); toast(share ? "Screen sharing ended" : "Your screen is shared with the room", "noor"); }, on: share, pressed: share },
              { icon: BarChart3, label: "POLL", act: () => setPollOpen(!pollOpen), on: pollOpen, pressed: pollOpen },
              { icon: Radio, label: "NOOR", act: () => setNoorOpen(true), on: false, pressed: false },
            ].map((b) => (
              <button key={b.label} onClick={b.act} aria-label={b.label} aria-pressed={b.pressed} title={b.label} className={`glass glass--veil relative flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 hover:scale-105 hover:bg-[rgba(255,255,255,0.07)] active:scale-95 ${b.on ? "glow-warm" : ""}`}>
                <b.icon size={15} color={b.on ? "var(--warn)" : "var(--l-60)"} strokeWidth={1.6} />
              </button>
            ))}
            <button onClick={() => { toast("You left quietly — the replay will wait", "ok"); go("live"); }} className="ml-auto flex h-11 items-center gap-2.5 rounded-full border border-[rgba(226,138,118,0.4)] px-5 transition-all duration-300 hover:bg-[rgba(226,138,118,0.1)]">
              <LogOut size={14} color="var(--live)" />
              <span className="mono text-[0.6rem] tracking-[0.16em] text-[var(--live)]">LEAVE</span>
            </button>
          </div>
        </div>

        {/* side: chat + poll */}
        <div className="flex flex-col gap-4">
          {/* chat */}
          <div className="glass grain flex h-[340px] flex-col rounded-[var(--r-md)]">
            <span className="kicker border-b border-[var(--l-06)] px-5 pb-3 pt-4 !text-[0.58rem]">ROOM CHAT · EN + AR</span>
            <div ref={scrollRef} className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-5 py-4" style={{ scrollbarWidth: "none" }}>
              <AnimatePresence initial={false}>
                {chat.map((c) => (
                  <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.glide, ease: EASE.rise }} className="flex items-start gap-3">
                    <Avatar initials={c.who === "you" ? user?.initials ?? "—" : c.who.toUpperCase()} size={26} />
                    <div className="min-w-0">
                      <p className="mono text-[0.54rem] tracking-[0.12em] text-[var(--l-20)]">{c.who === "you" ? "YOU" : PEOPLE[c.who]?.name.toUpperCase() ?? c.who.toUpperCase()}</p>
                      <p className="mt-0.5 text-[0.82rem] leading-[1.6] text-[var(--l-60)]">{c.text}</p>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
            <div className="flex items-center gap-2.5 border-t border-[var(--l-06)] px-4 py-3">
              <input
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) sendChat(); }}
                placeholder="Speak into the room…"
                aria-label="Room chat"
                className="min-w-0 flex-1 bg-transparent px-1 py-1 text-[1rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
              />
              <button
                onClick={sendChat}
                disabled={!chatDraft.trim()}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all disabled:opacity-30"
                style={{ background: chatDraft.trim() ? "var(--noor)" : "transparent" }}
                aria-label="Send to room"
              >
                <Send size={14} color={chatDraft.trim() ? "var(--s-2)" : "var(--l-20)"} />
              </button>
            </div>
          </div>

          {/* poll */}
          {pollOpen && (
          <div className="glass glass--veil grain rounded-[var(--r-md)] p-5">
            <span className="kicker !text-[0.58rem]">POLL · OPEN</span>
            <p className="mt-3 text-[0.9rem] leading-[1.6] text-[var(--l-100)]">{POLL.q}</p>
            <div className="mt-4 flex flex-col gap-2.5">
              {POLL.options.map((opt, i) => {
                const votes = POLL.votes[i] + (voted === i ? 1 : 0);
                const pct = Math.round((votes / totalVotes) * 100);
                return (
                  <button
                    key={opt}
                    onClick={() => { if (voted === null) { setVoted(i); toast("Your vote joined the room", "ok"); } }}
                    className="relative overflow-hidden rounded-[var(--r-sm)] px-4 py-3 text-left"
                    style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
                  >
                    {voted !== null && (
                      <motion.span initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1, ease: EASE.rise }} className="absolute inset-y-0 left-0" style={{ background: "rgba(239,230,209,0.10)" }} />
                    )}
                    <span className="relative flex items-center justify-between">
                      <span className="text-[0.84rem]" style={{ color: voted === i ? "var(--noor)" : "var(--l-60)" }}>{opt}</span>
                      {voted !== null && <span className="mono text-[0.6rem] text-[var(--l-40)]">{pct}%</span>}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          )}
        </div>
      </div>
    </div>
  );
}
