/* operations data — loaded only by the Operations Center */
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
  flags: number; // reports against this account
  note?: string;
};

export const PLATFORM_USERS: PlatformUser[] = [
  { id: "pu1", name: "Faisal Nurdeen", ar: "فيصل نوردين", initials: "FN", role: "student", email: "faisal.n@mail.com", institution: "Bayt al-ʿUlūm Institute", joined: "Aug 2026", lastSeen: "2m ago", status: "active", courses: 4, flags: 0 },
  { id: "pu2", name: "Hana Suleiman", ar: "هنة سليمان", initials: "HS", role: "student", email: "hana.s@mail.com", institution: null, joined: "Sep 2026", lastSeen: "1h ago", status: "active", courses: 2, flags: 0 },
  { id: "pu3", name: "Bilal Keshavjee", ar: "بلال كشافجي", initials: "BK", role: "teacher", email: "bilal.k@mail.com", institution: "Bayt al-ʿUlūm Institute", joined: "Mar 2026", lastSeen: "14m ago", status: "active", courses: 3, flags: 0, note: "Verification documents pending review" },
  { id: "pu4", name: "Zayd Mansour", ar: "زيد منصور", initials: "ZM", role: "student", email: "zayd.m@mail.com", institution: null, joined: "Oct 2026", lastSeen: "Just now", status: "active", courses: 5, flags: 1, note: "One report — language in a live chat; resolved with a warning" },
  { id: "pu5", name: "Aisha Bakr", ar: "عائشة بكر", initials: "AB", role: "owner", email: "aisha@nooracademy.org", institution: "Nūr Academy", joined: "Jan 2026", lastSeen: "3h ago", status: "active", courses: 12, flags: 0 },
  { id: "pu6", name: "Tariq Azmi", ar: "طارق عزمي", initials: "TA", role: "student", email: "tariq.a@mail.com", institution: null, joined: "Nov 2026", lastSeen: "6d ago", status: "frozen", courses: 1, flags: 2, note: "Frozen — shared unlicensed scans of copyrighted tafsīr" },
  { id: "pu7", name: "Waleed Sarsi", ar: "وليد سرسي", initials: "WS", role: "student", email: "waleed.s@mail.com", institution: null, joined: "Jul 2026", lastSeen: "22d ago", status: "suspended", courses: 2, flags: 5, note: "Suspended 7 days — repeated live-room disruption after warnings" },
  { id: "pu8", name: "Imran Vohra", ar: "عمران وهره", initials: "IV", role: "teacher", email: "imran.v@mail.com", institution: "Nūr Academy", joined: "Feb 2026", lastSeen: "1d ago", status: "active", courses: 6, flags: 0 },
  { id: "pu9", name: "Salma Idrisi", ar: "سلمى إدريسي", initials: "SI", role: "staff", email: "salma@baytulum.org", institution: "Bayt al-ʿUlūm Institute", joined: "Apr 2026", lastSeen: "32m ago", status: "active", courses: 0, flags: 0 },
  { id: "pu10", name: "Ghaith Mallah", ar: "غيث ملاه", initials: "GM", role: "student", email: "ghaith.m@mail.com", institution: null, joined: "Dec 2025", lastSeen: "3mo ago", status: "banned", courses: 0, flags: 9, note: "Banned — credential fraud: sold access tokens" },
];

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
  health: number; // 0-100
};

export const PLATFORM_INSTITUTIONS: PlatformInstitution[] = [
  { id: "pi1", name: "Bayt al-ʿUlūm Institute", ar: "بيت العلوم", plan: "campus", teachers: 34, students: 2400, courses: 18, verified: true, verifiedWhen: "Mar 2026", storage: "412 GB", storageCap: "1 TB", health: 94 },
  { id: "pi2", name: "Nūr Academy", ar: "أكاديمية نور", plan: "charter", teachers: 61, students: 8900, courses: 44, verified: true, verifiedWhen: "Nov 2025", storage: "1.2 TB", storageCap: "2 TB", health: 91 },
  { id: "pi3", name: "Miḥrāb Learning Circle", ar: "محراب", plan: "open", teachers: 6, students: 410, courses: 7, verified: false, verifiedWhen: null, storage: "48 GB", storageCap: "100 GB", health: 88 },
  { id: "pi4", name: "Maqāṣid Institute", ar: "معهد مقاصد", plan: "campus", teachers: 22, students: 1500, courses: 15, verified: true, verifiedWhen: "Jun 2026", storage: "240 GB", storageCap: "1 TB", health: 96 },
];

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

export const MOD_QUEUE: ModReport[] = [
  { id: "mq1", kind: "live-chat", what: "Disruption in Arabic Morphology halaqah", who: "Lina T.", against: "Waleed Sarsi", reason: "Repeated off-topic links after two warnings", priority: "high", state: "open", when: "12m ago", excerpt: "\u201cjoin my channel for free courses\u201d — posted 4×" },
  { id: "mq2", kind: "post", what: "Copyrighted scans shared in Circle", who: "Sumayyah A.", against: "Tariq Azmi", reason: "Unlicensed reproduction of a published tafsīr", priority: "high", state: "open", when: "1h ago", excerpt: "18 pages photographed from a print edition" },
  { id: "mq3", kind: "profile", what: "Impersonation claim", who: "Kamal R.", against: "@ustadh_kamal_free", reason: "Pretends to be a verified teacher", priority: "critical", state: "open", when: "2h ago", excerpt: "Bio copies Kamal Rahman's; solicits payments" },
  { id: "mq4", kind: "group", what: "Group description violates policy", who: "Auto-flag", against: "Debates & Polemics", reason: "Description invites sectarian attacks", priority: "normal", state: "reviewing", when: "5h ago" },
  { id: "mq5", kind: "message", what: "Harassment report in DMs", who: "Sara O.", against: "(hidden)", reason: "Pressure to move off-platform", priority: "normal", state: "resolved", when: "1d ago", excerpt: "Resolved — warning issued, messages preserved" },
  { id: "mq6", kind: "reel", what: "Weak-ḥadīth circulated as sound", who: "Yusuf A.", against: "Reel #4821", reason: "Attribution error — the reporter asks for a correction", priority: "low", state: "open", when: "1d ago", excerpt: "Creator responsive; likely fix, not removal" },
];

export type SecuritySignal = {
  id: string;
  kind: string;
  detail: string;
  level: "info" | "watch" | "alert";
  when: string;
  state: "open" | "tracking" | "cleared";
};

export const SECURITY_SIGNALS: SecuritySignal[] = [
  { id: "ss1", kind: "Credential stuffing", detail: "6 failed logins on one account from two regions within 4 minutes", level: "watch", when: "40m ago", state: "tracking" },
  { id: "ss2", kind: "Token resale pattern", detail: "Access pattern suggests shared credentials — 3 simultaneous sessions, 3 countries", level: "alert", when: "2h ago", state: "open" },
  { id: "ss3", kind: "Scraping", detail: "One IP pulled 4,800 library pages in an hour — pattern inconsistent with reading", level: "watch", when: "1d ago", state: "tracking" },
  { id: "ss4", kind: "Payment anomaly", detail: "Card testing pattern blocked at the door — 22 attempts, 0 succeeded", level: "info", when: "2d ago", state: "cleared" },
];

export const PLATFORM_HEALTH = {
  uptime: "99.98%",
  fcp: "0.28s",
  errors24h: 7,
  errorRate: "0.003%",
  activeSessions: 3120,
  liveNow: 9,
  storageUsed: "18.4 TB",
  storageCap: "40 TB",
  queueDepth: 14,
  regions: [
    { name: "MENA", load: 62 },
    { name: "Europe", load: 41 },
    { name: "West Africa", load: 33 },
    { name: "South-East Asia", load: 57 },
    { name: "Americas", load: 28 },
  ],
};

export const PLATFORM_METRICS_7D = [
  { day: "Mon", students: 41000, minutes: 184000 },
  { day: "Tue", students: 42300, minutes: 191000 },
  { day: "Wed", students: 41800, minutes: 187500 },
  { day: "Thu", students: 43900, minutes: 205000 },
  { day: "Fri", students: 46500, minutes: 231000 },
  { day: "Sat", students: 48200, minutes: 244000 },
  { day: "Sun", students: 47100, minutes: 238000 },
];

export const FLAG_LABELS: Record<string, { label: string; note: string }> = {
  "social.reels": { label: "Shorts (reels)", note: "The 30-second knowledge format" },
  "noor.voice": { label: "Noor's voice", note: "Spoken answers beside written ones" },
  "community.reactions": { label: "Word reactions", note: "Loved · Amīn · Beneficial · Beautiful" },
  "live.polls": { label: "Live polls", note: "Polls inside live rooms" },
  "live.qa": { label: "Live Q&A", note: "Question queue for hosts" },
  "tools.weather": { label: "Weather tools", note: "Location-aware weather and daylight" },
  "growth.invite": { label: "Invite engine", note: "Share cards and referral tracking" },
};

export const AUDIT_SEED: { at: string; actor: string; actorRole: string; action: string; target: string; detail?: string }[] = [
  { at: "2026-12-22T09:41:00Z", actor: "Platform steward", actorRole: "admin", action: "feature flag", target: "live.qa → on", detail: "Enabled for all institutions" },
  { at: "2026-12-21T18:22:00Z", actor: "Sufyan Q.", actorRole: "moderator", action: "content removed", target: "Post #9912", detail: "Copyrighted scans; reporter notified" },
  { at: "2026-12-21T14:03:00Z", actor: "Platform steward", actorRole: "admin", action: "account suspended", target: "Waleed Sarsi", detail: "7 days — live-room disruption" },
  { at: "2026-12-20T11:47:00Z", actor: "Aisha Bakr", actorRole: "owner", action: "invitation sent", target: "3 teachers", detail: "Nūr Academy winter cohort" },
  { at: "2026-12-19T08:15:00Z", actor: "System", actorRole: "admin", action: "broadcast", target: "All users", detail: "Maintenance window announced" },
];

export const REFERRAL_STATS = {
  invitesSent: 23,
  joined: 9,
  pending: 14,
  students: 5,
  teachers: 2,
  institutions: 2,
  topInvitedBy: "YOU",
  shareMilestones: [
    { id: "sm1", title: "30 lessons completed", when: "Dec 2026", claim: "Thirty lessons of light, kept." },
    { id: "sm2", title: "12-night streak", when: "Ongoing", claim: "Twelve nights in a row — the chain holds." },
    { id: "sm3", title: "al-Fātiḥah mastered", when: "Nov 2026", claim: "The Opening, learned to the letter." },
  ],
};
