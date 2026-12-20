"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Home, BookOpen, Users, UsersRound, Search, Bell, ScrollText, Radio, Bookmark, GraduationCap, Landmark } from "lucide-react";
import { EASE, DUR } from "@/lib/motion";
import { useIBAL, baseRoute } from "@/lib/store";
import NoorOrb, { NoorDot } from "@/components/noor/NoorOrb";
import { Avatar } from "@/components/ui/controls";
import SearchOverlay, { NotificationsSheet } from "./Overlays";

/* ============================================================
   THE SHELL — the operating environment of IBAL.
   Mobile: a floating dock with Noor at the centre.
   Desktop: a rail of quiet light.
   Both exist in the tree at once; CSS decides which world
   you are in — so there is no flash of the wrong chrome.
   ============================================================ */

const TABS = [
  { route: "home", icon: Home, label: "Home" },
  { route: "learn", icon: BookOpen, label: "Learn" },
  { route: "social", icon: Users, label: "Circle" },
  { route: "quran", icon: ScrollText, label: "Qurʾān" },
];

const RAIL = [
  ...TABS,
  { route: "library", icon: Bookmark, label: "Library" },
  { route: "live", icon: Radio, label: "Live" },
  { route: "groups", icon: UsersRound, label: "Groups" },
  { route: "classroom", icon: GraduationCap, label: "Classroom" },
  { route: "institution", icon: Landmark, label: "Institution" },
];

export default function Shell() {
  const { route, go, user, searchOpen, setSearchOpen, notifsRead, setNoorOpen } = useIBAL();
  const [notifOpen, setNotifOpen] = useState(false);

  /* ⌘K toggles search from anywhere */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(!searchOpen);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setSearchOpen, searchOpen]);

  const tab = baseRoute(route) === route ? route : route.split("/")[0];
  const activeRoot = TABS.find((t) => t.route === tab)?.route ?? (RAIL.find((r) => tab.startsWith(r.route) || r.route === tab)?.route ?? tab);
  const firstName = user?.name.split(" ")[0] ?? "friend";

  return (
    <>
      {/* ---- top bar ------------------------------------------ */}
      <header className="fixed inset-x-0 top-0 z-40 lg:pl-[220px]">
        <div className="absolute inset-0 bg-gradient-to-b from-[rgba(2,2,3,0.88)] via-[rgba(2,2,3,0.5)] to-transparent" />
        <div className="pt-safe relative flex h-16 items-center justify-between px-5 md:px-8">
          <div className="flex items-center gap-3.5">
            <span className="mono hidden text-[0.6rem] tracking-[0.24em] text-[var(--l-20)] sm:block">
              AS-SALAMU ALAYKUM, {firstName.toUpperCase()}
            </span>
            <span className="mono text-[0.62rem] tracking-[0.3em] text-[var(--l-60)] sm:hidden">IBAL</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setSearchOpen(true)}
              className="glass glass--veil flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)] active:scale-95"
              aria-label="Search — Command K"
            >
              <Search size={15} strokeWidth={1.6} color="var(--l-60)" />
            </button>
            <button
              onClick={() => setNotifOpen(true)}
              className="glass glass--veil relative flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgba(255,255,255,0.07)] active:scale-95"
              aria-label={notifsRead ? "Notifications" : "Notifications — unread"}
            >
              <Bell size={15} strokeWidth={1.6} color="var(--l-60)" />
              {!notifsRead && (
                <span
                  className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full"
                  style={{ background: "var(--noor)", boxShadow: "0 0 10px 1px rgba(239,230,209,0.8)" }}
                />
              )}
            </button>
            <button
              onClick={() => go("profile")}
              aria-label={`Profile — ${user?.name ?? "account"}`}
              className="flex h-11 w-11 items-center justify-center transition-transform duration-300 hover:scale-105 active:scale-95"
            >
              <Avatar initials={user?.initials ?? "—"} size={38} tone="noor" />
            </button>
          </div>
        </div>
      </header>

      {/* ---- desktop rail ------------------------------------- */}
      <nav
        className="fixed inset-y-0 left-0 z-40 hidden w-[220px] flex-col px-4 py-6 lg:flex"
        aria-label="Primary"
      >
        <button onClick={() => go("home")} className="mb-9 flex items-center gap-3 px-3 text-left">
          <NoorDot size={11} />
          <span className="text-[0.9rem] font-medium tracking-[0.3em] text-[var(--l-100)]">IBAL</span>
        </button>
        <div className="flex flex-col gap-1">
          {RAIL.map((it) => {
            const active = activeRoot === it.route || activeRoot.startsWith(it.route + "/");
            return (
              <button
                key={it.route}
                onClick={() => go(it.route)}
                aria-current={active ? "page" : undefined}
                className={`group relative flex min-h-[44px] items-center gap-3.5 rounded-[var(--r-sm)] px-3.5 py-2.5 text-left transition-colors duration-300 ${active ? "text-[var(--l-100)]" : "text-[var(--l-40)] hover:text-[var(--l-80)]"}`}
              >
                {active && (
                  <motion.span
                    layoutId="rail-light"
                    transition={{ duration: DUR.glide, ease: EASE.rise }}
                    className="absolute inset-0 rounded-[var(--r-sm)]"
                    style={{
                      background: "linear-gradient(180deg, rgba(255,255,255,0.07), rgba(255,255,255,0.025))",
                      boxShadow: "inset 0 1px 0 rgba(255,255,255,0.12)",
                    }}
                  />
                )}
                <it.icon size={16} strokeWidth={1.6} color={active ? "var(--noor)" : "var(--l-40)"} className="relative" />
                <span className="relative text-[0.84rem] font-medium">{it.label}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-auto px-3">
          <button
            onClick={() => setNoorOpen(true)}
            className="group flex min-h-[44px] w-full items-center gap-3.5 rounded-[var(--r-sm)] px-3.5 py-2.5 transition-colors hover:bg-[rgba(255,255,255,0.05)]"
          >
            <NoorOrb size={26} state="idle" />
            <span className="text-[0.84rem] font-medium text-[var(--l-60)] transition-colors group-hover:text-[var(--l-100)]">Noor</span>
          </button>
          <div className="hairline my-4" />
          <p className="mono text-[0.54rem] leading-[1.8] tracking-[0.16em] text-[var(--l-20)]">
            LUMEN V1.0 · THE DESIGN<br />SYSTEM IS THE LAW<br />⌘K TO SEARCH
          </p>
        </div>
      </nav>

      {/* ---- floating dock ------------------------------------ */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 pt-8 lg:hidden"
        style={{ paddingBottom: "max(20px, env(safe-area-inset-bottom))" }}
      >
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[rgba(0,0,0,0.88)] to-transparent" />
        <div className="relative mx-auto w-fit">
          <div className="glass glass--prism flex items-center gap-1 rounded-full px-3 py-2.5">
            {TABS.slice(0, 2).map((it) => (
              <DockItem key={it.route} {...it} active={tab === it.route} onClick={() => go(it.route)} />
            ))}
            <button
              onClick={() => setNoorOpen(true)}
              className="relative mx-0.5 flex h-[52px] w-[52px] items-center justify-center"
              aria-label="Open Noor"
            >
              <NoorOrb size={50} state="idle" />
            </button>
            {TABS.slice(2).map((it) => (
              <DockItem key={it.route} {...it} active={tab === it.route} onClick={() => go(it.route)} />
            ))}
          </div>
        </div>
      </div>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
      <NotificationsSheet open={notifOpen} onClose={() => setNotifOpen(false)} />
    </>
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
