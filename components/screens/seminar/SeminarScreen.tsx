"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CalendarDays, Clock, Link2, Radio, Share2, Users } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { can } from "@/lib/roles";
import { play as playSound } from "@/lib/audio";
import { SEMINAR } from "@/lib/data-core";
import { Chip, Avatar } from "@/components/ui/controls";
import { SectionTitle, StatNum } from "@/components/app/kit";
import { listenRoom, type RoomState } from "@/lib/liveBus";
import { rigStart, rigSnapshot, subscribeRig, type RigState } from "@/lib/broadcast";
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

const PUBLIC_URL = "https://ibal-academy.vercel.app/seminar";

const countdownParts = (ms: number) => {
  const clamped = Math.max(0, ms);
  return {
    days: Math.floor(clamped / 86400000),
    hours: Math.floor((clamped % 86400000) / 3600000),
    minutes: Math.floor((clamped % 3600000) / 60000),
    seconds: Math.floor((clamped % 60000) / 1000),
  };
};

export default function SeminarScreen() {
  const { go, toast, saved, toggleSave, user } = useIBAL();
  const [now, setNow] = useState(() => Date.now());
  const [room, setRoom] = useState<RoomState | null>(null);
  /* the host pressed GO LIVE — the rig is live, the room opens as
     the broadcast screen arrives */
  const [opening, setOpening] = useState(false);
  const [rigBusy, setRigBusy] = useState(false);
  const [, setRig] = useState<RigState | null>(null);
  const hostCapable = can(user?.role, "host.live");
  const [authOpen, setAuthOpen] = useState(false);
  const guest = !user;

  useEffect(() => subscribeRig(setRig), []);

  /* the room's truth, watched without joining — no presence, no
     heartbeat, the viewer count stays what it truly is */
  useEffect(() => listenRoom("live:seminar", (s) => setRoom(s)), []);

  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, []);

  const startsAt = SEMINAR.startsAt;
  const beforeHour = now < startsAt;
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

  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: SEMINAR.title, text: SEMINAR.tagline, url: PUBLIC_URL });
      else {
        await navigator.clipboard.writeText(PUBLIC_URL);
        toast("The link is in your hand — anyone with it watches without an account", "noor");
      }
    } catch { /* the hand declined — no noise */ }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(PUBLIC_URL);
      toast("The public link is on your clipboard", "noor");
    } catch { /* no clipboard on this hand */ }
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
      a.click();
      URL.revokeObjectURL(url);
      toast("The evening is in your calendar — the bell rings half an hour before", "noor");
    } catch { /* the download was declined — the seat is still held */ }
  };

  /* the host's own GO LIVE — the camera opens first; the room
     follows only if the camera truly granted it. The failure
     speaks its real reason, held on the desk until it is fixed
     — a transient toast is how a host gets stranded. */
  const [rigError, setRigError] = useState<string | null>(null);
  const goLive = async () => {
    if (rigBusy) return;
    setRigBusy(true);
    setRigError(null);
    const s = await rigStart();
    setRigBusy(false);
    if (!s) {
      const why = rigSnapshot().error ?? "The camera and microphone must open before the hall does";
      setRigError(why);
      toast(why, "ok");
      return;
    }
    playSound("live.join");
    setOpening(true);
    toast("You are LIVE — the hall hears you now", "live");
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
          <Chip tone="noor">{room?.status === "ended" ? "THE GATHERING CLOSED" : beforeHour ? "TONIGHT · THE SEMINAR" : "THE HOUR HAS COME — THE HALL AWAIT ITS HOST"}</Chip>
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
          {hostCapable && (
            <div className="flex w-full flex-col gap-3 rounded-[var(--r-md)] p-5" style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.25)", background: "rgba(239,230,209,0.04)" }}>
              <p className="mono text-[0.54rem] tracking-[0.16em] text-[var(--noor)]">THE HOST&apos;S DESK · TONIGHT&apos;S BROADCAST</p>
              <p className="text-[0.86rem] leading-[1.65] text-[var(--l-60)]">
                Your account can open the hall. The camera and microphone are asked first — the room opens only when they truly grant it; the red lamp is never decorative.
              </p>
              <button
                onClick={goLive}
                disabled={rigBusy}
                className="mono flex min-h-[52px] w-fit items-center justify-center gap-2 rounded-full px-7 text-[0.62rem] tracking-[0.16em] text-black transition-transform active:scale-[0.98] disabled:opacity-60"
                style={{ background: "var(--live)" }}
              >
                <Radio size={13} /> {rigBusy ? "ASKING THE CAMERA…" : "GO LIVE — OPEN THE HALL"}
              </button>
              {rigError && (
                <div className="flex flex-col gap-2.5 rounded-[var(--r-sm)] p-4" style={{ boxShadow: "inset 0 0 0 1px rgba(255,107,107,0.4)", background: "rgba(255,107,107,0.07)" }}>
                  <p className="text-[0.82rem] leading-[1.6] text-[var(--warn)]">{rigError}</p>
                  <button
                    onClick={goLive}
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
              onClick={copyLink}
              className="mono flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-[rgba(239,230,209,0.3)] px-7 text-[0.62rem] tracking-[0.16em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]"
            >
              <Link2 size={13} /> {PUBLIC_URL.replace("https://", "")}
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
    </div>
  );
}
