"use client";

import { useEffect, useRef, useState, useId } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, useDragControls, type PanInfo, type Variants } from "framer-motion";
import {ArrowLeft, ChevronRight, RefreshCw, Search, Sparkles, WifiOff} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL, type NavDir } from "@/lib/store";
import { NoorDot } from "@/components/noor/NoorOrb";

/* ============================================================
   IBAL APP KIT — the shared furniture of the product.
   Nothing here invents a new style; everything speaks Lumen.

   Z-LADDER: main 10 < chrome 40 < Sheet 70 < Search 80 <
             Noor 85 < Toaster 90. Never grow past 90.
   ============================================================ */

/* ---- modal discipline — one law for every overlay -------------
   Escape closes. Focus is trapped and restored. The page behind
   holds its breath. Every overlay in IBAL inherits this. */

export function useModal(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const t = setTimeout(() => {
      const root = ref.current;
      if (!root) return;
      /* an explicit data-autofocus always wins; otherwise the first
         focusable thing in the room receives the light */
      const auto = root.querySelector<HTMLElement>("[data-autofocus]");
      if (auto) {
        auto.focus();
        return;
      }
      const el = root.querySelector<HTMLElement>(
        "input:not([type='hidden']), textarea, button, [href], [tabindex]:not([tabindex='-1'])"
      );
      (el ?? root).focus();
    }, 90);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key === "Tab" && ref.current) {
        const root = ref.current;
        const items = Array.from(
          root.querySelectorAll<HTMLElement>(
            "a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type='hidden']), select:not([disabled]), [tabindex]:not([tabindex='-1'])"
          )
        ).filter((el) => el.offsetWidth > 0 || el.offsetHeight > 0);
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        const active = document.activeElement;
        if (!e.shiftKey && (active === last || !root.contains(active))) {
          e.preventDefault();
          first.focus();
        } else if (e.shiftKey && (active === first || !root.contains(active))) {
          e.preventDefault();
          last.focus();
        }
      }
    };

    document.addEventListener("keydown", onKey, true);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = prevOverflow;
      prev?.focus?.();
    };
  }, [open]);

  return ref;
}

/* ---- screen frame: the grammar of arriving ------------------- */

const VARIANTS: Record<NavDir, Variants> = {
  push: {
    initial: { opacity: 0, x: 36, filter: "blur(10px)" },
    animate: { opacity: 1, x: 0, filter: "blur(0px)", transition: { duration: DUR.glide, ease: EASE.rise } },
    exit: { opacity: 0, x: -22, filter: "blur(8px)", transition: { duration: DUR.swift, ease: EASE.swift } },
  },
  pop: {
    initial: { opacity: 0, x: -28, filter: "blur(10px)" },
    animate: { opacity: 1, x: 0, filter: "blur(0px)", transition: { duration: DUR.glide, ease: EASE.rise } },
    exit: { opacity: 0, x: 30, filter: "blur(8px)", transition: { duration: DUR.swift, ease: EASE.swift } },
  },
  tab: {
    initial: { opacity: 0, y: 14, filter: "blur(8px)" },
    animate: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: DUR.glide, ease: EASE.rise } },
    exit: { opacity: 0, y: -10, filter: "blur(6px)", transition: { duration: DUR.instant, ease: EASE.swift } },
  },
  root: {
    initial: { opacity: 0, scale: 0.985, filter: "blur(14px)" },
    animate: { opacity: 1, scale: 1, filter: "blur(0px)", transition: { duration: DUR.cinematic, ease: EASE.rise } },
    exit: { opacity: 0, scale: 0.99, filter: "blur(8px)", transition: { duration: DUR.swift, ease: EASE.swift } },
  },
};

export function Screen({
  children,
  pad = "px-5 pb-36 pt-2 md:px-8 lg:pb-16",
  wide = false,
  full = false,
}: {
  children: React.ReactNode;
  pad?: string;
  /* wide — the screen is granted a broader canvas on desktop */
  wide?: boolean;
  /* full — the screen owns the whole canvas after the rail
     (messaging: conversation fills the room, never floats) */
  full?: boolean;
}) {
  const { dir } = useIBAL();
  return (
    <motion.div
      variants={VARIANTS[dir]}
      initial="initial"
      animate="animate"
      exit="exit"
      className={`mx-auto w-full ${full ? "max-w-none" : wide ? "max-w-[720px] lg:max-w-[1120px]" : "max-w-[720px]"} ${pad}`}
    >
      {children}
    </motion.div>
  );
}

/* ---- screen header ------------------------------------------- */

export function ScreenHead({
  kicker, title, ar, action,
}: {
  kicker?: string;
  title: string;
  ar?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-7 flex items-end justify-between gap-4">
      <div className="min-w-0">
        {kicker && <span className="kicker">{kicker}</span>}
        <div className="mt-2 flex items-baseline gap-4">
          <h1 className="serif truncate text-[length:var(--t-h2)] leading-[1.1] text-[var(--l-100)]">{title}</h1>
          {ar && <span className="ar shrink-0 text-[1.15rem] text-[var(--l-40)]">{ar}</span>}
        </div>
      </div>
      {action}
    </div>
  );
}

export function BackButton({ to, label = "Back" }: { to?: string; label?: string }) {
  const { go, back } = useIBAL();
  return (
    <button
      onClick={() => (to ? go(to) : back())}
      className="glass glass--veil flex min-h-[44px] items-center gap-2 rounded-full px-4 transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)] active:scale-[0.98]"
      aria-label={label}
    >
      <ArrowLeft size={14} color="var(--l-60)" />
      <span className="mono text-[0.62rem] tracking-[0.14em] text-[var(--l-60)]">{label.toUpperCase()}</span>
    </button>
  );
}

/* ---- section title -------------------------------------------- */

export function SectionTitle({
  kicker, title, action, onAction,
}: {
  kicker: string;
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        <span className="kicker !text-[0.62rem]">{kicker}</span>
        <h2 className="serif mt-1.5 text-[1.45rem] leading-tight text-[var(--l-100)]">{title}</h2>
      </div>
      {action && (
        <button
          onClick={onAction}
          className="mono -mr-2 flex min-h-[40px] shrink-0 items-center rounded-full px-3 text-[0.64rem] tracking-[0.16em] text-[var(--l-40)] transition-colors duration-300 hover:text-[var(--noor)] active:scale-[0.98]"
        >
          {action.toUpperCase()}
        </button>
      )}
    </div>
  );
}

/* ---- tabs — a thread of light moves under the finger ---------- */

export function Tabs({
  items, value, onChange, id,
}: {
  items: string[];
  value: string;
  onChange: (v: string) => void;
  id: string;
}) {
  return (
    <div className="relative min-w-0 max-w-full">
      {/* scroll fades — a truncated tab is a lie; a fading edge invites the swipe */}
      <span aria-hidden className="pointer-events-none absolute right-0 top-0 z-10 h-full w-8 bg-gradient-to-l from-[var(--s-2)] to-transparent" />
      <span aria-hidden className="pointer-events-none absolute left-0 top-0 z-10 h-full w-8 bg-gradient-to-r from-[var(--s-2)] to-transparent" />
      <div
        role="tablist"
        aria-label="Sections"
        className="flex items-center gap-1 overflow-x-auto rounded-full border border-[var(--l-06)] bg-[var(--s-2)] p-1.5"
        style={{ scrollbarWidth: "none" }}
      >
        {items.map((it) => {
          const active = it === value;
          return (
            <button
              key={it}
              role="tab"
              aria-selected={active}
              onClick={() => onChange(it)}
              className="relative min-h-[40px] shrink-0 rounded-full px-3.5 py-2 text-[0.8rem] font-medium transition-colors duration-300 sm:px-4.5"
              style={{ color: active ? "var(--l-100)" : "var(--l-40)" }}
            >
              {active && (
                <motion.span
                  layoutId={`tab-${id}`}
                  transition={{ duration: DUR.glide, ease: EASE.rise }}
                  className="absolute inset-0 rounded-full"
                  style={{
                    background: "linear-gradient(180deg, var(--s-5), var(--s-4))",
                    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.14), 0 0 24px -8px rgba(239,230,209,0.35)",
                  }}
                />
              )}
              <span className="relative">{it}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---- bars & rings — progress held in light -------------------- */

export function LightBar({ value, className = "" }: { value: number; className?: string }) {
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`h-[3px] w-full overflow-hidden rounded-full bg-[var(--l-06)] ${className}`}
    >
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${value}%` }}
        transition={{ duration: 1.1, ease: EASE.rise }}
        className="h-full rounded-full"
        style={{
          background: "linear-gradient(90deg, rgba(239,230,209,0.35), rgba(239,230,209,0.95))",
          boxShadow: "0 0 14px rgba(239,230,209,0.45)",
        }}
      />
    </div>
  );
}

export function Ring({
  value, size = 84, label = "Progress", children,
}: {
  value: number;
  size?: number;
  label?: string;
  children?: React.ReactNode;
}) {
  const r = size / 2 - 6;
  const c = 2 * Math.PI * r;
  const gid = `ringGrad-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
      className="relative"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={4} />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={`url(#${gid})`} strokeWidth={4} strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - value / 100) }}
          transition={{ duration: 1.6, ease: EASE.rise }}
          style={{ filter: "drop-shadow(0 0 8px rgba(239,230,209,0.55))" }}
        />
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="rgba(239,230,209,0.5)" />
            <stop offset="100%" stopColor="rgba(239,230,209,1)" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

/* ---- stat numerals -------------------------------------------- */

export function StatNum({ n, l, border = true }: { n: string; l: string; border?: boolean }) {
  return (
    <div className={`flex flex-col items-center px-3.5 first:pl-0 last:pr-0 sm:px-6 sm:first:pl-6 sm:last:pr-6 ${border ? "border-x border-[var(--l-06)]" : ""}`}>
      <span className="serif italic text-[1.5rem] text-[var(--noor-deep)]">{n}</span>
      <span className="mono mt-1 text-[0.54rem] tracking-[0.2em] text-[var(--l-20)]">{l}</span>
    </div>
  );
}

/* ---- generative cover art — no external images ---------------- */

function hashSeed(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export function CoverArt({
  seed, className = "", tall = false, src, alt,
}: {
  seed: string;
  className?: string;
  tall?: boolean;
  /* a real photograph, properly licensed (CC0), when the content has one —
     the generative field remains the honest fallback */
  src?: string;
  alt?: string;
}) {
  const h = hashSeed(seed);
  const comp = h % 4;
  const wx = 18 + (h % 34); // warm source x %
  const wy = 16 + ((h >> 3) % 30);
  return (
    <div aria-hidden="true" className={`relative overflow-hidden ${className}`}>
      {src && (
        <img
          src={src}
          alt={alt ?? ""}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      {src && <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.06), rgba(0,0,0,0.3))" }} />}
      <div
        className="absolute inset-0"
        style={{
          background: src
            ? "radial-gradient(52% 62% at 30% 24%, rgba(239,230,209,0.10), transparent 68%)"
            : `radial-gradient(52% 62% at ${wx}% ${wy}%, rgba(239,230,209,0.16), transparent 68%), radial-gradient(40% 50% at ${88 - wx}% ${92 - wy}%, rgba(183,169,216,0.07), transparent 70%), linear-gradient(180deg, var(--s-3), var(--s-void))`,
        }}
      />
      <div className="grain absolute inset-0" />
      {comp === 0 && (
        <>
          <div className={`absolute left-[16%] ${tall ? "top-[14%] h-[52%]" : "top-[20%] h-[44%]"} w-[24%] rounded-t-full border border-[rgba(255,255,255,0.08)]`} />
          <div className={`absolute left-[22%] ${tall ? "top-[26%] h-[40%]" : "top-[32%] h-[32%]"} w-[13%] rounded-t-full bg-[var(--s-3)]`} style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.14)" }} />
        </>
      )}
      {comp === 1 && (
        <>
          <div className="absolute left-1/2 top-1/2 h-[46%] w-[46%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[rgba(255,255,255,0.07)]" />
          <div className="absolute left-1/2 top-1/2 h-[30%] w-[30%] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: "radial-gradient(circle, rgba(239,230,209,0.22), transparent 70%)" }} />
          <div className="absolute left-[62%] top-[28%] h-1.5 w-1.5 rounded-full" style={{ background: "var(--noor)", boxShadow: "0 0 12px rgba(239,230,209,0.8)" }} />
        </>
      )}
      {comp === 2 && (
        <>
          <div className="absolute inset-x-[12%] top-[24%] h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
          <div className="absolute inset-x-[20%] top-[44%] h-px bg-gradient-to-r from-transparent via-white/14 to-transparent" />
          <div className="absolute inset-x-[28%] top-[64%] h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          <div className="absolute left-[30%] top-[44%] h-1 w-1 -translate-y-1/2 rounded-full" style={{ background: "var(--noor)", boxShadow: "0 0 10px rgba(239,230,209,0.7)" }} />
        </>
      )}
      {comp === 3 && (
        <>
          <div className={`absolute right-[14%] ${tall ? "top-[10%] h-[64%]" : "top-[16%] h-[56%]"} w-[30%] rounded-[100px] border border-[rgba(255,255,255,0.06)]`} style={{ background: "linear-gradient(180deg, rgba(255,255,255,0.045), transparent 60%)" }} />
          <div className={`absolute right-[22%] ${tall ? "top-[22%] h-[52%]" : "top-[30%] h-[42%]"} w-[16%] rounded-[100px] bg-[var(--s-3)]`} style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.16)" }} />
        </>
      )}
    </div>
  );
}

/* ---- sheets — panels rise like breath -------------------------
   A Sheet is a dialog: Escape closes it, focus is held inside,
   the page behind stops scrolling, and on a phone it can be
   pulled down like a physical surface. */

export function Sheet({
  open, onClose, title, children, tone = "prism",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  tone?: "prism" | "veil";
}) {
  const ref = useModal(open, onClose);
  const dragControls = useDragControls();
  /* portalled to the body — the sheet must cover every layer of
     chrome (rail, whisper), not only the screens inside main */
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[70] flex items-end justify-center md:items-center"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: DUR.swift }}
        >
          <button className="absolute inset-0 bg-black/55 backdrop-blur-sm" onClick={onClose} aria-label="Close" tabIndex={-1} />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            tabIndex={-1}
            drag="y"
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.5 }}
            onDragEnd={(_, info: PanInfo) => {
              if (info.offset.y > 120 || info.velocity.y > 620) onClose();
            }}
            initial={{ y: 64, opacity: 0, filter: "blur(10px)" }}
            animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
            exit={{ y: 44, opacity: 0, filter: "blur(8px)", transition: { duration: 0.24, ease: EASE.swift } }}
            transition={{ duration: DUR.glide, ease: EASE.rise }}
            className={`glass ${tone === "prism" ? "glass--prism" : "glass--veil"} grain relative max-h-[86vh] w-full max-w-[560px] overflow-hidden rounded-t-[var(--r-xl)] outline-none md:rounded-[var(--r-xl)]`}
          >
            <div
              onPointerDown={(e) => dragControls.start(e)}
              className="mx-auto mt-3 h-1 w-10 shrink-0 touch-none rounded-full bg-[rgba(255,255,255,0.18)] md:hidden"
              style={{ cursor: "grab" }}
            />
            <div
              className="flex touch-none items-center justify-between px-6 pb-3 pt-4 md:pt-6"
              onPointerDown={(e) => dragControls.start(e)}
            >
              <h3 className="serif text-[1.25rem] text-[var(--l-100)]">{title}</h3>
              <button onClick={onClose} className="mono -mr-2 flex min-h-[40px] min-w-[56px] items-center justify-end px-2 text-[0.62rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]">CLOSE</button>
            </div>
            <div className="hairline mx-6" />
            <div className="pb-safe max-h-[64vh] overflow-y-auto overscroll-contain px-6 pb-10 pt-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/* ---- states: loading, empty, error ---------------------------- */

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`rounded-[var(--r-sm)] ${className}`}
      style={{
        background: "linear-gradient(100deg, rgba(255,255,255,0.045) 38%, rgba(255,255,255,0.10) 50%, rgba(255,255,255,0.045) 62%)",
        backgroundSize: "220% 100%",
        animation: "shimmer 2.2s linear infinite",
      }}
    />
  );
}

export function LoadingRows({ n = 3 }: { n?: number }) {
  return (
    <div aria-busy="true" aria-live="polite" className="flex flex-col gap-3.5">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="glass glass--veil rounded-[var(--r-md)] p-5">
          <div className="flex items-center gap-4">
            <Skeleton className="h-11 w-11 !rounded-full" />
            <div className="flex-1">
              <Skeleton className="h-3.5 w-1/2" />
              <Skeleton className="mt-2.5 h-2.5 w-1/3" />
            </div>
          </div>
          <Skeleton className="mt-4 h-2.5 w-full" />
          <Skeleton className="mt-2 h-2.5 w-4/5" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  icon: Icon = Search, title, hint, action, onAction,
}: {
  icon?: React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>;
  title: string;
  hint: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, filter: "blur(8px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: DUR.rise, ease: EASE.rise }}
      className="flex flex-col items-center py-16 text-center"
    >
      <div className="glass relative flex h-16 w-16 items-center justify-center rounded-full" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.16)" }}>
        <Icon size={22} strokeWidth={1.4} color="var(--l-40)" />
        <span className="absolute inset-0 rounded-full" style={{ background: "radial-gradient(60% 60% at 50% 30%, rgba(239,230,209,0.08), transparent 70%)" }} />
      </div>
      <p className="serif mt-6 text-[1.3rem] text-[var(--l-100)]">{title}</p>
      <p className="mt-2.5 max-w-[40ch] text-[0.88rem] leading-[1.7] text-[var(--l-40)]">{hint}</p>
      {action && (
        <button
          onClick={onAction}
          className="mt-7 rounded-full border border-[rgba(239,230,209,0.30)] px-6 py-2.5 text-[0.82rem] font-medium text-[var(--noor)] transition-all duration-300 hover:bg-[rgba(239,230,209,0.10)] hover:shadow-[0_0_30px_-8px_rgba(239,230,209,0.45)]"
        >
          {action}
        </button>
      )}
    </motion.div>
  );
}

export function ErrorState({
  title = "The light flickered", hint = "The connection dropped while gathering content.", onRetry,
}: {
  title?: string;
  hint?: string;
  onRetry?: () => void;
}) {
  const [retrying, setRetrying] = useState(false);
  return (
    <div role="alert" className="glass glass--veil flex flex-col items-center rounded-[var(--r-lg)] px-8 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full" style={{ background: "rgba(226,138,118,0.10)", boxShadow: "0 0 0 1px rgba(226,138,118,0.3)" }}>
        <WifiOff size={18} strokeWidth={1.5} color="var(--live)" />
      </span>
      <p className="serif mt-5 text-[1.25rem] text-[var(--l-100)]">{title}</p>
      <p className="mt-2 max-w-[42ch] text-[0.86rem] leading-[1.7] text-[var(--l-40)]">{hint}</p>
      {onRetry && (
        <button
          onClick={() => { setRetrying(true); setTimeout(() => { setRetrying(false); onRetry(); }, 700); }}
          className="mono mt-6 flex min-h-[44px] items-center gap-2.5 rounded-full border border-[var(--l-10)] px-5 text-[0.62rem] tracking-[0.16em] text-[var(--l-60)] transition-all duration-300 hover:border-[rgba(239,230,209,0.3)] hover:text-[var(--l-100)]"
        >
          <RefreshCw size={12} className={retrying ? "animate-spin" : ""} />
          {retrying ? "RECONNECTING…" : "TRY AGAIN"}
        </button>
      )}
    </div>
  );
}

/* ---- toggles & rows ------------------------------------------- */

/* a switch with a honest 44px target — the visual track is 32px,
   the touch surface is not */
export function Toggle({ on, onChange, label }: { on: boolean; onChange?: (v: boolean) => void; label?: string }) {
  return (
    <button
      onClick={() => onChange?.(!on)}
      role="switch"
      aria-checked={on}
      aria-label={label}
      className="-mx-2 flex h-11 shrink-0 items-center px-2"
    >
      <span
        className="relative flex h-8 w-[52px] items-center rounded-full transition-all duration-300"
        style={{
          background: on ? "rgba(239,230,209,0.22)" : "rgba(255,255,255,0.08)",
          boxShadow: on ? "0 0 0 1px rgba(239,230,209,0.4), 0 0 20px -6px rgba(239,230,209,0.5)" : "0 0 0 1px rgba(255,255,255,0.1)",
        }}
      >
        <motion.span
          animate={{ x: on ? 20 : 0 }}
          transition={{ duration: DUR.swift, ease: EASE.swift }}
          className="absolute left-1 h-6 w-6 rounded-full"
          style={{
            background: on ? "var(--noor)" : "rgba(255,255,255,0.35)",
            boxShadow: on ? "0 0 12px rgba(239,230,209,0.6)" : "none",
          }}
        />
      </span>
    </button>
  );
}

export function Row({
  icon: Icon, title, meta, onClick, right, seed: _seed,
}: {
  icon?: React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>;
  title: string;
  meta?: string;
  onClick?: () => void;
  right?: React.ReactNode;
  seed?: string;
}) {
  const inner = (
    <>
      {Icon && (
        <span className="glass glass--veil flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
          <Icon size={15} strokeWidth={1.6} color="var(--l-60)" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[0.9rem] font-medium text-[var(--l-100)]">{title}</span>
        {meta && <span className="mono mt-1 block truncate text-[0.58rem] tracking-[0.14em] text-[var(--l-40)]">{meta}</span>}
      </span>
      {right ?? <ChevronRight size={14} color="var(--l-20)" className="shrink-0 transition-colors group-hover:text-[var(--noor)]" />}
    </>
  );
  /* a Row without a destination is a label, not a control */
  if (!onClick) {
    return (
      <div className="group flex w-full items-center gap-4 rounded-[var(--r-md)] px-4.5 py-3.5 text-left" style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}>
        {inner}
      </div>
    );
  }
  return (
    <button
      onClick={onClick}
      className="group flex w-full min-h-[56px] items-center gap-4 rounded-[var(--r-md)] px-4.5 py-3.5 text-left transition-all duration-300 hover:bg-[rgba(255,255,255,0.045)] active:scale-[0.995]"
      style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
    >
      {inner}
    </button>
  );
}

/* ---- toast — a word of light, briefly -------------------------
   Tone is meaning: ok rests calm, noor glows warm, live burns.
   A toast may be tapped away. */

const TONE_COLOR: Record<"ok" | "noor" | "live", string> = {
  ok: "var(--ok)",
  noor: "var(--noor)",
  live: "var(--live)",
};

export function Toaster() {
  const { toasts, dismissToast } = useIBAL();
  return (
    <div
      role="status"
      aria-live="polite"
      className="pb-safe pointer-events-none fixed inset-x-0 bottom-28 z-[90] flex flex-col items-center gap-2.5 md:bottom-10"
    >
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.button
            key={t.id}
            onClick={() => dismissToast(t.id)}
            initial={{ opacity: 0, y: 18, scale: 0.96, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 10, scale: 0.97, filter: "blur(4px)", transition: { duration: 0.24, ease: EASE.swift } }}
            transition={{ duration: DUR.glide, ease: EASE.rise }}
            className="glass glass--prism pointer-events-auto flex min-h-[44px] max-w-[88vw] items-center gap-3 rounded-full px-5 py-3 text-left"
          >
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ background: TONE_COLOR[t.tone], boxShadow: `0 0 10px ${TONE_COLOR[t.tone]}` }}
            />
            <span className="text-[0.82rem] text-[var(--l-100)]">{t.text}</span>
          </motion.button>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ---- noor whisper row ------------------------------------------ */

export function NoorHint({ text, onClick }: { text: string; onClick?: () => void }) {
  const { setNoorOpen } = useIBAL();
  return (
    <button
      onClick={onClick ?? (() => setNoorOpen(true))}
      className="group flex w-full items-center gap-3.5 rounded-[var(--r-md)] px-4.5 py-3.5 text-left transition-all duration-300 hover:bg-[rgba(255,255,255,0.045)]"
      style={{
        background: "linear-gradient(180deg, rgba(239,230,209,0.055), rgba(239,230,209,0.02))",
        boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.16)",
      }}
    >
      <NoorDot size={9} />
      <span className="flex-1 text-[0.86rem] leading-[1.6] text-[var(--l-80)]">{text}</span>
      <Sparkles size={13} color="var(--noor)" className="shrink-0 opacity-60 transition-opacity group-hover:opacity-100!" />
    </button>
  );
}

/* ---- search pill — a tap opens the global search --------------- */

export function SearchBar({ placeholder, onOpen }: { placeholder: string; onOpen?: () => void }) {
  const { setSearchOpen } = useIBAL();
  return (
    <button
      onClick={onOpen ?? (() => setSearchOpen(true))}
      className="glass glass--veil flex w-full min-h-[48px] items-center gap-3.5 rounded-full px-5 text-left transition-all duration-300 hover:bg-[rgba(255,255,255,0.05)] active:scale-[0.99]"
    >
      <Search size={15} strokeWidth={1.6} color="var(--l-40)" />
      <span className="flex-1 text-[0.88rem] text-[var(--l-40)]">{placeholder}</span>
      <span className="mono hidden shrink-0 rounded-md border border-[var(--l-10)] px-2 py-1 text-[0.56rem] text-[var(--l-40)] sm:block">⌘K</span>
    </button>
  );
}
