"use client";

import {
  createContext, useContext, useEffect, useMemo, useRef, useState, useCallback,
} from "react";
import type { Post, Msg, Conversation } from "@/lib/data-core";
import type { ReactionKey } from "@/components/lumen/ReactionBar";
import type { Role, NotifCategory, ApplicationKind } from "@/lib/roles";
import { ROLES, ROLE_MIGRATION, can } from "@/lib/roles";
import { DEFAULT_THEME, applyTheme, watchSystemTheme, isThemeId, type ThemeId } from "@/lib/themes";
import {
  currentIdentity, onAuthChange, signOut as cloudSignOut,
  isCloudConfigured, type SessionIdentity,
} from "@/lib/auth";
import { captureRefFromURL, consumeStoredInvite } from "@/lib/streamId";
import {
  syncProfile, pullFeed, pullInbox, pushPost, deletePost, pushComment,
  setServerReaction, setServerFollow, pushMessage, pullMessages,
  subscribeThread as subscribeThreadChannel, pushApplication, ensureDM,
  pullOwnProfile, setServerLike, isServerId, type Person,
  pullCatalog, pullLessons, pushLesson, setLessonMedia, deleteLesson,
  enrollCourse, pullMyStudies, markCloudLessonComplete, pullMyCertificates,
  claimCourseCertificate, pushCourse, deleteCourse,
  pullLibrary, pushLibraryItem, deleteLibraryItem,
  pullMySaved, setSavedServer, pullReelsFeed, pushReel, setReelLike,
  pullGroups, pushGroup, joinGroup, pullGroupThreads, pushGroupThread,
  pullThreadReplies, pushGroupThreadReply,
  pushPeerNotification, pullNotifications, markNotificationsRead, pullLiveSessions,
  fetchLessonQuiz, submitLessonQuiz, pushQuizQuestion, deleteQuizQuestion, pullLessonBank,
  touchActivityCloud, mintInviteRow, pullMyInviteRows, consumeInviteRow, pullPlatformCounts,
  type MappedCourse, type MappedLesson, type MappedLibItem, type MappedReel,
  type MappedGroup, type MappedThread, type MappedReply, type MappedLiveSession,
  type CertificateRow, type StudyState, type SavedKind, type InviteRow,
} from "@/lib/cloud";
import {
  play as playSound, bindFirstGesture, setSoundPrefs as pushSoundPrefs, warmPrayerWindow, restHoursActive,
  DEFAULT_SOUND_PREFS, type SoundPrefs,
} from "@/lib/audio";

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
  id: string;                 // stable identity — never a display string
  email: string | null;       // carried to Supabase auth when the platform connects
  guest: boolean;             // a borrowed lamp — must be offered a real account
  name: string;
  initials: string;
  ar: string;
  role: Role;                 // granted authority — only the platform may change it
  interests: string[];
  arabicLevel: string;
  goalMinutes: number;
  institution: string | null;
  intention: string;
  avatarKey?: string | null;  // the hand's photograph, kept in the vault
  country?: string | null;    // where they gather from — said by the hand, ISO alpha-2 or nothing
};

/* ---- applications — the door teaching and institutions pass through ------
   Onboarding creates intent; these records carry it to review.
   Approval is the ONLY way a role changes after the door. */
export type Application = {
  id: string;
  userId: string;
  userName: string;
  kind: ApplicationKind;                    // teacher | institution | staff
  institutionName?: string | null;          // for institution applications
  note?: string;
  status: "pending" | "approved" | "declined";
  submittedAt: number;
  reviewedAt?: number;
  reviewedBy?: string;
  reviewNote?: string;
};

/* the role each approved application grants — written by reviewApplication only */
const APPLICATION_GRANT: Record<ApplicationKind, Role> = {
  teacher: "teacher",
  institution: "owner",
  staff: "staff",
};

/* fields any screen may edit on its own user — everything else
   (role, id, email, guest) is platform-owned and flows through
   dedicated, capability-guarded actions. Mirrors the Supabase
   profiles guard trigger: the client and the database agree. */
const SAFE_USER_KEYS = new Set<keyof User>([
  "name", "initials", "ar", "interests", "arabicLevel", "goalMinutes", "institution", "intention",
  "avatarKey", // the hand's own photograph — a vault key, a Storage path later
  "country",   // where they gather from — their own two letters, or nothing
]);

/* the honest streak — earned by showing up, reset by absence */
export type Streak = { current: number; best: number; lastActive: string }; // lastActive: YYYY-MM-DD

/* messages the house remembers — what you sent survives the reload.
   A full Msg (polls, quizzes, docs, voice) with its media reference:
   a vault key now, a Storage path later. */
export type ChatExtra = Msg;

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
  "verify": null,
  "learn/course": "learn", "learn/lesson": "learn/course", "learn/quiz": "learn/lesson",
  live: "home", "live/waiting": "live", "live/room": "live/waiting", "live/replay": "live",
  groups: "home", "groups/detail": "groups",
  classroom: "home", library: "home", "library/reader": "library",
  "quran/surah": "quran", profile: "home", "profile/settings": "profile",
  institution: "home", messages: null, "messages/thread": "messages",
  ops: null, terminal: null, tools: null, invite: null, seminar: null, noor: null,
  "live/room/seminar": "seminar", /* the broadcast room returns to its door */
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
  toggleSave: (id: string, label?: string, kind?: "post" | "library_item" | "surah" | "lesson" | "course" | "replay" | "reel") => void;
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
  /* the academy's real shelves — the server's own truth, never seeds */
  courses: MappedCourse[];
  library: MappedLibItem[];
  reels: MappedReel[];
  groups: MappedGroup[];
  liveSessions: MappedLiveSession[];
  certificates: CertificateRow[];
  studies: StudyState;
  studyLoaded: boolean;
  /* the invitation ledger — one row per letter this hand really sent;
     its acceptance is written by the platform, never by the sender */
  invites: InviteRow[];
  platformCounts: { learners: number; teachers: number; hands: number; courses: number; circles: number; shorts: number } | null;
  mintInviteFor: (audience: string, code: string) => Promise<boolean>;
  cloudSaved: Record<string, boolean>;
  refreshAcademy: () => Promise<void>;
  createCourseFull: (d: { title: string; category: string; level: string; lessonMinutes: number; about: string }) => Promise<boolean>;
  deleteCourseCloud: (id: string) => Promise<boolean>;
  pullLessonsFor: (courseId: string) => Promise<MappedLesson[]>;
  addLessonToCourse: (courseId: string, title: string, minutes: number) => Promise<MappedLesson | null>;
  setLessonMediaFor: (lessonId: string, path: string) => Promise<boolean>;
  removeLessonFrom: (lessonId: string) => Promise<boolean>;
  markCloudLessonDone: (courseId: string, lessonId: string, courseTitle: string, seconds?: number) => Promise<number | null>;
  publishLibraryItem: (d: { title: string; kind: "book" | "research" | "article" | "pdf" | "audio"; desc?: string; pages?: number; filePath?: string; audioPath?: string }) => Promise<boolean>;
  removeLibraryItem: (id: string) => Promise<boolean>;
  setSavedOn: (kind: SavedKind, id: string, on: boolean) => Promise<boolean>;
  uploadReelCloud: (d: {
    caption: string; tag: string; videoPath: string; durationS?: number;
    category?: string; sourceType?: "quran" | "hadith" | "scholar" | "book" | "none";
    sourceRef?: Record<string, unknown>; transcript?: string;
  }) => Promise<boolean>;
  likeReelServer: (reelId: string, on: boolean, authorId?: string) => Promise<boolean>;
  refreshReels: () => Promise<void>;
  createGroupCloud: (d: { name: string; about: string; kind: "interest" | "class" | "institution" }) => Promise<boolean>;
  joinGroupServer: (groupId: string, on: boolean) => Promise<boolean>;
  pullThreadsFor: (groupId: string) => Promise<MappedThread[]>;
  pushThreadIn: (groupId: string, title: string, body: string) => Promise<boolean>;
  pullRepliesFor: (threadId: string) => Promise<MappedReply[]>;
  pushReplyIn: (threadId: string, body: string) => Promise<boolean>;
  /* the teacher's vessels — now the server's own courses, mirrored */
  teacherCourses: TeacherCourse[];
  createCourse: (title: string) => void;
  /* announcements — written once, kept, shown where they belong */
  announcements: Announcement[];
  announce: (text: string, to: string[]) => void;
  /* comments — real speech on real posts, kept with the account */
  comments: PostComment[];
  addComment: (postId: string, body: string, postAuthorId?: string) => void;
  /* the voice that is yours */
  myPosts: Post[];
  addPost: (p: Post) => void;
  removeMyPost: (id: string) => void;
  /* the circle's real voices — words other hands wrote, carried by the
     server; empty when the platform has not spoken yet */
  feedPosts: Post[];
  /* real people behind real handles — the server's own roster */
  people: Record<string, Person>;
  /* conversations the server keeps — direct rooms between real hands */
  serverConvs: Conversation[];
  cloudSyncing: boolean;
  refreshCloud: () => Promise<void>;
  /* begin a direct conversation with a real person — the server
     finds the room two hands already share, or opens one */
  startDM: (peerId: string) => Promise<string | null>;
  /* a thread's live delivery — incoming words arrive as they are
     written; the durable rows arrive on open regardless */
  subscribeThread: (convId: string, onIncoming: (m: Msg) => void) => () => void;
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
  theme: ThemeId;
  setTheme: (t: ThemeId) => void;
  notifs: NotifPrefs;
  setNotifs: (n: NotifPrefs) => void;
  celebrateSound: boolean;
  setCelebrateSound: (v: boolean) => void;
  /* the IBAL sound — a designed identity, one voice, every moment governed */
  soundPrefs: SoundPrefs;
  setSoundPref: (k: keyof SoundPrefs, v: boolean) => void;
  /* dates may carry the Arabic-Indic form alongside the western one */
  arabicNumerals: boolean;
  setArabicNumerals: (v: boolean) => void;
  /* media — the companion that keeps speaking as you walk */
  nowPlaying: NowPlaying | null;
  playMedia: (t: { id: string; title: string; sub: string; initials: string; kind: NowPlaying["kind"]; pos?: number; dur: number; queue?: MediaTrack[] }) => void;
  toggleMedia: () => void;
  seekMedia: (pos: number) => void;
  tickMedia: () => void;
  playQueueIndex: (i: number) => void;
  closeMedia: () => void;
  updateUser: (patch: Partial<User>) => void;
  /* a hand that signs in on the public seminar page arrives
     without walking the onboarding journey — the account is real,
     the room stays exactly where it is */
  arrivePublic: (u: User) => void;
  /* the cloud door — a verified session binds to the lamp */
  bindIdentity: (id: SessionIdentity) => void;
  signOut: () => void;
  /* applications — intent becomes authority only through review */
  applications: Application[];
  submitApplication: (kind: ApplicationKind, opts?: { institutionName?: string | null; note?: string }) => void;
  reviewApplication: (id: string, decision: "approved" | "declined", reviewNote?: string) => boolean;
  /* the honest streak + lesson completion — progress you actually earned */
  streak: Streak;
  activityDays: Record<string, number>;
  lessonDone: Record<string, boolean>;
  markLessonDone: (id: string, opts?: { quiet?: boolean; minutes?: number }) => void;
  /* the best score a hand ever earned on a quiz — kept, because the
     toast says it is kept ("quiz — lesson 12 · best 3 of 4") */
  quizBest: Record<string, number>;
  recordQuizScore: (id: string, score: number, of: number) => void;
  /* the server pours the bank and grades the attempt itself — the key
     never crosses the wire, the record is the platform's own (0011) */
  fetchServerQuiz: (lessonId: string) => Promise<{ questions: { id: string; q: string; options: string[] }[]; ok: boolean; error?: string }>;
  submitServerQuiz: (lessonId: string, answers: Record<string, number>) => Promise<{ ok: boolean; correct?: number; total?: number; error?: string }>;
  pourQuizQuestion: (lessonId: string, q: { q: string; options: string[]; correctIdx: number; why?: string }) => Promise<{ ok: boolean; id?: string; error?: string }>;
  pullQuizBank: (lessonId: string) => Promise<{ questions: { id: string; q: string; options: string[]; correctIdx: number; why: string | null }[]; ok: boolean; error?: string }>;
  removeQuizQuestion: (questionId: string) => Promise<boolean>;
  /* chat that survives the reload — your words stay where you left them */
  chatDrafts: Record<string, string>;
  setChatDraft: (convId: string, text: string) => void;
  chatExtra: Record<string, ChatExtra[]>;
  /** returns the server's own row when the words truly reached the
      platform (null: local only — the receipt must not be upgraded) */
  pushChatMsg: (convId: string, msg: ChatExtra) => Promise<Msg | null>;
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

/* THE HONEST IDENTITY — no name is invented for anyone. A person
   who has not written their name is addressed as Guest, truthfully,
   until they write one. A persona is never fabricated for them. */


/* the teacher's own vessels — created in the classroom, kept by the
   account. Students arrive through real enrollment, never by claim. */
export type TeacherCourse = { id: string; title: string; createdAt: number; note: string };
/* an announcement is written once and stays written */
export type Announcement = { id: string; text: string; to: string[]; at: number };
/* comments are real speech: yours, attached to a real post, kept —
   and carrying their own author, so another hand's words never
   render under your name */
export type PostComment = {
  id: string; postId: string; body: string; at: number;
  authorId?: string; authorName?: string; authorInitials?: string; mine?: boolean;
};

/* a fresh identity — the id must exist before anything references it */
function newUserId(): string {
  try { if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID(); } catch { /* older engines */ }
  return `u-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;
}

/* THE HONEST BELL — a new account's bell is silent. Letters arrive
   only when something has actually happened: an enrollment made, a
   quiz answered, a live room opened, an application reviewed. The
   platform does not write letters about events that never occurred. */
function seedNotifs(_role: Role): NotifItem[] {
  return [];
}

const DEFAULT_STREAK: Streak = { current: 0, best: 0, lastActive: "" };

/* a clock stamp for the inbox row — derived from the record's own time */
function dayStamp(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  if (sameDay) return `${String(d.getHours() % 12 || 12).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

/* routes a role may be pointed to from its bell — deny by default.
   ops and institution require their capabilities; every student-safe
   route is open. (Live route guards re-check capabilities at arrival.)
   Exported for the notification center's deep-link guard. */
export const LINK_OK: Record<Role, Set<string> | null> = {
  student: new Set(["home", "learn", "live", "live/waiting", "messages", "social", "profile", "classroom", "quran", "library", "groups", "tools", "invite", "verify"]),
  teacher: new Set(["home", "learn", "live", "live/waiting", "messages", "social", "profile", "classroom", "quran", "library", "groups", "tools", "invite", "institution", "verify"]),
  owner: new Set(["home", "learn", "live", "live/waiting", "messages", "social", "profile", "classroom", "quran", "library", "groups", "tools", "invite", "institution", "verify"]),
  staff: new Set(["home", "learn", "live", "live/waiting", "messages", "social", "profile", "classroom", "quran", "library", "groups", "tools", "invite", "institution", "verify"]),
  moderator: null, // null = unrestricted (capability-checked at the route)
  admin: null,
};

export function IBALProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [streak, setStreak] = useState<Streak>(DEFAULT_STREAK);
  /* the record of days — date → minutes studied; the heatmap's only source */
  const [activityDays, setActivityDays] = useState<Record<string, number>>({});
  const [lessonDone, setLessonDone] = useState<Record<string, boolean>>({});
  const [quizBest, setQuizBest] = useState<Record<string, number>>({});
  const [chatDrafts, setChatDrafts] = useState<Record<string, string>>({});
  const [chatExtra, setChatExtra] = useState<Record<string, ChatExtra[]>>({});
  const [route, setRoute] = useState("home");
  const [dir, setDir] = useState<NavDir>("root");
  const [searchOpen, setSearchOpen] = useState(false);
  const [noorOpen, setNoorOpenState] = useState(false);
  /* Noor opens with its own waking chord — one voice for one presence */
  const setNoorOpen = useCallback((v: boolean) => {
    setNoorOpenState(v);
    if (v) playSound("noor");
  }, []);
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [likes, setLikes] = useState<Record<string, boolean>>({});
  const [reactions, setReactions] = useState<Record<string, ReactionKey>>({});
  const [noorSeed, setNoorSeed] = useState<string | null>(null);
  const [follows, setFollows] = useState<Record<string, boolean>>({});
  /* enrollment is earned by the hand that clicks enroll — a fresh
     account is enrolled in nothing */
  const [enrolled, setEnrolled] = useState<Record<string, boolean>>({});
  const [myPosts, setMyPosts] = useState<Post[]>([]);
  /* the circle's real voices — other hands' words, carried by the server */
  const [feedPosts, setFeedPosts] = useState<Post[]>([]);
  const [people, setPeople] = useState<Record<string, Person>>({});
  /* direct rooms the server keeps between real hands */
  const [serverConvs, setServerConvs] = useState<Conversation[]>([]);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  /* the teacher's real vessels, the words sent to them, the comments
     you have written — all of it account-owned, all of it kept */
  const [teacherCourses, setTeacherCourses] = useState<TeacherCourse[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [comments, setComments] = useState<PostComment[]>([]);
  const [notifItems, setNotifItems] = useState<NotifItem[]>([]);
  /* the academy's real shelves — filled from the server, never from a file */
  const [courses, setCourses] = useState<MappedCourse[]>([]);
  const [library, setLibrary] = useState<MappedLibItem[]>([]);
  const [reels, setReels] = useState<MappedReel[]>([]);
  const [groups, setGroups] = useState<MappedGroup[]>([]);
  const [liveSessions, setLiveSessions] = useState<MappedLiveSession[]>([]);
  const [certificates, setCertificates] = useState<CertificateRow[]>([]);
  const [studies, setStudies] = useState<StudyState>({ enrolled: {}, completions: {}, ok: false });
  const [studyLoaded, setStudyLoaded] = useState(false);
  /* the invitation ledger + the platform's own real counts */
  const [invites, setInvites] = useState<InviteRow[]>([]);
  const [platformCounts, setPlatformCounts] = useState<{ learners: number; teachers: number; hands: number; courses: number; circles: number; shorts: number } | null>(null);
  const [cloudSaved, setCloudSaved] = useState<Record<string, boolean>>({});
  /* the academy pull rides its own ref so the general cloud sync can
     reach it regardless of declaration order */
  const refreshAcademyRef = useRef<() => Promise<void>>(async () => {});
  const [auditLog, setAuditLog] = useState<AuditEntry[]>([]);
  const [flags, setFlags] = useState<Record<string, boolean>>(DEFAULT_FLAGS);
  const [noorState, setNoorState] = useState<"idle" | "thinking" | "responding">("idle");
  const [reduceMotion, setReduceMotion] = useState(false);
  const [ambientOn, setAmbientOn] = useState(true);
  const [textLarge, setTextLarge] = useState(false);
  const [notifs, setNotifs] = useState<NotifPrefs>({ learning: true, live: true, community: true, teaching: true, institution: true, moderation: true, system: true });
  const [celebrateSound, setCelebrateSound] = useState(false);
  const [soundPrefs, setSoundPrefsState] = useState<SoundPrefs>(DEFAULT_SOUND_PREFS);
  /* dates may carry the Arabic-Indic form alongside the western one —
     a real preference, read by the shared fmtDate helper */
  const [arabicNumerals, setArabicNumerals] = useState(false);
  const [theme, setThemeState] = useState<ThemeId>(DEFAULT_THEME);
  const [nowPlaying, setNowPlaying] = useState<NowPlaying | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);
  const dirRef = useRef<NavDir>("root");
  const routeRef = useRef("home");
  const userRef = useRef<User | null>(user);
  userRef.current = user;
  const threadChannelsRef = useRef<Record<string, { publish: (m: Msg) => Promise<boolean>; unsubscribe: () => void } | null>>({});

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
            id: typeof u.id === "string" && u.id ? u.id : newUserId(),
            email: typeof u.email === "string" && u.email.trim() ? u.email : null,
            guest: u.guest === true,
            name: String(u.name),
            initials: typeof u.initials === "string" && u.initials ? u.initials.slice(0, 2).toUpperCase() : "IB",
            ar: typeof u.ar === "string" ? u.ar : "",
            role: rawRole,
            interests: Array.isArray(u.interests) ? u.interests.filter((x: unknown) => typeof x === "string") : [],
            arabicLevel: typeof u.arabicLevel === "string" ? u.arabicLevel : "reading",
            goalMinutes: typeof u.goalMinutes === "number" && u.goalMinutes > 0 ? u.goalMinutes : 30,
            institution: typeof u.institution === "string" && u.institution.trim() ? u.institution : null,
            intention: typeof u.intention === "string" && u.intention.trim() ? u.intention : "understand",
            avatarKey: typeof u.avatarKey === "string" && u.avatarKey ? u.avatarKey : null,
            country: typeof u.country === "string" && /^[A-Za-z]{2}$/.test(u.country.trim()) ? u.country.trim().toUpperCase() : null,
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
        /* the teacher's vessels and announcements return with the session */
        if (Array.isArray(s?.teacherCourses)) {
          const tcs = s.teacherCourses.filter((c: TeacherCourse) => c && typeof c.id === "string" && typeof c.title === "string");
          if (tcs.length) setTeacherCourses(tcs);
        }
        if (Array.isArray(s?.announcements)) {
          const ans = s.announcements.filter((a: Announcement) => a && typeof a.id === "string" && typeof a.text === "string");
          if (ans.length) setAnnouncements(ans);
        }
        if (Array.isArray(s?.comments)) {
          const cs = s.comments.filter((c: PostComment) => c && typeof c.id === "string" && typeof c.postId === "string" && typeof c.body === "string");
          if (cs.length) setComments(cs);
        }
        if (typeof s?.reduceMotion === "boolean") setReduceMotion(s.reduceMotion);
        if (typeof s?.ambientOn === "boolean") setAmbientOn(s.ambientOn);
        if (typeof s?.textLarge === "boolean") setTextLarge(s.textLarge);
        if (typeof s?.celebrateSound === "boolean") setCelebrateSound(s.celebrateSound);
        if (s?.soundPrefs && typeof s.soundPrefs === "object") {
          const sp = s.soundPrefs as Partial<SoundPrefs>;
          setSoundPrefsState({
            master: sp.master !== false,
            system: sp.system !== false,
            learning: sp.learning !== false,
            live: sp.live !== false,
            notify: sp.notify !== false,
            prayerQuiet: sp.prayerQuiet !== false,
            restHours: sp.restHours === true,
            voice: sp.voice === true,
          });
        }
        if (typeof s?.arabicNumerals === "boolean") setArabicNumerals(s.arabicNumerals);
        if (isThemeId(s?.theme)) setThemeState(s.theme);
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
        /* applications — intent that is awaiting review returns with the session */
        if (Array.isArray(s?.applications)) {
          const apps = s.applications.filter(
            (a: Application) => a && typeof a.id === "string" && typeof a.kind === "string" && typeof a.status === "string"
          );
          if (apps.length) setApplications(apps);
        }
        /* the honest streak returns */
        const st = s?.streak;
        if (st && typeof st === "object" && typeof st.current === "number" && typeof st.lastActive === "string") {
          setStreak({ current: Math.max(0, Number(st.current)), best: Math.max(0, Number(st.best ?? st.current)), lastActive: String(st.lastActive) });
        }
        if (s?.activityDays && typeof s.activityDays === "object" && !Array.isArray(s.activityDays)) {
          const days: Record<string, number> = {};
          for (const [k, v] of Object.entries(s.activityDays as Record<string, unknown>)) {
            if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === "number" && v > 0) days[k] = Math.min(600, Math.round(v));
          }
          if (Object.keys(days).length) setActivityDays(days);
        }
        if (s?.lessonDone && typeof s.lessonDone === "object" && !Array.isArray(s.lessonDone)) {
          setLessonDone(s.lessonDone);
        }
        if (s?.quizBest && typeof s.quizBest === "object" && !Array.isArray(s.quizBest)) {
          const qb: Record<string, number> = {};
          for (const [k, v] of Object.entries(s.quizBest as Record<string, unknown>)) {
            if (typeof v === "number" && v >= 0 && v <= 100) qb[k] = v;
          }
          if (Object.keys(qb).length) setQuizBest(qb);
        }
        /* chat returns — drafts and the words you sent */
        if (s?.chatDrafts && typeof s.chatDrafts === "object" && !Array.isArray(s.chatDrafts)) {
          setChatDrafts(s.chatDrafts);
        }
        if (s?.chatExtra && typeof s.chatExtra === "object" && !Array.isArray(s.chatExtra)) {
          const extra: Record<string, ChatExtra[]> = {};
          for (const [cid, msgs] of Object.entries(s.chatExtra as Record<string, unknown>)) {
            if (Array.isArray(msgs)) extra[cid] = msgs.filter((m: ChatExtra) => m && typeof m.id === "string" && typeof m.text === "string").slice(0, 200);
          }
          if (Object.keys(extra).length) setChatExtra(extra);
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
    /* THE LINK'S RIDERS — the route the router meets is always clean:
       a shared link's ?ref=…&stream=… belong to the invitation system
       (lib/streamId), which reads them from the address itself when
       the seminar's screens mount — never a route that trips */
    const h = window.location.hash.replace(/^#\/?/, "");
    if (h) {
      routeRef.current = h.split("?")[0];
      setRoute(h.split("?")[0]);
    }
    /* an invitation riding the address (a shared link with ?ref=) is
       kept on this device the moment the app wakes, whatever door it
       arrived by — it is greeted by the seminar's screens, consumed the
       moment an account exists (bindIdentity) */
    captureRefFromURL();
    setHydrated(true);
  }, []);

  /* ---- the theme lives on <html>, applied the moment it changes ----
     "system" watches the device's day and night and re-resolves
     itself; every other choice is applied as chosen. */
  const setTheme = useCallback((t: ThemeId) => { setThemeState(t); playSound("theme"); }, []);
  useEffect(() => {
    applyTheme(theme);
    return watchSystemTheme(theme, () => applyTheme(theme));
  }, [theme]);

  /* ---- persistence: calm, batched, honest ------------------------
     The whole state is written once per burst (400ms trailing), and
     the media position never writes at 1Hz — it is carried in a ref
     and flushed on pause, close, hide and unload. A phone's disk
     should never feel a ticking clock. */
  const npRef = useRef<NowPlaying | null>(nowPlaying);
  npRef.current = nowPlaying;
  const posRef = useRef(0);
  posRef.current = nowPlaying?.pos ?? 0;
  const [npVersion, setNpVersion] = useState(0); // bumped on play/pause/track/close — never on tick

  const buildPayload = useCallback(() => {
    const np = npRef.current;
    const npSafe = np ? { ...np, pos: posRef.current } : null;
    return {
      user, enrolled, saved, follows,
      myPosts: myPosts.slice(0, 100),
      teacherCourses: teacherCourses.slice(0, 60),
      announcements: announcements.slice(0, 60),
      comments: comments.slice(0, 300),
      reactions, reduceMotion, ambientOn, textLarge, notifs, celebrateSound,
      soundPrefs, arabicNumerals,
      theme,
      nowPlaying: npSafe, notifItems, auditLog, flags,
      applications, streak, activityDays, lessonDone, quizBest, chatDrafts, chatExtra,
    };
  }, [user, enrolled, saved, follows, myPosts, teacherCourses, announcements, comments, reactions, reduceMotion, ambientOn, textLarge, notifs, celebrateSound, soundPrefs, arabicNumerals, theme, notifItems, auditLog, flags, applications, streak, activityDays, lessonDone, quizBest, chatDrafts, chatExtra]);
  const payloadRef = useRef(buildPayload);
  payloadRef.current = buildPayload;

  const flush = useCallback(() => {
    if (!hydrated) return;
    try { localStorage.setItem(LS_KEY, JSON.stringify(payloadRef.current())); } catch { /* private mode */ }
  }, [hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    const t = window.setTimeout(flush, 400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, user, enrolled, saved, follows, myPosts, comments, reactions, reduceMotion, ambientOn, textLarge, notifs, celebrateSound, soundPrefs, notifItems, auditLog, flags, applications, streak, lessonDone, quizBest, chatDrafts, chatExtra, npVersion]);

  /* the last seconds of play ride home with the session, not against it */
  useEffect(() => {
    const onHide = () => flush();
    const onVis = () => { if (document.visibilityState === "hidden") flush(); };
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [flush]);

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
      /* the grain of light that rides the crossing — tabs step twice,
         pushes once, and the way back stays silent (returning is quiet) */
      if (d === "tab") playSound("tab");
      else if (d === "push") playSound("nav");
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
      const parsed = raw ? JSON.parse(raw) : null;
      const has = !!parsed?.notifItems?.length;
      if (!has) {
        /* the first letters match the hand that holds the bell */
        const rawRole = parsed?.user?.role;
        const role: Role = typeof rawRole === "string" && (ROLES as string[]).includes(rawRole) ? (rawRole as Role) : "student";
        setNotifItems(seedNotifs(role));
      }
    } catch { setNotifItems(seedNotifs("student")); }
  }, []);

  const markNotifRead = useCallback((id: string) => {
    setNotifItems((ns) => ns.map((n) => (n.id === id ? { ...n, read: true } : n)));
    /* the platform's row is marked too — a read bell never returns */
    if (isServerId(id)) void markNotificationsRead([id]);
  }, []);

  const markNotifsRead = useCallback(() => {
    setNotifItems((ns) => ns.map((n) => ({ ...n, read: true })));
    void markNotificationsRead();
  }, []);

  const pushNotif = useCallback((n: Omit<NotifItem, "id" | "ts" | "read"> & { id?: string }) => {
    setNotifItems((ns) => [{
      ...n,
      id: n.id ?? `pn${Date.now()}-${Math.floor(Math.random() * 1e5)}`,
      ts: Date.now(),
      read: false,
    }, ...ns].slice(0, 120));
    /* the bell — quiet, and always under the hand's control; during
       the night's rest hours (21:00 → fajr) the item lands, the
       sound does not */
    if (!(soundPrefs.restHours && restHoursActive())) playSound("notif");
  }, [soundPrefs.restHours]);

  /* ---- the audit trail: every serious act, written down.
     Actor, act, target — the record answers "who did what, when". */
  const audit = useCallback((action: string, target: string, detail?: string) => {
    setAuditLog((log) => [{
      id: `au${Date.now()}-${Math.floor(Math.random() * 1e5)}`,
      at: new Date().toISOString(),
      actor: user?.name ?? "system",
      actorRole: user?.role ?? "student", // least privilege — an unknown hand is never "admin"
      action, target, detail,
    }, ...log].slice(0, 200));
  }, [user]);

  const setFlag = useCallback((key: string, v: boolean) => {
    setFlags((f) => ({ ...f, [key]: v }));
  }, []);

  /* ---- the sound engine rides the store's own preferences ----
     The engine receives the live switch values; the first-gesture
     listener binds once so the browser's autoplay law is honored. */
  useEffect(() => {
    pushSoundPrefs(soundPrefs);
    warmPrayerWindow(); /* the sun's window is computed before the first tone */
  }, [soundPrefs]);
  useEffect(() => {
    bindFirstGesture();
  }, []);
  /* the awakening plays once the hand first touches the room,
     but only when the door has opened (the user exists) */
  const wasOnboarded = useRef(false);
  useEffect(() => {
    if (user && !wasOnboarded.current) playSound("app.open");
    wasOnboarded.current = !!user;
  }, [user]);

  const setSoundPref = useCallback((k: keyof SoundPrefs, v: boolean) => {
    setSoundPrefsState((p) => ({ ...p, [k]: v }));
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

  /* ---- THE CLOUD LEDGER — the server's own truth -----------------
     When a real account holds the lamp, the platform's words,
     conversations and intents are carried to the database the
     whole world shares. A pull that fails says so; a write that
     fails says so. The ledger never pretends. */
  const refreshCloud = useCallback(async () => {
    if (!isCloudConfigured()) return;
    const u = userRef.current;
    if (!u || u.guest) return;
    setCloudSyncing(true);
    try {
      syncProfile({ name: u.name, interests: u.interests, arabicLevel: u.arabicLevel, goalMinutes: u.goalMinutes, intention: u.intention, country: u.country ?? null });
      /* the server's own record of this hand — name and role are the
         platform's truth, never the device's claim */
      pullOwnProfile().then((prof) => {
        if (!prof) return;
        setPeople((p) => ({ ...p, [u.id]: prof.person }));
        setUser((cur) => {
          if (!cur || cur.id !== u.id) return cur;
          const roleOk = (ROLES as string[]).includes(prof.role) ? (prof.role as Role) : cur.role;
          return {
            ...cur,
            name: prof.name || cur.name,
            initials: prof.initials || cur.initials,
            role: roleOk,
            country: prof.country ?? cur.country ?? null,
          };
        });
      });
      const feed = await pullFeed(u.id);
      if (feed.ok) {
        setPeople((p) => ({ ...p, ...feed.people }));
        setFeedPosts(feed.posts.filter((p) => !p.mine));
        const mine = feed.posts.filter((p) => p.mine);
        setMyPosts((local) => {
          const byId = new Map<string, Post>();
          for (const l of local) byId.set(l.id, l);
          for (const m of mine) byId.set(m.id, m); /* the server's row wins */
          return [...byId.values()];
        });
        setComments((local) => {
          const byId = new Map<string, PostComment>();
          for (const l of local) byId.set(l.id, l);
          for (const c of feed.comments) byId.set(c.id, c);
          return [...byId.values()];
        });
        setReactions((rx) => {
          const merged: Record<string, ReactionKey> = { ...rx };
          for (const [k, v] of Object.entries(feed.reactions)) {
            if (v === "loved" || v === "amin" || v === "beneficial" || v === "beautiful") merged[k] = v;
          }
          return merged;
        });
        setFollows((f) => ({ ...f, ...feed.follows }));
      }
      const inbox = await pullInbox(u.id);
      if (inbox.ok) {
        setPeople((p) => ({ ...p, ...inbox.people }));
        setServerConvs(inbox.conversations.map((c) => ({
          id: c.id,
          kind: "dm" as const,
          title: c.title,
          who: c.who ?? undefined,
          members: 2,
          online: false,
          preview: c.lastBody ?? "The room holds no words yet",
          at: c.lastAt ? dayStamp(c.lastAt) : "",
          messages: [],
        })));
      }
      /* the academy's shelves, the bell's memory — real rows all */
      await refreshAcademyRef.current();
      const notifs = await pullNotifications(40);
      if (notifs.ok && notifs.notifs.length) {
        const cloud: NotifItem[] = notifs.notifs.map((n) => ({
          id: n.id, category: (n.category === "social" ? "community" : n.category === "live" ? "live" : n.category === "learning" ? "learning" : "system") as NotifItem["category"],
          priority: n.priority, title: n.title, body: n.body,
          time: dayStamp(new Date(n.ts).toISOString()), ts: n.ts, read: n.read,
        }));
        setNotifItems((local) => {
          const byId = new Map<string, NotifItem>();
          for (const l of local) byId.set(l.id, l);
          /* a bell rung read on this device stays read — the cloud's
             unread copy may simply not have heard it yet */
          for (const c of cloud) {
            const prev = byId.get(c.id);
            byId.set(c.id, prev ? { ...c, read: c.read || prev.read } : c);
          }
          return [...byId.values()].sort((a, b) => b.ts - a.ts);
        });
      }
    } finally {
      setCloudSyncing(false);
    }
  }, []);

  /* a returning hand meets the world's words — once the lamp is
     real (not a guest's borrowed one) the ledger is pulled */
  const userId = user?.id;
  const userGuest = user?.guest;
  useEffect(() => {
    if (!hydrated) return;
    if (!userId || userGuest) return;
    refreshCloud();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, userId, userGuest]);

  const startDM = useCallback(async (peerId: string): Promise<string | null> => {
    if (!isServerId(peerId)) return null;
    const r = await ensureDM(peerId);
    if (!r.ok) {
      toast("The room could not be opened — the platform may be unreachable", "live");
      return null;
    }
    await refreshCloud();
    return r.convId;
  }, [toast, refreshCloud]);

  const subscribeThread = useCallback((convId: string, onIncoming: (m: Msg) => void) => {
    const u = userRef.current;
    if (!u || u.guest || !isServerId(convId)) return () => {};
    let alive = true;
    let off: (() => void) | null = null;
    (async () => {
      /* catch-up: the durable rows are the truth every open reads */
      const pull = await pullMessages(convId);
      if (!alive) return;
      if (pull.ok) {
        setPeople((p) => ({ ...p, ...pull.people }));
        setChatExtra((c) => {
          const byId = new Map<string, Msg>();
          for (const m of c[convId] ?? []) byId.set(m.id, m);
          for (const m of pull.msgs) byId.set(m.id, m);
          return { ...c, [convId]: [...byId.values()].slice(-200) };
        });
        for (const m of pull.msgs) onIncoming(m);
      }
      const ch = await subscribeThreadChannel(convId, u.id, (m) => {
        setChatExtra((c) => ({
          ...c,
          [convId]: [...(c[convId] ?? []).filter((x) => x.id !== m.id), m].slice(-200),
        }));
        onIncoming(m);
      });
      if (!alive) { ch?.unsubscribe(); return; }
      threadChannelsRef.current[convId] = ch;
      off = () => { ch?.unsubscribe(); delete threadChannelsRef.current[convId]; };
    })();
    return () => { alive = false; off?.(); };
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
    setNpVersion((v) => v + 1);
  }, []);

  const toggleMedia = useCallback(() => {
    setNowPlaying((np) => (np ? { ...np, playing: !np.playing } : np));
    setNpVersion((v) => v + 1);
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
    setNpVersion((v) => v + 1);
  }, []);

  const closeMedia = useCallback(() => {
    setNowPlaying(null);
    setNpVersion((v) => v + 1);
  }, []);

  /* ---- the honest streak — showing up is the whole trick -----------
     Every act of study lands here: lessons (10 min), a quiz (5 min),
     a listening session. The heatmap and the daily goal ring are
     fed by this one record — never invented elsewhere. */
  const touchStreak = useCallback((min = 10) => {
    const today = new Date();
    const day = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const todayStr = day(today);
    setStreak((s) => {
      if (s.lastActive === todayStr) return s;
      const y = new Date(today.getTime() - 86400000);
      const current = s.lastActive === day(y) ? s.current + 1 : 1;
      return { current, best: Math.max(current, s.best), lastActive: todayStr };
    });
    /* the record of days — the heatmap is earned, never invented */
    setActivityDays((a) => ({ ...a, [todayStr]: (a[todayStr] ?? 0) + Math.max(1, Math.round(min)) }));
    /* the platform keeps its own streak too — the server's count is the
       one that survives devices (0011); the local mirror stays honest
       for guests and offline hands */
    const u = userRef.current;
    if (u && !u.guest) void touchActivityCloud(Math.max(1, Math.round(min)));
  }, []);

  const completeOnboarding = useCallback((u: User, opts?: { sample?: boolean }) => {
    setUser(u);
    if (opts?.sample === false) setEnrolled({}); /* a clean start — the shelf stays empty */
    /* day one — presence is honest; the minutes are not granted:
       the walk through the First Light earns one true minute,
       and the rest of the day is earned by real study */
    touchStreak(1);
    routeRef.current = "home";
    setRoute("home");
    setDir("root");
    window.history.replaceState(null, "", "#/home");
  }, [touchStreak]);

  /* ---- the cloud door --------------------------------------------
     When Supabase Auth carries a live session (signup, sign in,
     Google, or a returning visit with a remembered session), the
     identity the platform verified becomes the user's identity —
     but only when there are studies on the desk already: the guest
     becomes an account, a returning hand is recognized. A lamp
     with no studies yet is still in the First Light; the journey
     itself binds the identity when it finishes, preferences intact. */
  const bindIdentity = useCallback((id: SessionIdentity) => {
    setUser((u) => {
      if (!u) return u; // the journey will bind — no studies to carry yet
      if (u.id === id.id) {
        return { ...u, email: id.email ?? u.email, guest: false };
      }
      /* a returning account, or a guest claiming their account:
         the name and studies stay, the platform's identity takes over */
      return {
        ...u,
        id: id.id,
        email: id.email ?? u.email,
        guest: false,
      };
    });
    /* an invitation this device arrived by is answered the moment the
       account exists — the platform writes the acceptance itself */
    const inv = consumeStoredInvite();
    if (inv?.ref) void consumeInviteRow(inv.ref);
  }, []);

  /* the session speaks first, then keeps speaking — a Google
     return, a letter confirmed, a sign-out from another device */
  useEffect(() => {
    if (!hydrated || !isCloudConfigured()) return;
    let off: (() => void) | undefined;
    let alive = true;
    currentIdentity().then(async (id) => {
      if (!alive) return;
      if (id) {
        bindIdentity(id);
        /* THE SERVER'S OWN TRUTH ABOUT THE HAND — the role the platform
           granted travels with the session: chosen never, lost never.
           A teacher signing in anywhere opens the hall; a student
           stays a learner; the owner's SQL speaks through this row. */
        const prof = await pullOwnProfile().catch(() => null);
        if (alive && prof?.role) {
          setUser((u) =>
            u && u.id === id.id
              ? { ...u, role: prof.role as User["role"], name: prof.name ?? u.name, initials: prof.initials ?? u.initials, country: prof.country ?? u.country ?? null }
              : u,
          );
        }
      }
      off = await onAuthChange((next) => {
        if (next) bindIdentity(next);
        else setUser((u) => (u && !u.guest ? null : u));
      });
    });
    return () => { alive = false; off?.(); };
  }, [hydrated, bindIdentity]);

  /* ---- sign out — the hand leaves, the room is swept -------------
     Identity, applications and the personal record go with the
     hand; the preferences (theme, motion, text) stay with the
     device, because they were never the account's to carry.
     The cloud session is revoked too, not merely forgotten. */
  const signOut = useCallback(() => {
    if (isCloudConfigured()) cloudSignOut().catch(() => {});
    setUser(null);
    setApplications([]);
    setMyPosts([]);
    setStreak(DEFAULT_STREAK);
    setActivityDays({});
    setLessonDone({});
    setEnrolled({});
    setSaved({});
    setFollows({});
    setNotifItems([]);
    setChatDrafts({});
    setChatExtra({});
    setNowPlaying(null);
    setFeedPosts([]);
    setServerConvs([]);
    setPeople({});
    for (const ch of Object.values(threadChannelsRef.current)) ch?.unsubscribe();
    threadChannelsRef.current = {};
    routeRef.current = "home";
    setRoute("home");
    setDir("root");
    try { localStorage.removeItem(LS_KEY); } catch { /* private mode */ }
    window.history.replaceState(null, "", "#/home");
  }, []);

  const toggleSave = useCallback(
    (id: string, label?: string, kind: SavedKind = "library_item") => {
      const next = !saved[id];
      setSaved((s) => ({ ...s, [id]: next }));
      if (!next) { toast("Removed from your library", "ok"); return; }
      /* a server-known thing is written to the platform's shelf — the
         toast claims a shelf only when the platform has it */
      if (isServerId(id) && !user?.guest) {
        void setSavedServer(kind, id, true).then((ok) => {
          toast(
            ok
              ? (label ? `Saved — ${label}` : "Saved to your library")
              : "The platform could not hold it — the save stays on this device",
            ok ? "noor" : "live",
          );
        });
        return;
      }
      if (user?.guest) {
        toast("Saved on this device — a guest's shelf travels only with the browser", "ok");
        return;
      }
      toast(label ? `Saved — ${label}` : "Saved to your library", "noor");
    },
    [saved, toast, user?.guest]
  );

  const toggleLike = useCallback((id: string) => {
    setLikes((s) => ({ ...s, [id]: !s[id] }));
    playSound("like");
    /* a heart on a real post is a real row the whole world counts */
    if (isServerId(id)) {
      setServerLike(id, !likes[id]).then((ok) => {
        if (!ok) toast("The heart could not travel — it stays with you for now", "live");
      });
    }
  }, [toast, likes]);

  const setReaction = useCallback((id: string, k: ReactionKey | null) => {
    setReactions((s) => {
      const next = { ...s };
      if (k) next[id] = k;
      else delete next[id];
      return next;
    });
    /* a word on a real post travels to the world's ledger */
    if (isServerId(id)) {
      setServerReaction(id, k).then((ok) => {
        if (!ok) toast("The reaction could not travel — it stays with you for now", "live");
      });
    }
  }, [toast]);

  const toggleFollow = useCallback(
    (id: string, name?: string) => {
      const next = !follows[id];
      setFollows((s) => ({ ...s, [id]: next }));
      if (next) toast(`Following ${name ?? id}`, "noor");
      /* following a real person is a real row on the server */
      if (isServerId(id)) {
        setServerFollow(id, next).then((ok) => {
          if (!ok) toast("The follow could not travel — it stays with you for now", "live");
        });
        const me = userRef.current;
        if (next && me && !me.guest) {
          void pushPeerNotification({ userId: id, kind: "follow", actorName: me.name, ref: "social" });
        }
      }
    },
    [follows, toast]
  );

  const enroll = useCallback(
    (id: string, title: string) => {
      setEnrolled((s) => ({ ...s, [id]: true }));
      /* a real enrollment is a real row — and the teacher hears the bell */
      if (isServerId(id)) {
        enrollCourse(id).then((ok) => {
          if (!ok) {
            toast("The seat could not be taken — the course may not exist yet", "live");
            return;
          }
          setStudies((s) => ({ ...s, enrolled: { ...s.enrolled, [id]: { pct: s.enrolled[id]?.pct ?? 0, currentN: s.enrolled[id]?.currentN ?? 1 } } }));
        });
        const teacher = courses.find((c) => c.id === id)?.teacherId;
        const me = userRef.current;
        if (teacher && me && !me.guest) {
          void pushPeerNotification({ userId: teacher, kind: "enroll", actorName: me.name, ref: `learn/course/${id}` });
        }
      }
      /* a real enrollment is a real event — the bell carries it */
      pushNotif({ category: "learning", priority: "normal", kind: "learn", title: "Enrolled", body: `You sit in ${title} now — the first lesson opens when you do.`, time: "now", link: `learn/course/${id}` });
      toast(`Enrolled — ${title}`, "noor");
    },
    [toast, pushNotif, courses]
  );

  const addPost = useCallback((p: Post) => {
    setMyPosts((m) => (m.some((x) => x.id === p.id) ? m : [p, ...m]));
    const u = userRef.current;
    if (u && !u.guest) {
      pushPost(p.body, p.tag, p.media).then((r) => {
        if (r.ok) {
          /* the server's own row replaces the local optimistic one —
             its id is the truth the whole world will reference */
          const serverP: Post = { ...r.post, author: "me" };
          setMyPosts((m) => m.map((x) => (x.id === p.id ? serverP : x)));
        } else {
          toast("The Circle could not be reached — your words are kept on this device and will not travel yet", "live");
        }
      });
    }
  }, [toast]);

  /* a hand may take back its own words — the comments that gathered
     under them go with them; no one else's words are touched.
     On the server the database enforces the same law (posts_delete
     _author_or_mod). */
  const removeMyPost = useCallback((id: string) => {
    setMyPosts((m) => m.filter((p) => p.id !== id));
    setComments((c) => c.filter((cm) => cm.postId !== id));
    if (isServerId(id)) {
      deletePost(id).then((ok) => {
        if (!ok) toast("The removal could not reach the platform — it will return on the next pull", "live");
      });
    }
  }, [toast]);

  /* the academy's full publish — a real course row with its real shape */
  const createCourseFull = useCallback(async (d: { title: string; category: string; level: string; lessonMinutes: number; about: string }): Promise<boolean> => {
    const r = await pushCourse({ title: d.title, category: d.category, level: d.level, lessonMinutes: d.lessonMinutes, about: d.about });
    if (!r.ok) {
      toast(`The course could not be published — ${r.error}`, "live");
      return false;
    }
    setCourses((c) => (c.some((x) => x.id === r.course.id) ? c : [r.course, ...c]));
    setTeacherCourses((t) => [
      { id: r.course.id, title: r.course.title, createdAt: Date.now(), note: "Published — the shelf is real" },
      ...t.filter((x) => x.id !== r.course.id),
    ]);
    audit("course.published", d.title);
    toast("A real course is published — the shelf holds it", "noor");
    return true;
  }, [audit, toast]);

  /* the teacher's vessel — a real course row the server keeps */
  const createCourse = useCallback((title: string) => {
    void createCourseFull({ title, category: "Tafsīr", level: "Beginner", lessonMinutes: 15, about: "" });
  }, [createCourseFull]);

  const deleteCourseCloud = useCallback(async (id: string): Promise<boolean> => {
    const ok = await deleteCourse(id);
    if (ok) {
      setCourses((c) => c.filter((x) => x.id !== id));
      setTeacherCourses((t) => t.filter((x) => x.id !== id));
      toast("The course was taken down", "ok");
    } else {
      toast("The course could not be taken down — it is not yours, or the wire failed", "live");
    }
    return ok;
  }, [toast]);

  const pullLessonsFor = useCallback(async (courseId: string): Promise<MappedLesson[]> => {
    const r = await pullLessons(courseId);
    return r.ok ? r.lessons : [];
  }, []);

  const addLessonToCourse = useCallback(async (courseId: string, title: string, minutes: number): Promise<MappedLesson | null> => {
    const existing = await pullLessons(courseId);
    const n = (existing.lessons.length ? Math.max(...existing.lessons.map((l) => l.n)) : 0) + 1;
    const r = await pushLesson(courseId, { title, minutes, n });
    if (!r.ok) {
      toast(`The lesson could not be added — ${r.error}`, "live");
      return null;
    }
    setCourses((cs) => cs.map((c) => (c.id === courseId ? { ...c, lessonsCount: c.lessonsCount + 1 } : c)));
    return r.lesson;
  }, [toast]);

  const setLessonMediaFor = useCallback(async (lessonId: string, path: string): Promise<boolean> => {
    const ok = await setLessonMedia(lessonId, path);
    if (!ok) toast("The lesson's media could not be attached", "live");
    return ok;
  }, [toast]);

  const removeLessonFrom = useCallback(async (lessonId: string): Promise<boolean> => {
    const ok = await deleteLesson(lessonId);
    if (ok) toast("The lesson was removed", "ok");
    return ok;
  }, [toast]);

  /* a real completion is a real row — and at one hundred percent
     the certificate's RPC mints the serial itself */
  const markCloudLessonDone = useCallback(async (courseId: string, lessonId: string, courseTitle: string, seconds = 0): Promise<number | null> => {
    const r = await markCloudLessonComplete(courseId, lessonId, seconds);
    if (!r.ok) {
      toast("The completion could not be recorded — check your seat on the course", "live");
      return null;
    }
    setLessonDone((m) => ({ ...m, [lessonId]: true }));
    setStudies((s) => ({ ...s, enrolled: { ...s.enrolled, [courseId]: { pct: r.pct, currentN: s.enrolled[courseId]?.currentN ?? 1 } } }));
    if (r.pct >= 100) {
      const cert = await claimCourseCertificate(courseId);
      if (cert.ok && cert.serial && cert.serial !== "already-issued") {
        setCertificates((cs) => [{ id: cert.serial, title: courseTitle, grade: "Complete", serial: cert.serial, issuedAt: new Date().toISOString() }, ...cs]);
        pushNotif({ category: "learning", priority: "high", kind: "learn", title: "Certificate earned", body: `${courseTitle} is complete — serial ${cert.serial}. The record holds it.`, time: "now", link: "profile" });
        toast(`Certificate earned — ${cert.serial}`, "noor");
      }
    }
    return r.pct;
  }, [toast, pushNotif]);

  const publishLibraryItem = useCallback(async (d: { title: string; kind: "book" | "research" | "article" | "pdf" | "audio"; desc?: string; pages?: number; filePath?: string; audioPath?: string }): Promise<boolean> => {
    const r = await pushLibraryItem(d);
    if (!r.ok) {
      toast(`The shelf refused the item — ${r.error ?? "unknown"}`, "live");
      return false;
    }
    await refreshAcademyRef.current();
    audit("library.published", d.title);
    toast("The reading room holds it now", "noor");
    return true;
  }, [audit, toast]);

  const removeLibraryItem = useCallback(async (id: string): Promise<boolean> => {
    const ok = await deleteLibraryItem(id);
    if (ok) {
      setLibrary((l) => l.filter((x) => x.id !== id));
      toast("The item left the shelf", "ok");
    }
    return ok;
  }, [toast]);

  const setSavedOn = useCallback(async (kind: SavedKind, id: string, on: boolean): Promise<boolean> => {
    const ok = await setSavedServer(kind, id, on);
    if (ok) setCloudSaved((s) => ({ ...s, [`${kind}:${id}`]: on }));
    return ok;
  }, []);

  const uploadReelCloud = useCallback(async (d: {
    caption: string; tag: string; videoPath: string; durationS?: number;
    category?: string; sourceType?: "quran" | "hadith" | "scholar" | "book" | "none";
    sourceRef?: Record<string, unknown>; transcript?: string;
  }): Promise<boolean> => {
    const r = await pushReel({
      caption: d.caption, tag: d.tag, videoPath: d.videoPath, durationS: d.durationS,
      category: d.category, sourceType: d.sourceType, sourceRef: d.sourceRef, transcript: d.transcript,
    });
    if (!r.ok) {
      toast(`The reel could not be published — ${r.error ?? "unknown"}`, "live");
      return false;
    }
    const feed = await pullReelsFeed();
    if (feed.ok) {
      setReels(feed.reels);
      setPeople((p) => ({ ...p, ...feed.people }));
    }
    toast("The reel stands on the wall", "noor");
    return true;
  }, [toast]);

  const likeReelServer = useCallback(async (reelId: string, on: boolean, authorId?: string): Promise<boolean> => {
    const ok = await setReelLike(reelId, on);
    if (ok) {
      setReels((rs) => rs.map((r) => (r.id === reelId ? { ...r, liked: on, likeCount: Math.max(0, r.likeCount + (on ? 1 : -1)) } : r)));
      /* the creator hears the bell — written by the platform, never by us */
      const me = userRef.current;
      if (on && authorId && me && !me.guest && authorId !== me.id) {
        void pushPeerNotification({ userId: authorId, kind: "reel-like", actorName: me.name, ref: "social/reels" });
      }
    }
    return ok;
  }, []);

  /* the wall pulls its own truth — a mount pull, a pull-to-refresh,
     a fresh feed after a capture: one door, the server's own rows */
  const refreshReels = useCallback(async (): Promise<void> => {
    const r = await pullReelsFeed();
    if (r.ok) {
      setReels(r.reels);
      setPeople((p) => ({ ...p, ...r.people }));
    }
  }, []);

  const createGroupCloud = useCallback(async (d: { name: string; about: string; kind: "interest" | "class" | "institution" }): Promise<boolean> => {
    const r = await pushGroup(d);
    if (!r.ok) {
      toast(`The circle could not be opened — ${r.error ?? "unknown"}`, "live");
      return false;
    }
    await refreshAcademyRef.current();
    toast("The circle is open — its seats fill with real hands", "noor");
    return true;
  }, [toast]);

  const joinGroupServer = useCallback(async (groupId: string, on: boolean): Promise<boolean> => {
    const ok = await joinGroup(groupId, on);
    if (ok) setGroups((gs) => gs.map((g) => (g.id === groupId ? { ...g, joined: on, memberCount: Math.max(0, g.memberCount + (on ? 1 : -1)) } : g)));
    return ok;
  }, []);

  const pullThreadsFor = useCallback(async (groupId: string): Promise<MappedThread[]> => {
    const r = await pullGroupThreads(groupId);
    if (r.ok) setPeople((p) => ({ ...p, ...r.people }));
    return r.ok ? r.threads : [];
  }, []);

  const pushThreadIn = useCallback(async (groupId: string, title: string, body: string): Promise<boolean> => {
    const r = await pushGroupThread(groupId, title, body);
    return r.ok;
  }, []);

  const pullRepliesFor = useCallback(async (threadId: string): Promise<MappedReply[]> => {
    const r = await pullThreadReplies(threadId);
    if (r.ok) setPeople((p) => ({ ...p, ...r.people }));
    return r.ok ? r.replies : [];
  }, []);

  const pushReplyIn = useCallback(async (threadId: string, body: string): Promise<boolean> => {
    const r = await pushGroupThreadReply(threadId, body);
    return r.ok;
  }, []);

  /* the academy's whole shelf, pulled in one breath — courses,
     library, reels, circles, the live record, my studies and saves */
  const refreshAcademy = useCallback(async () => {
    const [cat, lib, rel, grp, live, studies, certs, saved, inv, counts] = await Promise.all([
      pullCatalog(), pullLibrary(), pullReelsFeed(), pullGroups(),
      pullLiveSessions(30), pullMyStudies(), pullMyCertificates(), pullMySaved(),
      pullMyInviteRows(), pullPlatformCounts(),
    ]);
    if (inv.ok) setInvites(inv.invites);
    if (counts.ok && counts.counts) setPlatformCounts(counts.counts);
    if (cat.ok) {
      setCourses(cat.courses);
      setPeople((p) => ({ ...p, ...cat.people }));
    }
    if (lib.ok) {
      setLibrary(lib.items);
      setPeople((p) => ({ ...p, ...lib.people }));
    }
    if (rel.ok) {
      setReels(rel.reels);
      setPeople((p) => ({ ...p, ...rel.people }));
    }
    if (grp.ok) {
      setGroups(grp.groups);
      setPeople((p) => ({ ...p, ...grp.people }));
    }
    if (live.ok) {
      setLiveSessions(live.sessions);
      setPeople((p) => ({ ...p, ...live.people }));
    }
    if (studies.ok) setStudies(studies);
    if (certs.ok) setCertificates(certs.certs);
    if (saved.ok) setCloudSaved(saved.saved);
    setStudyLoaded(true);
    setTeacherCourses((t) => {
      const server = cat.ok ? cat.courses.filter((c) => c.mine).map((c) => ({ id: c.id, title: c.title, createdAt: Date.now(), note: "Published — the shelf is real" })) : [];
      const byId = new Map<string, TeacherCourse>();
      for (const l of t) byId.set(l.id, l);
      for (const s of server) byId.set(s.id, s);
      return [...byId.values()];
    });
  }, []);
  refreshAcademyRef.current = refreshAcademy;

  /* mint a letter for one audience — the row exists the moment the
     letter is really sent (copied or shared), never on idle arrival */
  const mintInviteFor = useCallback(async (audience: string, code: string) => {
    const r = await mintInviteRow(audience, code);
    if (r.ok) {
      const again = await pullMyInviteRows();
      if (again.ok) setInvites(again.invites);
      return true;
    }
    return false;
  }, []);


  /* an announcement — written once, kept, delivered where it was addressed */
  const announce = useCallback((text: string, to: string[]) => {
    setAnnouncements((a) => [{ id: `an-${Date.now().toString(36)}`, text, to, at: Date.now() }, ...a]);
    audit("announcement.sent", text.slice(0, 40));
  }, [audit]);

  /* a comment — real speech, attached to a real post, kept —
     carrying its own author so no voice is ever borrowed */
  const addComment = useCallback((postId: string, body: string, postAuthorId?: string) => {
    const u = userRef.current;
    const localId = `cm-${Date.now().toString(36)}`;
    const local: PostComment = {
      id: localId, postId, body, at: Date.now(),
      authorId: u?.id, authorName: u?.name ?? "You", authorInitials: u?.initials ?? "—", mine: true,
    };
    setComments((c) => [...c, local]);
    if (u && !u.guest && isServerId(postId)) {
      pushComment(postId, body).then((r) => {
        if (r.ok) {
          setComments((cs) => cs.map((x) => (x.id === localId ? r.comment : x)));
          /* the author hears the bell — written by the platform, not by us */
          if (postAuthorId && postAuthorId !== u.id) {
            void pushPeerNotification({ userId: postAuthorId, kind: "comment", actorName: u.name, ref: "social" });
          }
        } else {
          toast("The comment could not travel — it stays with you on this device", "live");
        }
      });
    }
  }, [toast]);

  /* the only patch a screen may write by itself — profile facts, never power.
     role/id/email/guest are silently dropped; power flows through
     reviewApplication, which checks capability and writes the audit trail.
     (The server mirror: profiles guard trigger, supabase/migrations/0001.) */
  const updateUser = useCallback((patch: Partial<User>) => {
    const safe: Partial<User> = {};
    for (const k of SAFE_USER_KEYS) {
      if (k in patch) (safe as Record<string, unknown>)[k] = patch[k];
    }
    setUser((u) => (u ? { ...u, ...safe } : u));
  }, []);

  /* the public door's auth — a real account arrives mid-room; no
     route changes, no journey walked, the seminar stays on screen */
  const arrivePublic = useCallback((u: User) => {
    setUser((cur) => cur ?? u);
  }, []);

  /* ---- applications: intent becomes authority only through review ---- */
  const submitApplication = useCallback((kind: ApplicationKind, opts?: { institutionName?: string | null; note?: string }) => {
    const app: Application = {
      id: `ap-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`,
      userId: user?.id ?? "anonymous",
      userName: user?.name ?? "A new hand",
      kind,
      institutionName: opts?.institutionName ?? null,
      note: opts?.note,
      status: "pending",
      submittedAt: Date.now(),
    };
    setApplications((a) => [app, ...a.filter((x) => !(x.kind === kind && x.status === "pending"))]);
    /* intent carried to the platform's own ledger — the review that
       one day reads it will read the server, not a device */
    if (user && !user.guest) {
      pushApplication(kind, opts?.institutionName ?? null, opts?.note).then((r) => {
        if (!r.ok) toast("The application could not reach the platform — it is kept on this device for now", "live");
      });
    }
    setAuditLog((log) => [{
      id: `au${Date.now()}-${Math.floor(Math.random() * 1e5)}`,
      at: new Date().toISOString(),
      actor: user?.name ?? "system",
      actorRole: user?.role ?? "student",
      action: "application.submit",
      target: `${kind} application`,
      detail: opts?.institutionName ?? undefined,
    }, ...log].slice(0, 200));
    pushNotif({
      category: kind === "teacher" ? "teaching" : "institution",
      priority: "high",
      kind: "apply",
      title: kind === "institution" ? "Institution application received" : "Teacher application received",
      body: kind === "institution"
        ? "Your academy's door is at the platform's review. Learning opens today — hosting unlocks after verification."
        : "Your teaching application is at the platform's review. Learning opens today — teaching unlocks after approval.",
      time: "NOW",
      link: "profile/settings",
    });
    return app.id;
  }, [user, pushNotif, toast]);

  /* THE one place a role changes after the door. Capability-guarded:
     only a hand holding platform.users may review — the same law the
     database enforces. Approvals grant the role, write the audit trail,
     and the applicant's bell carries the decision. */
  const reviewApplication = useCallback((id: string, decision: "approved" | "declined", reviewNote?: string): boolean => {
    const actorRole = user?.role;
    if (!actorRole || !can(actorRole, "platform.users")) return false; // capability, not kindness
    const app = applications.find((a) => a.id === id);
    if (!app || app.status !== "pending") return false;
    const now = Date.now();
    setApplications((a) => a.map((x) => (x.id === id ? {
      ...x, status: decision, reviewedAt: now, reviewedBy: user?.name ?? "platform", reviewNote,
    } : x)));
    setAuditLog((log) => [{
      id: `au${Date.now()}-${Math.floor(Math.random() * 1e5)}`,
      at: new Date().toISOString(),
      actor: user?.name ?? "platform",
      actorRole,
      action: `application.${decision}`,
      target: `${app.kind} application — ${app.userName}`,
      detail: reviewNote,
    }, ...log].slice(0, 200));
    if (decision === "approved") {
      const grant = APPLICATION_GRANT[app.kind];
      /* the grant lands on the applicant's record — on this device that is
         the session's user; in production the service applies it server-side */
      setUser((u) => {
        if (!u || u.id !== app.userId) return u;
        const next = { ...u, role: grant };
        if (app.kind === "institution" && app.institutionName) next.institution = app.institutionName;
        return next;
      });
      pushNotif({
        category: app.kind === "teacher" ? "teaching" : "institution",
        priority: "high",
        kind: "apply",
        title: app.kind === "institution" ? "Your institution is verified" : "Your teaching application is approved",
        body: app.kind === "institution"
          ? "The house is yours — the institution room, the desk, the doors. Welcome to the other side of the table."
          : "The teaching desk is lit — courses, classroom, the live hall. Welcome, teacher.",
        time: "NOW",
        link: "home",
      });
    } else {
      pushNotif({
        category: app.kind === "teacher" ? "teaching" : "institution",
        priority: "normal",
        kind: "apply",
        title: app.kind === "institution" ? "Institution application — a return is needed" : "Teaching application — a return is needed",
        body: reviewNote || "The review came back with notes. Your learning path was never paused — refine and apply again.",
        time: "NOW",
        link: "profile/settings",
      });
    }
    return true;
  }, [user, applications, pushNotif]);

  const markLessonDone = useCallback((id: string, opts?: { quiet?: boolean; minutes?: number }) => {
    let first = false;
    setLessonDone((m) => {
      if (m[id]) return m;
      first = true;
      return { ...m, [id]: true };
    });
    /* the minutes a lesson truly asks for are the minutes it records —
       the caller passes the lesson's own length; nothing is rounded up
       into achievement */
    touchStreak(Math.max(1, Math.round(opts?.minutes ?? 10)));
    if (first) {
      playSound("lesson.done"); // the closing chord — earned, never free
      pushNotif({ category: "learning", priority: "normal", kind: "learn", title: "Lesson complete", body: "The lesson stands finished in your record. The next one opens when you do.", time: "now", link: "learn" });
      if (!opts?.quiet) toast("Lesson complete — the streak grows by one day", "noor");
    }
  }, [touchStreak, toast, pushNotif]);

  /* the quiz's honest record — the best score is kept, the toast tells the truth */
  const recordQuizScore = useCallback((id: string, score: number, of: number) => {
    playSound(score / of >= 0.6 ? "quiz.right" : "quiz.miss");
    setQuizBest((q) => {
      const prev = q[id];
      if (prev !== undefined && prev >= score) return q;
      return { ...q, [id]: score };
    });
    pushNotif({ category: "learning", priority: "normal", kind: "grade", title: "Quiz answered", body: `Your best on ${id === "l12" ? "Lesson 12" : id}: ${score} of ${of}. The record keeps it.`, time: "now", link: "profile" });
    touchStreak(5);
  }, [touchStreak, pushNotif]);

  /* ---- the server's own quiz law (0011) ---------------------------- */
  const fetchServerQuiz = useCallback((lessonId: string) => fetchLessonQuiz(lessonId), []);
  const submitServerQuiz = useCallback(
    async (lessonId: string, answers: Record<string, number>) => {
      const r = await submitLessonQuiz(lessonId, answers);
      if (r.ok && typeof r.correct === "number" && typeof r.total === "number" && r.total > 0) {
        recordQuizScore(lessonId, r.correct, r.total);
      }
      return r;
    },
    [recordQuizScore]
  );
  const pourQuizQuestion = useCallback(
    (lessonId: string, q: { q: string; options: string[]; correctIdx: number; why?: string }) => pushQuizQuestion(lessonId, q),
    []
  );
  const pullQuizBank = useCallback((lessonId: string) => pullLessonBank(lessonId), []);
  const removeQuizQuestion = useCallback((questionId: string) => deleteQuizQuestion(questionId), []);

  /* ---- chat that survives the reload ------------------------------ */
  const setChatDraft = useCallback((convId: string, text: string) => {
    setChatDrafts((d) => {
      const next = { ...d };
      if (text) next[convId] = text; else delete next[convId];
      return next;
    });
  }, []);

  const pushChatMsg = useCallback((convId: string, msg: Msg): Promise<Msg | null> => {
    setChatExtra((c) => ({
      ...c,
      [convId]: [...(c[convId] ?? []), msg].slice(-200),
    }));
    const u = userRef.current;
    if (u && !u.guest && isServerId(convId)) {
      return pushMessage(convId, msg.text).then(async (r) => {
        if (r.ok) {
          /* the durable row replaces the optimistic copy everywhere */
          setChatExtra((c) => ({
            ...c,
            [convId]: (c[convId] ?? []).map((x) => (x.id === msg.id ? r.msg : x)),
          }));
          /* instant relay to every other open device in the room */
          await threadChannelsRef.current[convId]?.publish(r.msg);
          return r.msg;
        }
        toast("The words did not reach the platform — they stay on this device", "live");
        return null;
      });
    }
    return Promise.resolve(null);
  }, [toast]);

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
      feedPosts, people, serverConvs, cloudSyncing, refreshCloud, startDM, subscribeThread,
      teacherCourses, createCourse,
      courses, library, reels, groups, liveSessions, certificates, studies, studyLoaded,
      invites, platformCounts, mintInviteFor,
      cloudSaved, refreshAcademy, createCourseFull, deleteCourseCloud, pullLessonsFor,
      addLessonToCourse, setLessonMediaFor, removeLessonFrom, markCloudLessonDone,
      publishLibraryItem, removeLibraryItem, setSavedOn, uploadReelCloud, likeReelServer, refreshReels,
      createGroupCloud, joinGroupServer, pullThreadsFor, pushThreadIn, pullRepliesFor, pushReplyIn,
      announcements, announce,
      comments, addComment,
      myPosts, addPost, removeMyPost,
      notifItems, unreadNotifs, markNotifRead, markNotifsRead, pushNotif,
      auditLog, audit, flags, setFlag,
      noorState, setNoorState,
      reduceMotion, setReduceMotion,
      ambientOn, setAmbientOn,
      textLarge, setTextLarge,
      theme, setTheme,
      notifs, setNotifs,
      celebrateSound, setCelebrateSound,
      soundPrefs, setSoundPref,
      arabicNumerals, setArabicNumerals,
      nowPlaying, playMedia, toggleMedia, seekMedia, tickMedia, playQueueIndex, closeMedia,
      updateUser,
      arrivePublic,
      bindIdentity,
      signOut,
      applications, submitApplication, reviewApplication,
      streak, activityDays, lessonDone, quizBest, recordQuizScore, markLessonDone,
      fetchServerQuiz, submitServerQuiz, pourQuizQuestion, pullQuizBank, removeQuizQuestion,
      chatDrafts, setChatDraft, chatExtra, pushChatMsg,
      toasts, toast, dismissToast,
    }),
    [hydrated, user, completeOnboarding, signOut, route, dir, go, back, searchOpen, noorOpen, setNoorOpen,
      saved, toggleSave, likes, toggleLike, reactions, setReaction, noorSeed,
      follows, toggleFollow, enrolled, enroll,
      feedPosts, people, serverConvs, cloudSyncing, refreshCloud, startDM, subscribeThread,
      teacherCourses, createCourse,
      myPosts, addPost, removeMyPost, notifItems, unreadNotifs, markNotifRead, markNotifsRead, pushNotif,
      announcements, announce, comments, addComment, arrivePublic, bindIdentity, soundPrefs,
      auditLog, audit, flags, setFlag, noorState, reduceMotion, ambientOn,
      textLarge, theme, setTheme, notifs, celebrateSound,
      nowPlaying, playMedia, toggleMedia, seekMedia, tickMedia, playQueueIndex, closeMedia,
      updateUser, applications, submitApplication, reviewApplication,
      streak, activityDays, lessonDone, quizBest, recordQuizScore, markLessonDone,
      fetchServerQuiz, submitServerQuiz, pourQuizQuestion, pullQuizBank, removeQuizQuestion,
      chatDrafts, setChatDraft, chatExtra, pushChatMsg,
      toasts, toast, dismissToast, setSoundPref, arabicNumerals,
      courses, library, reels, groups, liveSessions, certificates, studies, studyLoaded,
      invites, platformCounts, mintInviteFor,
      cloudSaved, refreshAcademy, createCourseFull, deleteCourseCloud, pullLessonsFor,
      addLessonToCourse, setLessonMediaFor, removeLessonFrom, markCloudLessonDone,
      publishLibraryItem, removeLibraryItem, setSavedOn, uploadReelCloud, likeReelServer, refreshReels,
      createGroupCloud, joinGroupServer, pullThreadsFor, pushThreadIn, pullRepliesFor, pushReplyIn]
  );

  return <IBALCtx.Provider value={value}>{children}</IBALCtx.Provider>;
}

/* exposed for the shell's tab logic */
export function rootOf(route: string): string {
  return ROOTS.includes(route) ? route : LINEAGE[route] ?? "home";
}

export { LINEAGE, ROOTS };
