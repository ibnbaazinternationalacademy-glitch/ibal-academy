"use client";

import {
  createContext, useContext, useEffect, useMemo, useRef, useState, useCallback,
} from "react";
import type { Post } from "@/lib/data";
import type { ReactionKey } from "@/components/lumen/ReactionBar";
import type { Role, NotifCategory } from "@/lib/roles";
import { ROLES, ROLE_MIGRATION, NOTIF_CATEGORIES } from "@/lib/roles";

/* ============================================================
   IBAL STORE — state, router and the quiet services of the OS.
   The router is hash-based with a lineage map, so every screen
   has a parent and every back gesture returns along the light.
   ============================================================ */

export type { Role };

/* the gentle taps — every notice asks permission first.
   One switch per category, per role; a muted category is
   still delivered, it simply stops ringing the bell. */
export type NotifPrefs = Record<NotifCategory, boolean>;

/* ---- the notification center's own records -------------------- */

export type NotifPriority = "normal" | "high" | "critical";

export type NotifItem = {
  id: string;
  category: NotifCategory;
  priority: NotifPriority;
  title: string;
  body: string;
  time: string;
  ts: number;
  read: boolean;
  link?: string;   // deep link — a notification knows where it lives
  kind?: string;   // icon hint: noor | live | social | learn | grade | apply | flag | system
};

/* ---- the audit trail — every serious act is written down ------ */

export type AuditEntry = {
  id: string;
  at: string;
  actor: string;
  actorRole: Role;
  action: string;
  target: string;
  detail?: string;
};

/* ---- feature flags — the platform's own switches -------------- */

export const DEFAULT_FLAGS: Record<string, boolean> = {
  "social.reels": true,
  "noor.voice": true,
  "community.reactions": true,
  "live.polls": true,
  "tools.weather": true,
  "growth.invite": true,
  "live.qa": true,
};

export type User = {
  name: string;
  initials: string;
  ar: string;
  role: Role;
  interests: string[];
  arabicLevel: string;
  goalMinutes: number;
  institution: string | null;
  intention: string;
};

export type Toast = { id: number; text: string; tone: "ok" | "noor" | "live" };

/* the media that travels with you — audio keeps playing while you browse */
export type MediaTrack = { id: string; title: string; sub: string };
export type NowPlaying = {
  track: MediaTrack;
  initials: string;
  kind: "lesson" | "replay" | "quran";
  pos: number;
  dur: number;
  playing: boolean;
  queue: MediaTrack[];
};

/* route lineage — every pushed screen knows its parent */
const LINEAGE: Record<string, string | null> = {
  home: null, social: null, learn: null, quran: null,
  "social/profile": "social", "social/reels": "social",
  "learn/course": "learn", "learn/lesson": "learn/course", "learn/quiz": "learn/lesson",
  live: "home", "live/waiting": "live", "live/room": "live/waiting", "live/replay": "live",
  groups: "home", "groups/detail": "groups",
  classroom: "home", library: "home", "library/reader": "library",
  "quran/surah": "quran", profile: "home", "profile/settings": "profile",
  institution: "home", messages: null, "messages/thread": "messages",
  ops: null, tools: null, invite: null,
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
  completeOnboarding: (u: User, opts?: { sample?: boolean }) => void;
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
  /* reactions — words, not numbers; one chosen word per post */
  reactions: Record<string, ReactionKey>;
  setReaction: (id: string, k: ReactionKey | null) => void;
  /* a question Noor already carries — written before you arrive */
  noorSeed: string | null;
  setNoorSeed: (q: string | null) => void;
  follows: Record<string, boolean>;
  toggleFollow: (id: string, name?: string) => void;
  enrolled: Record<string, boolean>;
  enroll: (id: string, title: string) => void;
  /* the voice that is yours */
  myPosts: Post[];
  addPost: (p: Post) => void;
  /* the notification center — records, not a single read flag */
  notifItems: NotifItem[];
  unreadNotifs: number;
  markNotifRead: (id: string) => void;
  markNotifsRead: () => void;
  pushNotif: (n: Omit<NotifItem, "id" | "ts" | "read"> & { id?: string }) => void;
  /* the audit trail — every serious act is written down */
  auditLog: AuditEntry[];
  audit: (action: string, target: string, detail?: string) => void;
  /* feature flags — the platform's own switches */
  flags: Record<string, boolean>;
  setFlag: (key: string, v: boolean) => void;
  /* noor */
  noorState: "idle" | "thinking" | "responding";
  setNoorState: (s: "idle" | "thinking" | "responding") => void;
  /* preferences — every switch tells the truth */
  reduceMotion: boolean;
  setReduceMotion: (v: boolean) => void;
  ambientOn: boolean;
  setAmbientOn: (v: boolean) => void;
  textLarge: boolean;
  setTextLarge: (v: boolean) => void;
  notifs: NotifPrefs;
  setNotifs: (n: NotifPrefs) => void;
  celebrateSound: boolean;
  setCelebrateSound: (v: boolean) => void;
  /* media — the companion that keeps speaking as you walk */
  nowPlaying: NowPlaying | null;
  playMedia: (t: { id: string; title: string; sub: string; initials: string; kind: NowPlaying["kind"]; pos?: number; dur: number; queue?: MediaTrack[] }) => void;
  toggleMedia: () => void;
  seekMedia: (pos: number) => void;
  tickMedia: () => void;
  playQueueIndex: (i: number) => void;
  closeMedia: () => void;
  updateUser: (patch: Partial<User>) => void;
  /* toasts */
  toasts: Toast[];
  toast: (text: string, tone?: Toast["tone"]) => void;
  dismissToast: (id: number) => void;
};

const IBALCtx = createContext<Ctx | null>(null);

export function useIBAL(): Ctx {
  const ctx = useContext(IBALCtx);
  if (!ctx) throw new Error("useIBAL must be used inside IBALProvider");
  return ctx;
}

/* the laboratory's hook — the design page has no provider, so
   lab demos degrade gracefully instead of crashing */
export function useIBALSafe(): Ctx | null {
  return useContext(IBALCtx);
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
  institution: null,
  intention: "understand",
};

/* the notification center's seed records — the world's first letters,
   each with its category, priority and a deep link. Role filtering
   happens in the center: a moderator's bell carries different mail
   than a student's, but the platform writes to everyone. */
const NOTIFS_SEED: Omit<NotifItem, "id" | "read">[] = [
  { category: "learning", priority: "normal", kind: "noor", title: "Noor kept your streak", body: "Fifteen minutes of review logged while you slept. al-Mulk 1–5 now stands at three of five.", time: "07:12", ts: 1, link: "learn" },
  { category: "live", priority: "high", kind: "live", title: "Halaqah starts in 30 minutes", body: "Arabic Morphology — Hall of Letters. Your seat is held for ten minutes after it opens.", time: "19:30", ts: 2, link: "live/waiting" },
  { category: "community", priority: "normal", kind: "social", title: "Zayd Mansour replied to you", body: "“Thursday after Maghrib works. I will bring the deck you shared.”", time: "2H", ts: 3, link: "messages" },
  { category: "learning", priority: "normal", kind: "grade", title: "Certificate unlocked", body: "Tajwīd Foundation — completed with distinction. It is waiting in your profile.", time: "1D", ts: 4, link: "profile" },
  { category: "community", priority: "normal", kind: "social", title: "Maryam Khalil posted in Morphology Circle", body: "“Form V — when does تـ actually add reflexivity?” Three replies since.", time: "2H", ts: 5, link: "social" },
  { category: "learning", priority: "high", kind: "grade", title: "Assignment 2 feedback ready", body: "Ustadh Kamal left four annotations. The rubric moved you from Good to Excellent on evidence.", time: "1D", ts: 6, link: "classroom" },
  { category: "teaching", priority: "high", kind: "grade", title: "4 submissions await your review", body: "Assignment 2 — Scales in Context. Sixty-four of eighty-six have come in.", time: "08:02", ts: 7, link: "classroom" },
  { category: "teaching", priority: "normal", kind: "social", title: "Two student questions reached your desk", body: "Form VII voice, and an extension request from cohort 7.", time: "08:40", ts: 8, link: "classroom" },
  { category: "institution", priority: "high", kind: "apply", title: "5 applications need a decision", body: "Three student, one teacher verification, one staff seat.", time: "09:05", ts: 9, link: "institution" },
  { category: "institution", priority: "normal", kind: "apply", title: "Weekly report is ready", body: "Attendance 91% · completion 78% · 38 new students this week.", time: "MON", ts: 10, link: "institution" },
  { category: "moderation", priority: "critical", kind: "flag", title: "3 reports crossed the queue", body: "One flagged post in Circle, two live-chat escalations awaiting review.", time: "10:11", ts: 11, link: "ops" },
  { category: "moderation", priority: "high", kind: "flag", title: "Verification request: Bayt al-ʿUlūm", body: "Institution documents uploaded — review pending since Monday.", time: "1D", ts: 12, link: "ops" },
  { category: "system", priority: "normal", kind: "system", title: "Platform update 4.2 shipped", body: "Notification preferences, the audit trail and the operations center are live.", time: "1D", ts: 13, link: "ops" },
  { category: "system", priority: "normal", kind: "system", title: "Scheduled maintenance", body: "Friday 02:00–03:00 — replays remain available; live rooms pause.", time: "2D", ts: 14, link: "ops" },
];

let notifSeedId = 0;
function seedNotifs(): NotifItem[] {
  return NOTIFS_SEED.map((n) => ({ ...n, id: `sn${++notifSeedId}`, read: false }));
}

export function IBALProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [route, setRoute] = useState("home");
  const [dir, setDir] = useState<NavDir>("root");
  const [searchOpen, setSearchOpen] = useState(false);
  const [noorOpen, setNoorOpen] = useState(false);
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [likes, setLikes] = useState<Record<string, boolean>>({});
  const [reactions, setReactions] = useState<Record<string, ReactionKey>>({});
  const [noorSeed, setNoorSeed] = useState<string | null>(null);
  const [follows, setFollows] = useState<Record<string, boolean>>({});
  const [enrolled, setEnrolled] = useState<Record<string, boolean>>({ mulk: true, sarf: true });
  const [myPosts, setMyPosts] = useState<Post[]>([]);
  const [notifItems, setNotifItems] = useState<NotifItem[]>([]);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>([]);
  const [flags, setFlags] = useState<Record<string, boolean>>(DEFAULT_FLAGS);
  const [noorState, setNoorState] = useState<"idle" | "thinking" | "responding">("idle");
  const [reduceMotion, setReduceMotion] = useState(false);
  const [ambientOn, setAmbientOn] = useState(true);
  const [textLarge, setTextLarge] = useState(false);
  const [notifs, setNotifs] = useState<NotifPrefs>({ learning: true, live: true, community: true, teaching: true, institution: true, moderation: true, system: true });
  const [celebrateSound, setCelebrateSound] = useState(false);
  const [nowPlaying, setNowPlaying] = useState<NowPlaying | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);
  const dirRef = useRef<NavDir>("root");
  const routeRef = useRef("home");

  /* ---- hydrate ---- */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        /* shape guard — a corrupted or partial write must never crash the app */
        const u = s?.user;
        if (u && typeof u === "object" && typeof u.name === "string" && u.name.trim()) {
          /* role migration — the six-role platform absorbs every older identity */
          const rawRole = typeof u.role === "string" && (ROLES as string[]).includes(u.role)
            ? (u.role as Role)
            : ROLE_MIGRATION[u.role] ?? "student";
          setUser({
            name: String(u.name),
            initials: typeof u.initials === "string" && u.initials ? u.initials.slice(0, 2).toUpperCase() : "IB",
            ar: typeof u.ar === "string" ? u.ar : "",
            role: rawRole,
            interests: Array.isArray(u.interests) ? u.interests.filter((x: unknown) => typeof x === "string") : [],
            arabicLevel: typeof u.arabicLevel === "string" ? u.arabicLevel : "reading",
            goalMinutes: typeof u.goalMinutes === "number" && u.goalMinutes > 0 ? u.goalMinutes : 30,
            institution: typeof u.institution === "string" && u.institution.trim() ? u.institution : null,
            intention: typeof u.intention === "string" && u.intention.trim() ? u.intention : "understand",
          });
        }
        const rec = (v: unknown) =>
          v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, boolean>) : null;
        const e = rec(s?.enrolled); if (e) setEnrolled(e);
        const sv = rec(s?.saved); if (sv) setSaved(sv);
        const f = rec(s?.follows); if (f) setFollows(f);
        const recs = s?.reactions;
        if (recs && typeof recs === "object" && !Array.isArray(recs)) {
          const rx: Record<string, ReactionKey> = {};
          for (const [k, v] of Object.entries(recs as Record<string, unknown>)) {
            if (v === "loved" || v === "amin" || v === "beneficial" || v === "beautiful") rx[k] = v;
          }
          if (Object.keys(rx).length) setReactions(rx);
        }
        if (Array.isArray(s?.myPosts)) setMyPosts(s.myPosts.filter((p: Post) => p && typeof p.id === "string" && typeof p.body === "string"));
        if (typeof s?.reduceMotion === "boolean") setReduceMotion(s.reduceMotion);
        if (typeof s?.ambientOn === "boolean") setAmbientOn(s.ambientOn);
        if (typeof s?.textLarge === "boolean") setTextLarge(s.textLarge);
        if (typeof s?.celebrateSound === "boolean") setCelebrateSound(s.celebrateSound);
        const nt = s?.notifs;
        if (nt && typeof nt === "object" && !Array.isArray(nt)) {
          setNotifs({
            learning: nt.learning !== false && nt.morning !== false,
            live: nt.live !== false,
            community: nt.community !== false,
            teaching: nt.teaching !== false,
            institution: nt.institution !== false,
            moderation: nt.moderation !== false,
            system: nt.system !== false && nt.rest !== false,
          });
        }
        /* the notification center — records arrive, unread, where they were left */
        if (Array.isArray(s?.notifItems)) {
          const items = s.notifItems.filter(
            (n: NotifItem) => n && typeof n.id === "string" && typeof n.title === "string"
          );
          if (items.length) setNotifItems(items);
        }
        /* the audit trail returns with the session */
        if (Array.isArray(s?.auditLog)) {
          setAuditLog(s.auditLog.filter(
            (a: AuditEntry) => a && typeof a.action === "string" && typeof a.target === "string"
          ).slice(0, 200));
        }
        /* flags persist — a flag switched on stays on */
        if (s?.flags && typeof s.flags === "object" && !Array.isArray(s.flags)) {
          setFlags((f) => ({ ...f, ...(s.flags as Record<string, boolean>) }));
        }
        /* smart resume — what you were listening to is still here,
           paused exactly where you left it */
        const np = s?.nowPlaying;
        if (np && np.track && typeof np.track.id === "string" && typeof np.pos === "number") {
          setNowPlaying({
            track: { id: String(np.track.id), title: String(np.track.title ?? "Recording"), sub: String(np.track.sub ?? "") },
            initials: typeof np.initials === "string" && np.initials ? np.initials.slice(0, 2).toUpperCase() : "IB",
            kind: np.kind === "replay" || np.kind === "quran" ? np.kind : "lesson",
            pos: Math.max(0, Number(np.pos)),
            dur: typeof np.dur === "number" && np.dur > 0 ? np.dur : 600,
            playing: false, /* a returning hand resumes deliberately */
            queue: Array.isArray(np.queue) ? np.queue.filter((q: MediaTrack) => q && typeof q.id === "string") : [],
          });
        }
      }
    } catch { /* first run */ }
    const h = window.location.hash.replace(/^#\/?/, "");
    if (h) {
      routeRef.current = h;
      setRoute(h);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ user, enrolled, saved, follows, myPosts, reactions, reduceMotion, ambientOn, textLarge, notifs, celebrateSound, nowPlaying, notifItems, auditLog, flags }));
    } catch { /* private mode */ }
  }, [hydrated, user, enrolled, saved, follows, myPosts, reactions, reduceMotion, ambientOn, textLarge, notifs, celebrateSound, nowPlaying, notifItems, auditLog, flags]);

  /* ---- router: hash is the source of truth ----
     A route ref mirrors state synchronously, so direction is always
     computed from the real previous route — never inside an updater,
     which React may invoke twice. */
  const navigate = useCallback((to: string, opts?: { replace?: boolean }) => {
    const prev = routeRef.current;
    if (prev !== to) {
      const fromAnc = ancestors(prev);
      const toAnc = ancestors(to);
      let d: NavDir = "push";
      if (toAnc.includes(prev)) d = "push";
      else if (fromAnc.includes(to)) d = "pop";
      else if (ROOTS.includes(to) && ROOTS.includes(prev)) d = "tab";
      else if (!ROOTS.includes(to)) d = "push";
      else d = "pop";
      dirRef.current = d;
      setDir(d);
      routeRef.current = to;
      setRoute(to);
    }
    const target = `#/${to}`;
    if (window.location.hash !== target) {
      if (opts?.replace) window.history.replaceState(null, "", target);
      else window.history.pushState(null, "", target);
    }
  }, []);

  const go = useCallback((to: string) => navigate(to), [navigate]);

  const back = useCallback(() => {
    const prev = routeRef.current;
    navigate(LINEAGE[baseRoute(prev)] ?? "home");
  }, [navigate]);

  /* back gesture / browser back */
  useEffect(() => {
    const onPop = () => {
      const h = window.location.hash.replace(/^#\/?/, "");
      navigate(h || "home");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [navigate]);

  /* scroll resets on navigation — plain coords, safe on every engine */
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);

  /* ---- notifications: the center holds records, not one flag ----
     First boot seeds the role's own categories; a returning session
     finds its history exactly where it left it. */
  const seededRef = useRef(false);
  useEffect(() => {
    if (seededRef.current) return;
    seededRef.current = true;
    try {
      const raw = localStorage.getItem(LS_KEY);
      const has = raw ? !!JSON.parse(raw)?.notifItems?.length : false;
      if (!has) setNotifItems(seedNotifs());
    } catch { setNotifItems(seedNotifs()); }
  }, []);

  const markNotifRead = useCallback((id: string) => {
    setNotifItems((ns) => ns.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markNotifsRead = useCallback(() => {
    setNotifItems((ns) => ns.map((n) => ({ ...n, read: true })));
  }, []);

  const pushNotif = useCallback((n: Omit<NotifItem, "id" | "ts" | "read"> & { id?: string }) => {
    setNotifItems((ns) => [{
      ...n,
      id: n.id ?? `pn${Date.now()}-${Math.floor(Math.random() * 1e5)}`,
      ts: Date.now(),
      read: false,
    }, ...ns].slice(0, 120));
  }, []);

  /* ---- the audit trail: every serious act, written down.
     Actor, act, target — the record answers "who did what, when". */
  const audit = useCallback((action: string, target: string, detail?: string) => {
    setAuditLog((log) => [{
      id: `au${Date.now()}-${Math.floor(Math.random() * 1e5)}`,
      at: new Date().toISOString(),
      actor: user?.name ?? "system",
      actorRole: user?.role ?? "admin",
      action, target, detail,
    }, ...log].slice(0, 200));
  }, [user]);

  const setFlag = useCallback((key: string, v: boolean) => {
    setFlags((f) => ({ ...f, [key]: v }));
  }, []);

  const toast = useCallback((text: string, tone: Toast["tone"] = "ok") => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-2), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
    return id;
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  /* ---- media: play, pause, seek, queue, close ---------------- */
  const playMedia = useCallback((t: { id: string; title: string; sub: string; initials: string; kind: NowPlaying["kind"]; pos?: number; dur: number; queue?: MediaTrack[] }) => {
    setNowPlaying({
      track: { id: t.id, title: t.title, sub: t.sub },
      initials: t.initials, kind: t.kind,
      pos: t.pos ?? 0, dur: t.dur,
      playing: true,
      queue: t.queue ?? [],
    });
  }, []);

  const toggleMedia = useCallback(() => {
    setNowPlaying((np) => (np ? { ...np, playing: !np.playing } : np));
  }, []);

  const seekMedia = useCallback((pos: number) => {
    setNowPlaying((np) => (np ? { ...np, pos: Math.max(0, Math.min(np.dur, pos)) } : np));
  }, []);

  const tickMedia = useCallback(() => {
    setNowPlaying((np) => {
      if (!np || !np.playing) return np;
      if (np.pos + 1 >= np.dur) {
        /* the track ends — the queue hands you onward, then rests */
        if (np.queue.length) {
          const [next, ...rest] = np.queue;
          return {
            track: next, initials: next.title.slice(0, 2).toUpperCase(), kind: np.kind,
            pos: 0, dur: np.dur, playing: true, queue: rest,
          };
        }
        return { ...np, pos: np.dur, playing: false };
      }
      return { ...np, pos: np.pos + 1 };
    });
  }, []);

  const playQueueIndex = useCallback((i: number) => {
    setNowPlaying((np) => {
      if (!np || i < 0 || i >= np.queue.length) return np;
      const [next, ...rest] = np.queue.slice(i);
      return { track: next, initials: next.title.slice(0, 2).toUpperCase(), kind: np.kind, pos: 0, dur: np.dur, playing: true, queue: rest };
    });
  }, []);

  const closeMedia = useCallback(() => setNowPlaying(null), []);

  const completeOnboarding = useCallback((u: User, opts?: { sample?: boolean }) => {
    setUser(u);
    if (opts?.sample === false) setEnrolled({}); /* a clean start — the shelf stays empty */
    routeRef.current = "home";
    setRoute("home");
    setDir("root");
    window.history.replaceState(null, "", "#/home");
  }, []);

  const toggleSave = useCallback(
    (id: string, label?: string) => {
      const next = !saved[id];
      setSaved((s) => ({ ...s, [id]: next }));
      if (next) toast(label ? `Saved — ${label}` : "Saved to your library", "noor");
    },
    [saved, toast]
  );

  const toggleLike = useCallback((id: string) => {
    setLikes((s) => ({ ...s, [id]: !s[id] }));
  }, []);

  const setReaction = useCallback((id: string, k: ReactionKey | null) => {
    setReactions((s) => {
      const next = { ...s };
      if (k) next[id] = k;
      else delete next[id];
      return next;
    });
  }, []);

  const toggleFollow = useCallback(
    (id: string, name?: string) => {
      const next = !follows[id];
      setFollows((s) => ({ ...s, [id]: next }));
      if (next) toast(`Following ${name ?? id}`, "noor");
    },
    [follows, toast]
  );

  const enroll = useCallback(
    (id: string, title: string) => {
      setEnrolled((s) => ({ ...s, [id]: true }));
      toast(`Enrolled — ${title}`, "noor");
    },
    [toast]
  );

  const addPost = useCallback((p: Post) => {
    setMyPosts((m) => [p, ...m]);
  }, []);

  const updateUser = useCallback((patch: Partial<User>) => {
    setUser((u) => (u ? { ...u, ...patch } : u));
  }, []);

  /* the bell counts only what a role has asked to hear —
     muted categories are delivered, never rung */
  const unreadNotifs = useMemo(
    () => notifItems.filter((n) => !n.read && (n.category === "system" || notifs[n.category])).length,
    [notifItems, notifs]
  );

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
      reactions, setReaction,
      noorSeed, setNoorSeed,
      follows, toggleFollow,
      enrolled, enroll,
      myPosts, addPost,
      notifItems, unreadNotifs, markNotifRead, markNotifsRead, pushNotif,
      auditLog, audit, flags, setFlag,
      noorState, setNoorState,
      reduceMotion, setReduceMotion,
      ambientOn, setAmbientOn,
      textLarge, setTextLarge,
      notifs, setNotifs,
      celebrateSound, setCelebrateSound,
      nowPlaying, playMedia, toggleMedia, seekMedia, tickMedia, playQueueIndex, closeMedia,
      updateUser,
      toasts, toast, dismissToast,
    }),
    [hydrated, user, completeOnboarding, route, dir, go, back, searchOpen, noorOpen,
      saved, toggleSave, likes, toggleLike, reactions, setReaction, noorSeed,
      follows, toggleFollow, enrolled, enroll,
      myPosts, addPost, notifItems, unreadNotifs, markNotifRead, markNotifsRead, pushNotif,
      auditLog, audit, flags, setFlag, noorState, reduceMotion, ambientOn,
      textLarge, notifs, celebrateSound,
      nowPlaying, playMedia, toggleMedia, seekMedia, tickMedia, playQueueIndex, closeMedia,
      updateUser, toasts, toast, dismissToast]
  );

  return <IBALCtx.Provider value={value}>{children}</IBALCtx.Provider>;
}

/* exposed for the shell's tab logic */
export function rootOf(route: string): string {
  return ROOTS.includes(route) ? route : LINEAGE[route] ?? "home";
}

export { LINEAGE, ROOTS };
