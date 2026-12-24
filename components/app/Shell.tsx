"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Home, BookOpen, Users, Search, Bell, ScrollText, Radio, GraduationCap, Landmark, MessagesSquare,
  PanelLeftClose, PanelLeftOpen, Settings, Clock, ShieldCheck, ShieldAlert, Sparkles, Plus,
  GraduationCap as ClassIcon, X, Bookmark, Terminal as TerminalIcon, History as HistoryIcon, Pin as PinIcon,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL, baseRoute } from "@/lib/store";
import { RAIL as ROLE_RAIL, ROLE_DEFS, can, type RailItem } from "@/lib/roles";
import { listenRoom } from "@/lib/liveBus";
import NoorDot from "@/components/noor/NoorOrb";
import { Avatar } from "@/components/ui/controls";
import SearchOverlay, { NotificationsSheet } from "./Overlays";

/* ============================================================
   THE SHELL — the operating environment of IBAL.

   THE SIDEBAR IS THE PRIMARY NAVIGATION (the certification
   contract): scrollable, searchable, collapsible, and honest —
   it carries the role's own wings, the rooms it truly belongs
   to (its classrooms and its academy, read from the account's
   real record), the places it actually went (recents), the
   places it chose to keep close (pins), and — for the roles
   that hold the keys — the platform's tools and the developer
   terminal. It never overflows: the wings scroll, the self
   and the switches never leave.

   Noor is NOT in the primary navigation. It is a tool, not a
   wing: a dedicated workspace opened deliberately — from the
   search, from the home orb, from ⌘⇧O, from the hints — the
   way one opens an instrument, not a corridor.

   Mobile: the dock exposes the primary destinations and
   nothing else — Home, Learn, Live, Community, Create,
   Notifications, Profile. Create opens only real flows for
   the role that holds them.

   Desktop: the rail folds to its icons (⌘B or the switch):
   Linear and Discord's law — collapsed is still navigation,
   never absence. Tooltips answer the icon.

   Chromeless routes (rooms, reels, readers, sūrahs, lessons,
   threads) carry their own furniture; the shell rests.
   Focus routes (the reader, the sūrah) silence even the rail.
   ============================================================ */

/* the icon registry — roles declare icons by name; the shell
   resolves them, so navigation stays data, not JSX */
const HOME_ITEM: RailItem = { route: "home", icon: "Home", label: "Home" };

const ICONS: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number; color?: string; className?: string }>> = {
  BookOpen, ScrollText, Bookmark, Radio, GraduationCap, Landmark,
  Users, MessagesSquare, Clock, ShieldCheck, ShieldAlert, Home, Sparkles,
  Terminal: TerminalIcon, History: HistoryIcon, Pin: PinIcon,
};

/* the mobile dock — the primary destinations, and only those */
const DOCK_TABS = [
  { route: "home", icon: Home, label: "Home" },
  { route: "learn", icon: BookOpen, label: "Learn" },
  { route: "live", icon: Radio, label: "Live" },
  { route: "social", icon: Users, label: "Community" },
];

/* the six focused experiences — they carry their own chrome */
const CHROMELESS = ["live/room", "messages/thread", "social/reels", "library/reader", "quran/surah", "learn/lesson"];
/* the two reading sanctuaries — on desktop even the rail is silent */
const FOCUS = ["library/reader", "quran/surah"];

const RAIL_W = 236;      // expanded — icon + label
const RAIL_W_NARROW = 68; // collapsed — icon only, never absence

type RecentEntry = { route: string; label: string; at: number };

/* route names for the recents ledger — a route is named, never shown raw */
function labelFor(route: string): string | null {
  const map: Record<string, string> = {
    learn: "Learn", quran: "Qurʾān", library: "Library", live: "Live", classroom: "Classroom",
    groups: "Groups", seminar: "Seminar", social: "Circle", messages: "Messages", institution: "Institution",
    tools: "Tools", invite: "Invite", ops: "Operations", terminal: "System terminal", profile: "Profile",
  };
  const base = route.split("/")[0];
  if (map[route]) return map[route];
  if (map[base]) return map[base];
  return null;
}

export default function Shell() {
  const { route, go, user, searchOpen, setSearchOpen, unreadNotifs, enrolled, teacherCourses } = useIBAL();
  const [notifOpen, setNotifOpen] = useState(false);
  const [docked, setDocked] = useState(true); // dock visibility while scrolling
  const [collapsed, setCollapsed] = useState(false); // the folded rail — a choice that persists
  const [settling, setSettling] = useState(false); // the fold moment — the light snaps, then glides again
  const [pins, setPins] = useState<string[]>([]);
  const [recents, setRecents] = useState<RecentEntry[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const lastY = useRef(0);

  const role = user?.role ?? "student";

  const flipRail = () => {
    setCollapsed((c) => !c);
    setSettling(true);
    window.setTimeout(() => setSettling(false), 480);
  };

  /* the fold is remembered — one width, every visit */
  useEffect(() => {
    try {
      const v = localStorage.getItem("ibal.rail.v1");
      if (v === "narrow") setCollapsed(true);
      const p = localStorage.getItem("ibal.pins.v1");
      if (p) {
        const arr = JSON.parse(p);
        if (Array.isArray(arr)) setPins(arr.filter((x: unknown) => typeof x === "string").slice(0, 6));
      }
      const r = localStorage.getItem("ibal.recents.v1");
      if (r) {
        const arr = JSON.parse(r);
        if (Array.isArray(arr)) setRecents(arr.slice(0, 5));
      }
    } catch { /* first visit */ }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("ibal.rail.v1", collapsed ? "narrow" : "wide");
    } catch { /* private mode */ }
    document.documentElement.style.setProperty("--rail-w", `${collapsed ? RAIL_W_NARROW : RAIL_W}px`);
  }, [collapsed]);

  /* ⌘K asks search; ⌘B folds the rail; ⌘⇧N opens create */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(!searchOpen);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        flipRail();
      }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "n") {
        e.preventDefault();
        setCreateOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setSearchOpen, searchOpen]);

  /* Home raises the alerts sheet — the only place the cluster lives.
     The sheet follows the hand: a route change closes it, so it
     never blocks a room the user asked for. */
  useEffect(() => {
    const onNotifs = () => setNotifOpen(true);
    window.addEventListener("ibal:notifs", onNotifs);
    return () => window.removeEventListener("ibal:notifs", onNotifs);
  }, []);

  useEffect(() => {
    setNotifOpen(false);
    setCreateOpen(false);
  }, [route]);

  /* the recents ledger — where this hand actually walked. Chromeless
     rooms are recorded too (returning to a reader is navigation). */
  useEffect(() => {
    if (!route || route === "home") return;
    const label = labelFor(route);
    if (!label) return;
    setRecents((prev) => {
      const next = [{ route, label, at: Date.now() }, ...prev.filter((r) => r.route !== route)].slice(0, 5);
      try { localStorage.setItem("ibal.recents.v1", JSON.stringify(next)); } catch { /* private mode */ }
      return next;
    });
  }, [route]);

  const togglePin = (r: string) => {
    setPins((prev) => {
      const next = prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r].slice(0, 6);
      try { localStorage.setItem("ibal.pins.v1", JSON.stringify(next)); } catch { /* private mode */ }
      return next;
    });
  };

  /* the dock is a shy host: it yields while you scroll down and
     returns the moment you look up — attention follows content */
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const dy = y - lastY.current;
      if (y < 140 || dy < -6) setDocked(true);
      else if (dy > 6) setDocked(false);
      lastY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const tab = baseRoute(route) === route ? route : route.split("/")[0];
  const chromeless = CHROMELESS.some((c) => route.startsWith(c));
  const focus = FOCUS.some((c) => route.startsWith(c));

  /* the rail is the role's building — resolved from the role registry,
     with Home itself standing above the wings */
  const railGroups = useMemo(() => ROLE_RAIL[role], [role]);
  const railRoutes = railGroups.flatMap((g) => g.items).map((i) => i.route);
  const activeRoot =
    railRoutes.find((r) => tab.startsWith(r) || r === tab) ?? tab;

  /* the rooms this account truly belongs to — read from the record */
  const myClassrooms = useMemo(() => {
    if (can(role, "teach")) {
      return teacherCourses.map((c) => ({ route: "classroom", label: c.title }));
    }
    return Object.keys(enrolled).filter((k) => enrolled[k]).map((id) => ({
      route: `learn/course/${id}`,
      label: id === "mulk" ? "The Night Sūrah" : id === "sarf" ? "Arabic Morphology" : id,
    }));
  }, [role, teacherCourses, enrolled]);

  const keepersTools = can(role, "platform.audit") || can(role, "moderation.view");

  /* the seminar's lamp — passive listen, no presence, no heartbeat:
     the rail lights a red dot only when a real host is live */
  const [seminarLive, setSeminarLive] = useState(false);
  useEffect(() => listenRoom("live:seminar", (s) => setSeminarLive(s?.status === "open")), []);

  return (
    <>
      {/* ---- desktop header — a thin line of self and signals ---- */}
      <header
        className={`fixed inset-x-0 top-0 z-40 hidden h-14 lg:flex lg:pl-[var(--rail-w,236px)] ${chromeless || focus ? "lg:hidden" : ""}`}
        style={{ transition: "padding 420ms cubic-bezier(0.16, 1, 0.3, 1)" }}
      >
        {/* the header is chrome over content — it occludes, every theme */}
        <div
          className="absolute inset-0 backdrop-blur-xl"
          style={{ background: "var(--chrome-bar)" }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-px"
          style={{ background: "linear-gradient(90deg, transparent, var(--hairline) 12%, var(--hairline) 88%, transparent)" }}
        />
        <div className="relative flex flex-1 items-center justify-end gap-1.5 px-8">
          <button
            onClick={() => setSearchOpen(true)}
            className="glass glass--veil flex h-10 w-10 items-center justify-center rounded-full transition-all duration-300 hover:bg-[var(--hover-veil)] active:scale-95"
            aria-label="Search — Command K"
          >
            <Search size={15} strokeWidth={1.6} color="var(--l-60)" />
          </button>
          <button
            onClick={() => go("messages")}
            aria-label="Messages"
            className="glass glass--veil relative flex h-10 w-10 items-center justify-center rounded-full transition-all duration-300 hover:bg-[var(--hover-veil)] active:scale-95"
          >
            <MessagesSquare size={15} strokeWidth={1.6} color="var(--l-60)" />
          </button>
          <button
            onClick={() => setNotifOpen(true)}
            className="glass glass--veil relative flex h-10 w-10 items-center justify-center rounded-full transition-all duration-300 hover:bg-[var(--hover-veil)] active:scale-95"
            aria-label={unreadNotifs ? `Notifications — ${unreadNotifs} unread` : "Notifications"}
          >
            <Bell size={15} strokeWidth={1.6} color="var(--l-60)" />
            {unreadNotifs > 0 && (
              <span
                className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full"
                style={{ background: "var(--noor)", boxShadow: "0 0 10px 1px rgba(239,230,209,0.8)" }}
              />
            )}
          </button>
          <button
            onClick={() => go("profile")}
            aria-label={`Profile — ${user?.name ?? "account"}`}
            className="ml-1 flex h-10 w-10 items-center justify-center transition-transform duration-300 hover:scale-105 active:scale-95"
          >
            <Avatar initials={user?.initials ?? "—"} size={34} tone="noor" />
          </button>
        </div>
      </header>

      {/* ---- desktop rail — the primary navigation. Its wings scroll;
             the self and the switches never leave. ----- */}
      <motion.nav
        className={`fixed inset-y-0 left-0 z-40 hidden flex-col px-3 py-6 lg:flex ${settling ? "overflow-hidden" : "overflow-visible"} ${focus ? "lg:!hidden" : ""}`}
        style={{ width: collapsed ? RAIL_W_NARROW : RAIL_W }}
        animate={{ width: collapsed ? RAIL_W_NARROW : RAIL_W }}
        transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
        aria-label="Primary"
        data-collapsed={collapsed}
      >
        {/* the wordmark row — the fold switch lives beside the name */}
        <div className={`mb-5 flex items-center ${collapsed ? "justify-center" : "justify-between px-1"}`}>
          <button onClick={() => go("home")} aria-label="Home" className={`flex items-center ${collapsed ? "" : "gap-3 px-2"}`}>
            <NoorDot size={11} />
            {!collapsed && <span className="text-[0.9rem] font-medium tracking-[0.3em] text-[var(--l-100)]">IBAL</span>}
          </button>
          <button
            onClick={flipRail}
            aria-label={collapsed ? "Expand the rail" : "Fold the rail to icons"}
            aria-expanded={!collapsed}
            title={`${collapsed ? "Expand" : "Fold"} (⌘B)`}
            className={`glass glass--veil flex h-9 w-9 items-center justify-center rounded-full transition-all hover:bg-[var(--hover-veil)] active:scale-95 ${collapsed ? "" : "mr-1"}`}
          >
            {collapsed ? <PanelLeftOpen size={14} color="var(--l-40)" /> : <PanelLeftClose size={14} color="var(--l-40)" />}
          </button>
        </div>

        {/* the search row — the rail answers before it navigates */}
        <button
          onClick={() => setSearchOpen(true)}
          className={`glass glass--veil mb-4 flex min-h-[40px] items-center rounded-[var(--r-sm)] text-left transition-colors hover:bg-[var(--hover-veil)] ${collapsed ? "justify-center px-0" : "gap-3 px-3.5"}`}
          aria-label="Search IBAL — Command K"
          title="Search (⌘K)"
        >
          <Search size={15} strokeWidth={1.6} color="var(--l-40)" className="shrink-0" />
          {!collapsed && <span className="text-[0.82rem] text-[var(--l-20)]">Search…</span>}
          {!collapsed && <span className="mono ml-auto rounded border border-[var(--l-08)] px-1.5 py-0.5 text-[0.5rem] text-[var(--l-20)]">⌘K</span>}
        </button>

        {/* the wings scroll; the law: never overflow, never trap */}
        <div
          className={`scroll-shell min-h-0 flex-1 ${collapsed ? "" : "pr-1"}`}
          style={{ overflowY: "auto", scrollbarWidth: "none", maskImage: "linear-gradient(180deg, transparent 0, #000 12px, #000 calc(100% - 16px), transparent 100%)", WebkitMaskImage: "linear-gradient(180deg, transparent 0, #000 12px, #000 calc(100% - 16px), transparent 100%)" }}
        >
          {/* Home stands above the wings — every role begins here */}
          <div className="mb-1">
            <RailItemBtn item={HOME_ITEM} icon={Home} active={tab === "home"} collapsed={collapsed} settling={settling} onSelect={go} />
          </div>
          <div className="hairline mb-4 mx-2" />

          {/* pins — the rooms this hand chose to keep close */}
          {pins.length > 0 && (
            <RailSection label="Pinned" collapsed={collapsed}>
              {pins.map((r) => (
                <RailItemBtn
                  key={`pin-${r}`}
                  item={{ route: r, icon: "Pin", label: labelFor(r) ?? r }}
                  icon={PinIcon}
                  active={activeRoot === r}
                  collapsed={collapsed}
                  settling={settling}
                  onSelect={go}
                  pinned
                  onUnpin={() => togglePin(r)}
                />
              ))}
            </RailSection>
          )}

          {/* recents — where this hand actually walked */}
          {recents.length > 0 && (
            <RailSection label="Recent" collapsed={collapsed}>
              {recents.map((r) => (
                <RailItemBtn
                  key={`rec-${r.route}`}
                  item={{ route: r.route, icon: "History", label: r.label }}
                  icon={HistoryIcon}
                  active={activeRoot === r.route}
                  collapsed={collapsed}
                  settling={settling}
                  onSelect={go}
                />
              ))}
            </RailSection>
          )}

          {railGroups.map((group) => (
            <RailSection key={group.label} label={group.label} collapsed={collapsed}>
              {group.items.map((it) => (
                <RailItemBtn
                  key={it.route}
                  item={it}
                  icon={ICONS[it.icon] ?? BookOpen}
                  active={activeRoot === it.route || activeRoot.startsWith(it.route + "/")}
                  collapsed={collapsed}
                  settling={settling}
                  onSelect={go}
                  onPin={() => togglePin(it.route)}
                  pinned={pins.includes(it.route)}
                  live={it.route === "seminar" && seminarLive}
                />
              ))}
            </RailSection>
          ))}

          {/* the rooms the account truly belongs to — real record, no stubs */}
          {myClassrooms.length > 0 && (
            <RailSection label={can(role, "teach") ? "Your classrooms" : "Your courses"} collapsed={collapsed}>
              {myClassrooms.slice(0, 6).map((c) => (
                <RailItemBtn
                  key={`cls-${c.route}-${c.label}`}
                  item={{ route: c.route, icon: "GraduationCap", label: c.label }}
                  icon={ClassIcon}
                  active={activeRoot === c.route || (c.route.startsWith("learn/course/") && route === c.route)}
                  collapsed={collapsed}
                  settling={settling}
                  onSelect={go}
                />
              ))}
            </RailSection>
          )}

          {/* the keepers' wing — only for the roles that hold the keys */}
          {keepersTools && (
            <RailSection label="Platform" collapsed={collapsed}>
              {can(role, "moderation.view") && (
                <RailItemBtn item={{ route: "ops", icon: "ShieldCheck", label: "Operations" }} icon={ShieldCheck} active={tab === "ops"} collapsed={collapsed} settling={settling} onSelect={go} />
              )}
              {can(role, "platform.audit") && (
                <RailItemBtn item={{ route: "terminal", icon: "Terminal", label: "System terminal" }} icon={TerminalIcon} active={tab === "terminal"} collapsed={collapsed} settling={settling} onSelect={go} />
              )}
            </RailSection>
          )}
        </div>

        {/* the self — settings and identity, never scrolled away */}
        <div className="mt-2 shrink-0">
          <div className="hairline mb-3 mx-2" />
          <button
            onClick={() => go("profile/settings")}
            aria-label={`Settings — ${user?.name ?? "account"}`}
            className={`group relative flex min-h-[44px] w-full items-center rounded-[var(--r-sm)] py-2 transition-colors hover:bg-[var(--hover-veil)] ${collapsed ? "justify-center" : "gap-3.5 px-2.5"}`}
          >
            <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center">
              <Avatar initials={user?.initials ?? "—"} size={26} />
            </span>
            {!collapsed && <span className="min-w-0 flex-1 truncate text-left text-[0.84rem] font-medium text-[var(--l-60)] transition-colors group-hover:text-[var(--l-100)]">{user?.name ?? "Account"}</span>}
            {!collapsed && <Settings size={13} strokeWidth={1.6} color="var(--l-20)" className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100!" />}
          </button>
        </div>
      </motion.nav>

      {/* ---- the dock (mobile) — the primary destinations, and only
             those; create opens only real flows for the role ---- */}
      {!chromeless && (
      <div
        className={`pointer-events-none fixed inset-x-0 bottom-0 z-40 pt-8 transition-transform duration-500 lg:hidden ${docked ? "translate-y-0" : "translate-y-[150%]"}`}
        style={{ transitionTimingFunction: "cubic-bezier(0.32,0.72,0,1)", paddingBottom: "max(20px, env(safe-area-inset-bottom))" }}
      >
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36" style={{ background: "var(--dock-pool)" }} />
        <div className="pointer-events-auto relative mx-auto w-fit">
          <div className="glass glass--prism flex items-center gap-0.5 rounded-full px-2 py-2">
            {DOCK_TABS.slice(0, 2).map((it) => (
              <DockItem key={it.route} {...it} active={tab === it.route} onClick={() => go(it.route)} />
            ))}
            <button
              onClick={() => setCreateOpen(true)}
              className="relative mx-1 flex h-[52px] w-[52px] items-center justify-center"
              aria-label="Create — post, course, room, or question"
              title="Create"
            >
              <span
                className="flex h-[46px] w-[46px] items-center justify-center rounded-full transition-transform duration-300 active:scale-95"
                style={{ background: "var(--l-100)", boxShadow: "0 6px 24px -6px rgba(239,230,209,0.55)" }}
              >
                <Plus size={19} color="var(--s-2)" strokeWidth={2} />
              </span>
            </button>
            {DOCK_TABS.slice(2).map((it) => (
              <DockItem key={it.route} {...it} active={tab === it.route} onClick={() => go(it.route)} />
            ))}
            <DockItem icon={Bell} label="Notifications" active={false} onClick={() => setNotifOpen(true)} />
            <DockItem icon={null as unknown as React.ComponentType<{ size?: number }>} label={user?.name ?? "Profile"} active={tab === "profile"} onClick={() => go("profile")} avatar={user?.initials ?? "—"} />
          </div>
        </div>
      </div>
      )}

      {/* the create sheet — every action is a real flow the role holds */}
      <AnimatePresence>
        {createOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-[80] flex items-end justify-center p-4 lg:hidden"
          >
            <button className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setCreateOpen(false)} aria-label="Close create sheet" tabIndex={-1} />
            <motion.div
              initial={{ y: 60, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 60, opacity: 0, transition: { duration: 0.2 } }}
              transition={{ duration: DUR.glide, ease: EASE.rise }}
              role="dialog"
              aria-modal="true"
              aria-label="Create"
              className="glass glass--prism grain relative w-full max-w-[420px] rounded-[var(--r-xl)] p-6"
              style={{ paddingBottom: "max(24px, env(safe-area-inset-bottom))" }}
            >
              <div className="flex items-center justify-between">
                <p className="serif text-[1.2rem] text-[var(--l-100)]">What will you begin?</p>
                <button onClick={() => setCreateOpen(false)} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--l-40)] hover:bg-[rgba(255,255,255,0.06)]">
                  <X size={14} />
                </button>
              </div>
              <div className="mt-4 flex flex-col gap-1">
                <CreateAction
                  icon={MessagesSquare}
                  label="Write a post"
                  note="A voice from you, in the Circle"
                  onClick={() => { setCreateOpen(false); go("social"); setTimeout(() => window.dispatchEvent(new CustomEvent("ibal:create", { detail: { kind: "post" } })), 350); }}
                />
                <CreateAction
                  icon={Sparkles}
                  label="Ask Noor"
                  note="Carry a question to the workspace"
                  onClick={() => { setCreateOpen(false); go("noor"); }}
                />
                {can(role, "teach") && (
                  <>
                    <CreateAction
                      icon={GraduationCap}
                      label="New course vessel"
                      note="A classroom is yours to pour"
                      onClick={() => { setCreateOpen(false); go("classroom"); setTimeout(() => window.dispatchEvent(new CustomEvent("ibal:create", { detail: { kind: "course" } })), 350); }}
                    />
                    <CreateAction
                      icon={Radio}
                      label="Host a live room"
                      note="Open the desk, begin the gathering"
                      onClick={() => { setCreateOpen(false); go("live"); }}
                    />
                    <CreateAction
                      icon={Bell}
                      label="Send an announcement"
                      note="Written once, kept, delivered"
                      onClick={() => { setCreateOpen(false); go("classroom"); setTimeout(() => window.dispatchEvent(new CustomEvent("ibal:create", { detail: { kind: "announce" } })), 350); }}
                    />
                  </>
                )}
                {!can(role, "teach") && (
                  <CreateAction
                    icon={Radio}
                    label="Join a live room"
                    note="The next gathering takes its seat"
                    onClick={() => { setCreateOpen(false); go("live/waiting"); }}
                  />
                )}
                {can(role, "platform.users") && (
                  <CreateAction
                    icon={ShieldCheck}
                    label="Review applications"
                    note="The queue that awaits a decision"
                    onClick={() => { setCreateOpen(false); go("institution"); }}
                  />
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
      <NotificationsSheet open={notifOpen} onClose={() => setNotifOpen(false)} />
    </>
  );
}

/* a labelled rail section — label collapses to a rule */
function RailSection({ label, collapsed, children }: { label: string; collapsed: boolean; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      {collapsed ? (
        <span aria-hidden className="mx-auto mb-1.5 block h-px w-6 bg-[var(--l-08)]" />
      ) : (
        <p className="mb-1.5 px-3.5 mono text-[0.55rem] tracking-[0.28em] text-[var(--l-20)]">{label.toUpperCase()}</p>
      )}
      <div className="flex flex-col gap-0.5">{children}</div>
    </div>
  );
}

/* one rail row — icon, name, active light, tooltip, pin; shared by
   the Home row and every role-declared item */
function RailItemBtn({
  item, icon: Icon, active, collapsed, settling, onSelect, pinned, onPin, onUnpin, live,
}: {
  item: RailItem;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; color?: string; className?: string }>;
  active: boolean;
  collapsed: boolean;
  settling: boolean;
  onSelect: (to: string) => void;
  pinned?: boolean;
  onPin?: () => void;
  onUnpin?: () => void;
  live?: boolean;  /* a real broadcast is running behind this door */
}) {
  return (
    <div className="group relative">
      <button
        onClick={() => onSelect(item.route)}
        aria-current={active ? "page" : undefined}
        aria-label={item.label}
        className={`relative flex min-h-[40px] w-full items-center rounded-[var(--r-sm)] py-2 text-left transition-colors duration-300 ${collapsed ? "justify-center px-0" : "gap-3.5 px-3.5"} ${active ? "text-[var(--l-100)]" : "text-[var(--l-40)] hover:text-[var(--l-80)]"}`}
      >
        {active && (
          <motion.span
            layoutId="rail-light"
            transition={{ duration: settling ? 0 : DUR.glide, ease: EASE.rise }}
            className="absolute inset-0 rounded-[var(--r-sm)]"
            style={{
              background: "linear-gradient(180deg, var(--rail-active-a), var(--rail-active-b))",
              boxShadow: "inset 0 1px 0 var(--rail-active-edge)",
            }}
          />
        )}
        <Icon size={15} strokeWidth={1.6} color={active ? "var(--noor)" : "var(--l-40)"} className="relative shrink-0" />
        {!collapsed && <span className="relative min-w-0 flex-1 truncate text-[0.84rem] font-medium">{item.label}</span>}
        {live && (
          <span className="absolute right-3 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full" style={{ background: "var(--live)", boxShadow: "0 0 8px var(--live)", animation: "breathe 2.4s ease-in-out infinite" }} aria-hidden />
        )}
        {/* the tooltip — collapsed is still navigation */}
        {collapsed && (
          <span
            role="tooltip"
            className="glass glass--veil pointer-events-none !absolute left-[calc(100%+14px)] top-1/2 z-50 -translate-y-1/2 whitespace-nowrap rounded-full px-3.5 py-2 text-[0.74rem] font-medium text-[var(--l-80)] opacity-0 shadow-[0_8px_30px_-8px_rgba(0,0,0,0.9)] transition-opacity duration-200 group-hover:opacity-100! group-focus-visible:opacity-100!"
            style={{ transitionDelay: "220ms" }}
          >
            {item.label}
          </span>
        )}
      </button>
      {/* the pin — a hover affordance on the expanded rail */}
      {!collapsed && (onPin || onUnpin) && (
        <button
          onClick={(e) => { e.stopPropagation(); (onUnpin ?? onPin)?.(); }}
          aria-label={pinned ? `Unpin ${item.label}` : `Pin ${item.label} to the rail`}
          aria-pressed={!!pinned}
          className={`absolute right-1.5 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full transition-all ${pinned ? "opacity-60!" : "opacity-0"} group-hover:opacity-60! hover:opacity-100! focus-visible:opacity-100!`}
        >
          <PinIcon size={11} strokeWidth={1.8} color={pinned ? "var(--noor)" : "var(--l-20)"} className={pinned ? "rotate-45" : ""} />
        </button>
      )}
    </div>
  );
}

function DockItem({
  icon: Icon, label, active, onClick, avatar,
}: {
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }> | null;
  label: string;
  active: boolean;
  onClick: () => void;
  avatar?: string;
}) {
  return (
    <button
      onClick={onClick}
      className="relative flex h-12 w-12 items-center justify-center"
      aria-label={label}
      aria-current={active ? "page" : undefined}
    >
      {active && (
        <motion.span
          layoutId="dock-dot"
          transition={{ duration: DUR.glide, ease: EASE.rise }}
          className="absolute -top-0.5 h-1 w-1 rounded-full"
          style={{ background: "var(--noor)", boxShadow: "0 0 10px 2px rgba(239,230,209,0.8)" }}
        />
      )}
      {avatar ? (
        <span className="flex h-7 w-7 items-center justify-center">
          <Avatar initials={avatar} size={26} tone={active ? "noor" : "default"} />
        </span>
      ) : (
        Icon && <Icon size={17} strokeWidth={1.6} color={active ? "var(--noor)" : "var(--l-40)"} />
      )}
    </button>
  );
}

function CreateAction({
  icon: Icon, label, note, onClick,
}: {
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>;
  label: string;
  note: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex min-h-[56px] items-center gap-4 rounded-[var(--r-md)] px-3 py-2.5 text-left transition-colors hover:bg-[rgba(255,255,255,0.05)] active:scale-[0.99]"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ background: "rgba(239,230,209,0.08)" }}>
        <Icon size={16} color="var(--noor)" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[0.9rem] font-medium text-[var(--l-100)]">{label}</span>
        <span className="mono mt-0.5 block truncate text-[0.54rem] tracking-[0.14em] text-[var(--l-20)]">{note.toUpperCase()}</span>
      </span>
    </button>
  );
}
