"use client";

/* ============================================================
   DAYLIGHT — one shared truth for prayer times, the sun's arc,
   and the weather vocabulary.
   Extracted from the Tools room so Noor's daylight tool and the
   Tools panel read the same sun — one algorithm, one city list,
   one honest weather naming. Times are computed locally from the
   sun's position (compact solar position, good to about a minute
   at these latitudes); weather arrives from Open-Meteo when the
   network allows, and every surface degrades honestly when it
   does not.
   ============================================================ */

export type SunTimes = {
  noon: Date;
  sunrise: Date;
  sunset: Date;
  fajr: Date;
  isha: Date;
  asr: Date;
};

/* compact solar position — good to about a minute for these latitudes */
export function sunTimes(date: Date, lat: number, lng: number): SunTimes {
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
    const inner = Math.sin(Math.atan(1 / (1 + Math.tan(Math.abs(phi - dec)))));
    return Math.acos(Math.min(1, Math.max(-1, (Math.sin(inner) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec)))));
  };
  const asr = { rise: fromJulian(Jnoon - asrAngle() / (2 * Math.PI)), set: fromJulian(Jnoon + asrAngle() / (2 * Math.PI)) };

  return { noon, sunrise: civil.rise, sunset: civil.set, fajr: fajr.rise, isha: isha.set, asr: asr.set };
}

export const fmtClock = (d: Date, tz?: string) =>
  d.toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit", hour12: false, ...(tz ? { timeZone: tz } : {}) });

export const PRAYER_LIST = [
  { id: "fajr", label: "Fajr", ar: "الفجر" },
  { id: "sunrise", label: "Sunrise", ar: "الشروق" },
  { id: "dhuhr", label: "Dhuhr", ar: "الظهر" },
  { id: "asr", label: "Asr", ar: "العصر" },
  { id: "maghrib", label: "Maghrib", ar: "المغرب" },
  { id: "isha", label: "Isha", ar: "العشاء" },
] as const;

export const CITIES = [
  { name: "Lagos", lat: 6.45, lng: 3.39, tz: "Africa/Lagos" },
  { name: "Makkah", lat: 21.42, lng: 39.83, tz: "Asia/Riyadh" },
  { name: "Istanbul", lat: 41.01, lng: 28.95, tz: "Europe/Istanbul" },
  { name: "London", lat: 51.51, lng: -0.13, tz: "Europe/London" },
  { name: "Jakarta", lat: -6.21, lng: 106.85, tz: "Asia/Jakarta" },
  { name: "Kuala Lumpur", lat: 3.14, lng: 101.69, tz: "Asia/Kuala_Lumpur" },
] as const;

export function weatherKind(code: number): string {
  if (code === 0) return "Clear sky";
  if (code <= 3) return "Partly cloudy";
  if (code <= 48) return "Fog";
  if (code <= 57) return "Drizzle";
  if (code <= 67) return "Rain";
  if (code <= 77) return "Snow";
  if (code <= 82) return "Showers";
  return "Storm";
}

/* live weather from Open-Meteo — no key, no cost; null when offline.
   An 8-second ceiling keeps the honest answer from arriving late —
   a road that hangs is reported the same as a road that is down. */
export async function fetchWeather(lat: number, lng: number): Promise<{
  temp: number; wind: number; humidity: number; code: number; kind: string; hi: number; lo: number;
} | null> {
  try {
    const r = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto`,
      { signal: typeof AbortSignal !== "undefined" && "timeout" in AbortSignal ? AbortSignal.timeout(8000) : undefined },
    );
    if (!r.ok) return null;
    const j = await r.json();
    const c = j.current;
    return {
      temp: Math.round(c.temperature_2m),
      wind: Math.round(c.wind_speed_10m),
      humidity: c.relative_humidity_2m,
      code: c.weather_code,
      kind: weatherKind(c.weather_code),
      hi: Math.round(j.daily.temperature_2m_max[0]),
      lo: Math.round(j.daily.temperature_2m_min[0]),
    };
  } catch {
    return null;
  }
}
