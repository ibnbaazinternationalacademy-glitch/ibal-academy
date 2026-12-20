"use client";

import {
  createContext, useContext, useEffect, useMemo, useRef, useState, useCallback,
} from "react";

/* ============================================================
   IBAL STORE — state, router and the quiet services of the OS.
   The router is hash-based with a lineage map, so every screen
   has a parent and every back gesture returns along the light.
   ============================================================ */

export type Role = "student" | "teacher" | "creator" | "institution";

export type User = {
  name: string;
  initials: string;
  ar: string;
  role: Role;
  interests: string[];
  arabicLevel: string;
  goalMinutes: number;
};

export type Toast = { id: number; text: string; tone: "ok" | "noor" | "live" };

/* route lineage — every pushed screen knows its parent */
const LINEAGE: Record<string, string | null> = {
  home: null, social: null, learn: null, quran: null,
  "social/profile": "social", "social/reels": "social",
  "learn/course": "learn", "learn/lesson": "learn/course", "learn/quiz": "learn/lesson",
  live: "home", "live/waiting": "live", "live/room": "live/waiting", "live/replay": "live",
  groups: "home", "groups/detail": "groups",
  classroom: "home", library: "home", "library/reader": "library",
  "quran/surah": "quran", profile: "home", "profile/settings": "profile",
  institution: "home",
};

const ROOTS = ["home", "social", "learn", "quran"];

/* parametric routes (learn/course/mulk) resolve to their pattern (learn/course) */
export function baseRoute(route: string): string {
  if (LINEAGE[route] !== undefined) return route;
  const seg = route.split("/");
  while (seg.length > 1) {
    seg.pop();
    const base = seg.join("/");
    if (LINEAGE[base] !== undefined) return base;
  }
  return ROOTS.includes(route) ? route : "home";
}

function ancestors(route: string): string[] {
  const chain: string[] = [];
  let cur: string | null = baseRoute(route);
  while (cur) {
    chain.push(cur);
    cur = LINEAGE[cur] ?? null;
  }
  return chain;
}

export type NavDir = "push" | "pop" | "tab" | "root";

type Ctx = {
  hydrated: boolean;
  user: User | null;
  onboarded: boolean;
  completeOnboarding: (u: User) => void;
  /* router */
  route: string;
  dir: NavDir;
  go: (to: string) => void;
  back: () => void;
  /* overlays */
  searchOpen: boolean;
  setSearchOpen: (v: boolean) => void;
  noorOpen: boolean;
  setNoorOpen: (v: boolean) => void;
  /* data ops */
  saved: Record<string, boolean>;
  toggleSave: (id: string, label?: string) => void;
  likes: Record<string, boolean>;
  toggleLike: (id: string, n?: number) => void;
  follows: Record<string, boolean>;
  toggleFollow: (id: string, name?: string) => void;
  enrolled: Record<string, boolean>;
  enroll: (id: string, title: string) => void;
  notifsRead: boolean;
  markNotifsRead: () => void;
  /* noor */
  noorState: "idle" | "thinking" | "responding";
  setNoorState: (s: "idle" | "thinking" | "responding") => void;
  /* toasts */
  toasts: Toast[];
  toast: (text: string, tone?: Toast["tone"]) => void;
};

const IBALCtx = createContext<Ctx | null>(null);

export function useIBAL(): Ctx {
  const ctx = useContext(IBALCtx);
  if (!ctx) throw new Error("useIBAL must be used inside IBALProvider");
  return ctx;
}

const LS_KEY = "ibal.state.v1";

const DEFAULT_USER: User = {
  name: "Idris Karim",
  initials: "IK",
  ar: "إدريس كريم",
  role: "student",
  interests: ["Tafsīr", "Arabic"],
  arabicLevel: "reading",
  goalMinutes: 30,
};

export function IBALProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [route, setRoute] = useState("home");
  const [dir, setDir] = useState<NavDir>("root");
  const [searchOpen, setSearchOpen] = useState(false);
  const [noorOpen, setNoorOpen] = useState(false);
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [likes, setLikes] = useState<Record<string, boolean>>({});
  const [follows, setFollows] = useState<Record<string, boolean>>({});
  const [enrolled, setEnrolled] = useState<Record<string, boolean>>({ mulk: true, sarf: true });
  const [notifsRead, setNotifsRead] = useState(false);
  const [noorState, setNoorState] = useState<"idle" | "thinking" | "responding">("idle");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);
  const dirRef = useRef<NavDir>("root");

  /* ---- hydrate ---- */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s.user) setUser(s.user);
        if (s.enrolled) setEnrolled(s.enrolled);
        if (s.saved) setSaved(s.saved);
        if (s.follows) setFollows(s.follows);
      }
    } catch { /* first run */ }
    const h = window.location.hash.replace(/^#\/?/, "");
    if (h) setRoute(h);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ user, enrolled, saved, follows }));
    } catch { /* private mode */ }
  }, [hydrated, user, enrolled, saved, follows]);

  /* ---- router: hash is the source of truth ---- */
  const go = useCallback(
    (to: string) => {
      setRoute((prev) => {
        if (prev === to) return prev;
        const fromAnc = ancestors(prev);
        const toAnc = ancestors(to);
        let d: NavDir = "push";
        if (toAnc.includes(prev)) d = "push";
        else if (fromAnc.includes(to)) d = "pop";
        else if (ROOTS.includes(to) && ROOTS.includes(prev)) d = "tab";
        else if (ROOTS.includes(to)) d = "pop";
        dirRef.current = d;
        setDir(d);
        return to;
      });
      const target = `#/${to}`;
      if (window.location.hash !== target) window.history.pushState(null, "", target);
    },
    []
  );

  const back = useCallback(() => {
    setRoute((prev) => {
      const to = LINEAGE[baseRoute(prev)] ?? "home";
      if (to !== prev) {
        dirRef.current = "pop";
        setDir("pop");
        const target = `#/${to}`;
        if (window.location.hash !== target) window.history.pushState(null, "", target);
        return to;
      }
      return prev;
    });
  }, []);

  /* back gesture / browser back */
  useEffect(() => {
    const onPop = () => {
      const h = window.location.hash.replace(/^#\/?/, "");
      const to = h || "home";
      setRoute((prev) => {
        const fromAnc = ancestors(prev);
        const toAnc = ancestors(to);
        let d: NavDir = "push";
        if (toAnc.includes(prev)) d = "push";
        else if (fromAnc.includes(to)) d = "pop";
        else if (ROOTS.includes(to) && ROOTS.includes(prev)) d = "tab";
        dirRef.current = d;
        setDir(d);
        return to;
      });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  /* scroll resets on navigation */
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [route]);

  const toast = useCallback((text: string, tone: Toast["tone"] = "ok") => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-2), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
  }, []);

  const completeOnboarding = useCallback((u: User) => {
    setUser(u);
    setRoute("home");
    setDir("root");
    window.history.replaceState(null, "", "#/home");
  }, []);

  const toggleSave = useCallback(
    (id: string, label?: string) => {
      setSaved((s) => {
        const next = { ...s, [id]: !s[id] };
        if (next[id]) toast(label ? `Saved — ${label}` : "Saved to your library", "noor");
        return next;
      });
    },
    [toast]
  );

  const toggleLike = useCallback((id: string) => {
    setLikes((s) => ({ ...s, [id]: !s[id] }));
  }, []);

  const toggleFollow = useCallback(
    (id: string, name?: string) => {
      setFollows((s) => {
        const next = { ...s, [id]: !s[id] };
        if (next[id]) toast(`Following ${name ?? id}`, "noor");
        return next;
      });
    },
    [toast]
  );

  const enroll = useCallback(
    (id: string, title: string) => {
      setEnrolled((s) => ({ ...s, [id]: true }));
      toast(`Enrolled — ${title}`, "noor");
    },
    [toast]
  );

  const markNotifsRead = useCallback(() => setNotifsRead(true), []);

  const value = useMemo<Ctx>(
    () => ({
      hydrated, user, onboarded: !!user,
      completeOnboarding,
      route, dir: hydrated ? dir : "root",
      go, back,
      searchOpen, setSearchOpen,
      noorOpen, setNoorOpen,
      saved, toggleSave,
      likes, toggleLike,
      follows, toggleFollow,
      enrolled, enroll,
      notifsRead, markNotifsRead,
      noorState, setNoorState,
      toasts, toast,
    }),
    [hydrated, user, completeOnboarding, route, dir, go, back, searchOpen, noorOpen,
      saved, toggleSave, likes, toggleLike, follows, toggleFollow, enrolled, enroll,
      notifsRead, markNotifsRead, noorState, toasts, toast]
  );

  return <IBALCtx.Provider value={value}>{children}</IBALCtx.Provider>;
}

/* exposed for the shell's tab logic */
export function rootOf(route: string): string {
  return ROOTS.includes(route) ? route : LINEAGE[route] ?? "home";
}

export { LINEAGE, ROOTS };
