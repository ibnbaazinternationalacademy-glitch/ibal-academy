"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle, ArrowLeft, ChevronRight, RefreshCw, Search, Sparkles, WifiOff,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL, type NavDir } from "@/lib/store";
import { NoorDot } from "@/components/noor/NoorOrb";

/* ============================================================
   IBAL APP KIT — the shared furniture of the product.
   Nothing here invents a new style; everything speaks Lumen.
   ============================================================ */

/* ---- screen frame: the grammar of arriving ------------------- */

const VARIANTS: Record<NavDir, any> = {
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

export function Screen({ children, pad = "px-5 pb-36 pt-2 md:px-8" }: { children: React.ReactNode; pad?: string }) {
  const { dir } = useIBAL();
  return (
    <motion.div
      variants={VARIANTS[dir]}
      initial="initial"
      animate="animate"
      exit="exit"
      className={`mx-auto w-full max-w-[720px] ${pad}`}
    >
      {children}
    </motion.div>
  );
}

/* ---- screen header ------------------------------------------- */

export function ScreenHead({
  kicker, title, ar, back, action,
}: {
  kicker?: string;
  title: string;
  ar?: string;
  back?: boolean;
  action?: React.ReactNode;
}) {
  const { go } = useIBAL();
  return (
    <div className="mb-7 flex items-end justify-between gap-4">
      <div className="min-w-0">
        {back && (
          <button
            onClick={() => go("") /* replaced by parent-provided back */}
            className="hidden"
            aria-hidden
          />
        )}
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
      className="glass glass--veil flex h-10 items-center gap-2 rounded-full px-4 transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)]"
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
          className="mono shrink-0 text-[0.64rem] tracking-[0.16em] text-[var(--l-40)] transition-colors duration-300 hover:text-[var(--noor)]"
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
    <div className="flex items-center gap-1 overflow-x-auto rounded-full border border-[var(--l-06)] bg-[var(--s-2)] p-1.5" style={{ scrollbarWidth: "none" }}>
      {items.map((it) => {
        const active = it === value;
        return (
          <button
            key={it}
            onClick={() => onChange(it)}
            className="relative shrink-0 rounded-full px-4.5 py-2 text-[0.8rem] font-medium transition-colors duration-300"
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
  );
}

/* ---- bars & rings — progress held in light -------------------- */

export function LightBar({ value, className = "" }: { value: number; className?: string }) {
  return (
    <div className={`h-[3px] w-full rounded-full bg-[var(--l-06)] ${className}`}>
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
  value, size = 84, children,
}: {
  value: number;
  size?: number;
  children?: React.ReactNode;
}) {
  const r = size / 2 - 6;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={4} />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke="url(#ringGrad)" strokeWidth={4} strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - value / 100) }}
          transition={{ duration: 1.6, ease: EASE.rise }}
          style={{ filter: "drop-shadow(0 0 8px rgba(239,230,209,0.55))" }}
        />
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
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
    <div className={`flex flex-col items-center px-6 ${border ? "border-x border-[var(--l-06)]" : ""}`}>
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
  seed, className = "", tall = false,
}: {
  seed: string;
  className?: string;
  tall?: boolean;
}) {
  const h = hashSeed(seed);
  const comp = h % 4;
  const wx = 18 + (h % 34); // warm source x %
  const wy = 16 + ((h >> 3) % 30);
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(52% 62% at ${wx}% ${wy}%, rgba(239,230,209,0.16), transparent 68%), radial-gradient(40% 50% at ${88 - wx}% ${92 - wy}%, rgba(183,169,216,0.07), transparent 70%), linear-gradient(180deg, var(--s-3), var(--s-void))`,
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

/* ---- sheets — panels rise like breath ------------------------- */

export function Sheet({
  open, onClose, title, children, tone = "prism",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  tone?: "prism" | "veil";
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[70] flex items-end justify-center md:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: DUR.swift }}>
          <button className="absolute inset-0 bg-black/55 backdrop-blur-sm" onClick={onClose} aria-label="Close" />
          <motion.div
            initial={{ y: 64, opacity: 0, filter: "blur(10px)" }}
            animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
            exit={{ y: 44, opacity: 0, filter: "blur(8px)", transition: { duration: 0.24, ease: EASE.swift } }}
            transition={{ duration: DUR.glide, ease: EASE.rise }}
            className={`glass ${tone === "prism" ? "glass--prism" : "glass--veil"} grain relative max-h-[86vh] w-full max-w-[560px] overflow-hidden rounded-t-[var(--r-xl)] md:rounded-[var(--r-xl)]`}
          >
            <div className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-[rgba(255,255,255,0.18)] md:hidden" />
            <div className="flex items-center justify-between px-6 pb-3 pt-4 md:pt-6">
              <h3 className="serif text-[1.25rem] text-[var(--l-100)]">{title}</h3>
              <button onClick={onClose} className="mono text-[0.62rem] tracking-[0.16em] text-[var(--l-40)] transition-colors hover:text-[var(--l-100)]">CLOSE</button>
            </div>
            <div className="hairline mx-6" />
            <div className="max-h-[64vh] overflow-y-auto px-6 pb-10 pt-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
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
    <div className="flex flex-col gap-3.5">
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
    <div className="glass glass--veil flex flex-col items-center rounded-[var(--r-lg)] px-8 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full" style={{ background: "rgba(226,138,118,0.10)", boxShadow: "0 0 0 1px rgba(226,138,118,0.3)" }}>
        <WifiOff size={18} strokeWidth={1.5} color="var(--live)" />
      </span>
      <p className="serif mt-5 text-[1.25rem] text-[var(--l-100)]">{title}</p>
      <p className="mt-2 max-w-[42ch] text-[0.86rem] leading-[1.7] text-[var(--l-40)]">{hint}</p>
      {onRetry && (
        <button
          onClick={() => { setRetrying(true); setTimeout(() => { setRetrying(false); onRetry(); }, 900); }}
          className="mono mt-6 flex items-center gap-2.5 rounded-full border border-[var(--l-10)] px-5 py-2.5 text-[0.62rem] tracking-[0.16em] text-[var(--l-60)] transition-all duration-300 hover:border-[rgba(239,230,209,0.3)] hover:text-[var(--l-100)]"
        >
          <RefreshCw size={12} className={retrying ? "animate-spin" : ""} />
          {retrying ? "RECONNECTING…" : "TRY AGAIN"}
        </button>
      )}
    </div>
  );
}

/* ---- toggles & rows ------------------------------------------- */

export function Toggle({ on, onChange }: { on: boolean; onChange?: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange?.(!on)}
      className="relative h-7 w-12 shrink-0 rounded-full transition-all duration-300"
      style={{
        background: on ? "rgba(239,230,209,0.22)" : "rgba(255,255,255,0.08)",
        boxShadow: on ? "0 0 0 1px rgba(239,230,209,0.4), 0 0 20px -6px rgba(239,230,209,0.5)" : "0 0 0 1px rgba(255,255,255,0.1)",
      }}
      aria-pressed={on}
    >
      <motion.span
        layout
        transition={{ duration: DUR.swift, ease: EASE.swift }}
        className="absolute top-1 h-5 w-5 rounded-full"
        style={{
          left: on ? 26 : 4,
          background: on ? "var(--noor)" : "rgba(255,255,255,0.35)",
          boxShadow: on ? "0 0 12px rgba(239,230,209,0.6)" : "none",
        }}
      />
    </button>
  );
}

export function Row({
  icon: Icon, title, meta, onClick, right, seed,
}: {
  icon?: React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>;
  title: string;
  meta?: string;
  onClick?: () => void;
  right?: React.ReactNode;
  seed?: string;
}) {
  return (
    <button
      onClick={onClick}
      className="group flex w-full items-center gap-4 rounded-[var(--r-md)] px-4.5 py-3.5 text-left transition-all duration-300 hover:bg-[rgba(255,255,255,0.045)]"
      style={{ boxShadow: "inset 0 0 0 1px var(--l-06)" }}
    >
      {Icon && (
        <span className="glass glass--veil flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
          <Icon size={15} strokeWidth={1.6} color="var(--l-60)" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[0.9rem] font-medium text-[var(--l-100)]">{title}</span>
        {meta && <span className="mono mt-1 block truncate text-[0.58rem] tracking-[0.14em] text-[var(--l-20)]">{meta}</span>}
      </span>
      {right ?? <ChevronRight size={14} color="var(--l-20)" className="shrink-0 transition-colors group-hover:text-[var(--noor)]" />}
    </button>
  );
}

/* ---- toast — a word of light, briefly ------------------------- */

export function Toaster() {
  const { toasts } = useIBAL();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-28 z-[90] flex flex-col items-center gap-2.5 md:bottom-10">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 18, scale: 0.96, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 10, scale: 0.97, filter: "blur(4px)", transition: { duration: 0.24, ease: EASE.swift } }}
            transition={{ duration: DUR.glide, ease: EASE.rise }}
            className="glass glass--prism flex items-center gap-3 rounded-full px-5 py-3"
          >
            <NoorDot size={7} />
            <span className="text-[0.82rem] text-[var(--l-100)]">{t.text}</span>
          </motion.div>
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
      <Sparkles size={13} color="var(--noor)" className="shrink-0 opacity-60 transition-opacity group-hover:opacity-100" />
    </button>
  );
}

/* ---- search pill — a tap opens the global search --------------- */

export function SearchBar({ placeholder, onOpen }: { placeholder: string; onOpen?: () => void }) {
  const { setSearchOpen } = useIBAL();
  return (
    <button
      onClick={onOpen ?? (() => setSearchOpen(true))}
      className="glass glass--veil flex w-full items-center gap-3.5 rounded-full px-5 py-3.5 text-left transition-all duration-300 hover:bg-[rgba(255,255,255,0.05)]"
    >
      <Search size={15} strokeWidth={1.6} color="var(--l-40)" />
      <span className="flex-1 text-[0.88rem] text-[var(--l-40)]">{placeholder}</span>
      <span className="mono hidden shrink-0 rounded-md border border-[var(--l-10)] px-2 py-1 text-[0.56rem] text-[var(--l-40)] sm:block">⌘K</span>
    </button>
  );
}
