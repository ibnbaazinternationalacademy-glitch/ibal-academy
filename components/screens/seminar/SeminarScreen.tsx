"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CalendarDays, Clock, Share2, Users } from "lucide-react";
import { DUR, EASE } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { PEOPLE, SEMINAR } from "@/lib/data-core";
import { Avatar, Chip } from "@/components/ui/controls";
import { SectionTitle, StatNum } from "@/components/app/kit";

/* ============================================================
   THE SEMINAR — the event page.
   One page that answers a stranger's three questions: what
   is happening, who is speaking, and how do I get in. The
   countdown tells the truth; the join button opens the room
   when the hour arrives — and before it, it holds your seat.
   ============================================================ */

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
  const { go, toast, saved, toggleSave } = useIBAL();
  const [now, setNow] = useState(Date.now());
  const [joined, setJoined] = useState(false);

  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, []);

  const startsAt = SEMINAR.startsAt;
  const live = now >= startsAt && now < startsAt + 2 * 3600000;
  const ended = now >= startsAt + 2 * 3600000;
  const c = countdownParts(startsAt - now);

  const share = async () => {
    const link = "https://ibal.app/seminar";
    try {
      if (navigator.share) await navigator.share({ title: SEMINAR.title, text: SEMINAR.tagline, url: link });
      else {
        await navigator.clipboard.writeText(`${SEMINAR.title} — ${link}`);
        toast("The invitation is in your hand — paste it anywhere", "noor");
      }
    } catch { /* the hand declined — no noise */ }
  };

  /* add to calendar — a real file, in the hour the hand lives in */
  const calendar = () => {
    const dt = (t: number) => new Date(t).toISOString().replace(/[-:]/g, "").replace(/\.000/, "");
    const end = SEMINAR.startsAt + 2 * 3600000;
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//IBAL//Seminar//EN", "BEGIN:VEVENT",
      `UID:ibal-seminar-${SEMINAR.startsAt}@ibal.app`,
      `DTSTAMP:${dt(Date.now())}`, `DTSTART:${dt(SEMINAR.startsAt)}`, `DTEND:${dt(end)}`,
      `SUMMARY:${SEMINAR.title} — IBAL`,
      `DESCRIPTION:${SEMINAR.tagline.replace(/,/g, "\\,")}`,
      "LOCATION:IBAL — the live hall",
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
      toast("The evening is in your calendar — a reminder rings half an hour before", "noor");
    } catch { /* the download was declined — the seat is still held */ }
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
          <Chip tone="noor">{ended ? "THE GATHERING CLOSED" : live ? "LIVE NOW — THE HALL IS OPEN" : "THE SEMINAR · COMING SOON"}</Chip>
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
              <Users size={13} color="var(--noor)" /> {SEMINAR.seatsExpected} SEATS EXPECTED
            </span>
          </div>

          {/* the countdown — honest numbers, alive every second */}
          {!live && !ended && (
            <div className="mt-2 grid w-full max-w-[440px] grid-cols-4 gap-3">
              {([["DAYS", c.days], ["HOURS", c.hours], ["MINUTES", c.minutes], ["SECONDS", c.seconds]] as const).map(([label, n]) => (
                <div key={label} className="glass glass--veil flex flex-col items-center rounded-[var(--r-md)] py-4">
                  <span className="serif text-[1.9rem] leading-none text-[var(--noor-deep)]">{String(n).padStart(2, "0")}</span>
                  <span className="mono mt-2 text-[0.5rem] tracking-[0.18em] text-[var(--l-20)]">{label}</span>
                </div>
              ))}
            </div>
          )}

          <div className="mt-1 flex w-full flex-col gap-3 sm:flex-row sm:items-center">
            <button
              onClick={() => {
                if (live) { go("live/room"); return; }
                setJoined(true);
                toggleSave("seminar-seat", "Seminar seat held");
                toast(joined ? "Your seat is already held — we will ring your bell" : "Seat held — your bell rings when the hall opens", "noor");
              }}
              className="mono flex min-h-[52px] items-center justify-center gap-2 rounded-full px-7 text-[0.62rem] tracking-[0.16em] text-black transition-transform active:scale-[0.98]"
              style={{ background: live ? "var(--live)" : "var(--l-100)", boxShadow: "0 0 40px -10px rgba(239,230,209,0.5)" }}
            >
              {live ? "ENTER THE HALL NOW" : joined || saved["seminar-seat"] ? "SEAT HELD — REMIND ME IS ON" : "HOLD MY SEAT"}
            </button>
            <button
              onClick={share}
              className="mono flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-[rgba(239,230,209,0.3)] px-7 text-[0.62rem] tracking-[0.16em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.08)]"
            >
              <Share2 size={13} /> INVITE SOMEONE
            </button>
            {!ended && (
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

      {/* the speakers */}
      <section>
        <SectionTitle kicker="THE VOICES OF THE EVENING" title="Speakers" />
        <div className="grid gap-3 sm:grid-cols-2">
          {SEMINAR.speakers.map((s) => {
            const p = PEOPLE[s.id];
            return (
              <div key={s.id} className="glass grain flex items-start gap-4 rounded-[var(--r-md)] p-5">
                <Avatar initials={p.initials} size={44} tone="noor" />
                <div className="min-w-0">
                  <p className="text-[0.95rem] font-medium text-[var(--l-100)]">{p.name}</p>
                  <p className="mono mt-1 text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">{s.role.toUpperCase()}</p>
                  <p className="mt-2.5 text-[0.85rem] leading-[1.7] text-[var(--l-40)]">{s.topic}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* the evening's shape */}
      <section>
        <SectionTitle kicker="HOW THE EVENING MOVES" title="Schedule" />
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

      {/* the quiet numbers */}
      <section>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatNum n={SEMINAR.seatsExpected.toLocaleString()} l="SEATS EXPECTED" />
          <StatNum n={SEMINAR.institutions} l="INSTITUTIONS JOINING" />
          <StatNum n={SEMINAR.languages} l="LANGUAGES SERVED" />
          <StatNum n="0" l="COST — ALWAYS" />
        </div>
      </section>

      <p className="mono pb-4 text-center text-[0.54rem] leading-[1.9] tracking-[0.2em] text-[var(--l-20)]">
        {SEMINAR.footer.toUpperCase()}
      </p>
    </div>
  );
}
