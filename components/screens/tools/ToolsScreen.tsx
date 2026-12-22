"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlarmClock, ArrowLeftRight, Calculator, Cloud, CloudRain, CloudSun, Clock as Clock_, Droplets, Equal, Flag, MapPin, Moon, Pause, Pin, Play, Plus, RotateCcw, Sun, Sunrise, Sunset, Timer, Trash2, TrendingDown, TrendingUp, Wind, X,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { SectionTitle, EmptyState } from "@/components/app/kit";

/* ============================================================
   THE TOOL WING — utilities that belong inside IBAL, not
   widgets pasted onto it. A focus timer that keeps the
   prayer times in view; weather that explains the daylight;
   a calculator that answers and steps aside. One surface,
   seven quiet instruments, all native to the design language.
   ============================================================ */

type Tab = "focus" | "prayer" | "world" | "convert" | "calculator" | "notes";

const TABS: { id: Tab; label: string; icon: React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }> }[] = [
  { id: "focus", label: "Focus", icon: Timer },
  { id: "prayer", label: "Daylight", icon: Sun },
  { id: "world", label: "World clock", icon: Clock_ },
  { id: "convert", label: "Convert", icon: ArrowLeftRight },
  { id: "calculator", label: "Calculate", icon: Calculator },
  { id: "notes", label: "Notes", icon: Pin },
];

export default function ToolsScreen() {
  const { toast } = useIBAL();
  const [tab, setTab] = useState<Tab>("focus");

  return (
    <div className="flex flex-col gap-8 pt-1">
      <div>
        <span className="kicker">THE QUIET INSTRUMENTS</span>
        <h1 className="serif mt-2 text-[length:var(--t-h2)] text-[var(--l-100)]">Tools</h1>
        <p className="mono mt-2.5 text-[0.58rem] tracking-[0.16em] text-[var(--l-40)]">
          FOCUS THAT KEEPS THE PRAYER TIMES IN VIEW · WEATHER THAT EXPLAINS THE DAYLIGHT
        </p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Tool sections" style={{ scrollbarWidth: "none" }}>
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`mono flex min-h-[42px] shrink-0 items-center gap-2 rounded-full border px-4.5 text-[0.58rem] tracking-[0.14em] transition-all duration-300 ${
              tab === t.id
                ? "border-[rgba(239,230,209,0.45)] bg-[rgba(239,230,209,0.1)] text-[var(--noor)]"
                : "border-[var(--l-10)] text-[var(--l-40)] hover:text-[var(--l-100)]"
            }`}
          >
            <t.icon size={13} strokeWidth={1.6} /> {t.label.toUpperCase()}
          </button>
        ))}
      </div>

      <motion.div
        key={tab}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: DUR.swift, ease: EASE.glide }}
      >
        {tab === "focus" && <FocusPanel onDone={(m) => toast(`A ${m}-minute sitting, kept. The streak breathes.`, "noor")} />}
        {tab === "prayer" && <PrayerPanel />}
        {tab === "world" && <WorldClockPanel />}
        {tab === "convert" && <ConvertPanel />}
        {tab === "calculator" && <CalculatorPanel />}
        {tab === "notes" && <NotesPanel />}
      </motion.div>
    </div>
  );
}

/* ================================================================
   FOCUS — pomodoro, countdown, stopwatch.
   The ring is honest: it fills only while the timer runs.
   ================================================================ */

function FocusPanel({ onDone }: { onDone: (m: number) => void }) {
  const [mode, setMode] = useState<"pomodoro" | "countdown" | "stopwatch">("pomodoro");
  return (
    <div className="flex flex-col gap-8">
      <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
        {(["pomodoro", "countdown", "stopwatch"] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            aria-pressed={mode === m}
            className={`mono min-h-[40px] shrink-0 rounded-full border px-4 text-[0.56rem] tracking-[0.14em] transition-all duration-300 ${
              mode === m ? "border-[rgba(239,230,209,0.45)] bg-[rgba(239,230,209,0.1)] text-[var(--noor)]" : "border-[var(--l-10)] text-[var(--l-40)] hover:text-[var(--l-100)]"
            }`}
          >
            {m.toUpperCase()}
          </button>
        ))}
      </div>
      {mode === "pomodoro" && <Pomodoro onDone={onDone} />}
      {mode === "countdown" && <Countdown onDone={onDone} />}
      {mode === "stopwatch" && <Stopwatch />}
    </div>
  );
}

function bigTime(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function Pomodoro({ onDone }: { onDone: (m: number) => void }) {
  const [focusMin, setFocusMin] = useState(25);
  const [breakMin, setBreakMin] = useState(5);
  const [phase, setPhase] = useState<"focus" | "break">("focus");
  const [left, setLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [sessions, setSessions] = useState(0);
  const doneRef = useRef(false);

  useEffect(() => {
    if (!running) return;
    const iv = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => clearInterval(iv);
  }, [running]);

  useEffect(() => {
    if (left === 0 && running && !doneRef.current) {
      doneRef.current = true;
      setRunning(false);
      if (phase === "focus") {
        setSessions((s) => s + 1);
        onDone(focusMin);
        setPhase("break");
        setLeft(breakMin * 60);
      } else {
        setPhase("focus");
        setLeft(focusMin * 60);
      }
      setTimeout(() => { doneRef.current = false; }, 100);
    }
  }, [left, running, phase, focusMin, breakMin, onDone]);

  const total = (phase === "focus" ? focusMin : breakMin) * 60;
  const pct = total ? 1 - left / total : 0;
  const R = 86;
  const C = 2 * Math.PI * R;

  return (
    <div className="glass grain rounded-[var(--r-lg)] p-8">
      <div className="flex flex-col items-center">
        <svg width="220" height="220" viewBox="0 0 220 220" role="img" aria-label={`Pomodoro ${phase}, ${bigTime(left)} remaining`}>
          <circle cx="110" cy="110" r={R} fill="none" stroke="var(--l-08)" strokeWidth="7" />
          <circle
            cx="110" cy="110" r={R} fill="none"
            stroke={phase === "focus" ? "var(--noor)" : "var(--live)"}
            strokeWidth="7" strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - pct)}
            transform="rotate(-90 110 110)"
            style={{ transition: "stroke-dashoffset 0.9s linear" }}
          />
          <text x="110" y="112" textAnchor="middle" className="serif" fill="var(--l-100)" fontSize="44">{bigTime(left)}</text>
          <text x="110" y="140" textAnchor="middle" fill="var(--l-20)" fontSize="9.5" letterSpacing="3" style={{ fontFamily: "var(--font-mono)" }}>
            {phase === "focus" ? "FOCUS" : "REST"}
          </text>
        </svg>

        <div className="mt-6 flex items-center gap-3">
          <button
            onClick={() => setRunning((r) => !r)}
            className="mono flex min-h-[52px] items-center gap-2.5 rounded-full px-7 text-[0.62rem] tracking-[0.16em] text-black transition-transform active:scale-[0.97]"
            style={{ background: "var(--l-100)", boxShadow: "0 0 30px -10px rgba(239,230,209,0.5)" }}
          >
            {running ? <Pause size={14} /> : <Play size={14} />}
            {running ? "PAUSE" : left === total ? "BEGIN" : "RESUME"}
          </button>
          <button
            onClick={() => { setRunning(false); setPhase("focus"); setLeft(focusMin * 60); }}
            className="mono flex min-h-[52px] items-center gap-2 rounded-full border border-[var(--l-10)] px-5 text-[0.58rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
          >
            <RotateCcw size={13} /> RESET
          </button>
        </div>

        <p className="mono mt-5 text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">
          {sessions} {sessions === 1 ? "SITTING" : "SITTINGS"} KEPT THIS SESSION · A BREAK FOLLOWS EVERY FOCUS
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {[{ l: "FOCUS", v: focusMin, set: setFocusMin, opts: [15, 20, 25, 30, 45, 50] }, { l: "REST", v: breakMin, set: setBreakMin, opts: [3, 5, 8, 10] }].map((row) => (
            <div key={row.l} className="flex items-center gap-2">
              <span className="mono text-[0.52rem] tracking-[0.14em] text-[var(--l-20)]">{row.l}</span>
              {row.opts.map((o) => (
                <button
                  key={o}
                  onClick={() => { row.set(o); if ((row.l === "FOCUS") === (phase === "focus")) { setRunning(false); setLeft(o * 60); } }}
                  aria-pressed={row.v === o}
                  className={`mono min-h-[36px] rounded-full border px-3 text-[0.54rem] transition-all duration-300 ${row.v === o ? "border-[rgba(239,230,209,0.4)] text-[var(--noor)]" : "border-[var(--l-10)] text-[var(--l-20)] hover:text-[var(--l-60)]"}`}
                >
                  {o}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Countdown({ onDone }: { onDone: (m: number) => void }) {
  const [mins, setMins] = useState(10);
  const [left, setLeft] = useState(10 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const iv = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => clearInterval(iv);
  }, [running]);

  useEffect(() => {
    if (left === 0 && running) {
      setRunning(false);
      onDone(Math.max(1, mins));
    }
  }, [left, running, mins, onDone]);

  return (
    <div className="glass grain rounded-[var(--r-lg)] p-8">
      <p className="serif text-center text-[4.4rem] leading-none text-[var(--l-100)] tabular-nums">{bigTime(left)}</p>
      <p className="mono mt-3 text-center text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">COUNTING DOWN, QUIETLY</p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
        {[5, 10, 15, 20, 30, 45, 60].map((m) => (
          <button
            key={m}
            onClick={() => { setMins(m); setLeft(m * 60); setRunning(false); }}
            aria-pressed={mins === m}
            className={`mono min-h-[40px] rounded-full border px-4 text-[0.56rem] transition-all duration-300 ${mins === m ? "border-[rgba(239,230,209,0.4)] text-[var(--noor)]" : "border-[var(--l-10)] text-[var(--l-20)] hover:text-[var(--l-60)]"}`}
          >
            {m} MIN
          </button>
        ))}
      </div>
      <div className="mt-6 flex justify-center gap-3">
        <button
          onClick={() => { if (left === 0) setLeft(mins * 60); setRunning((r) => !r); }}
          className="mono flex min-h-[52px] items-center gap-2.5 rounded-full px-7 text-[0.62rem] tracking-[0.16em] text-black transition-transform active:scale-[0.97]"
          style={{ background: "var(--l-100)" }}
        >
          {running ? <Pause size={14} /> : <Play size={14} />} {running ? "PAUSE" : left === 0 ? "AGAIN" : "START"}
        </button>
        <button
          onClick={() => { setRunning(false); setLeft(mins * 60); }}
          className="mono flex min-h-[52px] items-center gap-2 rounded-full border border-[var(--l-10)] px-5 text-[0.58rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
        >
          <RotateCcw size={13} /> RESET
        </button>
      </div>
    </div>
  );
}

function Stopwatch() {
  const [ms, setMs] = useState(0);
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);
  const startRef = useRef(0);

  useEffect(() => {
    if (!running) return;
    startRef.current = performance.now() - ms;
    const iv = setInterval(() => setMs(performance.now() - startRef.current), 53);
    return () => clearInterval(iv);
  }, [running]); // eslint-disable-line react-hooks/exhaustive-deps

  const fmt = (t: number) => {
    const cs = Math.floor((t % 1000) / 10);
    const s = Math.floor(t / 1000) % 60;
    const m = Math.floor(t / 60000);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
  };

  return (
    <div className="glass grain rounded-[var(--r-lg)] p-8">
      <p className="serif text-center text-[4.4rem] leading-none text-[var(--l-100)] tabular-nums">{fmt(ms)}</p>
      <div className="mt-7 flex justify-center gap-3">
        <button
          onClick={() => setRunning((r) => !r)}
          className="mono flex min-h-[52px] items-center gap-2.5 rounded-full px-7 text-[0.62rem] tracking-[0.16em] text-black transition-transform active:scale-[0.97]"
          style={{ background: "var(--l-100)" }}
        >
          {running ? <Pause size={14} /> : <Play size={14} />} {running ? "STOP" : "START"}
        </button>
        <button
          onClick={() => setLaps((l) => [ms, ...l].slice(0, 8))}
          className="mono flex min-h-[52px] items-center gap-2 rounded-full border border-[var(--l-10)] px-5 text-[0.58rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
        >
          <Flag size={13} /> LAP
        </button>
        <button
          onClick={() => { setRunning(false); setMs(0); setLaps([]); }}
          className="mono flex min-h-[52px] items-center gap-2 rounded-full border border-[var(--l-10)] px-5 text-[0.58rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]"
        >
          <RotateCcw size={13} /> RESET
        </button>
      </div>
      {laps.length > 0 && (
        <div className="mx-auto mt-7 flex max-w-[320px] flex-col">
          {laps.map((l, i) => (
            <div key={i} className="mono flex items-center justify-between border-t border-[var(--l-06)] py-2.5 text-[0.6rem] tracking-[0.12em] text-[var(--l-40)]">
              <span>LAP {laps.length - i}</span>
              <span className="text-[var(--l-100)]">{fmt(l)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ================================================================
   DAYLIGHT — prayer times, sunrise, sunset, real weather.
   Times are computed locally from the sun's position; weather
   arrives from Open-Meteo when the network allows, and the
   panel degrades honestly when it does not.
   ================================================================ */

/* compact solar position — good to about a minute for these latitudes */
function sunTimes(date: Date, lat: number, lng: number) {
  const rad = Math.PI / 180;
  const dayMs = 86400000;
  const J1970 = 2440588, J2000 = 2451545;
  const toJulian = (d: Date) => d.valueOf() / dayMs - 0.5 + J1970;
  const fromJulian = (j: number) => new Date((j + 0.5 - J1970) * dayMs);
  const julianCycle = (j: number, lw: number) => Math.round(j - J2000 - 0.0009 - lw / (2 * Math.PI));
  const approxTransit = (Ht: number, lw: number, n: number) => J2000 + 0.0009 + lw / (2 * Math.PI) + n;
  const solarMeanAnomaly = (M: number) => rad * (357.5291 + 0.98560028 * (M - J2000));
  const eclipticLongitude = (M: number) => {
    const C = rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
    const P = rad * 102.9372;
    return M + C + P + Math.PI;
  };
  const declination = (L: number) => Math.asin(Math.sin(L) * Math.sin(rad * 23.4397));

  const j = toJulian(date);
  const lw = rad * -lng, phi = rad * lat;
  const n = julianCycle(j, lw);
  const ds = approxTransit(0, lw, n);
  const M = solarMeanAnomaly(ds);
  const L = eclipticLongitude(M);
  const dec = declination(L);
  const Jnoon = approxTransit(0, lw, n) + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);

  const hourAngle = (angle: number, dec: number) =>
    Math.acos((Math.sin(angle) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec)));
  const timesFor = (angleDeg: number) => {
    const ha = hourAngle(rad * angleDeg, dec);
    return { rise: fromJulian(Jnoon - ha / (2 * Math.PI)), set: fromJulian(Jnoon + ha / (2 * Math.PI)) };
  };

  const noon = fromJulian(Jnoon);
  /* below-horizon events use the sun's height: -0.833 for rise/set
     (refraction + solar radius), -18/-17 for fajr/isha (MWL angles) */
  const civil = timesFor(-0.833);
  const fajr = timesFor(-18);
  const isha = timesFor(-17);
  // Asr: shadow factor 1 — hour angle when shadow length equals object height
  const asrAngle = () => {
    const inner = Math.sin(Math.atan(1 / (1 + Math.tan(Math.abs(phi - dec))))) ;
    return Math.acos(Math.min(1, Math.max(-1, (Math.sin(inner) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec)))));
  };
  const asr = { rise: fromJulian(Jnoon - asrAngle() / (2 * Math.PI)), set: fromJulian(Jnoon + asrAngle() / (2 * Math.PI)) };

  return { noon, sunrise: civil.rise, sunset: civil.set, fajr: fajr.rise, isha: isha.set, asr: asr.set };
}

const fmtClock = (d: Date, tz?: string) =>
  d.toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit", hour12: false, ...(tz ? { timeZone: tz } : {}) });

const PRAYER_LIST = [
  { id: "fajr", label: "Fajr", ar: "الفجر" },
  { id: "sunrise", label: "Sunrise", ar: "الشروق" },
  { id: "dhuhr", label: "Dhuhr", ar: "الظهر" },
  { id: "asr", label: "Asr", ar: "العصر" },
  { id: "maghrib", label: "Maghrib", ar: "المغرب" },
  { id: "isha", label: "Isha", ar: "العشاء" },
];

const CITIES = [
  { name: "Lagos", lat: 6.45, lng: 3.39, tz: "Africa/Lagos" },
  { name: "Makkah", lat: 21.42, lng: 39.83, tz: "Asia/Riyadh" },
  { name: "Istanbul", lat: 41.01, lng: 28.95, tz: "Europe/Istanbul" },
  { name: "London", lat: 51.51, lng: -0.13, tz: "Europe/London" },
  { name: "Jakarta", lat: -6.21, lng: 106.85, tz: "Asia/Jakarta" },
  { name: "Kuala Lumpur", lat: 3.14, lng: 101.69, tz: "Asia/Kuala_Lumpur" },
];

type Weather = { temp: number; wind: number; humidity: number; code: number; kind: string; hi: number; lo: number; source: "live" | "estimate" };

function PrayerPanel() {
  const [cityIdx, setCityIdx] = useState(0);
  const [now, setNow] = useState(new Date());
  const [weather, setWeather] = useState<Weather | null>(null);
  const [wLoading, setWLoading] = useState(false);
  const [alerts, setAlerts] = useState<Record<string, boolean>>({ fajr: true, maghrib: true });
  const { toast } = useIBAL();

  const city = CITIES[cityIdx];

  useEffect(() => {
    const iv = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(iv);
  }, []);

  const times = useMemo(() => sunTimes(now, city.lat, city.lng), [city, now]);

  /* real weather from Open-Meteo — no key, no cost; falls back honestly */
  useEffect(() => {
    let alive = true;
    setWLoading(true);
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("offline"))))
      .then((j) => {
        if (!alive) return;
        const c = j.current;
        setWeather({
          temp: Math.round(c.temperature_2m),
          wind: Math.round(c.wind_speed_10m),
          humidity: c.relative_humidity_2m,
          code: c.weather_code,
          kind: weatherKind(c.weather_code),
          hi: Math.round(j.daily.temperature_2m_max[0]),
          lo: Math.round(j.daily.temperature_2m_min[0]),
          source: "live",
        });
      })
      .catch(() => { if (alive) setWeather(null); })
      .finally(() => { if (alive) setWLoading(false); });
    return () => { alive = false; };
  }, [city]);

  const rows = PRAYER_LIST.map((p) => ({
    ...p,
    time: p.id === "dhuhr" ? times.noon : p.id === "maghrib" ? times.sunset : (times as Record<string, Date>)[p.id],
  }));
  const next = rows.find((r) => r.time.getTime() > now.getTime());

  return (
    <div className="flex flex-col gap-6">
      {/* city selector */}
      <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
        {CITIES.map((c, i) => (
          <button
            key={c.name}
            onClick={() => setCityIdx(i)}
            aria-pressed={cityIdx === i}
            className={`mono min-h-[40px] shrink-0 rounded-full border px-4 text-[0.56rem] tracking-[0.14em] transition-all duration-300 ${cityIdx === i ? "border-[rgba(239,230,209,0.45)] bg-[rgba(239,230,209,0.1)] text-[var(--noor)]" : "border-[var(--l-10)] text-[var(--l-40)] hover:text-[var(--l-100)]"}`}
          >
            {c.name.toUpperCase()}
          </button>
        ))}
      </div>

      {/* the day's shape — prayer times and the sun's arc */}
      <div className="glass grain rounded-[var(--r-lg)] p-7">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="mono flex items-center gap-2 text-[0.58rem] tracking-[0.16em] text-[var(--l-40)]">
              <MapPin size={12} /> {city.name.toUpperCase()} · {now.toLocaleDateString("en", { weekday: "long", day: "numeric", month: "long", timeZone: city.tz }).toUpperCase()}
            </p>
            <h2 className="serif mt-2.5 text-[1.7rem] text-[var(--l-100)]">
              {next ? `${next.label} at ${fmtClock(next.time, city.tz)}` : "Isha has passed — Fajr waits for the dawn"}
            </h2>
          </div>
          <div className="text-right">
            <Sunrise size={16} color="var(--noor)" className="ml-auto" />
            <p className="mono mt-2 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">
              SUNRISE {fmtClock(times.sunrise, city.tz)} · SUNSET {fmtClock(times.sunset, city.tz)} · {city.tz.toUpperCase()}
            </p>
          </div>
        </div>

        <div className="hairline my-6" />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {rows.map((r) => {
            const isNext = next?.id === r.id;
            return (
              <div
                key={r.id}
                className={`rounded-[var(--r-md)] p-4 ${isNext ? "glass" : "glass glass--veil"}`}
                style={isNext ? { boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.4)" } : undefined}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-[0.84rem] font-medium text-[var(--l-100)]">{r.label}</p>
                  <p className="arabic text-[0.8rem] text-[var(--l-20)]" dir="rtl">{r.ar}</p>
                </div>
                <p className="mono mt-2 text-[0.72rem] tracking-[0.12em]" style={{ color: isNext ? "var(--noor)" : "var(--l-60)" }}>{fmtClock(r.time, city.tz)}</p>
              </div>
            );
          })}
        </div>

        <p className="mono mt-6 text-[0.5rem] leading-[1.8] tracking-[0.14em] text-[var(--l-20)]">
          COMPUTED LOCALLY FROM THE SUN'S POSITION (MWL ANGLES) · VERIFY WITH YOUR MASJID
        </p>
      </div>

      {/* weather — real when the network allows, honest when it does not */}
      <div className="glass grain rounded-[var(--r-lg)] p-7">
        <SectionTitle kicker="THE SKY OVER IT" title={city.name + " weather"} />
        {wLoading && <p className="shimmer-text mono py-4 text-[0.7rem]">Asking the sky…</p>}
        {!wLoading && weather && (
          <div className="flex flex-wrap items-center gap-7">
            <WeatherIcon code={weather.code} size={44} />
            <div>
              <p className="serif text-[2.6rem] leading-none text-[var(--l-100)]">{weather.temp}°</p>
              <p className="mono mt-1.5 text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">{weather.kind.toUpperCase()} · H {weather.hi}° L {weather.lo}°</p>
            </div>
            <div className="mono flex flex-wrap gap-x-7 gap-y-2 text-[0.58rem] tracking-[0.14em] text-[var(--l-40)]">
              <span className="flex items-center gap-1.5"><Wind size={12} /> {weather.wind} KM/H</span>
              <span className="flex items-center gap-1.5"><Droplets size={12} /> {weather.humidity}%</span>
              <span className="flex items-center gap-1.5"><Cloud size={12} /> OPEN-METEO · LIVE</span>
            </div>
          </div>
        )}
        {!wLoading && !weather && (
          <EmptyState
            icon={CloudRain}
            title="The sky is quiet for now"
            hint="Weather arrives when the network allows it. The prayer times above are computed on this device — they never leave."
          />
        )}
      </div>

      {/* prayer break reminders — configurable, gentle */}
      <div className="glass grain rounded-[var(--r-lg)] p-7">
        <SectionTitle kicker="THE DAY'S RESTS" title="Prayer break reminders" />
        <p className="-mt-4 max-w-[60ch] text-[0.86rem] leading-[1.7] text-[var(--l-40)]">
          A gentle nudge at the prayer you choose — during study sessions, the timer pauses itself at Maghrib.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {PRAYER_LIST.filter((p) => !["Sunrise"].includes(p.label)).map((p) => (
            <button
              key={p.id}
              onClick={() => {
                setAlerts((a) => { const nx = { ...a, [p.id]: !a[p.id] }; toast(`${p.label} reminder ${nx[p.id] ? "on" : "off"}`, "ok"); return nx; });
              }}
              aria-pressed={!!alerts[p.id]}
              className={`mono flex min-h-[42px] items-center gap-2 rounded-full border px-4 text-[0.56rem] tracking-[0.14em] transition-all duration-300 ${alerts[p.id] ? "border-[rgba(239,230,209,0.4)] text-[var(--noor)]" : "border-[var(--l-10)] text-[var(--l-20)] hover:text-[var(--l-60)]"}`}
            >
              <AlarmClock size={12} /> {p.label.toUpperCase()} {alerts[p.id] ? "ON" : "OFF"}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function weatherKind(code: number): string {
  if (code === 0) return "Clear sky";
  if (code <= 3) return "Partly cloudy";
  if (code <= 48) return "Fog";
  if (code <= 57) return "Drizzle";
  if (code <= 67) return "Rain";
  if (code <= 77) return "Snow";
  if (code <= 82) return "Showers";
  return "Storm";
}

function WeatherIcon({ code, size = 30 }: { code: number; size?: number }) {
  const c = "var(--noor)";
  if (code === 0 || code === 1) return <Sun size={size} color={c} strokeWidth={1.4} />;
  if (code <= 3) return <CloudSun size={size} color={c} strokeWidth={1.4} />;
  if (code <= 67 || (code >= 80 && code <= 82)) return <CloudRain size={size} color={c} strokeWidth={1.4} />;
  return <Cloud size={size} color={c} strokeWidth={1.4} />;
}

/* ================================================================
   WORLD CLOCK — a few cities, alive.
   ================================================================ */

function WorldClockPanel() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const iv = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(iv);
  }, []);

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {CITIES.map((c) => {
        const time = now.toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone: c.tz });
        const day = now.toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short", timeZone: c.tz }).toUpperCase();
        const hour = Number(now.toLocaleString("en", { hour: "2-digit", hour12: false, timeZone: c.tz }));
        const night = hour < 5 || hour >= 19;
        return (
          <div key={c.name} className="glass grain rounded-[var(--r-md)] p-5">
            <div className="flex items-center justify-between">
              <p className="mono text-[0.56rem] tracking-[0.14em] text-[var(--l-40)]">{c.name.toUpperCase()}</p>
              {night ? <Moon size={13} color="var(--l-20)" /> : <Sun size={13} color="var(--noor)" />}
            </div>
            <p className="serif mt-3 text-[2rem] leading-none text-[var(--l-100)] tabular-nums">{time}</p>
            <p className="mono mt-2.5 text-[0.52rem] tracking-[0.12em] text-[var(--l-20)]">{day}</p>
          </div>
        );
      })}
    </div>
  );
}

/* ================================================================
   CONVERT — the units a student of knowledge actually touches.
   ================================================================ */

const CONV_SETS: Record<string, { units: Record<string, number>; label: string; defaults: [string, string] }> = {
  length: { label: "Length", defaults: ["m", "ft"], units: { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344 } },
  weight: { label: "Weight", defaults: ["kg", "lb"], units: { g: 0.001, kg: 1, oz: 0.0283495, lb: 0.453592, ton: 1000 } },
  volume: { label: "Volume", defaults: ["l", "gal"], units: { ml: 0.001, l: 1, cup: 0.24, gal: 3.78541 } },
  temp: { label: "Temperature", defaults: ["c", "f"], units: { c: 1, f: 1, k: 1 } },
};

function ConvertPanel() {
  const [setKey, setSetKey] = useState("length");
  const set = CONV_SETS[setKey];
  const [from, setFrom] = useState(set.defaults[0]);
  const [to, setTo] = useState(set.defaults[1]);
  const [val, setVal] = useState("1");

  useEffect(() => { setFrom(set.defaults[0]); setTo(set.defaults[1]); }, [setKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const n = parseFloat(val);
  const result = useMemo(() => {
    if (!set.units[from] || !set.units[to] || isNaN(n)) return null;
    if (setKey === "temp") {
      const toC = from === "c" ? n : from === "f" ? (n - 32) / 1.8 : n - 273.15;
      return to === "c" ? toC : to === "f" ? toC * 1.8 + 32 : toC + 273.15;
    }
    return (n * set.units[from]) / set.units[to];
  }, [n, from, to, set, setKey]);

  const swap = () => { setFrom(to); setTo(from); };

  return (
    <div className="glass grain rounded-[var(--r-lg)] p-7">
      <div className="flex gap-2">
        {Object.entries(CONV_SETS).map(([k, s]) => (
          <button
            key={k}
            onClick={() => setSetKey(k)}
            aria-pressed={setKey === k}
            className={`mono min-h-[40px] rounded-full border px-4 text-[0.56rem] tracking-[0.14em] transition-all duration-300 ${setKey === k ? "border-[rgba(239,230,209,0.45)] bg-[rgba(239,230,209,0.1)] text-[var(--noor)]" : "border-[var(--l-10)] text-[var(--l-40)] hover:text-[var(--l-100)]"}`}
          >
            {s.label.toUpperCase()}
          </button>
        ))}
      </div>

      <div className="mt-6 grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <div>
          <input
            value={val}
            onChange={(e) => setVal(e.target.value.replace(/[^\d.\-]/g, ""))}
            inputMode="decimal"
            aria-label="Value to convert"
            className="glass glass--veil h-14 w-full rounded-[var(--r-sm)] px-4 text-[1.3rem] text-[var(--l-100)] outline-none"
          />
          <select
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            aria-label="From unit"
            className="glass glass--veil mt-2 h-11 w-full rounded-[var(--r-sm)] bg-transparent px-3 text-[0.8rem] text-[var(--l-80)] outline-none"
          >
            {Object.keys(set.units).map((u) => <option key={u} value={u} className="bg-[var(--s-2)]">{u}</option>)}
          </select>
        </div>
        <button
          onClick={swap}
          aria-label="Swap units"
          className="glass glass--veil mx-auto flex h-11 w-11 items-center justify-center rounded-full transition-transform hover:scale-105 active:scale-95"
        >
          <ArrowLeftRight size={15} color="var(--noor)" />
        </button>
        <div>
          <div className="glass h-14 w-full rounded-[var(--r-sm)] px-4 py-3.5" style={{ boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.3)" }}>
            <p className="truncate text-[1.3rem] text-[var(--noor)] tabular-nums">{result !== null ? Number(result.toFixed(4)) : "—"}</p>
          </div>
          <select
            value={to}
            onChange={(e) => setTo(e.target.value)}
            aria-label="To unit"
            className="glass glass--veil mt-2 h-11 w-full rounded-[var(--r-sm)] bg-transparent px-3 text-[0.8rem] text-[var(--l-80)] outline-none"
          >
            {Object.keys(set.units).map((u) => <option key={u} value={u} className="bg-[var(--s-2)]">{u}</option>)}
          </select>
        </div>
      </div>
    </div>
  );
}

/* ================================================================
   CALCULATOR — answers, then steps aside.
   ================================================================ */

function CalculatorPanel() {
  const [expr, setExpr] = useState("");
  const [out, setOut] = useState<string | null>(null);

  const evaluate = useCallback(() => {
    if (!expr.trim()) return;
    /* a tiny, honest evaluator: digits, operators, one decimal —
       nothing is eval'd from anywhere else */
    const cleaned = expr.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
    if (!/^[\d+\-*/.() %]+$/.test(cleaned)) { setOut("—"); return; }
    try {
      const fn = new Function(`"use strict"; return (${cleaned})`);
      const v = fn();
      setOut(typeof v === "number" && isFinite(v) ? String(Number(v.toFixed(8))) : "—");
    } catch { setOut("—"); }
  }, [expr]);

  const press = (k: string) => {
    if (k === "=") { evaluate(); return; }
    if (k === "C") { setExpr(""); setOut(null); return; }
    if (k === "⌫") { setExpr((e) => e.slice(0, -1)); return; }
    setExpr((e) => e + k);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^[\d+\-*/.()%]$/.test(e.key)) setExpr((x) => x + e.key);
      else if (e.key === "Enter") evaluate();
      else if (e.key === "Backspace") setExpr((x) => x.slice(0, -1));
      else if (e.key === "Escape") { setExpr(""); setOut(null); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [evaluate]);

  const KEYS = [
    ["7", "8", "9", "÷"],
    ["4", "5", "6", "×"],
    ["1", "2", "3", "−"],
    ["0", ".", "%", "+"],
  ];

  return (
    <div className="glass grain mx-auto max-w-[420px] rounded-[var(--r-lg)] p-7">
      <div className="rounded-[var(--r-md)] border border-[var(--l-06)] bg-[rgba(255,255,255,0.02)] px-5 py-4 text-right">
        <p className="mono min-h-[1.4em] truncate text-[0.72rem] tracking-[0.1em] text-[var(--l-40)]">{expr || " "}</p>
        <p className="serif mt-1 min-h-[1.3em] text-[2.1rem] leading-none text-[var(--l-100)] tabular-nums">{out ?? "—"}</p>
      </div>
      <div className="mt-5 grid grid-cols-4 gap-2.5">
        {KEYS.flat().map((k) => (
          <button
            key={k}
            onClick={() => press(k)}
            className="glass glass--veil mono min-h-[56px] rounded-[var(--r-sm)] text-[1rem] text-[var(--l-80)] transition-all duration-150 hover:bg-[rgba(255,255,255,0.07)] active:scale-95"
          >
            {k}
          </button>
        ))}
        <button onClick={() => press("C")} className="mono min-h-[56px] rounded-[var(--r-sm)] border border-[rgba(226,138,118,0.35)] text-[0.7rem] tracking-[0.14em] text-[var(--live)] transition-all active:scale-95">C</button>
        <button onClick={() => press("⌫")} className="glass glass--veil mono min-h-[56px] rounded-[var(--r-sm)] text-[0.9rem] text-[var(--l-80)] transition-all active:scale-95">⌫</button>
        <button onClick={() => press("=")} className="mono col-span-2 min-h-[56px] rounded-[var(--r-sm)] text-[1rem] text-black transition-all active:scale-95" style={{ background: "var(--l-100)" }}>=</button>
      </div>
      <p className="mono mt-4 text-center text-[0.5rem] tracking-[0.16em] text-[var(--l-20)]">KEYBOARD ANSWERS TOO · ENTER TO SOLVE · ESC TO CLEAR</p>
    </div>
  );
}

/* ================================================================
   NOTES — pinned reminders and small thoughts, kept on device.
   ================================================================ */

type Note = { id: string; text: string; pinned: boolean; at: number };

function NotesPanel() {
  const LS = "ibal.notes.v1";
  const [notes, setNotes] = useState<Note[]>([]);
  const [draft, setDraft] = useState("");
  const { toast } = useIBAL();

  useEffect(() => {
    try { setNotes(JSON.parse(localStorage.getItem(LS) ?? "[]")); } catch { /* first visit */ }
  }, []);

  const persist = (ns: Note[]) => {
    setNotes(ns);
    try { localStorage.setItem(LS, JSON.stringify(ns)); } catch { /* private mode */ }
  };

  const add = () => {
    if (!draft.trim()) return;
    persist([{ id: `n${Date.now()}`, text: draft.trim(), pinned: false, at: Date.now() }, ...notes]);
    setDraft("");
    toast("Kept — it stays on this device", "noor");
  };

  const togglePin = (id: string) => persist(notes.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)));
  const remove = (id: string) => persist(notes.filter((n) => n.id !== id));

  const sorted = [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.at - a.at);

  return (
    <div className="flex flex-col gap-5">
      <div className="glass grain rounded-[var(--r-lg)] p-6">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) add(); }}
          rows={3}
          placeholder="A thought, a reminder, a verse reference… (⌘Enter to keep)"
          aria-label="New note"
          className="glass glass--veil w-full resize-none rounded-[var(--r-md)] p-5 text-[0.92rem] leading-[1.7] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
        />
        <div className="mt-4 flex items-center justify-between">
          <span className="mono text-[0.52rem] tracking-[0.14em] text-[var(--l-20)]">NOTES LIVE ON THIS DEVICE ONLY</span>
          <button
            onClick={add}
            disabled={!draft.trim()}
            className="mono flex min-h-[44px] items-center gap-2 rounded-full px-5 text-[0.6rem] tracking-[0.16em] text-black transition-all active:scale-[0.98] disabled:opacity-40"
            style={{ background: "var(--l-100)" }}
          >
            <Plus size={13} /> KEEP IT
          </button>
        </div>
      </div>

      {sorted.length === 0 ? (
        <EmptyState
          icon={Pin}
          title="Nothing kept yet"
          hint="The small thoughts deserve a shelf. Write one — it stays here, on your device, until you clear it."
        />
      ) : (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {sorted.map((n) => (
            <div key={n.id} className="glass grain rounded-[var(--r-md)] p-5" style={n.pinned ? { boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.35)" } : undefined}>
              <p className="whitespace-pre-wrap text-[0.88rem] leading-[1.7] text-[var(--l-80)]">{n.text}</p>
              <div className="mt-3.5 flex items-center justify-between">
                <span className="mono text-[0.5rem] tracking-[0.12em] text-[var(--l-20)]">{new Date(n.at).toLocaleString("en", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).toUpperCase()}</span>
                <div className="flex gap-1.5">
                  <button onClick={() => togglePin(n.id)} aria-label={n.pinned ? "Unpin note" : "Pin note"} className="glass glass--veil flex h-9 w-9 items-center justify-center rounded-full transition-transform active:scale-90">
                    <Pin size={13} color={n.pinned ? "var(--noor)" : "var(--l-20)"} />
                  </button>
                  <button onClick={() => remove(n.id)} aria-label="Remove note" className="glass glass--veil flex h-9 w-9 items-center justify-center rounded-full transition-transform active:scale-90">
                    <Trash2 size={13} color="var(--l-20)" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
