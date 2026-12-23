"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Command, BookOpen, MessagesSquare, Sparkles, ArrowRight } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";

/* ============================================================
   BUTTONS — three voices, one grammar.
   Primary carries light; Noor carries warmth; Ghost stays quiet.
   ============================================================ */

type BtnProps = {
  children: React.ReactNode;
  variant?: "primary" | "noor" | "glass" | "ghost";
  size?: "md" | "sm";
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
};

export function Button({ children, variant = "primary", size = "md", className = "", onClick, disabled }: BtnProps) {
  const pad = size === "sm" ? "px-4.5 py-2 text-[0.78rem]" : "px-6 py-2.5 text-[0.86rem]";
  const state = disabled ? " opacity-55 pointer-events-none" : "";
  if (variant === "primary")
    return (
      <button onClick={onClick} disabled={disabled} className={`luminous rounded-full bg-[var(--l-100)] font-medium text-black transition-all duration-300 hover:scale-[1.025] hover:shadow-[0_0_36px_-6px_rgba(239,230,209,0.55)] active:scale-[0.98] ${pad} ${state} ${className}`}>
        {children}
      </button>
    );
  if (variant === "noor")
    return (
      <button onClick={onClick} disabled={disabled} className={`rounded-full border border-[rgba(239,230,209,0.30)] font-medium text-[var(--noor)] transition-all duration-300 hover:bg-[rgba(239,230,209,0.10)] hover:shadow-[0_0_30px_-8px_rgba(239,230,209,0.45)] active:scale-[0.98] ${pad} ${state} ${className}`}>
        {children}
      </button>
    );
  if (variant === "glass")
    return (
      <button onClick={onClick} disabled={disabled} className={`glass glass--veil rounded-full font-medium text-[var(--l-100)] transition-all duration-300 hover:bg-[rgba(255,255,255,0.06)] active:scale-[0.98] ${pad} ${state} ${className}`}>
        {children}
      </button>
    );
  return (
    <button onClick={onClick} disabled={disabled} className={`rounded-full font-medium text-[var(--l-60)] transition-all duration-300 hover:text-[var(--l-100)] active:scale-[0.98] ${pad} ${state} ${className}`}>
      {children}
    </button>
  );
}

export function IconButton({
  icon: Icon,
  label,
  active = false,
  tone = "default",
}: {
  icon: React.ComponentType<{ size?: number | string; strokeWidth?: number; color?: string }>;
  label: string;
  active?: boolean;
  tone?: "default" | "noor" | "live";
}) {
  const color =
    tone === "live" ? "var(--live)" : active || tone === "noor" ? "var(--noor)" : "var(--l-60)";
  return (
    <button
      aria-label={label}
      className={`glass glass--veil flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 hover:scale-[1.05] hover:bg-[rgba(255,255,255,0.07)] active:scale-95 ${
        active ? "glow-warm" : ""
      }`}
    >
      <Icon size={16} strokeWidth={1.6} color={color} />
    </button>
  );
}

/* ============================================================
   INPUT — a recessed well. Light enters on focus.
   ============================================================ */

export function Field({
  label,
  placeholder,
  value,
  onChange,
  hint,
}: {
  label: string;
  placeholder: string;
  value?: string;
  onChange?: (v: string) => void;
  hint?: string;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div>
      <span className="kicker !text-[0.62rem]">{label}</span>
      <div
        className={`relative mt-2.5 rounded-[var(--r-sm)] border px-4.5 py-3.5 transition-all duration-400 ${
          focused
            ? "border-[rgba(239,230,209,0.35)] bg-[var(--s-3)] shadow-[0_0_0_1px_rgba(239,230,209,0.2),0_0_36px_-10px_rgba(239,230,209,0.35)]"
            : "border-[var(--l-06)] bg-[var(--s-2)] hover:border-[var(--l-10)]"
        }`}
        style={{ boxShadow: focused ? undefined : "inset 0 1px 0 rgba(255,255,255,0.06)" }}
      >
        <input
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          className="w-full bg-transparent text-[0.92rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
        />
        {hint && !focused && (
          <span className="mono absolute right-4 top-1/2 -translate-y-1/2 text-[0.62rem] tracking-[0.1em] text-[var(--l-20)]">
            {hint}
          </span>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   SEARCH — one gesture, the field opens like a breath.
   ============================================================ */

const SUGGESTIONS = [
  { icon: BookOpen, title: "Sūrah al-Mulk", meta: "TAFSĪR · LESSON 12" },
  { icon: MessagesSquare, title: "Halaqah — Arabic Morphology", meta: "LIVE · 24 MIN" },
  { icon: Sparkles, title: "Ask Noor: explain āyah 34", meta: "AI · ANSWERS WITH SOURCES" },
];

export function SearchExpand() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="relative">
      <motion.div
        layout
        onClick={() => {
          if (!open) {
            setOpen(true);
            setTimeout(() => inputRef.current?.focus(), 60);
          }
        }}
        transition={{ duration: DUR.glide, ease: EASE.rise }}
        className={`relative cursor-text overflow-visible rounded-full border px-5 py-3.5 transition-colors duration-500 ${
          open
            ? "border-[rgba(239,230,209,0.4)] bg-[var(--s-3)] shadow-[0_0_0_1px_rgba(239,230,209,0.22),0_0_44px_-10px_rgba(239,230,209,0.4)]"
            : "glass glass--veil border-transparent hover:bg-[rgba(255,255,255,0.05)]"
        }`}
      >
        <div className="flex items-center gap-3.5">
          <Search size={16} strokeWidth={1.6} color={open ? "var(--noor)" : "var(--l-40)"} />
          {open ? (
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onBlur={() => setTimeout(() => setOpen(false), 180)}
              placeholder="Search lessons, halaqahs, people…"
              className="w-full bg-transparent text-[0.92rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
            />
          ) : (
            <span className="flex-1 text-[0.9rem] text-[var(--l-40)]">Search everything</span>
          )}
          <span className="mono flex shrink-0 items-center gap-1.5 rounded-md border border-[var(--l-10)] px-2 py-1 text-[0.6rem] text-[var(--l-40)]">
            <Command size={10} /> K
          </span>
        </div>
      </motion.div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, filter: "blur(8px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -6, filter: "blur(6px)", transition: { duration: 0.18, ease: EASE.swift } }}
            transition={{ duration: 0.42, delay: 0.06, ease: EASE.rise }}
            className="glass absolute inset-x-0 top-[calc(100%+10px)] z-20 overflow-hidden rounded-[var(--r-md)] p-2"
          >
            {SUGGESTIONS.map((s, i) => (
              <motion.button
                key={s.title}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12 + i * 0.06, duration: 0.4, ease: EASE.rise }}
                onMouseDown={(e) => e.preventDefault()}
                className="group flex w-full items-center gap-4 rounded-[var(--r-sm)] px-4 py-3 text-left transition-colors duration-300 hover:bg-[rgba(255,255,255,0.05)]"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--s-4)]" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.14)" }}>
                  <s.icon size={14} strokeWidth={1.6} color="var(--l-80)" />
                </span>
                <span className="flex-1">
                  <span className="block text-[0.86rem] text-[var(--l-100)]">{s.title}</span>
                  <span className="mono mt-0.5 block text-[0.58rem] tracking-[0.16em] text-[var(--l-20)]">{s.meta}</span>
                </span>
                <ArrowRight size={13} className="opacity-0 transition-opacity duration-300 group-hover:opacity-60" color="var(--l-60)" />
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ============================================================
   CHIP & AVATAR — the smallest citizens
   ============================================================ */

export function Chip({ children, tone = "default" }: { children: React.ReactNode; tone?: "default" | "noor" | "live" }) {
  const styles =
    tone === "noor"
      ? "border-[rgba(239,230,209,0.3)] text-[var(--noor)]"
      : tone === "live"
        ? "border-[rgba(226,138,118,0.4)] text-[var(--live)]"
        : "border-[var(--l-10)] text-[var(--l-60)]";
  return (
    <span className={`mono inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[0.6rem] uppercase tracking-[0.16em] ${styles}`}>
      {children}
    </span>
  );
}

export function Avatar({
  initials,
  size = 40,
  tone = "default",
  src,
}: {
  initials: string;
  size?: number;
  tone?: "default" | "noor";
  src?: string | null;
}) {
  return (
    <span
      className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-full font-medium"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.34,
        background: "linear-gradient(180deg, var(--s-4), var(--s-2))",
        boxShadow:
          tone === "noor"
            ? "inset 0 1px 0 rgba(255,255,255,0.25), 0 0 0 1px rgba(239,230,209,0.35), 0 0 22px -6px rgba(239,230,209,0.4)"
            : "inset 0 1px 0 rgba(255,255,255,0.16), 0 0 0 1px rgba(255,255,255,0.08)",
        color: "var(--l-80)",
        letterSpacing: "0.06em",
      }}
    >
      {src ? (
        /* the hand's own photograph — initials rest beneath, unseen */
        <img src={src} alt="" className="h-full w-full object-cover" aria-hidden />
      ) : (
        initials
      )}
    </span>
  );
}
