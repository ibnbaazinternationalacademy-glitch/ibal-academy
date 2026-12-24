"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, BookOpen, CheckCheck, FileText, Headphones, MessageCircle, Radio, Search, Settings2, Sparkles } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL, type NotifItem, LINK_OK } from "@/lib/store";
import { NOTIF_CATEGORIES, CATEGORY_META, type NotifCategory } from "@/lib/roles";
import { Avatar } from "@/components/ui/controls";
import { EmptyState, Sheet, useModal } from "./kit";
import { NoorDot } from "@/components/noor/NoorOrb";
import { COURSES, LIVE, LIBRARY, PEOPLE, POSTS } from "@/lib/data-core";

/* ============================================================
   CORE OVERLAYS — search that opens like a breath;
   notifications that arrive like letters. Both glass, both Lumen.
   ============================================================ */

/* ---- GLOBAL SEARCH ------------------------------------------- */

type Results = {
  courses: typeof COURSES;
  people: { id: string; name: string; initials?: string; title?: string }[];
  posts: typeof POSTS;
  lib: typeof LIBRARY;
  live: typeof LIVE;
  total: number;
};

export default function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { go, setNoorOpen, people: peopleStore, myPosts, feedPosts, serverConvs } = useIBAL();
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

  /* search reads the REAL corpus: the platform's catalog (empty
     until published) AND the account's own world — the server's
     roster, the words real hands wrote, the rooms that exist */
  const results: Results | null = useMemo(() => {
    if (!query) return null;
    const courses = COURSES.filter((c) => (c.title + " " + c.category + " " + c.ar).toLowerCase().includes(query)).slice(0, 3);
    const people = Object.values(peopleStore).filter((p) => (p.name + " " + (p as { title?: string }).title).toLowerCase().includes(query)).slice(0, 3)
      .map((p) => ({ id: p.id, name: p.name, initials: p.initials, title: "A hand on the platform" }));
    const posts = [...myPosts, ...feedPosts, ...POSTS].filter((p) => p.body.toLowerCase().includes(query)).slice(0, 2);
    const lib = LIBRARY.filter((l) => (l.title + " " + l.kind).toLowerCase().includes(query)).slice(0, 3);
    const live = LIVE.filter((l) => (l.title + " " + l.note).toLowerCase().includes(query)).slice(0, 2);
    const convs = serverConvs.filter((c) => (c.title + " " + c.preview).toLowerCase().includes(query)).slice(0, 2);
    const liveAll = [...live, ...convs.map((c) => ({ id: c.id, title: c.title, teacher: "", when: "", status: "later" as const, room: "Messages", note: c.preview }))];
    return { courses, people, posts, lib, live: liveAll, total: courses.length + people.length + posts.length + lib.length + liveAll.length };
  }, [query, peopleStore, myPosts, feedPosts, serverConvs]);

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
                        <Res key={l.id} icon={Radio} title={l.title} meta={`${l.room.toUpperCase()} · ${l.when.toUpperCase()}`} onClick={() => { remember(query); onClose(); go("live"); }} />
                      ))}
                    </G>
                    {results.people.length > 0 && (
                      <G label="PEOPLE">
                        {results.people.map((p) => (
                          <Res key={p.id} avatar={p.initials ?? p.name.slice(0, 2).toUpperCase()} title={p.name} meta={(p.title ?? "A hand on the platform").toUpperCase()} onClick={() => { remember(query); onClose(); go(`social/profile/${p.id}`); }} />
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
                          <Res key={p.id} avatar={PEOPLE[p.author]?.initials ?? "·"} title={p.body.slice(0, 64) + "…"} meta={`@${(PEOPLE[p.author]?.name ?? p.author ?? "a voice").toUpperCase()}`} onClick={() => { remember(query); onClose(); go("social"); }} />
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

/* icon by kind — a notification arrives already dressed */
const KIND_ICONS: Record<string, typeof Bell> = {
  noor: Sparkles, live: Radio, social: MessageCircle, learn: Bell, grade: FileText,
  apply: Bell, flag: Bell, system: Bell,
};

export function NotificationsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, notifItems, unreadNotifs, markNotifRead, markNotifsRead, go, setNoorOpen } = useIBAL();
  const role = user?.role ?? "student";
  const roleCategories = NOTIF_CATEGORIES[role];

  /* filter chips: all, then the role's own categories that exist in the feed */
  const present = roleCategories.filter((c) => notifItems.some((n) => n.category === c));
  const [filter, setFilter] = useState<string>("all");
  const activeFilter = filter !== "all" && !present.includes(filter as NotifCategory) ? "all" : filter;

  useEffect(() => {
    if (open) setFilter("all");
  }, [open]);

  const items = useMemo(() => {
    const sorted = [...notifItems].sort((a, b) => b.ts - a.ts);
    return activeFilter === "all" ? sorted : sorted.filter((n) => n.category === activeFilter);
  }, [notifItems, activeFilter]);

  /* a notification knows where it lives — opening it reads it too.
     The link is re-checked against the hand that holds the bell:
     a letter may never walk a stranger into a room they cannot enter. */
  const openNotif = (n: NotifItem) => {
    markNotifRead(n.id);
    onClose();
    const allowed = LINK_OK[role];
    if (n.link && (!allowed || allowed.has(n.link))) go(n.link);
    else if (n.link) {
      go("home");
    } else if (n.kind === "noor") setNoorOpen(true);
    else go("home");
  };

  const unreadHere = items.filter((n) => !n.read).length;

  return (
    <Sheet open={open} onClose={onClose} title="Notifications">
      {/* the filters — a role's own categories, honestly labeled */}
      <div className="mb-3 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Notification categories" style={{ scrollbarWidth: "none" }}>
        <FilterChip label="All" count={unreadNotifs} active={activeFilter === "all"} onClick={() => setFilter("all")} />
        {present.map((c) => (
          <FilterChip
            key={c}
            label={CATEGORY_META[c].label}
            count={notifItems.filter((n) => n.category === c && !n.read).length}
            active={activeFilter === c}
            onClick={() => setFilter(c)}
          />
        ))}
      </div>

      <div className="mb-4 flex items-center justify-between">
        <span className="kicker !text-[0.58rem]">
          {activeFilter === "all" ? (unreadNotifs ? `${unreadNotifs} UNREAD` : "ALL CAUGHT UP") : CATEGORY_META[activeFilter as NotifCategory].note.toUpperCase()}
        </span>
        <div className="flex items-center gap-4">
          {unreadHere > 0 && (
            <button onClick={() => markNotifsRead()} className="mono flex min-h-[40px] items-center gap-2 text-[0.6rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--noor)]">
              <CheckCheck size={12} /> MARK ALL READ
            </button>
          )}
          <button onClick={() => { onClose(); go("profile/settings"); }} className="mono flex min-h-[40px] items-center gap-2 text-[0.6rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--noor)]">
            <Settings2 size={12} /> PREFERENCES
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {items.map((n, i) => {
          const Icon = KIND_ICONS[n.kind ?? ""] ?? Bell;
          const fresh = !n.read;
          const urgent = n.priority === "critical" || n.priority === "high";
          return (
            <motion.button
              key={n.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.04, 0.4), duration: DUR.glide, ease: EASE.rise }}
              onClick={() => openNotif(n)}
              aria-label={`${n.title} — ${fresh ? "unread" : "read"}`}
              className="group flex items-start gap-4 rounded-[var(--r-md)] px-4 py-4 text-left transition-colors duration-300 hover:bg-[rgba(255,255,255,0.045)]"
              style={{
                boxShadow: "inset 0 0 0 1px var(--l-06)",
                background: fresh ? "linear-gradient(180deg, rgba(239,230,209,0.045), transparent)" : undefined,
              }}
            >
              <span
                className="glass glass--veil mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                style={urgent && fresh ? { boxShadow: "inset 0 0 0 1px rgba(226,138,118,0.4)" } : undefined}
              >
                <Icon size={14} strokeWidth={1.6} color={n.kind === "noor" ? "var(--noor)" : n.kind === "live" || urgent ? "var(--live)" : "var(--l-60)"} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3">
                  <span className={`text-[0.88rem] ${fresh ? "font-medium text-[var(--l-100)]" : "text-[var(--l-60)]"}`}>
                    {n.title}
                    {n.priority === "critical" && <span className="mono ml-2 text-[0.5rem] tracking-[0.14em] text-[var(--live)]">URGENT</span>}
                  </span>
                  <span className="mono shrink-0 text-[0.56rem] text-[var(--l-20)]">{n.time}</span>
                </span>
                <span className={`mt-1.5 block text-[0.8rem] leading-[1.6] ${fresh ? "text-[var(--l-40)]" : "text-[var(--l-20)]"}`}>{n.body}</span>
                <span className="mono mt-2 block text-[0.5rem] tracking-[0.14em] text-[var(--l-20)] opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  {CATEGORY_META[n.category].label.toUpperCase()}{n.link ? " · OPEN →" : ""}
                </span>
              </span>
              {fresh && <span className="mt-2 h-2 w-2 shrink-0 rounded-full" style={{ background: "var(--noor)", boxShadow: "0 0 10px rgba(239,230,209,0.7)" }} />}
            </motion.button>
          );
        })}

        {items.length === 0 && (
          <div className="mt-4">
            <EmptyState
              icon={CheckCheck}
              title={activeFilter === "all" ? "The day is quiet" : `No ${CATEGORY_META[activeFilter as NotifCategory].label.toLowerCase()} letters yet`}
              hint="Everything has been read. Noor will hold the next thing gently until you return."
            />
          </div>
        )}
      </div>
    </Sheet>
  );
}

function FilterChip({ label, count, active, onClick }: { label: string; count: number; active: boolean; onClick: () => void }) {
  return (
    <button
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`mono flex min-h-[38px] shrink-0 items-center gap-2 rounded-full border px-4 text-[0.56rem] tracking-[0.14em] transition-all duration-300 ${
        active
          ? "border-[rgba(239,230,209,0.45)] bg-[rgba(239,230,209,0.1)] text-[var(--noor)]"
          : "border-[var(--l-10)] text-[var(--l-40)] hover:text-[var(--l-100)]"
      }`}
    >
      {label.toUpperCase()}
      {count > 0 && (
        <span
          className="flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 text-[0.5rem]"
          style={{ background: active ? "rgba(239,230,209,0.85)" : "rgba(255,255,255,0.08)", color: active ? "#000" : "var(--l-60)" }}
        >
          {count}
        </span>
      )}
    </button>
  );
}
