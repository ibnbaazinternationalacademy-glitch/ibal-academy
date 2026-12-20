"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, BookOpen, CheckCheck, FileText, Headphones, MessageCircle, Radio, Search, Sparkles } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL } from "@/lib/store";
import { Avatar } from "@/components/ui/controls";
import { EmptyState, Sheet, useModal } from "./kit";
import { NoorDot } from "@/components/noor/NoorOrb";
import { COURSES, LIVE, LIBRARY, NOTIFS, PEOPLE, POSTS } from "@/lib/data";

/* ============================================================
   CORE OVERLAYS — search that opens like a breath;
   notifications that arrive like letters. Both glass, both Lumen.
   ============================================================ */

/* ---- GLOBAL SEARCH ------------------------------------------- */

type Results = {
  courses: typeof COURSES;
  people: (typeof PEOPLE)[string][];
  posts: typeof POSTS;
  lib: typeof LIBRARY;
  live: typeof LIVE;
  total: number;
};

export default function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { go, setNoorOpen } = useIBAL();
  const [q, setQ] = useState("");
  const [phase, setPhase] = useState<"typing" | "searching">("typing");
  const [recents, setRecents] = useState<string[]>([]);
  const modalRef = useModal(open, onClose);

  useEffect(() => {
    if (open) {
      setQ("");
      setPhase("typing");
      try { setRecents(JSON.parse(localStorage.getItem("ibal.search.recents") ?? "[]").slice(0, 4)); } catch { setRecents([]); }
    }
  }, [open]);

  /* a short, honest debounce — long enough that the light does not
     strobe on every keystroke, short enough to feel instant */
  useEffect(() => {
    if (!q.trim()) { setPhase("typing"); return; }
    setPhase("searching");
    const t = setTimeout(() => setPhase("typing"), 220);
    return () => clearTimeout(t);
  }, [q]);

  const remember = (r: string) => {
    setRecents((prev) => {
      const next = [r, ...prev.filter((x) => x !== r)].slice(0, 4);
      try { localStorage.setItem("ibal.search.recents", JSON.stringify(next)); } catch { /* private mode */ }
      return next;
    });
  };

  const query = q.trim().toLowerCase();

  const results: Results | null = useMemo(() => {
    if (!query) return null;
    const courses = COURSES.filter((c) => (c.title + " " + c.category + " " + c.ar).toLowerCase().includes(query)).slice(0, 3);
    const people = Object.values(PEOPLE).filter((p) => (p.name + " " + p.title).toLowerCase().includes(query)).slice(0, 3);
    const posts = POSTS.filter((p) => p.body.toLowerCase().includes(query)).slice(0, 2);
    const lib = LIBRARY.filter((l) => (l.title + " " + l.kind).toLowerCase().includes(query)).slice(0, 3);
    const live = LIVE.filter((l) => (l.title + " " + l.note).toLowerCase().includes(query)).slice(0, 2);
    return { courses, people, posts, lib, live, total: courses.length + people.length + posts.length + lib.length + live.length };
  }, [query]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="fixed inset-0 z-[80] overflow-y-auto">
          <button className="absolute inset-0 bg-black/65 backdrop-blur-xl" onClick={onClose} aria-label="Close search" tabIndex={-1} />
          <motion.div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-label="Search IBAL"
            tabIndex={-1}
            initial={{ y: -24, opacity: 0, filter: "blur(10px)" }}
            animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
            exit={{ y: -16, opacity: 0, filter: "blur(6px)", transition: { duration: 0.22, ease: EASE.swift } }}
            transition={{ duration: DUR.glide, ease: EASE.rise }}
            className="relative mx-auto mt-[12vh] w-full max-w-[640px] px-5 pb-16 outline-none"
          >
            <div className="glass glass--prism grain overflow-hidden rounded-[var(--r-xl)]">
              <div className="flex items-center gap-4 px-6 py-5">
                <Search size={17} strokeWidth={1.6} color="var(--noor)" />
                <input
                  autoFocus
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && query) {
                      remember(q.trim());
                      /* Enter on results opens the first hit — the way search should feel */
                      const first = results?.courses[0] ?? null;
                      if (results && results.total > 0) {
                        onClose();
                        if (first) go(`learn/course/${first.id}`);
                        else if (results.people[0]) go(`social/profile/${results.people[0].id}`);
                        else if (results.lib[0]) go(`library/reader/${results.lib[0].id}`);
                        else go("social");
                      }
                    }
                  }}
                  placeholder="Search lessons, halaqahs, people, the library…"
                  aria-label="Search IBAL"
                  className="min-w-0 flex-1 bg-transparent text-[1rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
                />
                <span className="mono hidden shrink-0 rounded-md border border-[var(--l-10)] px-2 py-1 text-[0.58rem] text-[var(--l-40)] sm:block">ESC</span>
              </div>
              <div className="hairline mx-6" />

              <div className="px-3 pb-3 pt-3">
                {!query && (
                  <div className="px-3 pb-2 pt-1">
                    <span className="kicker !text-[0.6rem]">RECENT</span>
                    <div className="mt-3.5 flex flex-wrap gap-2">
                      {recents.length > 0 ? recents.map((r) => (
                        <button key={r} onClick={() => setQ(r)} className="glass glass--veil flex min-h-[40px] items-center rounded-full px-4 text-[0.78rem] text-[var(--l-60)] transition-all duration-300 hover:text-[var(--l-100)]">
                          {r}
                        </button>
                      )) : (
                        <span className="text-[0.82rem] text-[var(--l-20)]">Nothing searched yet — your questions will gather here, quietly.</span>
                      )}
                    </div>
                    <div className="mt-7 flex items-center gap-3.5 rounded-[var(--r-md)] px-4 py-4" style={{ background: "linear-gradient(180deg, rgba(239,230,209,0.06), rgba(239,230,209,0.02))", boxShadow: "inset 0 0 0 1px rgba(239,230,209,0.16)" }}>
                      <Sparkles size={15} color="var(--noor)" />
                      <span className="flex-1 text-[0.88rem] text-[var(--l-80)]">Ask Noor instead — I search with sources</span>
                      <button
                        onClick={() => { onClose(); setNoorOpen(true); }}
                        className="mono shrink-0 rounded-full border border-[rgba(239,230,209,0.3)] px-4 py-2 text-[0.6rem] tracking-[0.16em] text-[var(--noor)] transition-colors hover:bg-[rgba(239,230,209,0.1)]"
                      >
                        ASK
                      </button>
                    </div>
                  </div>
                )}

                {query && phase === "searching" && (
                  <div className="flex items-center gap-3 px-4 py-7">
                    <NoorDotMini />
                    <span className="shimmer-text text-[0.9rem]">Reading the whole of IBAL…</span>
                  </div>
                )}

                {query && phase === "typing" && results && results.total === 0 && (
                  <EmptyState
                    title="Nothing answers to that name"
                    hint="Try a sūrah, a teacher, a science — or let Noor carry the question where search cannot."
                    action="Ask Noor"
                    onAction={() => { onClose(); setNoorOpen(true); }}
                  />
                )}

                {query && phase === "typing" && results && results.total > 0 && (
                  <div className="flex flex-col gap-1 py-1">
                    <G label="LESSONS & LIVE">
                      {results.courses.map((c) => (
                        <Res key={c.id} icon={BookOpen} title={c.title} meta={`${c.category.toUpperCase()} · ${PEOPLE[c.teacher]?.name?.toUpperCase() ?? ""}`} onClick={() => { remember(query); onClose(); go(`learn/course/${c.id}`); }} />
                      ))}
                      {results.live.map((l) => (
                        <Res key={l.id} icon={Radio} title={l.title} meta={`${l.when.toUpperCase()} · ${l.registered.toUpperCase()}`} onClick={() => { remember(query); onClose(); go("live"); }} />
                      ))}
                    </G>
                    {results.people.length > 0 && (
                      <G label="PEOPLE">
                        {results.people.map((p) => (
                          <Res key={p.id} avatar={p.initials} title={p.name} meta={p.title.toUpperCase()} onClick={() => { remember(query); onClose(); go(`social/profile/${p.id}`); }} />
                        ))}
                      </G>
                    )}
                    {results.lib.length > 0 && (
                      <G label="LIBRARY">
                        {results.lib.map((l) => (
                          <Res key={l.id} icon={l.kind === "Audio" ? Headphones : FileText} title={l.title} meta={`${l.kind.toUpperCase()} · ${l.meta.toUpperCase()}`} onClick={() => { remember(query); onClose(); go(`library/reader/${l.id}`); }} />
                        ))}
                      </G>
                    )}
                    {results.posts.length > 0 && (
                      <G label="POSTS">
                        {results.posts.map((p) => (
                          <Res key={p.id} avatar={PEOPLE[p.author]?.initials} title={p.body.slice(0, 64) + "…"} meta={`@${(PEOPLE[p.author]?.name ?? "").toUpperCase()}`} onClick={() => { remember(query); onClose(); go("social"); }} />
                        ))}
                      </G>
                    )}
                  </div>
                )}
              </div>
            </div>
            <p className="mono mt-5 text-center text-[0.56rem] tracking-[0.2em] text-[var(--l-20)]">
              EVERY ANSWER IN IBAL ARRIVES WITH ITS SOURCES
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function NoorDotMini() {
  return <NoorDot size={8} />;
}

function G({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <span className="kicker block px-4 pb-2 pt-4 !text-[0.58rem]">{label}</span>
      {children}
    </div>
  );
}

function Res({
  icon: Icon, avatar, title, meta, onClick,
}: {
  icon?: React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>;
  avatar?: string;
  title: string;
  meta: string;
  onClick: () => void;
}) {
  return (
    <button onClick={onClick} className="group flex min-h-[52px] w-full items-center gap-4 rounded-[var(--r-sm)] px-4 py-3 text-left transition-colors duration-300 hover:bg-[rgba(255,255,255,0.05)]">
      {avatar ? <Avatar initials={avatar} size={34} /> : Icon ? (
        <span className="glass glass--veil flex h-9 w-9 items-center justify-center rounded-full">
          <Icon size={14} strokeWidth={1.6} color="var(--l-80)" />
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[0.86rem] text-[var(--l-100)]">{title}</span>
        <span className="mono mt-0.5 block truncate text-[0.56rem] tracking-[0.16em] text-[var(--l-40)]">{meta}</span>
      </span>
    </button>
  );
}

/* ---- NOTIFICATION CENTER ------------------------------------- */

export function NotificationsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { notifsRead, markNotifsRead, go, setNoorOpen } = useIBAL();

  const ICONS: Record<string, typeof Bell> = {
    noor: Sparkles, live: Radio, social: MessageCircle, learn: Bell,
  };

  /* a notification knows where it lives */
  const openNotif = (kind: string) => {
    onClose();
    if (kind === "noor") setNoorOpen(true);
    else if (kind === "live") go("live");
    else if (kind === "learn") go("learn");
    else go("social");
  };

  return (
    <Sheet open={open} onClose={onClose} title="Notifications">
      <div className="mb-4 flex items-center justify-between">
        <span className="kicker !text-[0.58rem]">TODAY</span>
        {!notifsRead && (
          <button onClick={() => markNotifsRead()} className="mono flex min-h-[40px] items-center gap-2 text-[0.6rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--noor)]">
            <CheckCheck size={12} /> MARK ALL READ
          </button>
        )}
      </div>
      <div className="flex flex-col gap-2">
        {NOTIFS.map((n, i) => {
          const Icon = ICONS[n.kind] ?? Bell;
          const fresh = !notifsRead && i < 3;
          return (
            <motion.button
              key={n.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05, duration: DUR.glide, ease: EASE.rise }}
              onClick={() => openNotif(n.kind)}
              className="group flex items-start gap-4 rounded-[var(--r-md)] px-4 py-4 text-left transition-colors duration-300 hover:bg-[rgba(255,255,255,0.045)]"
              style={{
                boxShadow: "inset 0 0 0 1px var(--l-06)",
                background: fresh ? "linear-gradient(180deg, rgba(239,230,209,0.045), transparent)" : undefined,
              }}
            >
              <span className="glass glass--veil mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
                <Icon size={14} strokeWidth={1.6} color={n.kind === "noor" ? "var(--noor)" : n.kind === "live" ? "var(--live)" : "var(--l-60)"} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-[0.88rem] font-medium text-[var(--l-100)]">{n.title}</span>
                  <span className="mono shrink-0 text-[0.56rem] text-[var(--l-20)]">{n.time}</span>
                </span>
                <span className="mt-1.5 block text-[0.8rem] leading-[1.6] text-[var(--l-40)]">{n.body}</span>
              </span>
              {fresh && <span className="mt-2 h-2 w-2 shrink-0 rounded-full" style={{ background: "var(--noor)", boxShadow: "0 0 10px rgba(239,230,209,0.7)" }} />}
            </motion.button>
          );
        })}
      </div>
      {notifsRead && (
        <div className="mt-6">
          <EmptyState
            icon={CheckCheck}
            title="The day is quiet"
            hint="Everything has been read. Noor will hold the next thing gently until you return."
          />
        </div>
      )}
    </Sheet>
  );
}
