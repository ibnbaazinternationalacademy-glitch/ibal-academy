"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Home, BookOpen, Users, UsersRound, Search, Bell, ScrollText, Radio, Bookmark, GraduationCap, Landmark, MessagesSquare, PanelLeftClose, PanelLeftOpen, Settings, Clock, ShieldCheck, ShieldAlert, Sparkles, Orbit,
} from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL, baseRoute } from "@/lib/store";
import { RAIL as ROLE_RAIL, ROLE_DEFS, type RailItem } from "@/lib/roles";
import NoorOrb, { NoorDot } from "@/components/noor/NoorOrb";
import { Avatar } from "@/components/ui/controls";
import SearchOverlay, { NotificationsSheet } from "./Overlays";

/* ============================================================
   THE SHELL — the operating environment of IBAL.

   The rail is the role's own navigation: a student's building
   has a learner's wing; a teacher's has a studio; the
   institution's people walk its halls; the platform's keepers
   pass the control room. Same architecture, same law — a
   different wing for each hand.

   Mobile: a floating dock that yields. It appears when you
   arrive, hides while you scroll (content wins), and never
   exists inside an immersive room. The global top bar is
   dissolved on a phone — every screen owns its own header;
   identity, inbox and alerts live where they belong: Home.

   Desktop: a rail of quiet light, grouped by intention —
   with the self at its foot. The rail folds to its icons
   (⌘B or the panel switch): Linear and Discord's law —
   collapsed is still navigation, never absence. Tooltips
   answer the icon; the active light never leaves.

   Chromeless routes (rooms, reels, readers, sūrahs, lessons,
   threads) carry their own furniture; the shell rests.
   Focus routes (the reader, the sūrah) silence even the rail
   on desktop — reading has no sidebar.
   ============================================================ */

/* the icon registry — roles declare icons by name; the shell
   resolves them, so navigation stays data, not JSX */
const HOME_ITEM: RailItem = { route: "home", icon: "Home", label: "Home" };

const ICONS: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number; color?: string; className?: string }>> = {
  BookOpen, ScrollText, Bookmark, Radio, GraduationCap, Landmark,
  Users, UsersRound, MessagesSquare, Clock, ShieldCheck, ShieldAlert, Home, Sparkles, Orbit,
};

/* the mobile dock — the universal wings every role shares:
   home, the school, the circle, the Book. The rail above is
   the role's own building; the dock below is the common ground. */
const TABS = [
  { route: "home", icon: Home, label: "Home" },
  { route: "learn", icon: BookOpen, label: "Learn" },
  { route: "social", icon: Users, label: "Circle" },
  { route: "quran", icon: ScrollText, label: "Qurʾān" },
];

/* the six focused experiences — they carry their own chrome */
const CHROMELESS = ["live/room", "messages/thread", "social/reels", "library/reader", "quran/surah", "learn/lesson"];
/* the two reading sanctuaries — on desktop even the rail is silent */
const FOCUS = ["library/reader", "quran/surah"];

const RAIL_W = 220;      // expanded — icon + label
const RAIL_W_NARROW = 68; // collapsed — icon only, never absence

export default function Shell() {
  const { route, go, user, searchOpen, setSearchOpen, unreadNotifs, setNoorOpen } = useIBAL();
  const [notifOpen, setNotifOpen] = useState(false);
  const [docked, setDocked] = useState(true); // dock visibility while scrolling
  const [collapsed, setCollapsed] = useState(false); // the folded rail — a choice that persists
  const [settling, setSettling] = useState(false); // the fold moment — the light snaps, then glides again
  const lastY = useRef(0);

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
    } catch { /* first visit */ }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("ibal.rail.v1", collapsed ? "narrow" : "wide");
    } catch { /* private mode */ }
    document.documentElement.style.setProperty("--rail-w", `${collapsed ? RAIL_W_NARROW : RAIL_W}px`);
  }, [collapsed]);

  /* ⌘K asks search; ⌘B folds the rail */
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
  }, [route]);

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
  const role = user?.role ?? "student";
  const railGroups = ROLE_RAIL[role];
  const railRoutes = railGroups.flatMap((g) => g.items).map((i) => i.route);
  const activeRoot =
    railRoutes.find((r) => tab.startsWith(r) || r === tab) ?? tab;

  return (
    <>
      {/* ---- desktop header — a thin line of self and signals ---- */}
      <header
        className={`fixed inset-x-0 top-0 z-40 hidden h-14 lg:flex lg:pl-[var(--rail-w,220px)] ${chromeless || focus ? "lg:hidden" : ""}`}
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

      {/* ---- desktop rail — grouped by intention; it folds to its
             icons and the icons keep their names as tooltips ----- */}
      <motion.nav
        className={`fixed inset-y-0 left-0 z-40 hidden flex-col px-3 py-6 lg:flex ${settling ? "overflow-hidden" : "overflow-visible"} ${focus ? "lg:!hidden" : ""}`}
        style={{ width: collapsed ? RAIL_W_NARROW : RAIL_W }}
        animate={{ width: collapsed ? RAIL_W_NARROW : RAIL_W }}
        transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
        aria-label="Primary"
        data-collapsed={collapsed}
      >
        {/* the wordmark row — the fold switch lives beside the name */}
        <div className={`mb-8 flex items-center ${collapsed ? "justify-center" : "justify-between px-1"}`}>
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
        {/* Home stands above the wings — every role begins here */}
        <div className="mb-1">
          <RailItemBtn item={HOME_ITEM} icon={Home} active={tab === "home"} collapsed={collapsed} settling={settling} onSelect={go} />
        </div>
        <div className="hairline mb-4 mx-2" />
        <div className="flex flex-col gap-5">
          {railGroups.map((group) => (
            <div key={group.label}>
              {collapsed ? (
                <span aria-hidden className="mx-auto mb-1.5 block h-px w-6 bg-[var(--l-08)]" />
              ) : (
                <p className="mb-1.5 px-3.5 mono text-[0.55rem] tracking-[0.28em] text-[var(--l-20)]">{group.label.toUpperCase()}</p>
              )}
              <div className="flex flex-col gap-0.5">
                {group.items.map((it) => (
                  <RailItemBtn
                    key={it.route}
                    item={it}
                    icon={ICONS[it.icon] ?? BookOpen}
                    active={activeRoot === it.route || activeRoot.startsWith(it.route + "/")}
                    collapsed={collapsed}
                    settling={settling}
                    onSelect={go}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-auto">
          <button
            onClick={() => go("noor")}
            aria-label="Open the Noor workspace"
            title="The Noor workspace — the intelligence layer"
            className={`group relative flex min-h-[44px] w-full items-center rounded-[var(--r-sm)] py-2 transition-colors hover:bg-[var(--hover-veil)] ${collapsed ? "justify-center" : "gap-3.5 px-2.5"}`}
          >
            <NoorOrb size={26} state="idle" />
            {!collapsed && <span className="text-[0.84rem] font-medium text-[var(--l-60)] transition-colors group-hover:text-[var(--l-100)]">Noor</span>}
          </button>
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

      {/* ---- floating dock (mobile) — content wins while you read;
             it does not exist at all inside the six focused rooms */}
      {!chromeless && (
      <div
        className={`pointer-events-none fixed inset-x-0 bottom-0 z-40 pt-8 transition-transform duration-500 lg:hidden ${docked ? "translate-y-0" : "translate-y-[150%]"}`}
        style={{ transitionTimingFunction: "cubic-bezier(0.32,0.72,0,1)", paddingBottom: "max(20px, env(safe-area-inset-bottom))" }}
      >
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36" style={{ background: "var(--dock-pool)" }} />
        <div className="pointer-events-auto relative mx-auto w-fit">
          <div className="glass glass--prism flex items-center gap-1 rounded-full px-3 py-2.5">
            {TABS.slice(0, 2).map((it) => (
              <DockItem key={it.route} {...it} active={tab === it.route} onClick={() => go(it.route)} />
            ))}
            <button
              onClick={() => go("noor")}
              className="relative mx-0.5 flex h-[52px] w-[52px] items-center justify-center"
              aria-label="Open the Noor workspace"
              title="The Noor workspace"
            >
              <NoorOrb size={50} state="idle" />
            </button>
            {TABS.slice(2).map((it) => (
              <DockItem key={it.route} {...it} active={tab === it.route} onClick={() => go(it.route)} />
            ))}
          </div>
        </div>
      </div>
      )}

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
      <NotificationsSheet open={notifOpen} onClose={() => setNotifOpen(false)} />
    </>
  );
}

/* one rail row — icon, name, active light, tooltip; shared by
   the Home row and every role-declared item */
function RailItemBtn({
  item, icon: Icon, active, collapsed, settling, onSelect,
}: {
  item: RailItem;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; color?: string; className?: string }>;
  active: boolean;
  collapsed: boolean;
  settling: boolean;
  onSelect: (to: string) => void;
}) {
  return (
    <button
      onClick={() => onSelect(item.route)}
      aria-current={active ? "page" : undefined}
      aria-label={item.label}
      className={`group relative flex min-h-[40px] items-center rounded-[var(--r-sm)] py-2 text-left transition-colors duration-300 ${collapsed ? "justify-center px-0" : "gap-3.5 px-3.5"} ${active ? "text-[var(--l-100)]" : "text-[var(--l-40)] hover:text-[var(--l-80)]"}`}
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
      {!collapsed && <span className="relative text-[0.84rem] font-medium">{item.label}</span>}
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
  );
}

function DockItem({
  icon: Icon, label, active, onClick,
}: {
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>;
  label: string;
  active: boolean;
  onClick: () => void;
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
      <Icon size={17} strokeWidth={1.6} color={active ? "var(--noor)" : "var(--l-40)"} />
    </button>
  );
}
