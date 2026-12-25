"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays, Camera, CameraOff, Clock, Link2, MessageCircle, Mic, MicOff, MonitorUp, Radio, Share2, Users } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { can } from "@/lib/roles";
import { play as playSound } from "@/lib/audio";
import { SEMINAR } from "@/lib/data-core";
import { Chip, Avatar } from "@/components/ui/controls";
import { SectionTitle, StatNum } from "@/components/app/kit";
import { listenRoom, type RoomState } from "@/lib/liveBus";
import { buildShareLink, myShareCode, openWhatsApp, captureRefFromURL, consumeStoredInvite } from "@/lib/streamId";
import { ExperimentalBanner } from "@/components/lumen/live/StreamBadge";
import {
  rigStart, rigStop, rigSetMic, rigSetVideo, rigSnapshot, rigShareScreen,
  stopScreenShare, rigStreamRef, subscribeRig, type RigState,
} from "@/lib/broadcast";
import AuthSheet from "./AuthSheet";

/* ============================================================
   THE SEMINAR — IBAL's public door.

   One page a stranger can open from a shared link and under-
   stand instantly: what is happening, when it happens, and how
   to get in. Before the hour: the evening's true shape, a held
   seat, a calendar file, a link to hand onward. When the host
   goes live: the page BECOMES the live broadcast — no jump, no
   re-entry, the door and the hall are one room. Guests watch;
   accounts speak.

   THE HONESTY LAW: no invented speakers, no projected crowd,
   no decorative LIVE badge — the red lamp lights only when the
   bus says a real host opened a real room.
   ============================================================ */

/* the door's link is built from the stream's own module — the
   sharer's code and the live gathering's Stream ID ride on it */

const countdownParts = (ms: number) => {
  const clamped = Math.max(0, ms);
  return {
    days: Math.floor(clamped / 86400000),
    hours: Math.floor((clamped % 86400000) / 3600000),
    minutes: Math.floor((clamped % 3600000) / 60000),
    seconds: Math.floor((clamped % 60000) / 1000),
  };
};

/* the honest copy path — a link that cannot be placed on the clipboard
   is still shown in full: the hand must never leave empty */
const legacyCopy = (text: string): boolean => {
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch { return false; }
};

export default function SeminarScreen() {
  const { go, toast, saved, toggleSave, user } = useIBAL();
  const [now, setNow] = useState(() => Date.now());
  const [room, setRoom] = useState<RoomState | null>(null);
  /* the host pressed GO LIVE — the rig is live, the room opens as
     the broadcast screen arrives */
  const [opening, setOpening] = useState(false);
  const [rigBusy, setRigBusy] = useState(false);
  const [rig, setRig] = useState<RigState>(() => ({
    status: "idle", error: null, hasVideo: false, hasAudio: false,
    videoOn: false, micOn: false, facing: "user", sharing: false, label: "",
  }));
  const hostCapable = can(user?.role, "host.live");
  const [authOpen, setAuthOpen] = useState(false);
  const guest = !user;

  useEffect(() => subscribeRig(setRig), []);

  /* THE INVITATION — a hand that arrived by a shared link is greeted
     by it; once an account exists the invitation is consumed: one
     honest greeting, then it rests */
  useEffect(() => {
    const inv = captureRefFromURL();
    if (inv?.ref) toast(`You came by invitation — ${inv.ref} is honored on this device`, "noor");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!user || user.guest) return;
    const inv = consumeStoredInvite();
    if (inv?.ref) toast(`Welcome — the invitation (${inv.ref}) traveled with you`, "noor");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  /* the room's truth, watched without joining — no presence, no
     heartbeat, the viewer count stays what it truly is */
  useEffect(() => listenRoom("live:seminar", (s) => setRoom(s)), []);

  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, []);

  const startsAt = SEMINAR.startsAt;
  const beforeHour = now < startsAt;
  /* the evening's stated shape is two hours — after it, the door stops
     promising an hour that has already closed */
  const afterClose = now > startsAt + 2 * 3600000;
  const c = countdownParts(startsAt - now);

  /* the hall is open — the door hands the hand into the broadcast
     room: one route change, the room carries the rest. A host that
     pressed GO LIVE carries the opening flag with them. */
  const [navigated, setNavigated] = useState(false);
  useEffect(() => {
    if (navigated || (room?.status !== "open" && !opening)) return;
    setNavigated(true);
    if (opening) {
      try { sessionStorage.setItem("ibal.broadcast.autoOpen", "1"); } catch { /* private mode */ }
    }
    go("live/room/seminar");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room?.status, opening]);

  /* the link this door hands onward — the sharer's own code rides it,
     and while a hall is open the Stream ID names the gathering */
  const shareURL = buildShareLink({ ref: myShareCode(user), streamId: room?.streamId });

  /* SHARE — the native sheet when the hand takes it; the clipboard
     when it does not; the full link shown when neither is possible.
     A silent catch is how a "working" button earns the reputation
     of a broken one. */
  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: SEMINAR.title, text: SEMINAR.tagline, url: shareURL });
        return;
      }
    } catch { /* the share was declined or could not open — the link still leaves by hand */ }
    await copyLink();
  };

  /* WHATSAPP — the invite is already written when the chat opens */
  const shareWhatsApp = () => {
    openWhatsApp({ ref: myShareCode(user), streamId: room?.streamId, live: room?.status === "open" });
    toast("WhatsApp opens with the invite written — pick the chat and send", "noor");
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareURL);
      toast("The public link is on your clipboard — anyone with it watches without an account", "noor");
    } catch {
      if (legacyCopy(shareURL)) {
        toast("The public link is on your clipboard — anyone with it watches without an account", "noor");
      } else {
        /* the clipboard refused — the link is still shown in full */
        toast(`Copy it by hand: ${shareURL}`, "ok");
      }
    }
  };

  const calendar = () => {
    const dt = (t: number) => new Date(t).toISOString().replace(/[-:]/g, "").replace(/\.000/, "");
    const end = startsAt + 2 * 3600000;
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//IBAL//Seminar//EN", "BEGIN:VEVENT",
      `UID:ibal-seminar-${startsAt}@ibal.app`,
      `DTSTAMP:${dt(Date.now())}`, `DTSTART:${dt(startsAt)}`, `DTEND:${dt(end)}`,
      `SUMMARY:${SEMINAR.title} — IBAL`,
      `DESCRIPTION:${SEMINAR.tagline.replace(/,/g, "\\,")}`,
      "LOCATION:IBAL — the live hall, ibal-academy.vercel.app/seminar",
      "BEGIN:VALARM", "TRIGGER:-PT30M", "ACTION:DISPLAY", "DESCRIPTION:The seminar begins in half an hour", "END:VALARM",
      "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    try {
      const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = "ibal-seminar.ics";
      /* an unappended anchor is a download some engines quietly
         ignore — the anchor rides the document, then leaves */
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast("The evening is in your calendar — the bell rings half an hour before", "noor");
    } catch { /* the download was declined — the seat is still held */ }
  };

  /* ---- THE PRE-FLIGHT — Instagram's own law, held at the door ----
     GO LIVE opens the CAMERA first, the host sees themself before
     the hall does, and the hall itself opens only when they say so.
     The failure speaks its real reason, held on the desk until it
     is fixed — a transient toast is how a host gets stranded. */
  const [preflight, setPreflight] = useState(false);
  const preflightVideoRef = useRef<HTMLVideoElement | null>(null);
  /* this door lit the camera — only its owner puts it out (the rig
     is single-owner; a camera the hall inherits survives the walk) */
  const rigMineRef = useRef(false);
  const goingToHallRef = useRef(false);
  const [mic, setMic] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [shareOn, setShareOn] = useState(false);
  const [rigError, setRigError] = useState<string | null>(null);

  const startPreflight = async () => {
    if (rigBusy) return;
    setRigBusy(true);
    setRigError(null);
    if (!rigStreamRef()) rigMineRef.current = true;
    const s = await rigStart();
    setRigBusy(false);
    if (!s) {
      const why = rigSnapshot().error ?? "The camera and microphone must open before the hall does";
      setRigError(why);
      toast(why, "ok");
      return;
    }
    setPreflight(true);
  };

  /* NOT YET — the host walks back: the camera this door lit dies
     here, honestly and immediately */
  const notYet = () => {
    if (rigMineRef.current) { rigStop(); rigMineRef.current = false; }
    setPreflight(false);
  };

  /* GO LIVE — the hall inherits the camera the pre-flight lit */
  const openTheHall = () => {
    goingToHallRef.current = true;
    playSound("live.join");
    setOpening(true);
    toast("You are LIVE — the hall hears you now", "live");
  };

  /* the door closes — a camera it lit and did not hand to the hall
     never outlives it (no orphan cameras behind a closed door) */
  useEffect(() => () => {
    if (rigMineRef.current && !goingToHallRef.current) {
      rigStop();
      rigMineRef.current = false;
    }
  }, []);

  /* the pre-flight's switches follow the rig's truth */
  useEffect(() => {
    if (rig.status === "live") {
      setCamOn(rig.hasVideo && rig.videoOn);
      setMic(rig.micOn);
      setShareOn(rig.sharing);
    }
  }, [rig.status, rig.hasVideo, rig.videoOn, rig.micOn, rig.sharing]);

  /* the pre-flight's preview — the host's own eye, muted */
  useEffect(() => {
    const el = preflightVideoRef.current;
    if (!el) return;
    const stream = rigStreamRef();
    if (!stream) { el.srcObject = null; return; }
    if (el.srcObject !== stream) el.srcObject = stream;
    el.muted = true;
    el.play().catch(() => { /* the preview needs no sound */ });
  }, [preflight, rig.status, rig.hasVideo, rig.videoOn, rig.sharing]);

  const toggleMic = () => {
    const next = !mic;
    setMic(next);
    playSound(next ? "live.mic" : "live.mic.off");
    if (rig.status === "live") rigSetMic(next);
    toast(next ? "Your microphone is live" : "Your microphone rests — the hall still sees you", "ok");
  };

  const toggleCam = () => {
    const next = !camOn;
    if (!next) {
      setCamOn(false);
      if (rig.status === "live") rigSetVideo(false);
      toast("Camera rests — your voice carries the hall", "ok");
      return;
    }
    setCamOn(true);
    if (rig.status === "live") rigSetVideo(true);
    toast("Camera on — this is what the hall will see", "noor");
  };

  const toggleShare = async () => {
    if (shareOn) {
      stopScreenShare();
      toast("Screen share ended — the camera returns", "ok");
      return;
    }
    const ok = await rigShareScreen();
    toast(ok ? "Your screen is shared — the hall follows it" : "The share was declined — the camera keeps the stage", ok ? "noor" : "ok");
  };

  return (
    <div className="flex flex-col gap-10 pt-1">
      {/* the door card */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: DUR.cinematic, ease: EASE.rise }}
        className="glass grain relative overflow-hidden rounded-[var(--r-lg)] px-6 py-8 sm:px-10 sm:py-12"
      >
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute left-[-8%] top-[-20%] h-[60%] w-[50%] rounded-full opacity-30" style={{ background: "rgba(239,230,209,0.5)", filter: "blur(60px)" }} />
          <div className="absolute right-[-6%] bottom-[-30%] h-[55%] w-[45%] rounded-full opacity-20" style={{ background: "rgba(183,169,216,0.55)", filter: "blur(70px)" }} />
        </div>
        <div className="relative flex flex-col items-start gap-6">
          <ExperimentalBanner />
          <Chip tone="noor">{room?.status === "ended" || afterClose ? "THE GATHERING CLOSED — THE REPLAY RESTS WITH THE HOST" : beforeHour ? "TONIGHT · THE SEMINAR" : "THE HOUR HAS COME — THE HALL AWAITS ITS HOST"}</Chip>
          {guest && (
            <button
              onClick={() => setAuthOpen(true)}
              className="mono rounded-full border border-[rgba(239,230,209,0.3)] px-4 py-2.5 text-[0.56rem] tracking-[0.14em] text-[var(--l-60)] transition-colors hover:text-[var(--noor)]"
            >
              SIGN IN — YOUR VOICE FOR THE EVENING
            </button>
          )}
          <h1 className="serif text-[length:var(--t-h1)] leading-[1.08] text-[var(--l-100)]">{SEMINAR.title}</h1>
          <p className="ar text-[1.05rem] leading-[1.7] text-[var(--noor)]" dir="rtl">{SEMINAR.titleAr}</p>
          <p className="max-w-[56ch] text-[0.95rem] leading-[1.85] text-[var(--l-60)]">{SEMINAR.tagline}</p>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5">
            <span className="mono flex items-center gap-2 text-[0.58rem] tracking-[0.14em] text-[var(--l-40)]">
              <CalendarDays size={13} color="var(--noor)" /> {SEMINAR.dateLabel.toUpperCase()}
            </span>
            <span className="mono flex items-center gap-2 text-[0.58rem] tracking-[0.14em] text-[var(--l-40)]">
              <Clock size={13} color="var(--noor)" /> {SEMINAR.timeLabel.toUpperCase()}
            </span>
            <span className="mono flex items-center gap-2 text-[0.58rem] tracking-[0.14em] text-[var(--l-40)]">
              <Users size={13} color="var(--noor)" /> OPEN TO EVERYONE · NO ACCOUNT TO WATCH
            </span>
          </div>

          {/* the countdown — honest numbers, alive every second */}
          {beforeHour && (
            <div className="mt-2 grid w-full max-w-[440px] grid-cols-4 gap-3">
              {([["DAYS", c.days], ["HOURS", c.hours], ["MINUTES", c.minutes], ["SECONDS", c.seconds]] as const).map(([label, n]) => (
                <div key={label} className="glass glass--veil flex flex-col items-center rounded-[var(--r-md)] py-4">
                  <span className="serif text-[1.9rem] leading-none text-[var(--noor-deep)]">{String(n).padStart(2, "0")}</span>
                  <span className="mono mt-2 text-[0.5rem] tracking-[0.18em] text-[var(--l-20)]">{label}</span>
                </div>
              ))}
            </div>
          )}

          {/* the host's way in — the only door that opens the hall */}
          {hostCapable && !afterClose && (
            <div className="flex w-full flex-col gap-3 rounded-[var(--r-md)] p-5" style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.25)", background: "rgba(239,230,209,0.04)" }}>
              <p className="mono text-[0.54rem] tracking-[0.16em] text-[var(--noor)]">THE HOST&apos;S DESK · TONIGHT&apos;S BROADCAST</p>
              <p className="text-[0.86rem] leading-[1.65] text-[var(--l-60)]">
                Your account can open the hall. The camera opens first — you see yourself before the hall does, and the room opens only when you say GO LIVE. The red lamp is never decorative.
              </p>
              <button
                onClick={startPreflight}
                disabled={rigBusy}
                className="mono flex min-h-[52px] w-fit items-center justify-center gap-2 rounded-full px-7 text-[0.62rem] tracking-[0.16em] text-black transition-transform active:scale-[0.98] disabled:opacity-60"
                style={{ background: "var(--live)" }}
              >
                <Radio size={13} /> {rigBusy ? "ASKING THE CAMERA…" : "GO LIVE — SEE YOURSELF FIRST"}
              </button>
              {rigError && (
                <div className="flex flex-col gap-2.5 rounded-[var(--r-sm)] p-4" style={{ boxShadow: "inset 0 0 0 1px rgba(255,107,107,0.4)", background: "rgba(255,107,107,0.07)" }}>
                  <p className="text-[0.82rem] leading-[1.6] text-[var(--warn)]">{rigError}</p>
                  <button
                    onClick={startPreflight}
                    disabled={rigBusy}
                    className="mono w-fit rounded-full border border-[rgba(239,230,209,0.35)] px-4 py-2 text-[0.56rem] tracking-[0.14em] text-[var(--l-80)] transition-colors hover:text-[var(--l-100)] disabled:opacity-60"
                  >
                    ASK THE CAMERA AGAIN
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="mt-1 flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:flex-wrap">
            {beforeHour && (
              <button
                onClick={() => { toggleSave("seminar-seat", "Seminar seat held"); toast(saved["seminar-seat"] ? "The seat is already held — the bell rings when the hall opens" : "Seat held — your bell rings when the hall opens", "noor"); }}
                className="mono flex min-h-[52px] items-center justify-center gap-2 rounded-full px-7 text-[0.62rem] tracking-[0.16em] text-black transition-transform active:scale-[0.98]"
                style={{ background: "var(--l-100)" }}
              >
                {saved["seminar-seat"] ? "SEAT HELD — SEE YOU TONIGHT" : "HOLD MY SEAT"}
              </button>
            )}
            <button
              onClick={share}
              className="mono flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-[rgba(239,230,209,0.3)] px-7 text-[0.62rem] tracking-[0.16em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]"
            >
              <Share2 size={13} /> SHARE THE LINK
            </button>
            <button
              onClick={shareWhatsApp}
              aria-label="Invite on WhatsApp — the message is written and ready"
              className="mono flex min-h-[52px] items-center justify-center gap-2 rounded-full border px-7 text-[0.62rem] tracking-[0.16em] transition-colors hover:opacity-90"
              style={{ borderColor: "rgba(37,211,102,0.45)", color: "rgba(37,211,102,0.95)", background: "rgba(37,211,102,0.06)" }}
            >
              <MessageCircle size={13} /> WHATSAPP
            </button>
            <button
              onClick={copyLink}
              className="mono flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-[rgba(239,230,209,0.3)] px-7 text-[0.62rem] tracking-[0.16em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]"
            >
              <Link2 size={13} /> {shareURL.replace("https://", "").replace("ibal-academy.vercel.app", "ibal")}
            </button>
            {beforeHour && (
              <button
                onClick={calendar}
                className="mono flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-[rgba(239,230,209,0.3)] px-7 text-[0.62rem] tracking-[0.16em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]"
              >
                <CalendarDays size={13} /> ADD TO CALENDAR
              </button>
            )}
          </div>
        </div>
      </motion.div>

      {/* the host of the evening — the real one, no invented scholars */}
      <section>
        <SectionTitle kicker="THE VOICE OF THE EVENING" title="The host" />
        <div className="glass grain flex items-start gap-4 rounded-[var(--r-md)] p-5">
          <Avatar initials="IB" size={44} tone="noor" />
          <div className="min-w-0">
            <p className="text-[0.95rem] font-medium text-[var(--l-100)]">The IBAL Academy hosts</p>
            <p className="mono mt-1 text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">THE OFFICIAL BROADCAST ACCOUNT · TONIGHT</p>
            <p className="mt-2.5 text-[0.85rem] leading-[1.7] text-[var(--l-40)]">
              One evening, one room, one microphone. The broadcast opens from the Academy&apos;s official host account — when the lamp turns red, the hall is live and every hand with the link may watch.
            </p>
          </div>
        </div>
      </section>

      {/* the evening's shape */}
      <section>
        <SectionTitle kicker="HOW THE EVENING MOVES" title="The evening's shape" />
        <div className="flex flex-col gap-2.5">
          {SEMINAR.schedule.map((it) => (
            <div key={it.at} className="glass glass--veil flex items-center gap-4 rounded-[var(--r-md)] px-5 py-4">
              <span className="mono w-[64px] shrink-0 text-[0.62rem] tracking-[0.1em] text-[var(--noor-deep)]">{it.at}</span>
              <div className="min-w-0 flex-1">
                <p className="text-[0.92rem] font-medium text-[var(--l-100)]">{it.title}</p>
                <p className="mono mt-1 text-[0.52rem] tracking-[0.12em] text-[var(--l-20)]">{it.note.toUpperCase()}</p>
              </div>
              {it.live && <Chip tone="live">LIVE</Chip>}
            </div>
          ))}
        </div>
      </section>

      {/* the evening's shape, said plainly — no projected crowds */}
      <section>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <StatNum n="1" l="ROOM — EVERYONE IN IT TOGETHER" />
          <StatNum n={String(SEMINAR.schedule.length)} l="MOVEMENTS OF THE EVENING" />
          <StatNum n="0" l="COST — ALWAYS" />
        </div>
      </section>

      <p className="mono pb-4 text-center text-[0.54rem] leading-[1.9] tracking-[0.2em] text-[var(--l-20)]">
        {SEMINAR.footer.toUpperCase()}
      </p>

      {/* the door keeps its own sign-in — a guest with an account should
          not have to leave the seminar to find it */}
      <AuthSheet open={authOpen} onClose={() => setAuthOpen(false)} intent="Take your seat with your voice" />

      {/* ============ THE PRE-FLIGHT — see yourself before the hall does ============
          The door becomes the camera's own page: the host checks their
          light with live mic/cam/share controls, and the hall itself
          opens only when they say GO LIVE. Until then no one is told. */}
      <AnimatePresence>
        {preflight && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: DUR.swift }}
            className="fixed inset-0 z-[80] flex flex-col overflow-hidden bg-[var(--s-void)]"
            role="dialog"
            aria-label="Pre-flight — your camera, before the hall opens"
          >
            <video
              ref={preflightVideoRef}
              autoPlay
              playsInline
              muted
              className="absolute inset-0 h-full w-full object-cover"
              aria-label="Your camera, before the hall opens"
            />
            <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(2,2,3,0.52) 0%, transparent 30%, transparent 62%, rgba(2,2,3,0.82) 100%)" }} />

            <div className="relative flex h-full flex-col items-center justify-between gap-6 px-6 pb-8 pt-[max(28px,env(safe-area-inset-top))] lg:pb-10">
              <div className="flex flex-col items-center gap-3 text-center">
                <span className="mono rounded-full px-3.5 py-2.5 text-[0.56rem] tracking-[0.18em]" style={{ background: "rgba(0,0,0,0.45)", backdropFilter: "blur(10px)", color: "var(--l-80)" }}>
                  THE DOOR WAITS — SEE YOURSELF FIRST
                </span>
                {rig.status === "starting" && (
                  <p className="mono text-[0.54rem] tracking-[0.18em] text-[var(--l-60)]">THE CAMERA IS OPENING…</p>
                )}
                {rig.status === "live" && rig.hasVideo && rig.videoOn && !shareOn && (
                  <p className="mono text-[0.54rem] tracking-[0.18em] text-[var(--ok)]">THIS IS WHAT THE HALL WILL SEE</p>
                )}
                {rig.status === "live" && shareOn && (
                  <p className="mono text-[0.54rem] tracking-[0.18em] text-[var(--ok)]">YOUR SCREEN CARRIES THE HALL — THE CAMERA RESTS BESIDE IT</p>
                )}
                {rig.status === "live" && (!rig.hasVideo || !rig.videoOn) && !shareOn && (
                  <p className="mono text-[0.54rem] tracking-[0.18em] text-[var(--l-40)]">THE CAMERA RESTS — YOUR VOICE CARRIES THE HALL</p>
                )}
                {rig.status === "error" && rig.error && (
                  <div className="mt-2 flex max-w-[46ch] flex-col gap-2.5 rounded-[var(--r-sm)] p-4" style={{ boxShadow: "inset 0 0 0 1px rgba(255,107,107,0.4)", background: "rgba(0,0,0,0.55)", backdropFilter: "blur(10px)" }}>
                    <p className="text-[0.82rem] leading-[1.6] text-[var(--warn)]">{rig.error}</p>
                    <button
                      onClick={() => { void rigStart(); }}
                      className="mono w-fit rounded-full border border-[rgba(239,230,209,0.35)] px-4 py-2 text-[0.56rem] tracking-[0.14em] text-[var(--l-80)] transition-colors hover:text-[var(--l-100)]"
                    >
                      ASK THE CAMERA AGAIN
                    </button>
                  </div>
                )}
              </div>

              <div className="flex w-full max-w-[420px] flex-col items-center gap-5">
                <div className="text-center">
                  <p className="serif text-[1.2rem] text-[var(--l-100)]">{SEMINAR.title}</p>
                  <p className="mono mt-2 text-[0.52rem] tracking-[0.16em] text-[var(--l-40)]">{SEMINAR.timeLabel.toUpperCase()} · {(user?.name ?? "THE HOST").toUpperCase()} HOLDS THE DESK</p>
                </div>
                <button
                  onClick={openTheHall}
                  className="mono relative min-h-[52px] w-full rounded-full text-[0.62rem] tracking-[0.16em] text-black transition-all duration-300 hover:scale-[1.01] active:scale-[0.99]"
                  style={{ background: "var(--live)", boxShadow: "0 0 40px -8px rgba(226,138,118,0.7)" }}
                >
                  GO LIVE — OPEN THE HALL
                </button>
                <div className="flex items-center gap-2.5">
                  <PreflightButton label={mic ? "Mute microphone" : "Unmute microphone"} active={mic} onClick={toggleMic}>
                    {mic ? <Mic size={16} strokeWidth={1.7} /> : <MicOff size={16} strokeWidth={1.7} />}
                  </PreflightButton>
                  <PreflightButton label={camOn ? "Camera rests" : "Camera on"} active={camOn} onClick={toggleCam}>
                    {camOn ? <Camera size={16} strokeWidth={1.7} /> : <CameraOff size={16} strokeWidth={1.7} />}
                  </PreflightButton>
                  <PreflightButton label={shareOn ? "Stop sharing your screen" : "Share your screen"} active={shareOn} onClick={() => { void toggleShare(); }}>
                    <MonitorUp size={16} strokeWidth={1.7} />
                  </PreflightButton>
                  <span className="mx-0.5 h-6 w-px bg-[rgba(255,255,255,0.12)]" aria-hidden />
                  <button
                    onClick={notYet}
                    className="mono flex min-h-[44px] items-center rounded-full px-4 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
                    style={{ boxShadow: "inset 0 0 0 1px var(--l-10)" }}
                  >
                    NOT YET
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* the pre-flight's own round switch — the same geometry the
   classroom's desk holds, so one muscle memory serves both rooms */
function PreflightButton({
  label, active, onClick, children,
}: {
  label: string; active?: boolean; onClick: () => void; children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className="relative flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgba(255,255,255,0.08)] active:scale-[0.94]"
      style={active
        ? { background: "rgba(239,230,209,0.1)", color: "var(--noor)", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.3)" }
        : { color: "var(--l-60)" }}
    >
      {children}
    </button>
  );
}
