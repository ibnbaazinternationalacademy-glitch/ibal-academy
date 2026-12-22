"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { WifiOff } from "lucide-react";
import { useIBAL } from "@/lib/store";

/* ============================================================
   THE CONNECTION VEIL — one honest voice for the whole platform.

   Networks fail on phones: in an elevator, on a train, in a
   basement halaqah. The platform must not pretend otherwise.
   The moment the road is down, one line appears — quiet,
   truthful, non-blocking — and everything already written is
   kept on this device. When the light returns, the veil names
   the recovery once and dissolves. No modal, no panic.

   BORN IN THE FINAL FRONTIER SPRINT — PLATFORM-LEVEL OFFLINE
   ============================================================ */

export default function ConnectionVeil() {
  const { toast } = useIBAL();
  const [offline, setOffline] = useState(false);
  const [back, setBack] = useState(false);
  const reduce = useReducedMotion();
  const wasOffline = useRef(false);
  const backTimer = useRef<number | null>(null);

  useEffect(() => {
    const check = () => setOffline(!(typeof navigator !== "undefined" && navigator.onLine));
    check();
    const onDown = () => { setOffline(true); setBack(false); };
    const onUp = () => {
      if (wasOffline.current) {
        setOffline(false);
        setBack(true);
        toast("The light returned — where you left off is kept", "noor");
        if (backTimer.current) window.clearTimeout(backTimer.current);
        backTimer.current = window.setTimeout(() => setBack(false), 3200);
      } else {
        setOffline(false);
      }
    };
    /* visibility can race the event listeners on some devices — re-ask */
    const onVis = () => { if (document.visibilityState === "visible") check(); };
    window.addEventListener("offline", onDown);
    window.addEventListener("online", onUp);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("offline", onDown);
      window.removeEventListener("online", onUp);
      document.removeEventListener("visibilitychange", onVis);
      if (backTimer.current) window.clearTimeout(backTimer.current);
    };
  }, [toast]);

  useEffect(() => {
    wasOffline.current = offline;
  }, [offline]);

  const show = offline || back;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ y: reduce ? 0 : -18, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: reduce ? 0 : -12, opacity: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none fixed inset-x-0 top-0 z-[95] flex justify-center px-4 pt-[max(8px,env(safe-area-inset-top))] lg:pt-3"
        >
          <div
            className="glass glass--prism grain flex items-center gap-3 rounded-full px-5 py-2.5"
            style={{ boxShadow: "0 14px 44px -18px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.12)" }}
          >
            {offline ? (
              <WifiOff size={13} strokeWidth={1.7} color="var(--live)" aria-hidden />
            ) : (
              <span className="relative flex h-2 w-2"><span className="anim-breathe"><span className="block h-2 w-2 rounded-full" style={{ background: "var(--noor)" }} /></span></span>
            )}
            <p className="mono text-[0.56rem] tracking-[0.16em] text-[var(--l-60)]">
              {offline ? "THE ROAD IS DOWN — EVERYTHING WRITTEN IS KEPT" : "THE LIGHT RETURNED — YOU ARE BACK ON THE ROAD"}
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
