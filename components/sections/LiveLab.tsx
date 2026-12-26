"use client";

import { useEffect, useRef, useState } from "react";
import { FlaskConical, RotateCcw, Radio, Shield } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { Reveal } from "@/lib/motion";
import type { ReactionKey } from "@/components/lumen/ReactionBar";
import CountdownRing from "@/components/lumen/live/CountdownRing";
import LiveDock from "@/components/lumen/live/LiveDock";
import LiveQA from "@/components/lumen/live/LiveQA";
import LiveNoor from "@/components/lumen/live/LiveNoor";
import LiveEnding from "@/components/lumen/live/LiveEnding";
import { LiveReactButton, ReactionLayer } from "@/components/lumen/live/LiveReactions";
import PinnedMessage from "@/components/lumen/live/PinnedMessage";
import ConnectionDot from "@/components/lumen/live/ConnectionDot";
import ImmersiveLiveMobile from "@/components/lumen/immersive/ImmersiveLiveMobile";
import ImmersiveLiveDesktop from "@/components/lumen/immersive/ImmersiveLiveDesktop";
import BroadcastDesk from "@/components/lumen/live/BroadcastDesk";
import HostTools, { type HostHand, type HostPoll, type StageSeat } from "@/components/lumen/live/HostTools";
import AttendancePanel from "@/components/lumen/live/AttendancePanel";

/* ============================================================
   THE LIVE LABORATORY — Priority 1 prototype space.
   The Live module is rebuilt here first: countdown, dock,
   reactions, Q&A, Noor's presence, the ending. The demos are
   the real components; production screens import them as-is.
   ============================================================ */

type Status = "PROTOTYPE" | "APPROVED" | "PROMOTED";

function LabCard({
  n, title, status, note, children,
}: {
  n: string; title: string; status: Status; note: string; children?: React.ReactNode;
}) {
  return (
    <div className="glass grain relative overflow-hidden rounded-[var(--r-lg)] p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="mono text-[0.6rem] tracking-[0.2em] text-[var(--l-20)]">EXPERIMENT {n}</p>
        <p className={`mono text-[0.56rem] tracking-[0.2em] ${status === "PROMOTED" ? "text-[var(--ok)]" : "text-[var(--noor-deep)]"}`}>{status}</p>
      </div>
      <h3 className="serif mt-3 text-[1.4rem] text-[var(--l-100)]">{title}</h3>
      <p className="mt-3 max-w-[64ch] text-[0.9rem] leading-[1.8] text-[var(--l-40)]">{note}</p>
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}

export default function LiveLab() {
  /* the Lab lives outside the app provider — a quiet local voice instead */
  const [labToast, setLabToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const say = (t: string) => {
    setLabToast(t);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setLabToast(null), 2800);
  };
  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);
  /* the lab shows the component's calm state — the product feeds it
     the room's own measured round trip; a gallery display makes no
     measurement claim */
  const link = "steady" as const;

  /* 01 — the countdown, restartable */
  const [remaining, setRemaining] = useState(45);
  const doorOpen = remaining === 0;
  useEffect(() => {
    if (remaining <= 0) return;
    const t = setTimeout(() => setRemaining((r) => Math.max(0, r - 1)), 1000);
    return () => clearTimeout(t);
  }, [remaining]);

  /* 02 — the dock + reactions */
  const [pulse, setPulse] = useState<{ id: number; k: ReactionKey } | null>(null);
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(false);
  const [hand, setHand] = useState(false);
  const pulseRef = useRef(0);
  const fire = (k: ReactionKey) => setPulse({ id: ++pulseRef.current, k });

  /* 04 — Noor's clock, scratch-scrubbable */
  const [elapsed, setElapsed] = useState(880);

  /* 05 — the ending */
  const [ending, setEnding] = useState(false);

  return (
    <section className="relative py-28 md:py-40" id="live-lab">
      <div className="mx-auto max-w-[880px] px-6">
        <Reveal>
          <p className="kicker flex items-center gap-2.5">
            <Radio size={13} color="var(--live)" /> 10 · THE LIVE LABORATORY
          </p>
          <h2 className="serif mt-6 max-w-[20ch] text-[2.6rem] leading-[1.1] text-[var(--l-100)] md:text-[3.4rem]">
            The room, redesigned in the open
          </h2>
          <p className="mt-6 max-w-[58ch] text-[1.02rem] leading-[1.9] text-[var(--l-40)]">
            Live is where a product meets a person in real time — so it is prototyped
            first, judged hardest, and promoted only when every second feels calm.
            Each experiment below is the production component itself.
          </p>
        </Reveal>

        <div className="mt-14 flex flex-col gap-6">
          {/* 01 · countdown */}
          <Reveal delay={0.05}>
            <LabCard
              n="01 · ARRIVAL"
              title="Counting down in light, not anxiety"
              status="APPROVED"
              note="The waiting room's ring empties toward the door. Marks hold their light once passed; the aura warms as the moment nears; when the circle closes, the door glows and opens itself. Numbers change with a soft re-materialise — never a tick."
            >
              <div className="flex flex-col items-center gap-6 py-2">
                <CountdownRing
                  remaining={remaining}
                  total={45}
                  label={doorOpen ? "Open" : String(remaining)}
                  sub={doorOpen ? "THE DOOR IS OPEN" : "SECONDS TO THE DOOR"}
                />
                <button
                  onClick={() => setRemaining(45)}
                  className="mono flex min-h-[40px] items-center gap-2 rounded-full px-5 text-[0.58rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
                  style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
                >
                  <RotateCcw size={12} /> RUN IT AGAIN
                </button>
              </div>
            </LabCard>
          </Reveal>

          {/* 02 · dock + reactions over the stage */}
          <Reveal delay={0.05}>
            <LabCard
              n="02 · THE DOCK & THE ROOM'S WORDS"
              title="One hand, every control — and the room answers in light"
              status="APPROVED"
              note="A single glass pill holds mic, camera, hand, poll and leave — every target 44 points or wider, the leave button at arm's end. Choosing a word sends a glass chip rising through the stage; ten particles at most, transform-only, so mid-range phones never feel it."
            >
              <div className="relative overflow-hidden rounded-[var(--r-md)]" style={{ background: "linear-gradient(180deg, var(--s-2), var(--s-void))", boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
                <div className="relative flex aspect-[16/9] items-center justify-center">
                  <div aria-hidden className="absolute inset-0" style={{ background: "radial-gradient(46% 62% at 50% 30%, rgba(239,230,209,0.10), transparent 70%)" }} />
                  <span className="mono relative text-[0.6rem] tracking-[0.2em] text-[var(--l-40)]">THE STAGE</span>
                  <ReactionLayer pulse={pulse} />
                </div>
                <div className="relative flex items-center justify-between gap-3 px-4 pb-4">
                  <ConnectionDot quality={link} />
                  <LiveReactButton onReact={fire} />
                </div>
                <div className="relative px-2 pb-2">
                  <LiveDock
                    mic={mic} cam={cam} hand={hand}
                    onMic={() => setMic((m) => !m)}
                    onCam={() => setCam((c) => !c)}
                    onHand={() => { setHand((h) => !h); say(hand ? "Hand lowered" : "Your hand is raised — the teacher sees"); }}
                    onLeave={() => say("In the product this closes the room, gently")}
                  />
                </div>
              </div>
            </LabCard>
          </Reveal>

          {/* 03 · the queue */}
          <Reveal delay={0.05}>
            <LabCard
              n="03 · THE QUEUE"
              title="Questions rise by need, not by noise"
              status="APPROVED"
              note="A queue, not a comment stream. Upvotes say 'I need this too'; ask quietly when a name is too heavy; the teacher's answers settle beneath the question they answered and fade into the record. Layout animates by rank, so the queue reorders without a jump."
            >
              <LiveQA elapsedLabel="14:02" />
            </LabCard>
          </Reveal>

          {/* 04 · pinned + noor */}
          <Reveal delay={0.05}>
            <LabCard
              n="04 · NOOR, IN THE ROOM"
              title="She listens, keeps the points, stamps the moments"
              status="APPROVED"
              note="Noor is present in every gathering: a pinned anchor above the noise, key points kept as they land — each stamped to its second. Scrub the clock below; points surface as the room reaches them. Ask her and she carries the room's context."
            >
              <div className="flex flex-col gap-4">
                <PinnedMessage by="Maryam K." text="The scale everyone asks about — تَفَاعَلَ — is pinned to your notes at 14:02." />
                <div className="flex items-center gap-3">
                  <input
                    type="range" min={60} max={1600} step={10} value={elapsed}
                    onChange={(e) => setElapsed(Number(e.target.value))}
                    aria-label="Scrub the class clock"
                    className="h-1 w-full cursor-pointer appearance-none rounded-full accent-[var(--noor)]"
                    style={{ background: "rgba(255,255,255,0.1)" }}
                  />
                  <span className="mono w-12 shrink-0 text-right text-[0.62rem] text-[var(--noor-deep)]">
                    {String(Math.floor(elapsed / 60)).padStart(2, "0")}:{String(elapsed % 60).padStart(2, "0")}
                  </span>
                </div>
                <LiveNoor elapsed={elapsed} height="max-h-[300px]" />
              </div>
            </LabCard>
          </Reveal>

          {/* 05 · the ending */}
          <Reveal delay={0.05}>
            <LabCard
              n="05 · THE ENDING"
              title="A gathering does not end; it closes"
              status="APPROVED"
              note="When the teacher says the salām, the room gathers its light: minutes together, points kept, notes of yours — then one honest question in the four IBAL words, never stars. Every exit is a path onward: the replay tonight, your notes kept, leaving quietly."
            >
              <button
                onClick={() => setEnding(true)}
                className="flex min-h-[48px] items-center gap-3 rounded-full px-6 text-[0.86rem] font-medium text-black transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
                style={{ background: "var(--l-100)", boxShadow: "0 0 30px -8px rgba(239,230,209,0.55)" }}
              >
                <FlaskConical size={14} /> Close the circle
              </button>
            </LabCard>
          </Reveal>

          {/* 06 · the immersive video system — mobile */}
          <Reveal delay={0.05}>
            <LabCard
              n="06 · THE CINEMATIC ROOM — THE IMMERSIVE VIDEO SYSTEM"
              title="Mobile live: the lecture is the screen"
              status="PROMOTED"
              note="No bars, no reserved rows. One floating glass pill holds every panel — chat, questions, notes, Noor, participants — a thumb can reach all of it. Each panel arrives from below, takes the lower half, and leaves when dismissed. Pinned words float above the pill; spoken words float through the stage. Watch without touching and the room goes dark except a single recording breath."
            >
              <div className="mt-2">
                <ImmersiveLiveMobile />
              </div>
              <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
                {["UNMISTAKABLY IBAL · YES", "OBEYS LUMEN · YES", "BETTER THAN BEFORE · YES", "INTERACTION PLEASURE · YES", "MOTION WITH INTENT · YES", "MOBILE & DESKTOP · YES"].map((q) => (
                  <span key={q} className="mono flex items-center gap-1.5 text-[0.5rem] tracking-[0.14em] text-[var(--ok)]">
                    <span className="h-1 w-1 rounded-full" style={{ background: "var(--ok)" }} aria-hidden />
                    {q}
                  </span>
                ))}
              </div>
              <p className="mono mt-4 text-[0.5rem] leading-[1.9] tracking-[0.12em] text-[var(--l-20)]">
                LAB LOG · COLLAPSING PILLS, CONTEXTUAL PANELS, AUTO-HIDE, 44PT TARGETS · PROMOTED — LIVE AT #/LIVE/ROOM (MOBILE)
              </p>
            </LabCard>
          </Reveal>

          {/* 07 · the immersive video system — desktop */}
          <Reveal delay={0.05}>
            <LabCard
              n="07 · THE LECTURE WORKSPACE — THE IMMERSIVE VIDEO SYSTEM"
              title="Desktop live: a desk where a lecture can breathe"
              status="PROMOTED"
              note="The canvas sits wide at centre. Right, one collapsible companion carries chat, the queue, your notes and Noor; left, an optional room panel opens on request; bottom, floating presentation controls. Panels slide, fade and blur — never jump. Presentation mode clears the desk entirely: the canvas alone, and any attention restores the furniture."
            >
              <div className="relative left-1/2 w-[min(94vw,1240px)] -translate-x-1/2">
                <ImmersiveLiveDesktop />
              </div>
              <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
                {["UNMISTAKABLY IBAL · YES", "OBEYS LUMEN · YES", "BETTER THAN BEFORE · YES", "INTERACTION PLEASURE · YES", "MOTION WITH INTENT · YES", "MOBILE & DESKTOP · YES"].map((q) => (
                  <span key={q} className="mono flex items-center gap-1.5 text-[0.5rem] tracking-[0.14em] text-[var(--ok)]">
                    <span className="h-1 w-1 rounded-full" style={{ background: "var(--ok)" }} aria-hidden />
                    {q}
                  </span>
                ))}
              </div>
              <p className="mono mt-4 text-[0.5rem] leading-[1.9] tracking-[0.12em] text-[var(--l-20)]">
                LAB LOG · COLLAPSIBLE PANELS, SLIDE/FADE/BLUR MOTION, PRESENTATION MODE, FLOATING CONTROLS · PROMOTED — LIVE AT #/LIVE/ROOM (DESKTOP)
              </p>
            </LabCard>
          </Reveal>

          {/* 08 · the broadcaster's desk */}
          <Reveal delay={0.05}>
            <LabCard
              n="08 · THE BROADCASTER'S DESK — SPRINT 2: THE LIVE PLATFORM"
              title="A desk, not a dashboard"
              status="PROMOTED"
              note="The host's side of Live, held in one honest surface: the next door with its quiet countdown, the gatherings being prepared with audience scopes, and two deliberate acts — schedule a gathering, or open a room right now. Going live asks for a held breath on the ember; a tap is never enough for a promise made to a room."
            >
              <BroadcastDesk onToast={say} />
            </LabCard>
          </Reveal>

          {/* 09 · the host's drawer */}
          <Reveal delay={0.05}>
            <LabCard
              n="09 · THE HOST'S DRAWER — SPRINT 2: THE LIVE PLATFORM"
              title="Authority as soft light"
              status="PROMOTED"
              note="One drawer, four concerns: the house (who is in, who waits at the door), the stage (who is seen, who is heard, who co-hosts), the moderation (hands to stage, words lifted gently, slow mode) and the polls (asked of the room, answered into the record). Every action is reversible or announced; nothing shouts."
            >
              <HostToolsDemo onToast={say} />
            </LabCard>
          </Reveal>

          {/* 10 · what the gathering leaves behind */}
          <Reveal delay={0.05}>
            <LabCard
              n="10 · WHAT THE GATHERING LEAVES — SPRINT 2: THE LIVE PLATFORM"
              title="Attendance without surveillance"
              status="PROMOTED"
              note="The host's afterglow: attended of registered, the room's breath across the hour in six-minute bands, the average stay, the questions asked. Who came and how long they stayed — kept for the host alone, stated without judgement. The numbers serve the teaching, never the watching."
            >
              {/* a labeled specimen — the lab demonstrates the panel with a
                  sample record; production passes only real session records */}
              <AttendancePanel
                label="SPECIMEN RECORD · THE LAB'S OWN SAMPLE, NOT A REAL SESSION"
                stats={{
                  title: "Halaqah — Arabic Morphology",
                  duration: 46,
                  registered: 34,
                  attended: 29,
                  peak: 27,
                  avgMinutes: 38,
                  questions: 12,
                  reactions: 214,
                  timeline: [12, 22, 26, 27, 25, 24, 22, 21],
                  attendees: [
                    { id: "s1", n: "Sample Attendee One", min: 46, spoke: true },
                    { id: "s2", n: "Sample Attendee Two", min: 44, spoke: false },
                    { id: "s3", n: "Sample Attendee Three", min: 31, spoke: false },
                  ],
                }}
              />
            </LabCard>
          </Reveal>
        </div>
      </div>

      <LiveEnding
        open={ending}
        onClose={() => setEnding(false)}
        title="Halaqah — Arabic Morphology"
        minutes={46}
        points={9}
        notes={3}
        onReplay={() => { setEnding(false); say("The replay opens tonight, chapters and all"); }}
        onToast={(t) => say(t)}
      />

      {/* the Lab's quiet local voice */}
      <AnimatePresence>
        {labToast && (
          <motion.div
            initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 8, transition: { duration: 0.2 } }}
            className="glass glass--prism fixed bottom-6 left-1/2 z-[92] -translate-x-1/2 rounded-full px-5 py-3"
            role="status"
          >
            <span className="text-[0.8rem] text-[var(--l-80)]">{labToast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

/* ---- the host's drawer, alive in the lab --------------------------
   Local state stands in for the room; the drawer is the real
   component production will mount. Every action below moves the
   specimen's own state and says so — none pretends a real room
   answered. */

const DEMO_SEATS: StageSeat[] = [
  { id: "mk", n: "Maryam Khalil", spotlight: true },
  { id: "ya", n: "Yusuf Adeyemi" },
  { id: "lt", n: "Lina Tahiri" },
];

const DEMO_CHAT = [
  { id: "d1", who: "zm", text: "Salaam — is the recording kept for the week?" },
  { id: "d2", who: "so", text: "Yes, replay appears within the hour. Chapters too." },
  { id: "d3", who: "ya", text: "The form VI example at 14:02 — could you repeat it?" },
  { id: "d4", who: "lt", text: "Repeating now — and Noor pinned the scale." },
];

function HostToolsDemo({ onToast }: { onToast: (t: string) => void }) {
  const [open, setOpen] = useState(false);
  const [audience, setAudience] = useState(34);
  const [waiting] = useState(2);
  const [hands, setHands] = useState<HostHand[]>([
    { id: "zm", n: "Zayd Mansour", note: "Wants to read his translation", min: 2 },
    { id: "so", n: "Sara Ouahbi", note: "Question on the salam exchange", min: 1 },
  ]);
  const [seats, setSeats] = useState<StageSeat[]>(DEMO_SEATS);
  const [chat, setChat] = useState(DEMO_CHAT.map((c) => ({ ...c, busId: c.who })));
  const [slow, setSlow] = useState(false);
  const [poll, setPoll] = useState<HostPoll>({
    q: "Which register of the water verse lands with you?",
    options: ["Literal mercy", "The light of revelation", "Both, held together"],
    votes: [34, 28, 61],
    open: true,
  });

  /* the demo room breathes — a few souls arrive, a few leave */
  useEffect(() => {
    const iv = setInterval(() => {
      if (document.hidden) return;
      setAudience((a) => Math.max(24, Math.min(44, a + (Math.random() > 0.5 ? 1 : -1))));
    }, 4200);
    return () => clearInterval(iv);
  }, []);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex min-h-[48px] items-center gap-3 rounded-full px-6 text-[0.86rem] font-medium text-black transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
        style={{ background: "var(--l-100)", boxShadow: "0 0 30px -8px rgba(239,230,209,0.55)" }}
      >
        <Shield size={14} /> Open the host&apos;s drawer
      </button>
      <span className="mono mt-3 block text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">
        THE ROOM ANSWERS: 34 GATHERED · 2 WAITING · 2 HANDS · 1 POLL OPEN
      </span>

      <HostTools
        open={open}
        onClose={() => setOpen(false)}
        audience={audience}
        waiting={waiting}
        hands={hands}
        stage={seats}
        chat={chat}
        slowMode={slow}
        poll={poll}
        onToast={(t) => onToast(t)}
        onAdmitHand={(id) => {
          const h = hands.find((x) => x.id === id);
          setHands((hs) => hs.filter((x) => x.id !== id));
          setSeats((ss) => (h && !ss.some((s) => s.id === id) ? [...ss, { id: h.id, n: h.n }] : ss));
          onToast("The lab's specimen seat — in the room, every device would see them on stage");
        }}
        onLowerHand={(id) => setHands((hs) => hs.filter((x) => x.id !== id))}
        onSpotlight={(id) => {
          setSeats((ss) => ss.map((s) => ({ ...s, spotlight: s.id === id ? !s.spotlight : false })));
          onToast("The lab's specimen light — in the room, the state carries it to every hand");
        }}
        onPromote={(id) => {
          setSeats((ss) => ss.map((s) => (s.id === id ? { ...s, cohost: !s.cohost } : s)));
          onToast("A specimen crown — the room's own state would carry it");
        }}
        onMuteStage={() => {
          onToast("In the room this rests their words ten minutes — the lab holds a specimen");
        }}
        onRemoveStage={(id) => {
          setSeats((ss) => ss.filter((s) => s.id !== id));
          onToast("Back to the seats — the specimen room's own state");
        }}
        onDeleteMsg={(id) => setChat((cs) => cs.filter((c) => c.id !== id))}
        onMuteAuthor={() => onToast("In the room this rests their words ten minutes — the lab holds a specimen")}
        onSlowMode={(v) => { setSlow(v); onToast(v ? "The room speaks one word at a time" : "The room speaks freely again"); }}
        onLaunchPoll={(np) => {
          setPoll({ ...np, votes: np.options.map(() => 0), open: true });
          onToast("The room was asked");
        }}
        onClosePoll={() => setPoll(null)}
      />
    </>
  );
}
