"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/* ============================================================
   THE LINK LAW — the room's line, measured and never guessed.
   Pure law (this module) + the hooks that feed it; the dot that
   renders it lives in components/lumen/live/ConnectionDot.
   ============================================================ */

export type LinkQuality = "steady" | "recovering" | "unsampled";

/* the law of the line, over the bus's own ping-pong round trip:
   a room whose words arrive within a breath is steady; anything
   slower is recovering; no measurement is no claim */
export const RTT_STEADY_MS = 900;
export const RTT_SILENCE_MS = 9000;

export function qualityFromRTT(ms: number | null): LinkQuality {
  return ms === null ? "recovering" : ms <= RTT_STEADY_MS ? "steady" : "recovering";
}

/** The room's own quality, fed by real measurements. `report(ms)`
 *  is called on every real pong the bus carries home; `report(null)`
 *  when the media line itself admits trouble. Until the first
 *  sample arrives the quality is "unsampled" — an honest silence,
 *  never a guess. */
export function useLinkQuality(): { quality: LinkQuality; report: (ms: number | null) => void } {
  const [quality, setQuality] = useState<LinkQuality>("unsampled");
  const last = useRef<number | null>(null);
  const report = useCallback((ms: number | null) => {
    last.current = Date.now();
    setQuality(qualityFromRTT(ms));
  }, []);
  /* the samples stop coming — a line that goes quiet mid-room is a
     line that is recovering, not one that quietly claims health */
  useEffect(() => {
    const iv = setInterval(() => {
      if (last.current !== null && Date.now() - last.current > RTT_SILENCE_MS) setQuality("recovering");
    }, 3000);
    return () => clearInterval(iv);
  }, []);
  return { quality, report };
}

/* the browser's own account of the line, for rooms that have no bus
   yet (the waiting room): the Network Information API's measured
   rtt, sampled live. Where the engine keeps no counsel, the honest
   answer is "unsampled" — never a decorative green. */
export function useBrowserLinkQuality(): LinkQuality {
  const [q, setQ] = useState<LinkQuality>("unsampled");
  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { rtt?: number; addEventListener?: (t: string, cb: () => void) => void; removeEventListener?: (t: string, cb: () => void) => void } }).connection;
    if (!conn || typeof conn.rtt !== "number") return;
    const sample = () => setQ(qualityFromRTT(conn.rtt && conn.rtt > 0 ? conn.rtt : null));
    sample();
    const iv = setInterval(sample, 5000);
    conn.addEventListener?.("change", sample);
    return () => {
      clearInterval(iv);
      conn.removeEventListener?.("change", sample);
    };
  }, []);
  return q;
}
