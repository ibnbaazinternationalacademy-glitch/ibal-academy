/* operations data — loaded only by the Operations Center.
   THE HONESTY LAW (production contract): the operations center
   renders what the platform actually has. No invented users,
   no invented institutions, no moderation theater, no fake
   analytics, no pretend health metrics. Empty is honest. */

export type PlatformUser = {
  id: string;
  name: string;
  ar: string;
  initials: string;
  role: "student" | "teacher" | "owner" | "staff" | "moderator" | "admin";
  email: string;
  institution: string | null;
  joined: string;
  lastSeen: string;
  status: "active" | "frozen" | "suspended" | "banned";
  courses: number;
  flags: number;
  note?: string;
};

export const PLATFORM_USERS: PlatformUser[] = [];

export type PlatformInstitution = {
  id: string;
  name: string;
  ar: string;
  plan: "open" | "campus" | "charter";
  teachers: number;
  students: number;
  courses: number;
  verified: boolean;
  verifiedWhen: string | null;
  storage: string;
  storageCap: string;
  health: number;
};

export const PLATFORM_INSTITUTIONS: PlatformInstitution[] = [];

export type ModReport = {
  id: string;
  kind: "post" | "live-chat" | "profile" | "group" | "reel" | "message";
  what: string;
  who: string;
  against: string;
  reason: string;
  priority: "low" | "normal" | "high" | "critical";
  state: "open" | "reviewing" | "resolved";
  when: string;
  excerpt?: string;
};

export const MOD_QUEUE: ModReport[] = [];

export type SecuritySignal = {
  id: string;
  kind: string;
  detail: string;
  level: "info" | "watch" | "alert";
  when: string;
  state: "open" | "tracking" | "cleared";
};

export const SECURITY_SIGNALS: SecuritySignal[] = [];

/* the platform's honest posture: no claims, no numbers, until a
   real measurement exists behind each one */
export const PLATFORM_HEALTH = {
  uptime: null as string | null,
  fcp: null as string | null,
  errors24h: 0,
  errorRate: null as string | null,
  activeSessions: 0,
  liveNow: 0,
  storageUsed: null as string | null,
  storageCap: null as string | null,
  queueDepth: 0,
  regions: [] as { name: string; load: number }[],
};

export const PLATFORM_METRICS_7D: { day: string; students: number; minutes: number }[] = [];

export const FLAG_LABELS: Record<string, { label: string; note: string }> = {
  "social.reels": { label: "Shorts (reels)", note: "The 30-second knowledge format" },
  "noor.voice": { label: "Noor's voice", note: "Spoken answers beside written ones" },
  "community.reactions": { label: "Word reactions", note: "Loved · Amīn · Beneficial · Beautiful" },
  "live.polls": { label: "Live polls", note: "Polls inside live rooms" },
  "live.qa": { label: "Live Q&A", note: "Question queue for hosts" },
  "tools.weather": { label: "Weather tools", note: "Location-aware weather and daylight" },
  "growth.invite": { label: "Invite engine", note: "Share cards and referral tracking" },
};

/* the audit log of record — the store's own real entries, never
   a seeded script of pretend actions */
export const AUDIT_SEED: { at: string; actor: string; actorRole: string; action: string; target: string; detail?: string }[] = [];

/* the growth engine's own honest record — the hand's own invites,
   counted when they are really sent; milestones are earned by
   the account's real activity, never pre-awarded */
export const REFERRAL_STATS = {
  invitesSent: 0,
  joined: 0,
  pending: 0,
  students: 0,
  teachers: 0,
  institutions: 0,
  topInvitedBy: null as string | null,
  shareMilestones: [] as { id: string; title: string; when: string; claim: string }[],
};
