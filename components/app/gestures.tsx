"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useTransform, type PanInfo } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";

/* ============================================================
   THE GESTURE SYSTEM — the hand is a first-class citizen.
   Four primitives, shared by every screen:

   useLongPress      — hold to open a context; never the only path
                       (an explicit affordance always exists beside it).
   usePullToRefresh  — pull the top of the world; a hairline arc
                       fills, then the room renews itself.
   useEdgeSwipeBack  — the left edge remembers where you came from
                       (except where horizontal gestures already speak).
   SwipeableRow      — a row slides to reveal its quiet verbs.

   Gestures never interfere with accessibility: every gesture has
   a button that does the same thing, and `lumen-still` keeps them.
   ============================================================ */

/* ---- long press --------------------------------------------------- */

export function useLongPress(handler: () => void, ms = 480) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fired = useRef(false);

  const start = useCallback(() => {
    fired.current = false;
    timer.current = setTimeout(() => {
      fired.current = true;
      handler();
    }, ms);
  }, [handler, ms]);

  const cancel = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  const onContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    handler();
  }, [handler]);

  /* the flag travels separately — spreading these props onto a
     DOM element must never leak a function prop into markup */
  const didLongPress = useCallback(() => fired.current, []);

  return {
    onPointerDown: start,
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    onContextMenu,
    didLongPress,
  };
}

/* ---- pull to refresh (window scroll) ------------------------------ */

export function usePullToRefresh(onRefresh: () => Promise<void> | void, enabled = true) {
  const { toast } = useIBAL();
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef<number | null>(null);
  const armed = useRef(false);

  useEffect(() => {
    if (!enabled) return;

    const onStart = (e: TouchEvent) => {
      if (window.scrollY > 2) { armed.current = false; return; }
      armed.current = true;
      startY.current = e.touches[0].clientY;
    };

    const onMove = (e: TouchEvent) => {
      if (!armed.current || startY.current === null || refreshing) return;
      const dy = e.touches[0].clientY - startY.current;
      if (dy > 0 && window.scrollY <= 2) {
        setPull(Math.min(96, dy * 0.5)); /* resistance — the world is heavy */
        if (dy > 6) e.preventDefault();
      } else if (pull !== 0) {
        setPull(0);
      }
    };

    const onEnd = async () => {
      armed.current = false;
      startY.current = null;
      if (pull >= 56 && !refreshing) {
        setRefreshing(true);
        setPull(44);
        try { await onRefresh(); } finally {
          setTimeout(() => { setRefreshing(false); setPull(0); }, 700);
        }
      } else {
        setPull(0);
      }
    };

    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
    };
  }, [enabled, onRefresh, pull, refreshing, toast]);

  /* the indicator — a hairline of light that fills as the hand pulls */
  const indicator = (
    <AnimatePresence>
      {(pull > 0 || refreshing) && (
        <motion.div
          className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center"
          style={{ paddingTop: Math.max(6, pull * 0.3) }}
        >
          <motion.span
            className="block h-1 w-16 rounded-full"
            style={{
              background: "linear-gradient(90deg, transparent, var(--noor), transparent)",
              boxShadow: "0 0 16px rgba(239,230,209,0.6)",
            }}
            animate={{ scaleX: refreshing ? 1 : Math.min(1, pull / 56), opacity: 1 }}
            initial={{ scaleX: 0.1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE.glide }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );

  return { indicator, refreshing, pull };
}

/* ---- edge swipe back ---------------------------------------------- */

/* routes where the horizontal hand already speaks — the edge must
   not interrupt the reels' grammar of side-swipes */
const EDGE_EXEMPT = new Set(["social/reels", "live/room"]);

export function useEdgeSwipeBack() {
  const { go, back, route } = useIBAL();
  const startX = useRef<number | null>(null);
  const startY = useRef<number | null>(null);
  const [hint, setHint] = useState(0);

  useEffect(() => {
    const base = route.split("/").slice(0, 2).join("/");
    if (EDGE_EXEMPT.has(base)) return;
    if (base === route) return; /* a root has no parent to return to */

    const onStart = (e: TouchEvent) => {
      const t = e.touches[0];
      startX.current = t.clientX;
      startY.current = t.clientY;
    };

    const onMove = (e: TouchEvent) => {
      if (startX.current === null || startY.current === null) return;
      const t = e.touches[0];
      const dx = t.clientX - startX.current;
      const dy = Math.abs(t.clientY - startY.current);
      /* the edge is a narrow strip — 28px — and the hand must mean it */
      if (dx > 8 && dx < 140 && dy < 44 && startX.current < 28) {
        setHint(Math.min(1, dx / 90));
        if (dx > 8) e.preventDefault();
      } else if (hint !== 0) {
        setHint(0);
      }
    };

    const onEnd = (e: TouchEvent) => {
      const sx = startX.current;
      const sy = startY.current;
      if (sx !== null && sy !== null) {
        const t = e.changedTouches[0];
        const dx = t.clientX - sx;
        const dy = Math.abs(t.clientY - sy);
        if (dx > 72 && sx < 28 && dy < 60) {
          back();
        }
      }
      startX.current = null;
      startY.current = null;
      setHint(0);
    };

    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
    };
  }, [back, route, hint]);

  /* the hint — a returning light at the edge, growing with intent */
  const indicator = (
    <AnimatePresence>
      {hint > 0.02 && (
        <motion.div
          className="pointer-events-none fixed inset-y-0 left-0 z-[60] flex items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: hint }}
          exit={{ opacity: 0 }}
        >
          <span
            className="flex h-12 w-12 items-center justify-center rounded-r-full"
            style={{
              background: "rgba(239,230,209,0.10)",
              boxShadow: `inset 0 0 0 1px rgba(239,230,209,${0.2 + hint * 0.3}), 12px 0 40px -10px rgba(239,230,209,${hint * 0.4})`,
              backdropFilter: "blur(6px)",
            }}
          >
            <ArrowLeft size={16} color="var(--noor)" style={{ opacity: 0.5 + hint * 0.5 }} />
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return { indicator };
}

/* ---- swipeable row ------------------------------------------------- */

export function SwipeableRow({
  children,
  actions,
  className = "",
}: {
  children: React.ReactNode;
  actions: { icon: React.ComponentType<{ size?: number; color?: string }>; label: string; run: () => void; tone?: "noor" | "live" }[];
  className?: string;
}) {
  const x = useMotionValue(0);
  const [open, setOpen] = useState(false);
  const width = actions.length * 64;
  const bg = useTransform(x, [-width, 0], [1, 0]);

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -40) setOpen(true);
    else setOpen(false);
  };

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* the verbs, waiting beneath */}
      <motion.div className="absolute inset-y-0 right-0 flex" style={{ opacity: bg }} aria-hidden={false}>
        {actions.map((a) => (
          <button
            key={a.label}
            onClick={() => { a.run(); setOpen(false); x.set(0); }}
            className={`flex w-16 flex-col items-center justify-center gap-1.5 ${a.tone === "live" ? "text-[var(--live)]" : "text-[var(--noor)]"}`}
            style={{ background: "rgba(239,230,209,0.07)" }}
            aria-label={a.label}
          >
            <a.icon size={15} color={a.tone === "live" ? "var(--live)" : "var(--noor)"} />
            <span className="mono text-[0.44rem] tracking-[0.12em]">{a.label.toUpperCase()}</span>
          </button>
        ))}
      </motion.div>

      {/* the row itself */}
      <motion.div
        drag="x"
        dragConstraints={{ left: -width, right: 0 }}
        dragElastic={0.06}
        dragMomentum={false}
        onDragEnd={handleDragEnd}
        animate={{ x: open ? -width : 0 }}
        transition={{ duration: DUR.swift, ease: EASE.swift }}
        style={{ x }}
        className="relative"
      >
        {children}
      </motion.div>
    </div>
  );
}

/* the system's quiet signature — exported so the lab can name it */
export const GESTURE_GRAMMAR = {
  longPress: "HOLD — the context arrives beneath the finger",
  pullToRefresh: "PULL — the top of the world renews",
  edgeSwipe: "EDGE — the left edge returns you",
  swipeRow: "SWIPE — a row reveals its verbs",
  doubleTap: "DOUBLE TAP — the four words",
  sheetDrag: "SHEET — drag it down, it lets go",
};
