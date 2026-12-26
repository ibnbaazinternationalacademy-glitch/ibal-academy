"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, EyeOff, Globe } from "lucide-react";
import { EASE } from "@/lib/motion";
import { countryName, type CountryTally } from "@/lib/countries";

/* ============================================================
   THE LIVE AUDIENCE BAR — the room's own honest count, told
   prominently.

   The count is the room's REAL one: every hand is a live
   presence the bus actually counted, and the number moves the
   moment a hand joins or leaves. When the internal simulation
   rehearses a 500-hand crowd, that crowd wears its own amber
   chip and its own number — the real count stays real beside it,
   and the two are never summed, never swapped.

   Countries: only the hands that SAID where they gather from,
   each shown as its flag and code, sized by how many gathered.
   A hand that said nothing is not guessed for.
   ============================================================ */

export type AudienceBarProps = {
  count: number;                       // real, bus-counted
  countries: CountryTally[];           // real, self-declared
  delta?: number;                      // +n joins since last beat (for the pulse)
  simTotal?: number | null;            // simulated crowd, when rehearsing
  onToggleCountries?: () => void;
  countriesOpen?: boolean;
};

export default function LiveAudienceBar({ count, countries, delta, simTotal, onToggleCountries, countriesOpen }: AudienceBarProps) {
  const [bump, setBump] = useState(0);
  const prev = useRef(count);
  useEffect(() => {
    if (count !== prev.current) {
      setBump((b) => b + 1);
      prev.current = count;
    }
  }, [count]);

  const withSim = simTotal != null && simTotal > 0;
  const knownCountries = countries.length;

  return (
    <div className="pointer-events-none flex max-w-full flex-col items-start gap-2">
      <AnimatePresence initial={false}>
        {/* the prominent count — the room's real number, and the
            simulated one in its own amber beside it, never summed */}
        <motion.div
          key="count"
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="pointer-events-auto flex items-center gap-2.5 rounded-full px-3.5 py-2.5"
          style={{ background: "rgba(0,0,0,0.4)", backdropFilter: "blur(10px)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.08)" }}
          role="status"
          aria-label={`${count} real viewers in the room${withSim ? `, and a simulated audience of ${simTotal} for rehearsal` : ""}`}
        >
          <Eye size={14} color="var(--noor)" aria-hidden />
          <motion.span
            key={bump}
            initial={{ scale: 1.18, color: "var(--noor)" }}
            animate={{ scale: 1, color: "var(--l-100)" }}
            transition={{ duration: 0.5, ease: EASE.rise }}
            className="serif text-[1.02rem] italic leading-none tabular-nums"
          >
            {count}
          </motion.span>
          <span className="mono text-[0.5rem] tracking-[0.16em] text-[var(--l-40)]">
            WATCHING
            {delta && delta > 0 ? <span style={{ color: "var(--ok)" }}> +{delta}</span> : null}
          </span>
          {withSim && (
            <span className="mono flex items-center gap-1.5 border-l border-[rgba(255,255,255,0.12)] pl-2.5 text-[0.5rem] tracking-[0.14em]" style={{ color: "var(--warn)" }}>
              <EyeOff size={12} aria-hidden /> {simTotal} <span className="rounded-full px-1.5 py-[1px]" style={{ boxShadow: "inset 0 0 0 1px var(--warn)" }}>SIMULATED</span>
            </span>
          )}
        </motion.div>

        {/* the room's geography — a chip row of the flags the room
            actually knows; hidden entirely when no hand said */}
        {knownCountries > 0 && (
          <motion.button
            key="countries"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            onClick={onToggleCountries}
            className="pointer-events-auto flex max-w-full items-center gap-2 overflow-x-auto rounded-full px-3 py-2"
            style={{ background: "rgba(0,0,0,0.34)", backdropFilter: "blur(10px)", scrollbarWidth: "none" }}
            aria-expanded={!!countriesOpen}
            aria-label={`The room gathers from ${knownCountries} known countries`}
          >
            <Globe size={12} color="var(--l-40)" aria-hidden />
            <span className="mono shrink-0 text-[0.48rem] tracking-[0.14em] text-[var(--l-40)]">
              {countriesOpen ? "HIDE" : `${knownCountries} COUNTRIES`}
            </span>
            <span className="flex items-center gap-1.5 pr-1">
              {countries.slice(0, countriesOpen ? 12 : 6).map((c) => (
                <span key={c.code} className="mono flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-[0.5rem] tracking-[0.08em] text-[var(--l-60)]" style={{ background: "rgba(255,255,255,0.05)" }} title={`${countryName(c.code)} · ${c.n}`}>
                  <span aria-label={countryName(c.code) ?? c.code}>{c.flag}</span>
                  <span className="tabular-nums">{c.n}</span>
                </span>
              ))}
              {!countriesOpen && countries.length > 6 && <span className="mono text-[0.48rem] text-[var(--l-20)]">+{countries.length - 6}</span>}
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
