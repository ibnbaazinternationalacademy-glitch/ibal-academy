/* ============================================================
   IBAL ROLE SYSTEM — one platform, six experiences.

   The law of the platform: a role is not a permission flag
   bolted onto a shared screen. A role is a different way of
   arriving — its own navigation, its own morning room, its
   own tools, its own silence. Google Workspace and Discord
   taught this: the same product, but the building reshapes
   itself around the person who walks in.

   Everything that varies by role is declared here, once —
   capabilities, navigation, portals, notification categories.
   No screen asks "if role === X" when it can ask
   "can(role, …)" instead.
   ============================================================ */

export type Role = "student" | "teacher" | "owner" | "staff" | "moderator" | "admin";

export const ROLES: Role[] = ["student", "teacher", "owner", "staff", "moderator", "admin"];

/* roles a production account may legitimately hold at the door —
   QA/provisioning may write the others by hand, the UI may not */
export const ASSIGNABLE_ROLES: Role[] = ["student", "teacher", "owner", "staff"];

/* legacy roles that may still sit in a stored state — each maps forward */
export const ROLE_MIGRATION: Record<string, Role> = {
  creator: "teacher",
  institution: "owner",
  admin: "admin",
};

/* ---- capabilities — what a hand may do ------------------------ */

export type Capability =
  | "learn"            // courses, qurʾān, library — the learner's wing
  | "teach"            // create courses, host classes, grade
  | "grade"            // the grading desk
  | "host.live"        // broadcast a live session
  | "tools.use"        // the productivity wing
  | "growth.invite"    // bring others in
  | "institution.view" // see the institution house
  | "institution.manage" // settings, roles, branding, invitations
  | "institution.staff"  // applications, requests, support desk
  | "moderation.view"  // see the moderation queue
  | "moderation.act"   // act on reports — remove, warn, suspend
  | "content.remove"   // remove content everywhere
  | "platform.users"   // user management: freeze, suspend, ban, restore
  | "platform.flags"   // feature flags
  | "platform.broadcast" // system announcements to everyone
  | "platform.audit"   // read the audit log
  | "platform.analytics" // platform-wide metrics
  | "platform.health"; // system health, errors, storage

const CAPS: Record<Role, Capability[]> = {
  student: ["learn", "tools.use", "growth.invite", "institution.view"],
  teacher: ["learn", "teach", "grade", "host.live", "tools.use", "growth.invite", "institution.view"],
  owner: ["learn", "teach", "host.live", "tools.use", "growth.invite", "institution.view", "institution.manage", "institution.staff"],
  staff: ["learn", "tools.use", "growth.invite", "institution.view", "institution.staff"],
  moderator: ["learn", "tools.use", "moderation.view", "moderation.act", "content.remove", "platform.audit"],
  /* Super Admin carries every capability — the control room omits nothing,
     including content removal and institution management. */
  admin: [
    "learn", "teach", "grade", "host.live", "tools.use", "growth.invite",
    "institution.view", "institution.manage", "institution.staff",
    "moderation.view", "moderation.act", "content.remove",
    "platform.users", "platform.flags", "platform.broadcast", "platform.audit",
    "platform.analytics", "platform.health",
  ],
};

/* ---- the one law of the platform: nobody chooses power --------
   Onboarding creates intent, never authority. A new account is
   a student — always. Teaching and institution work arrive only
   through an application the platform reviews; moderator and
   Super Admin are provisioned by the service, never by the UI.
   (The server-side mirror of this law lives in
   supabase/migrations/0001_init.sql — the profiles guard trigger.) */

export type Intent = "student" | "teacher" | "institution" | "other";

export type ApplicationKind = "teacher" | "institution" | "staff";

export const INTENTS: {
  id: Intent;
  label: string;
  note: string;
  applies: boolean; // creates a pending application for review
  applicationKind: "teacher" | "institution" | null;
}[] = [
  { id: "student", label: "Student", note: "Courses, halaqahs, a companion", applies: false, applicationKind: null },
  { id: "teacher", label: "Teacher", note: "Apply to teach — reviewed by the platform", applies: true, applicationKind: "teacher" },
  { id: "institution", label: "Institution", note: "Bring your academy — verified first", applies: true, applicationKind: "institution" },
  { id: "other", label: "Other", note: "Begin as a learner; shape your path later", applies: false, applicationKind: null },
];

/* roles that may never appear in onboarding or any public picker */
export const PROTECTED_ROLES: Role[] = ["moderator", "admin"];

/* who may review applications — capability, not kindness */
export const APPLICATION_REVIEW_CAP: Capability = "platform.users";

export function can(role: Role | undefined, cap: Capability): boolean {
  if (!role) return false;
  return CAPS[role].includes(cap);
}

/* ---- the identity card — how a role introduces itself --------- */

export type RoleDef = {
  id: Role;
  label: string;
  scope: "learning" | "teaching" | "institution" | "platform";
  tagline: string;      // the door's greeting — one line, in the product's voice
  purpose: string;      // what this experience is for — shown on entry and settings
  landing: string;      // the route a sign-in lands on
};

export const ROLE_DEFS: Record<Role, RoleDef> = {
  student: {
    id: "student", label: "Student", scope: "learning",
    tagline: "Learn, gather light, keep the streak.",
    purpose: "Courses, Qurʾān, live halaqahs and your circles — nothing between you and the lesson.",
    landing: "home",
  },
  teacher: {
    id: "teacher", label: "Teacher", scope: "teaching",
    tagline: "Your studio, your students, your week.",
    purpose: "The teaching desk — classes to hold, work to grade, questions to answer, students to carry.",
    landing: "home",
  },
  owner: {
    id: "owner", label: "Institution Owner", scope: "institution",
    tagline: "How is my institution performing?",
    purpose: "The institution's own room — people, growth, requests and the health of the house.",
    landing: "home",
  },
  staff: {
    id: "staff", label: "Institution Staff", scope: "institution",
    tagline: "The desk where applications become students.",
    purpose: "The working desk of the institution — applications, requests, schedules and support.",
    landing: "home",
  },
  moderator: {
    id: "moderator", label: "Moderator", scope: "platform",
    tagline: "Keep the gathering safe and sincere.",
    purpose: "The moderation queue — reports, flagged content, and the quiet work of keeping trust.",
    landing: "home",
  },
  admin: {
    id: "admin", label: "Super Admin", scope: "platform",
    tagline: "The platform's control room.",
    purpose: "Operations center — users, institutions, moderation, flags, broadcasts, health and the audit trail.",
    landing: "home",
  },
};

/* ---- navigation — the rail reshapes itself per role ----------- */

export type RailItem = { route: string; icon: string; label: string };
export type RailGroup = { label: string; items: RailItem[] };

/* icon names resolve in the Shell's icon registry — data, not JSX,
   so this file stays the one place the whole navigation is written */

export const RAIL: Record<Role, RailGroup[]> = {
  student: [
    { label: "Learn", items: [
      { route: "learn", icon: "BookOpen", label: "Learn" },
      { route: "quran", icon: "ScrollText", label: "Qurʾān" },
      { route: "library", icon: "Bookmark", label: "Library" },
    ]},
    { label: "Gather", items: [
      { route: "live", icon: "Radio", label: "Live" },
      { route: "classroom", icon: "GraduationCap", label: "Classroom" },
      { route: "groups", icon: "UsersRound", label: "Groups" },
      { route: "seminar", icon: "Sparkles", label: "Seminar" },
    ]},
    { label: "Community", items: [
      { route: "social", icon: "Users", label: "Circle" },
      { route: "messages", icon: "MessagesSquare", label: "Messages" },
    ]},
    { label: "Intelligence", items: [
      { route: "noor", icon: "Orbit", label: "Noor AI" },
    ]},
    { label: "Utilities", items: [
      { route: "tools", icon: "Clock", label: "Tools" },
    ]},
  ],
  teacher: [
    { label: "Studio", items: [
      { route: "classroom", icon: "GraduationCap", label: "Classroom" },
      { route: "learn", icon: "BookOpen", label: "Courses" },
      { route: "library", icon: "Bookmark", label: "Library" },
    ]},
    { label: "Gather", items: [
      { route: "live", icon: "Radio", label: "Live" },
      { route: "groups", icon: "UsersRound", label: "Groups" },
      { route: "seminar", icon: "Sparkles", label: "Seminar" },
    ]},
    { label: "Community", items: [
      { route: "social", icon: "Users", label: "Circle" },
      { route: "messages", icon: "MessagesSquare", label: "Messages" },
    ]},
    { label: "Intelligence", items: [
      { route: "noor", icon: "Orbit", label: "Noor AI" },
    ]},
    { label: "Utilities", items: [
      { route: "tools", icon: "Clock", label: "Tools" },
    ]},
  ],
  owner: [
    { label: "Institution", items: [
      { route: "institution", icon: "Landmark", label: "Institution" },
      { route: "classroom", icon: "GraduationCap", label: "Classes" },
      { route: "learn", icon: "BookOpen", label: "Courses" },
    ]},
    { label: "Gather", items: [
      { route: "live", icon: "Radio", label: "Live" },
      { route: "groups", icon: "UsersRound", label: "Groups" },
    ]},
    { label: "Community", items: [
      { route: "social", icon: "Users", label: "Circle" },
      { route: "messages", icon: "MessagesSquare", label: "Messages" },
    ]},
    { label: "Intelligence", items: [
      { route: "noor", icon: "Orbit", label: "Noor AI" },
    ]},
    { label: "Utilities", items: [
      { route: "tools", icon: "Clock", label: "Tools" },
    ]},
  ],
  staff: [
    { label: "Institution", items: [
      { route: "institution", icon: "Landmark", label: "Institution" },
      { route: "classroom", icon: "GraduationCap", label: "Classes" },
    ]},
    { label: "Gather", items: [
      { route: "live", icon: "Radio", label: "Live" },
    ]},
    { label: "Community", items: [
      { route: "social", icon: "Users", label: "Circle" },
      { route: "messages", icon: "MessagesSquare", label: "Messages" },
    ]},
    { label: "Intelligence", items: [
      { route: "noor", icon: "Orbit", label: "Noor AI" },
    ]},
    { label: "Utilities", items: [
      { route: "tools", icon: "Clock", label: "Tools" },
    ]},
  ],
  moderator: [
    { label: "Operations", items: [
      { route: "ops", icon: "ShieldCheck", label: "Moderation" },
    ]},
    { label: "Gather", items: [
      { route: "live", icon: "Radio", label: "Live" },
    ]},
    { label: "Community", items: [
      { route: "social", icon: "Users", label: "Circle" },
      { route: "messages", icon: "MessagesSquare", label: "Messages" },
    ]},
    { label: "Intelligence", items: [
      { route: "noor", icon: "Orbit", label: "Noor AI" },
    ]},
    { label: "Utilities", items: [
      { route: "tools", icon: "Clock", label: "Tools" },
    ]},
  ],
  admin: [
    { label: "Platform", items: [
      { route: "ops", icon: "ShieldCheck", label: "Operations" },
    ]},
    { label: "Community", items: [
      { route: "social", icon: "Users", label: "Circle" },
      { route: "messages", icon: "MessagesSquare", label: "Messages" },
    ]},
    { label: "Intelligence", items: [
      { route: "noor", icon: "Orbit", label: "Noor AI" },
    ]},
    { label: "Utilities", items: [
      { route: "tools", icon: "Clock", label: "Tools" },
    ]},
  ],
};

/* ---- home portals — the rooms each role is offered on Home ---- */

export type Portal = { id: string; icon: string; label: string; note: string };

export const PORTALS: Record<Role, Portal[]> = {
  student: [
        { id: "noor", icon: "Orbit", label: "Noor AI", note: "Ask, plan, understand" },
{ id: "library", icon: "Bookmark", label: "Library", note: "Books & research" },
    { id: "live", icon: "Radio", label: "Live", note: "Halaqahs tonight" },
    { id: "groups", icon: "UsersRound", label: "Groups", note: "Your circles" },
    { id: "classroom", icon: "GraduationCap", label: "Classroom", note: "Tasks & grades" },
    { id: "tools", icon: "Clock", label: "Tools", note: "Focus & prayer" },
    { id: "social/reels", icon: "Play", label: "Shorts", note: "Knowledge in 30s" },
  ],
  teacher: [
        { id: "noor", icon: "Orbit", label: "Noor AI", note: "Pulse, plans, drafts" },
{ id: "classroom", icon: "GraduationCap", label: "Classroom", note: "Courses & grading" },
    { id: "live", icon: "Radio", label: "Live", note: "Host a session" },
    { id: "groups", icon: "UsersRound", label: "Groups", note: "Your circles" },
    { id: "library", icon: "Bookmark", label: "Library", note: "Source texts" },
    { id: "tools", icon: "Clock", label: "Tools", note: "Focus & prayer" },
    { id: "messages", icon: "MessagesSquare", label: "Messages", note: "Student questions" },
  ],
  owner: [
        { id: "noor", icon: "Orbit", label: "Noor AI", note: "Growth reads, reports" },
{ id: "institution", icon: "Landmark", label: "Institution", note: "Bayt al-ʿUlūm" },
    { id: "classroom", icon: "GraduationCap", label: "Classes", note: "18 courses" },
    { id: "live", icon: "Radio", label: "Live", note: "Institution events" },
    { id: "groups", icon: "UsersRound", label: "Groups", note: "Student circles" },
    { id: "tools", icon: "Clock", label: "Tools", note: "Focus & prayer" },
    { id: "messages", icon: "MessagesSquare", label: "Messages", note: "Teachers & staff" },
  ],
  staff: [
        { id: "noor", icon: "Orbit", label: "Noor AI", note: "The desk, summarized" },
{ id: "institution", icon: "Landmark", label: "Institution", note: "Applications desk" },
    { id: "classroom", icon: "GraduationCap", label: "Classes", note: "Schedules" },
    { id: "live", icon: "Radio", label: "Live", note: "Support sessions" },
    { id: "tools", icon: "Clock", label: "Tools", note: "Focus & prayer" },
    { id: "messages", icon: "MessagesSquare", label: "Messages", note: "Staff room" },
    { id: "social", icon: "Users", label: "Circle", note: "Community voice" },
  ],
  moderator: [
        { id: "noor", icon: "Orbit", label: "Noor AI", note: "Queue reads, drafts" },
{ id: "ops", icon: "ShieldCheck", label: "Moderation", note: "Queue & reports" },
    { id: "live", icon: "Radio", label: "Live", note: "Monitor sessions" },
    { id: "social", icon: "Users", label: "Circle", note: "Reported posts" },
    { id: "messages", icon: "MessagesSquare", label: "Messages", note: "Mod channel" },
    { id: "tools", icon: "Clock", label: "Tools", note: "Focus & prayer" },
  ],
  admin: [
        { id: "noor", icon: "Orbit", label: "Noor AI", note: "Platform summaries" },
{ id: "ops", icon: "ShieldCheck", label: "Operations", note: "Platform control" },
    { id: "institution", icon: "Landmark", label: "Institutions", note: "Directory" },
    { id: "live", icon: "Radio", label: "Live", note: "Monitor sessions" },
    { id: "social", icon: "Users", label: "Circle", note: "Flagged content" },
    { id: "messages", icon: "MessagesSquare", label: "Messages", note: "Mod channel" },
    { id: "tools", icon: "Clock", label: "Tools", note: "Focus & prayer" },
  ],
};

/* ---- notification categories — what each role is told about --- */

export type NotifCategory = "learning" | "live" | "community" | "teaching" | "institution" | "moderation" | "system";

export const NOTIF_CATEGORIES: Record<Role, NotifCategory[]> = {
  student: ["learning", "live", "community"],
  teacher: ["teaching", "live", "community", "learning"],
  owner: ["institution", "teaching", "community"],
  staff: ["institution", "live", "community"],
  moderator: ["moderation", "community", "system"],
  admin: ["moderation", "system", "institution", "community"],
};

export const CATEGORY_META: Record<NotifCategory, { label: string; note: string }> = {
  learning: { label: "Learning", note: "Courses, reviews, streaks" },
  live: { label: "Live", note: "Sessions starting & replays" },
  community: { label: "Community", note: "Replies, mentions, circles" },
  teaching: { label: "Teaching", note: "Submissions, questions, analytics" },
  institution: { label: "Institution", note: "Applications, staff, reports" },
  moderation: { label: "Moderation", note: "Reports, flags, decisions" },
  system: { label: "System", note: "Platform updates & broadcasts" },
};
