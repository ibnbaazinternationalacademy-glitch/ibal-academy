"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, ArrowRight, Bookmark, Captions, Check, Lock, Maximize, Pause, Play, RotateCcw, Settings, Sparkles, StickyNote,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { ListenButton } from "@/components/app/MiniPlayer";
import { COURSES, MULK_LESSONS, PEOPLE, TRANSCRIPT } from "@/lib/data";
import { Avatar } from "@/components/ui/controls";
import { BackButton, EmptyState, LightBar, Tabs } from "@/components/app/kit";
import { celebrate } from "@/lib/celebrate";

/* ============================================================
   LESSON — the video room. Controls rest on glass; progress is
   light; Noor takes notes in the margin while you watch.
   ============================================================ */

export default function LessonScreen({ id }: { id: string }) {
  const { go, toast, setNoorOpen, saved, toggleSave, nowPlaying, playMedia, markLessonDone, lessonDone } = useIBAL();
  const course = COURSES.find((c) => c.id === id);
  /* the lesson you stand on is the first one the record shows
     unfinished — a fresh account begins at the opening */
  const firstOpenIdx = MULK_LESSONS.findIndex((l) => !lessonDone[l.id]);
  const lessonIdx = firstOpenIdx >= 0 ? firstOpenIdx : 0;
  const lesson = MULK_LESSONS[lessonIdx];
  const prevLesson = lessonIdx > 0 ? MULK_LESSONS[lessonIdx - 1] : null;
  const nextLesson = lessonIdx < MULK_LESSONS.length - 1 ? MULK_LESSONS[lessonIdx + 1] : null;
  const [playing, setPlaying] = useState(false);
  const [tab, setTab] = useState("Transcript");
  const [t, setT] = useState(26);
  const [completed, setCompleted] = useState(false);
  const [speed, setSpeed] = useState<1 | 1.25 | 1.5>(1);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [captions, setCaptions] = useState(true);
  const sceneRef = useRef<HTMLDivElement>(null);
  const [notes, setNotes] = useState([
    { t: "04:53", text: "Two registers at once — literal mercy and revelation. Mercy precedes the rain it…" },
  ]);
  const [noteDraft, setNoteDraft] = useState("");
  const [flipped, setFlipped] = useState<Record<number, boolean>>({});

  /* the lesson breathes forward while playing — at the speed you chose */
  useEffect(() => {
    if (!playing || completed) return;
    const iv = setInterval(() => setT((x) => Math.min(98, x + 0.4 * speed)), 300);
    return () => clearInterval(iv);
  }, [playing, completed, speed]);

  /* the room listens to the keyboard — space answers, arrows walk */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === "Space") { e.preventDefault(); setPlaying((p) => !p); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); setT((x) => Math.max(0, x - 6)); }
      else if (e.key === "ArrowRight") { e.preventDefault(); setT((x) => Math.min(98, x + 6)); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const activeLine = TRANSCRIPT.reduce((acc, cur, i) => {
    const pct = (i + 1) / TRANSCRIPT.length;
    return t / 100 >= pct * 0.92 ? i : acc;
  }, 0);

  const transcriptRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = transcriptRef.current?.querySelector<HTMLElement>(`[data-line="${activeLine}"]`);
    el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeLine]);

  const complete = () => {
    setCompleted(true);
    setPlaying(false);
    /* the honest ledger — the streak, the heatmap and the daily goal
       all learn from this one call. The screen already celebrates, so
       the ledger stays quiet about its own housekeeping. */
    markLessonDone(lesson.id, { quiet: true, minutes: lesson.min }); /* the lesson's own length is the truth */
    /* the ceremony — completion as light, shareable as a card.
       A deliberate act fires every time; the engine only silences
       the ambient joys. */
    celebrate({
      eyebrow: `LESSON ${lesson.n} OF ${course?.lessonsCount ?? 0} · COMPLETE`,
      title: "The verse is settling in.",
      lines: [
        "Twelve nights of light now stand behind you. Your notes are kept, and Noor has drafted three revision cards from this lesson.",
      ],
      actions: [
        { label: "Take the quiz", onClick: () => go("learn/quiz"), primary: true },
        ...(nextLesson
          ? [{ label: "Next lesson", onClick: () => { setCompleted(true); setT(0); setPlaying(false); setTab("Transcript"); } }]
          : [{ label: "Back to course", onClick: () => go(`learn/course/${course?.id ?? "mulk"}`) }]),
      ],
      share: {
        id: "lesson",
        eyebrow: "A LESSON COMPLETE",
        title: "The verse is settling in",
        sub: "Twelve nights of light stand behind you — the Night Sūrah, kept.",
        stat: String(lesson.n),
        statLabel: `OF ${course?.lessonsCount ?? 0} LESSONS · AL-MULK`,
      },
    });
    toast(`Lesson ${lesson.n} complete — twelve nights now`, "noor");
    /* the ecosystem's connection moment — Noor offers a review,
       once, politely; the whisper carries the question into the
       workspace if the hand accepts */
    window.dispatchEvent(new Event("ibal:noor-review"));
  };

  if (!course) {
    return (
      <div className="flex flex-col gap-8 pt-6">
        <BackButton to="learn" label="Courses" />
        <EmptyState
          title="That lesson is not on the shelf"
          hint="The link pointed at a course that has not been taught here yet. The library of courses is one step away."
          action="Browse courses"
          onAction={() => go("learn")}
        />
      </div>
    );
  }

  const fmt = (pct: number) => {
    const s = Math.floor((pct / 100) * 48 * 60);
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void sceneRef.current?.requestFullscreen?.();
  };

  const addNote = () => {
    if (!noteDraft.trim()) return;
    setNotes((ns) => [...ns, { t: fmt(t), text: noteDraft.trim() }]);
    setNoteDraft("");
    toast("Note kept", "ok");
  };

  const teacher = PEOPLE[course.teacher] ?? { initials: "IB", name: "The teacher", title: "" };

  return (
    <div className="flex flex-col gap-7 pt-1">
      <div className="flex items-center justify-between">
        <BackButton to={`learn/course/${course.id}`} />
      </div>

      {/* ---- the scene ---- */}
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.glide, ease: EASE.rise }} className="relative">
        <div ref={sceneRef} className="relative aspect-video w-full overflow-hidden rounded-[var(--r-lg)] bg-[var(--s-1)]" style={{ boxShadow: "0 40px 100px -40px rgba(0,0,0,0.95)" }}>
          <div
            className="absolute inset-0 transition-all duration-[1400ms]"
            style={{
              background: "radial-gradient(52% 62% at 30% 26%, rgba(239,230,209,0.14), transparent 68%), radial-gradient(40% 50% at 78% 80%, rgba(183,169,216,0.07), transparent 70%), linear-gradient(180deg, var(--s-2), var(--s-void))",
              filter: playing ? "brightness(1.08)" : "brightness(1)",
            }}
          />
          <div className="grain absolute inset-0" />
          <div className="absolute left-[14%] top-[18%] h-[46%] w-[26%] rounded-t-full border border-[rgba(255,255,255,0.07)]" />
          <div className="absolute left-[19%] top-[30%] h-[34%] w-[16%] rounded-t-full bg-[var(--s-3)]" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.14)" }} />

          {/* the scene carries only what serves the watching —
              identity lives in the title block below */}
          <div className="absolute right-4.5 top-4.5 flex shrink-0 items-center gap-2">
              <ListenButton
                label="Listen"
                className="!bg-black/30 backdrop-blur-sm"
                onClick={() => {
                  const resume = nowPlaying?.track.id === `lesson-${course?.id ?? id}-${lesson.n}` && nowPlaying.pos > 0;
                  playMedia({
                    id: `lesson-${course?.id ?? id}-${lesson.n}`,
                    title: `Lesson ${lesson.n} — ${lesson.title}`,
                    sub: course?.title ?? "Course audio",
                    initials: (course?.teacher ?? "AH").toUpperCase().slice(0, 2),
                    kind: "lesson",
                    pos: resume ? nowPlaying!.pos : Math.round((t / 100) * 982),
                    dur: 982,
                    queue: (nextLesson ? [{ id: `lesson-${course?.id ?? id}-${nextLesson.n}`, title: `Lesson ${nextLesson.n} — ${nextLesson.title}`, sub: course?.title ?? "Course audio" }] : []),
                  });
                  toast(resume ? `Resuming from ${Math.floor((nowPlaying?.pos ?? 0) / 60)}:${String((nowPlaying?.pos ?? 0) % 60).padStart(2, "0")}` : "Listening — it walks with you now", "noor");
                }}
              />
              <button onClick={() => setNoorOpen(true)} className="glass glass--veil flex items-center gap-2.5 rounded-full px-4 py-2 transition-colors hover:bg-[rgba(255,255,255,0.07)]">
                <Sparkles size={12} color="var(--noor)" />
                <span className="mono text-[0.58rem] tracking-[0.14em] text-[var(--l-80)]">NOOR NOTES · 3</span>
              </button>
          </div>

          {/* center play */}
          <AnimatePresence>
            {!playing && !completed && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.2, transition: { duration: 0.3 } }}
                onClick={() => setPlaying(true)}
                className="absolute left-1/2 top-1/2 flex h-[72px] w-[72px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full transition-transform duration-300 hover:scale-105"
                style={{ background: "rgba(255,255,255,0.96)", boxShadow: "0 0 50px -6px rgba(239,230,209,0.6)" }}
                aria-label="Play lesson"
              >
                <Play size={24} color="var(--s-2)" fill="var(--s-2)" className="ml-1" />
              </motion.button>
            )}
          </AnimatePresence>

          {/* completion veil — replay after the celebration has passed */}
          <AnimatePresence>
            {completed && !celebrate && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm">
                <motion.button
                  initial={{ scale: 0.9 }}
                  animate={{ scale: 1 }}
                  whileHover={{ scale: 1.04 }}
                  onClick={() => { setCompleted(false); setT(0); setPlaying(true); }}
                  className="flex h-16 w-16 items-center justify-center rounded-full transition-transform"
                  style={{ background: "rgba(239,230,209,0.12)", boxShadow: "0 0 0 1px rgba(239,230,209,0.4), 0 0 40px -8px rgba(239,230,209,0.4)" }}
                  aria-label="Watch again"
                >
                  <RotateCcw size={24} color="var(--noor)" />
                </motion.button>
                <p className="mono mt-5 text-[0.6rem] tracking-[0.18em] text-[var(--l-40)]">COMPLETED · WATCH AGAIN WHENEVER THE LIGHT CALLS</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* progress + controls */}
          <div className="absolute inset-x-0 bottom-0 px-4.5 pb-4.5">
            <div className="group relative mb-3 h-[3px] w-full rounded-full bg-[rgba(255,255,255,0.10)]">
              <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${t}%`, background: "linear-gradient(90deg, rgba(239,230,209,0.4), rgba(239,230,209,0.95))", boxShadow: "0 0 12px rgba(239,230,209,0.5)" }} />
              <div className="absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full" style={{ left: `calc(${t}% - 5px)`, background: "var(--l-100)", boxShadow: "0 0 14px 2px rgba(239,230,209,0.7)" }} />
            </div>
            <div className="glass glass--veil relative flex items-center gap-1.5 rounded-full px-2.5 py-2">
              <button onClick={() => setPlaying(!playing)} className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.07)]" aria-label={playing ? "Pause" : "Play"}>
                {playing ? <Pause size={15} color="var(--l-100)" /> : <Play size={15} color="var(--l-100)" fill="var(--l-100)" />}
              </button>
              <button onClick={() => setT(Math.max(0, t - 6))} className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.07)]" aria-label="Rewind six seconds">
                <RotateCcw size={14} color="var(--l-60)" />
              </button>
              <span className="mono px-2 text-[0.64rem] tracking-[0.08em] text-[var(--l-60)]">
                {fmt(t)} / 48:00
              </span>
              <span className="hairline-v mx-1 h-5" />
              {captions && (
                <span className="mono hidden min-w-0 flex-1 truncate text-[0.62rem] tracking-[0.1em] text-[var(--l-40)] sm:block">
                  {TRANSCRIPT[activeLine]?.text.slice(0, 58).toUpperCase()}
                </span>
              )}
              <button
                onClick={() => setCaptions(!captions)}
                className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.07)] ${captions ? "glow-warm" : ""}`}
                aria-label={captions ? "Turn captions off" : "Turn captions on"}
                aria-pressed={captions}
              >
                <Captions size={15} color={captions ? "var(--noor)" : "var(--l-60)"} />
              </button>
              <button
                onClick={() => setSettingsOpen(!settingsOpen)}
                className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.07)] ${speed !== 1 ? "glow-warm" : ""}`}
                aria-label="Playback settings"
                aria-expanded={settingsOpen}
              >
                <Settings size={15} color={speed !== 1 ? "var(--noor)" : "var(--l-60)"} />
              </button>
              <button onClick={toggleFullscreen} className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.07)]" aria-label="Fullscreen">
                <Maximize size={15} color="var(--l-60)" />
              </button>

              {/* speed popover — the setting has a real effect */}
              <AnimatePresence>
                {settingsOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97, transition: { duration: 0.14 } }}
                    transition={{ duration: DUR.instant, ease: EASE.swift }}
                    className="glass glass--prism absolute bottom-[54px] right-2 w-[150px] overflow-hidden rounded-[var(--r-sm)] py-1.5"
                    role="menu"
                    aria-label="Playback speed"
                  >
                    <p className="mono px-4 pb-1.5 pt-1 text-[0.52rem] tracking-[0.18em] text-[var(--l-20)]">SPEED</p>
                    {([1, 1.25, 1.5] as const).map((s) => (
                      <button
                        key={s}
                        role="menuitem"
                        onClick={() => { setSpeed(s); setSettingsOpen(false); }}
                        className={`flex min-h-[40px] w-full items-center justify-between px-4 text-left text-[0.82rem] transition-colors hover:bg-[rgba(255,255,255,0.05)] ${speed === s ? "text-[var(--noor)]" : "text-[var(--l-60)]"}`}
                      >
                        {s === 1 ? "Normal" : `${s}×`}
                        {speed === s && <Check size={12} color="var(--noor)" />}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </motion.div>

      {/* the lesson's name — real type, not a chip burned into the video */}
      <div className="flex flex-col gap-2.5">
        <span className="kicker">LESSON {lesson.n} · {lesson.min} MIN · {course.title.toUpperCase()}</span>
        <h1 className="serif max-w-[30ch] text-[length:var(--t-h2)] leading-[1.15] text-[var(--l-100)]">{lesson.title}</h1>
      </div>

      {/* teacher strip — the real teacher of this course */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button onClick={() => go(`social/profile/${course.teacher}`)} className="flex items-center gap-3.5 text-left">
          <Avatar initials={teacher.initials} size={40} tone="noor" />
          <div>
            <p className="text-[0.9rem] font-medium text-[var(--l-100)]">{teacher.name}</p>
            <p className="mono mt-0.5 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">{teacher.title.toUpperCase()} · AR + EN</p>
          </div>
        </button>
        <button
          onClick={() => toggleSave(`lesson-${lesson.n}`, "lesson")}
          className={`glass glass--veil flex items-center gap-2.5 rounded-full px-5 py-2.5 text-[0.78rem] transition-all duration-300 ${saved[`lesson-${lesson.n}`] ? "glow-warm text-[var(--noor)]" : "text-[var(--l-60)]"}`}
        >
          <Bookmark size={13} fill={saved[`lesson-${lesson.n}`] ? "var(--noor)" : "none"} color={saved[`lesson-${lesson.n}`] ? "var(--noor)" : "var(--l-60)"} />
          {saved[`lesson-${lesson.n}`] ? "Bookmarked" : "Bookmark"}
        </button>
      </div>

      <Tabs id="lesson" items={["Transcript", "Notes", "Noor"]} value={tab} onChange={setTab} />

      {/* transcript */}
      {tab === "Transcript" && (
        <div ref={transcriptRef} className="flex max-h-[420px] flex-col gap-5 overflow-y-auto pr-1" style={{ scrollbarWidth: "none" }}>
          {TRANSCRIPT.map((line, i) => (
            <button
              key={line.t}
              data-line={i}
              onClick={() => { setT(((i + 1) / TRANSCRIPT.length) * 92); }}
              className={`flex gap-4.5 text-left transition-opacity duration-500 ${i === activeLine ? "opacity-100" : "opacity-45 hover:opacity-80"}`}
            >
              <span className="mono mt-1 shrink-0 text-[0.62rem] tracking-[0.08em]" style={{ color: i === activeLine ? "var(--noor)" : "var(--l-20)" }}>{line.t}</span>
              <span className={`max-w-[58ch] text-[0.9rem] leading-[1.75] ${i === activeLine ? "text-[var(--l-100)]" : "text-[var(--l-60)]"}`}>{line.text}</span>
            </button>
          ))}
        </div>
      )}

      {/* notes */}
      {tab === "Notes" && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3.5 rounded-[var(--r-md)] px-4.5 py-3.5" style={{ background: "linear-gradient(180deg, rgba(239,230,209,0.055), rgba(239,230,209,0.02))", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.16)" }}>
            <Sparkles size={13} color="var(--noor)" />
            <span className="flex-1 text-[0.84rem] text-[var(--l-60)]">Noor is keeping margin notes as the lesson plays — your own remain yours.</span>
          </div>
          {notes.map((n, i) => (
            <div key={i} className="glass glass--veil flex items-start gap-4 rounded-[var(--r-md)] p-5">
              <StickyNote size={14} color="var(--noor-deep)" className="mt-1 shrink-0" />
              <div>
                <span className="mono text-[0.6rem] tracking-[0.1em] text-[var(--noor-deep)]">{n.t}</span>
                <p className="mt-1.5 text-[0.88rem] leading-[1.7] text-[var(--l-60)]">{n.text}</p>
              </div>
            </div>
          ))}
          <div className="flex items-center gap-2.5 rounded-full border border-[var(--l-06)] bg-[var(--s-2)] px-3 py-2 transition-colors focus-within:border-[rgba(239,230,209,0.3)]">
            <input
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) addNote(); }}
              placeholder={`Add your own note at ${fmt(t)}…`}
              aria-label="Add a note"
              className="min-w-0 flex-1 bg-transparent px-2 py-1.5 text-[1rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
            />
            <button
              onClick={addNote}
              disabled={!noteDraft.trim()}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-all disabled:opacity-30"
              style={{ background: noteDraft.trim() ? "var(--noor)" : "transparent" }}
              aria-label="Keep note"
            >
              <Check size={14} color={noteDraft.trim() ? "var(--s-2)" : "var(--l-20)"} />
            </button>
          </div>
        </div>
      )}

      {/* inline noor */}
      {tab === "Noor" && (
        <div className="flex flex-col gap-5">
          <div className="glass glass--prism grain rounded-[var(--r-lg)] p-6">
            <div className="flex items-center gap-4">
              <NoorMarkInline />
              <p className="text-[0.95rem] font-medium text-[var(--l-100)]">Noor is reading this lesson beside you</p>
            </div>
            <p className="mt-4 text-[0.92rem] leading-[1.85] text-[var(--l-60)]">
              “In verse 12, the sūrah gives water as the sign of life — classical mufassirūn read it as both literal mercy and the light of revelation. Three sources cited: al-Ṭabarī, al-Qurṭubī, Ibn Kathīr.”
            </p>
            <div className="mono mt-4 flex flex-wrap gap-2">
              {["AL-ṬABARĪ", "AL-QURṬUBĪ", "IBN KATHĪR"].map((s) => (
                <span key={s} className="rounded-full border border-[rgba(239,230,209,0.22)] px-3 py-1 text-[0.54rem] tracking-[0.16em] text-[var(--noor-deep)]">{s}</span>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap gap-2.5">
              {["Summarise this lesson", "Generate a quiz", "Explain āyah 34 in Arabic"].map((s) => (
                <button key={s} onClick={() => setNoorOpen(true)} className="glass glass--veil rounded-full px-4.5 py-2.5 text-[0.78rem] text-[var(--l-60)] transition-all hover:text-[var(--l-100)]">
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* AI-generated revision — three cards, turned by hand */}
          <div>
            <p className="mono mb-4 text-[0.6rem] tracking-[0.16em] text-[var(--l-40)]">REVISION · GENERATED FROM THIS LESSON · TURN EACH CARD</p>
            <div className="grid gap-3.5 sm:grid-cols-3">
              {FLASHCARDS.map((f, i) => {
                const isFlipped = !!flipped[i];
                return (
                  <button
                    key={i}
                    onClick={() => setFlipped((s) => ({ ...s, [i]: !s[i] }))}
                    aria-pressed={isFlipped}
                    className="glass glass--veil group relative flex min-h-[172px] flex-col justify-between rounded-[var(--r-md)] p-5 text-left transition-all duration-300 hover:bg-[rgba(255,255,255,0.05)]"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {isFlipped ? (
                        <motion.div
                          key="back"
                          initial={{ opacity: 0, rotateX: -35, filter: "blur(6px)" }}
                          animate={{ opacity: 1, rotateX: 0, filter: "blur(0px)" }}
                          exit={{ opacity: 0, rotateX: 35, filter: "blur(6px)", transition: { duration: 0.14 } }}
                          transition={{ duration: DUR.glide, ease: EASE.rise }}
                          className="flex min-h-[132px] flex-col justify-between"
                        >
                          <p className="text-[0.86rem] leading-[1.7] text-[var(--l-80)]">{f.a}</p>
                          <span className="mono mt-3 text-[0.52rem] tracking-[0.14em] text-[var(--noor-deep)]">{f.ref} · TAP TO TURN BACK</span>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="front"
                          initial={{ opacity: 0, rotateX: -35, filter: "blur(6px)" }}
                          animate={{ opacity: 1, rotateX: 0, filter: "blur(0px)" }}
                          exit={{ opacity: 0, rotateX: 35, filter: "blur(6px)", transition: { duration: 0.14 } }}
                          transition={{ duration: DUR.glide, ease: EASE.rise }}
                          className="flex min-h-[132px] flex-col justify-between"
                        >
                          <p className="text-[0.9rem] leading-[1.65] text-[var(--l-100)]">{f.q}</p>
                          <span className="mono mt-3 text-[0.52rem] tracking-[0.14em] text-[var(--l-20)]">TAP TO REVEAL</span>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* lesson walk — the season moves in both directions */}
      <nav className="grid gap-2.5 sm:grid-cols-2" aria-label="Lesson navigation">
        {prevLesson ? (
          <button
            onClick={() => { setCompleted(false); setT(0); setPlaying(false); setTab("Transcript"); toast(`Lesson ${prevLesson.n} — ${prevLesson.title}`, "ok"); }}
            className="glass glass--veil flex min-h-[64px] items-center gap-3.5 rounded-[var(--r-md)] px-5 py-4 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)] active:scale-[0.99]"
          >
            <ArrowLeft size={14} color="var(--l-40)" className="shrink-0" />
            <span className="min-w-0">
              <span className="mono block text-[0.52rem] tracking-[0.14em] text-[var(--l-20)]">PREVIOUS · LESSON {prevLesson.n}</span>
              <span className="mt-1 block truncate text-[0.86rem] font-medium text-[var(--l-80)]">{prevLesson.title}</span>
            </span>
          </button>
        ) : <span aria-hidden className="hidden sm:block" />}
        {nextLesson && (
          <button
            onClick={() => {
              if (!completed) { toast("Finish this lesson first — the next one waits its turn", "ok"); return; }
              setCompleted(false); setT(0); setPlaying(false); setTab("Transcript"); toast(`Lesson ${nextLesson.n} — ${nextLesson.title}`, "ok");
            }}
            className={`glass glass--veil flex min-h-[64px] items-center justify-end gap-3.5 rounded-[var(--r-md)] px-5 py-4 text-right transition-colors ${completed ? "hover:bg-[rgba(255,255,255,0.05)]" : "opacity-60"} active:scale-[0.99]`}
          >
            <span className="min-w-0">
              <span className="mono flex items-center justify-end gap-2 text-[0.52rem] tracking-[0.14em] text-[var(--l-20)]">
                NEXT · LESSON {nextLesson.n} {completed ? "· UNLOCKED" : <Lock size={9} />}
              </span>
              <span className="mt-1 block truncate text-[0.86rem] font-medium text-[var(--l-80)]">{nextLesson.title}</span>
            </span>
            <ArrowRight size={14} color={completed ? "var(--noor)" : "var(--l-20)"} className="shrink-0" />
          </button>
        )}
      </nav>

      {/* mark complete */}
      {!completed && (
        <button
          onClick={complete}
          className="mt-2 flex min-h-[52px] items-center justify-center gap-3 rounded-full border border-[rgba(239,230,209,0.3)] px-6 text-[0.88rem] font-medium text-[var(--noor)] transition-all duration-300 hover:bg-[rgba(239,230,209,0.08)] active:scale-[0.99]"
        >
          <Check size={15} /> Mark lesson complete
        </button>
      )}

      <p className="mono hidden text-center text-[0.54rem] tracking-[0.16em] text-[var(--l-20)] md:block">
        SPACE PLAYS · ← → WALK THE LESSON
      </p>
    </div>
  );
}

function NoorMarkInline() {
  return (
    <span
      className="anim-breathe inline-block h-3 w-3 rounded-full"
      style={{
        background: "radial-gradient(circle at 35% 30%, #ffffff, var(--noor) 55%, rgba(217,198,155,0.6) 100%)",
        boxShadow: "0 0 14px rgba(239,230,209,0.7)",
      }}
    />
  );
}

/* Noor's revision — three honest questions a viewer should be able
   to answer after this lesson; the answers carry their sources. */
const FLASHCARDS = [
  {
    q: "What two registers does verse 12 hold at once?",
    a: "Literal mercy — water — and the light of revelation, descending like rain on ground that could not grow without it.",
    ref: "AL-ṬABARĪ",
  },
  {
    q: "Why does the verse say every living thing was made from water — not simply that water exists?",
    a: "The order is the argument: life follows from water as consequence. The verse sets the cause before what it causes.",
    ref: "IBN KATHĪR",
  },
  {
    q: "How do the exegetes hold the literal and the figurative reading together?",
    a: "Without rivalry — mercy is read plainly, revelation figuratively; both descend, both precede the growth they bring.",
    ref: "AL-QURṬUBĪ",
  },
];
