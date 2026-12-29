"use client";

import type { Post, Msg, Course, Lesson, LibItem, Group } from "@/lib/data-core";
import type { PostComment } from "@/lib/store";
import { supabase, isCloudConfigured } from "@/lib/supabase";
import { normalizeCountry } from "@/lib/countries";

/* ============================================================
   THE CLOUD LEDGER — the real backend behind the lamp.

   Every function here speaks to the Supabase project's own
   tables through the published REST contract, under the RLS
   the database itself enforces. Nothing is faked: a write that
   fails returns a failure, a pull that fails returns an empty
   result AND an error flag, so the UI may speak honestly.

   Identity law: rows are owned by the authenticated hand
   (author_id / sender_id / follower_id = auth.uid()), enforced
   server-side. The client never mints entity ids — the server
   returns the row it wrote, and that row's id is the truth.
   ============================================================ */

const UUID_RE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
export const isServerId = (s: string): boolean => UUID_RE.test(s);

export type Person = {
  id: string;
  name: string;
  handle: string;
  initials: string;
};

export type FeedResult = {
  posts: MappedPost[];
  comments: PostComment[];
  reactions: Record<string, string>;
  follows: Record<string, boolean>;
  people: Record<string, Person>;
  ok: boolean;
  error?: string;
};

export type InboxResult = {
  conversations: {
    id: string;
    title: string;
    who: string | null;
    lastBody: string | null;
    lastAt: string | null;
  }[];
  people: Record<string, Person>;
  ok: boolean;
  error?: string;
};

type Db = NonNullable<Awaited<ReturnType<typeof supabase>>>;

/* ---- the day stamp a post shows — derived from its own record ---- */
function dayOf(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = Date.now() - new Date(iso).getTime();
  if (d < 90_000) return "Just now";
  if (d < 3_600_000) return `${Math.floor(d / 60_000)} min ago`;
  if (d < 86_400_000) return `${Math.floor(d / 3_600_000)} h ago`;
  if (d < 7 * 86_400_000) return `${Math.floor(d / 86_400_000)} d ago`;
  return new Date(iso).toLocaleDateString([], { month: "short", day: "numeric" });
}

function initialsOf(name: string | null | undefined): string {
  const n = (name ?? "").trim();
  if (!n) return "—";
  const parts = n.split(/\s+/).slice(0, 2);
  return parts.map((w) => w[0]).join("").toUpperCase() || "—";
}

function personOf(row: { id: string; name: string | null; handle: string }): Person {
  return {
    id: row.id,
    name: row.name?.trim() || row.handle,
    handle: row.handle,
    initials: initialsOf(row.name),
  };
}

/* ============================================================
   IDENTITY — the profile row is the server's own truth.
   ============================================================ */

/** Sync the hand's profile facts server-side (name, interests,
    level, goal). The database's own trigger keeps role/status
   /verified beyond the client's reach. */
export async function syncProfile(patch: {
  name?: string;
  initials?: string;
  interests?: string[];
  arabicLevel?: string;
  goalMinutes?: number;
  intention?: string;
  country?: string | null;
}): Promise<boolean> {
  if (!isCloudConfigured()) return false;
  const db = await supabase();
  if (!db) return false;
  const { data: sess } = await db.auth.getSession();
  const uid = sess.session?.user?.id;
  if (!uid) return false;
  const row: Record<string, unknown> = {};
  if (patch.name?.trim()) {
    row.name = patch.name.trim();
    row.initials = initialsOf(patch.name);
  }
  if (patch.interests) row.interests = patch.interests;
  if (patch.arabicLevel) row.arabic_level = patch.arabicLevel;
  if (typeof patch.goalMinutes === "number") row.goal_minutes = Math.max(0, Math.min(600, Math.round(patch.goalMinutes)));
  if (patch.intention) row.intention = patch.intention;
  /* where the hand gathers from — only the two letters they said,
     normalized before the write; the column's own CHECK is the wall */
  if (patch.country !== undefined) row.country = patch.country ? normalizeCountry(patch.country) : null;
  if (!Object.keys(row).length) return true;
  const { error } = await db.from("profiles").update(row).eq("id", uid);
  if (error) return false;
  /* the auth metadata carries the name for the next session's hello */
  if (patch.name?.trim()) {
    await db.auth.updateUser({ data: { name: patch.name.trim(), full_name: patch.name.trim() } });
  }
  return true;
}


/** the server's own record of the signed-in hand — the identity the
    platform keeps, not the device's version of it */
export async function pullOwnProfile(): Promise<{ person: Person; name: string | null; initials: string | null; role: string; country: string | null } | null> {
  if (!isCloudConfigured()) return null;
  const db = await supabase();
  if (!db) return null;
  const { data: sess } = await db.auth.getSession();
  const uid = sess.session?.user?.id;
  if (!uid) return null;
  const { data, error } = await db
    .from("profiles")
    .select("id, handle, name, initials, role, country")
    .eq("id", uid)
    .maybeSingle();
  if (error || !data) return null;
  return {
    person: personOf(data as { id: string; name: string | null; handle: string }),
    name: (data as { name: string | null }).name,
    initials: (data as { initials: string | null }).initials,
    role: (data as { role: string }).role,
    country: (data as { country: string | null }).country ?? null,
  };
}

/* ============================================================
   PEOPLE — real humans behind real handles.
   ============================================================ */

export async function searchPeople(q: string, limit = 8): Promise<Person[]> {
  if (!isCloudConfigured() || !q.trim()) return [];
  const db = await supabase();
  if (!db) return [];
  const term = q.trim().replace(/[%,()]/g, "");
  if (!term) return [];
  const { data, error } = await db
    .from("profiles")
    .select("id, handle, name")
    .or(`name.ilike.%${term}%,handle.ilike.%${term}%`)
    .limit(limit);
  if (error || !data) return [];
  return data.map(personOf);
}

export async function fetchPeople(ids: string[]): Promise<Record<string, Person>> {
  const uniq = [...new Set(ids.filter(Boolean))];
  if (!isCloudConfigured() || !uniq.length) return {};
  const db = await supabase();
  if (!db) return {};
  const { data, error } = await db.from("profiles").select("id, handle, name").in("id", uniq);
  if (error || !data) return {};
  const out: Record<string, Person> = {};
  for (const row of data) out[row.id] = personOf(row);
  return out;
}

/* ============================================================
   THE CIRCLE — posts, comments, reactions, follows.
   ============================================================ */

type PostRow = {
  id: string;
  author_id: string;
  body: string;
  tag: string | null;
  media: unknown;
  created_at: string;
};

type MediaItem = {
  kind: "photo" | "art" | "verse" | "audio";
  seed?: string;
  label?: string;
  ar?: string;
  src?: string;
  credit?: string;
  vaultKey?: string;
  deviceLocal?: boolean;
};

function mediaOut(local: Post["media"]): unknown {
  /* what travels between devices: self-contained cards ride along;
     photographs stay on the author's device, honestly labeled */
  if (!local) return [];
  if (local.kind === "verse") return [{ kind: "verse", ar: local.ar, label: local.label }];
  if (local.kind === "photo") return [{ kind: "photo", label: local.label, deviceLocal: true }];
  return [];
}

function mediaIn(json: unknown, vaultKey?: string): Post["media"] | undefined {
  if (!Array.isArray(json) || !json.length) return undefined;
  const m = json[0] as MediaItem;
  if (m.kind === "verse") return { kind: "verse", seed: m.seed ?? "verse", label: m.label ?? "", ar: m.ar ?? "" };
  if (m.kind === "photo") {
    /* a photograph written by another device has no bytes here —
       the card says so instead of pretending */
    return { kind: "photo", seed: m.seed ?? "photo", label: m.label, vaultKey, deviceLocal: m.deviceLocal && !vaultKey };
  }
  return undefined;
}

export type MappedPost = Post & { authorId: string; mine: boolean };

function mapPost(row: PostRow, people: Record<string, Person>, myId: string | null): MappedPost {
  const mine = myId === row.author_id;
  const person = people[row.author_id];
  return {
    id: row.id,
    author: mine ? "me" : person?.name ?? "A voice of the Circle",
    authorId: row.author_id,
    mine,
    day: dayOf(row.created_at),
    body: row.body,
    tag: row.tag ?? undefined,
    media: mediaIn(row.media),
  } as MappedPost;
}

export async function pullFeed(myId: string | null): Promise<FeedResult> {
  const empty: FeedResult = { posts: [], comments: [], reactions: {}, follows: {}, people: {}, ok: false };
  if (!isCloudConfigured()) return empty;
  const db = await supabase();
  if (!db) return empty;
  try {
    const { data: rows, error } = await db
      .from("posts")
      .select("id, author_id, body, tag, media, created_at")
      .order("created_at", { ascending: false })
      .limit(80);
    if (error) return { ...empty, error: error.message };
    const { data: cmts, error: cerr } = await db
      .from("comments")
      .select("id, post_id, author_id, body, created_at")
      .order("created_at", { ascending: true })
      .limit(300);
    if (cerr) return { ...empty, error: cerr.message };
    const { data: myRx } = await db.from("post_reactions").select("post_id, reaction").eq("user_id", myId ?? "");
    const { data: myFollows } = await db.from("follows").select("followee_id").eq("follower_id", myId ?? "");
    const people = await fetchPeople([
      ...(rows ?? []).map((r) => r.author_id),
      ...(cmts ?? []).map((c) => c.author_id),
    ]);
    const posts = (rows ?? []).map((r) => mapPost(r as PostRow, people, myId));
    const comments: PostComment[] = (cmts ?? []).map((c) => {
      const p = people[c.author_id];
      return {
        id: c.id,
        postId: c.post_id,
        body: c.body,
        at: new Date(c.created_at).getTime(),
        authorId: c.author_id,
        authorName: p?.name ?? "A voice",
        authorInitials: p?.initials ?? "—",
        mine: c.author_id === myId,
      };
    });
    const reactions: Record<string, string> = {};
    for (const r of myRx ?? []) reactions[r.post_id] = r.reaction;
    const follows: Record<string, boolean> = {};
    for (const f of myFollows ?? []) follows[f.followee_id] = true;
    return { posts, comments, reactions, follows, people, ok: true };
  } catch (e) {
    return { ...empty, error: String(e) };
  }
}

export async function pushPost(
  body: string,
  tag: string | undefined,
  media: Post["media"],
): Promise<{ ok: true; post: MappedPost } | { ok: false; error: string }> {
  const db = await supabase();
  if (!db) return { ok: false, error: "cloud-not-configured" };
  const { data: sess } = await db.auth.getSession();
  const myId = sess.session?.user?.id ?? null;
  if (!myId) return { ok: false, error: "not-signed-in" };
  /* the author's own id rides the row — the database's RLS law
     (posts_insert_own) checks it against the real session */
  const { data, error } = await db
    .from("posts")
    .insert({ author_id: myId, body, tag: tag ?? null, media: mediaOut(media) })
    .select("id, author_id, body, tag, media, created_at")
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, post: mapPost(data as PostRow, {}, myId) };
}

export async function deletePost(id: string): Promise<boolean> {
  const db = await supabase();
  if (!db) return false;
  const { error } = await db.from("posts").delete().eq("id", id);
  return !error;
}

export async function pushComment(
  postId: string,
  body: string,
): Promise<{ ok: true; comment: PostComment } | { ok: false; error: string }> {
  const db = await supabase();
  if (!db) return { ok: false, error: "cloud-not-configured" };
  const { data: sess } = await db.auth.getSession();
  const myId = sess.session?.user?.id ?? null;
  if (!myId) return { ok: false, error: "not-signed-in" };
  const { data, error } = await db
    .from("comments")
    .insert({ post_id: postId, author_id: myId, body })
    .select("id, post_id, author_id, body, created_at")
    .single();
  if (error) return { ok: false, error: error.message };
  const c = data as { id: string; post_id: string; author_id: string; body: string; created_at: string };
  const me = myId ? await fetchPeople([myId]) : {};
  return {
    ok: true,
    comment: {
      id: c.id,
      postId: c.post_id,
      body: c.body,
      at: new Date(c.created_at).getTime(),
      authorId: c.author_id,
      authorName: me[c.author_id]?.name ?? "You",
      authorInitials: me[c.author_id]?.initials ?? "—",
      mine: true,
    },
  };
}

export async function setServerReaction(postId: string, reaction: string | null): Promise<boolean> {
  const db = await supabase();
  if (!db) return false;
  if (reaction === null) {
    const { error } = await db.from("post_reactions").delete().eq("post_id", postId);
    return !error;
  }
  const { error } = await db.from("post_reactions").upsert({ post_id: postId, reaction }, { onConflict: "post_id,user_id" });
  return !error;
}

export async function setServerLike(postId: string, on: boolean): Promise<boolean> {
  const db = await supabase();
  if (!db) return false;
  if (!on) {
    const { error } = await db.from("post_likes").delete().eq("post_id", postId);
    return !error;
  }
  const { error } = await db.from("post_likes").insert({ post_id: postId });
  return !error;
}

export async function setServerFollow(followeeId: string, on: boolean): Promise<boolean> {
  const db = await supabase();
  if (!db) return false;
  if (!on) {
    const { error } = await db.from("follows").delete().eq("followee_id", followeeId);
    return !error;
  }
  const { error } = await db.from("follows").insert({ followee_id: followeeId });
  return !error;
}

/* ============================================================
   THE MESSAGES — conversations between real hands.
   ============================================================ */

export async function pullInbox(myId: string | null): Promise<InboxResult> {
  const empty: InboxResult = { conversations: [], people: {}, ok: false };
  if (!isCloudConfigured() || !myId) return empty;
  const db = await supabase();
  if (!db) return empty;
  try {
    const { data: mine, error } = await db
      .from("conversation_members")
      .select("conversation_id, last_read_at")
      .eq("user_id", myId);
    if (error) return { ...empty, error: error.message };
    const convIds = (mine ?? []).map((m) => m.conversation_id);
    if (!convIds.length) return { conversations: [], people: {}, ok: true };
    const { data: convs, error: cerr } = await db
      .from("conversations")
      .select("id, kind, title, last_message_at, created_at")
      .in("id", convIds)
      .order("last_message_at", { ascending: false, nullsFirst: false });
    if (cerr) return { ...empty, error: cerr.message };
    const { data: others } = await db
      .from("conversation_members")
      .select("conversation_id, user_id")
      .in("conversation_id", convIds)
      .neq("user_id", myId);
    const peerIds = (others ?? []).map((o) => o.user_id);
    const people = await fetchPeople(peerIds);
    const lastIds = convIds;
    const { data: lasts } = await db
      .from("messages")
      .select("conversation_id, body, kind, created_at")
      .in("conversation_id", lastIds)
      .order("created_at", { ascending: false })
      .limit(lastIds.length * 3);
    const lastByConv: Record<string, { body: string | null; at: string }> = {};
    for (const m of lasts ?? []) {
      if (!lastByConv[m.conversation_id]) lastByConv[m.conversation_id] = { body: m.body, at: m.created_at };
    }
    const conversations = (convs ?? []).map((c) => {
      const peer = (others ?? []).find((o) => o.conversation_id === c.id);
      const p = peer ? people[peer.user_id] : undefined;
      const last = lastByConv[c.id];
      return {
        id: c.id,
        title: p?.name ?? c.title ?? "A conversation",
        who: peer?.user_id ?? null,
        lastBody: last?.body ?? null,
        lastAt: last?.at ?? c.last_message_at ?? c.created_at,
      };
    });
    return { conversations, people, ok: true };
  } catch (e) {
    return { ...empty, error: String(e) };
  }
}

export async function ensureDM(peerId: string): Promise<{ ok: true; convId: string } | { ok: false; error: string }> {
  const db = await supabase();
  if (!db) return { ok: false, error: "cloud-not-configured" };
  const { data: sess } = await db.auth.getSession();
  const myId = sess.session?.user?.id;
  if (!myId) return { ok: false, error: "not-signed-in" };
  if (peerId === myId) return { ok: false, error: "your own hand already knows your words" };
  /* an existing dm between the two wins over a new room */
  const { data: myConvs } = await db
    .from("conversation_members")
    .select("conversation_id")
    .eq("user_id", myId);
  const convIds = (myConvs ?? []).map((c) => c.conversation_id);
  if (convIds.length) {
    const { data: theirs } = await db
      .from("conversation_members")
      .select("conversation_id, user_id")
      .in("conversation_id", convIds)
      .eq("user_id", peerId);
    const { data: kinds } = await db
      .from("conversations")
      .select("id, kind")
      .in("id", convIds);
    const kindById = new Map((kinds ?? []).map((k) => [k.id, k.kind]));
    const hit = (theirs ?? []).find((t) => kindById.get(t.conversation_id) === "dm");
    if (hit) return { ok: true, convId: hit.conversation_id };
  }
  const { data: conv, error: cerr } = await db
    .from("conversations")
    .insert({ kind: "dm", created_by: myId })
    .select("id")
    .single();
  if (cerr || !conv) return { ok: false, error: cerr?.message ?? "conversation-failed" };
  const members = [
    { conversation_id: conv.id, user_id: myId, role: "member" },
    { conversation_id: conv.id, user_id: peerId, role: "member" },
  ];
  const { error: merr } = await db.from("conversation_members").insert(members);
  if (merr) return { ok: false, error: merr.message };
  return { ok: true, convId: conv.id };
}

export async function pullMessages(convId: string, limit = 60): Promise<{ msgs: Msg[]; people: Record<string, Person>; ok: boolean; error?: string }> {
  const db = await supabase();
  if (!db) return { msgs: [], people: {}, ok: false, error: "cloud-not-configured" };
  const { data, error } = await db
    .from("messages")
    .select("id, conversation_id, sender_id, kind, body, created_at")
    .eq("conversation_id", convId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) return { msgs: [], people: {}, ok: false, error: error.message };
  const rows = (data ?? []).slice().reverse();
  const senderIds = [...new Set(rows.map((r) => r.sender_id).filter(Boolean))] as string[];
  const people = await fetchPeople(senderIds);
  const msgs: Msg[] = rows.map((r) => ({
    id: r.id,
    who: r.sender_id === null ? "noor" : (r.sender_id as string),
    kind: "text",
    text: r.body ?? "",
    at: clockOf(r.created_at),
    receipt: "sent",
  }));
  return { msgs, people, ok: true };
}

function clockOf(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours() % 12 || 12).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export async function pushMessage(
  convId: string,
  body: string,
): Promise<{ ok: true; msg: Msg } | { ok: false; error: string }> {
  const db = await supabase();
  if (!db) return { ok: false, error: "cloud-not-configured" };
  const { data: sess } = await db.auth.getSession();
  const myId = sess.session?.user?.id;
  if (!myId) return { ok: false, error: "not-signed-in" };
  const { data, error } = await db
    .from("messages")
    .insert({ conversation_id: convId, sender_id: myId, kind: "text", body })
    .select("id, sender_id, body, created_at")
    .single();
  if (error) return { ok: false, error: error.message };
  const r = data as { id: string; sender_id: string; body: string; created_at: string };
  return {
    ok: true,
    msg: { id: r.id, who: "me", kind: "text", text: r.body, at: clockOf(r.created_at), receipt: "delivered" },
  };
}

export async function markConversationRead(convId: string): Promise<boolean> {
  const db = await supabase();
  if (!db) return false;
  const { data: sess } = await db.auth.getSession();
  const myId = sess.session?.user?.id;
  if (!myId) return false;
  const { error } = await db
    .from("conversation_members")
    .update({ last_read_at: new Date().toISOString() })
    .eq("conversation_id", convId)
    .eq("user_id", myId);
  return !error;
}

/* ---- live delivery between devices --------------------------------
   postgres_changes requires a server-side publication this project
   has not enabled, so live delivery rides Realtime Broadcast — the
   server relays instantly between devices; the REST rows above are
   the durable truth any device catches up from when it returns. */

type ThreadChannel = {
  /** relay a written word to every open device in the room —
      ephemeral, instant; the REST row is the durable truth */
  publish: (msg: Msg) => Promise<boolean>;
  unsubscribe: () => void;
};

export async function subscribeThread(
  convId: string,
  myId: string,
  onIncoming: (msg: Msg) => void,
): Promise<ThreadChannel | null> {
  const db = await supabase();
  if (!db) return null;
  const ch = db.channel(`ibal-dm:${convId}`);
  let joined = false;
  await new Promise<void>((resolve) => {
    const t = setTimeout(resolve, 2500);
    ch
      .on("broadcast", { event: "msg" }, (payload) => {
        const m = payload?.payload as Msg | undefined;
        if (m && m.who !== "me") onIncoming(m);
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          joined = true;
          clearTimeout(t);
          resolve();
        }
      });
  });
  return {
    publish: async (msg: Msg) => {
      if (!joined) return false;
      try {
        await ch.send({ type: "broadcast", event: "msg", payload: msg });
        return true;
      } catch {
        return false;
      }
    },
    unsubscribe: () => {
      db.removeChannel(ch);
    },
  };
}

/* ============================================================
   APPLICATIONS — intent carried to the platform's review.
   ============================================================ */

export async function pushApplication(
  kind: "teacher" | "institution" | "staff",
  institutionName: string | null,
  note?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const db = await supabase();
  if (!db) return { ok: false, error: "cloud-not-configured" };
  const { data: sess } = await db.auth.getSession();
  const myId = sess.session?.user?.id;
  if (!myId) return { ok: false, error: "not-signed-in" };
  const { error } = await db.from("applications").insert({
    applicant_id: myId,
    kind,
    institution_name: kind === "institution" ? institutionName : null,
    note: note ?? null,
    status: "pending",
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}


/* ============================================================
   THE ACADEMY — courses, lessons, enrollments, completions,
   certificates. The learn pillar's real backend: a course is a
   real row a real teacher wrote; a completion is a real fact
   the student's own hand recorded; a certificate is a real
   document with a real serial. Empty results are honest.
   ============================================================ */

export type MappedCourse = Course & { teacherId: string; mine: boolean };
export type MappedLesson = Lesson & { mediaPath: string | null };
export type StudyState = {
  enrolled: Record<string, { pct: number; currentN: number }>;
  completions: Record<string, boolean>;
  ok: boolean;
  error?: string;
};

type CourseRow = {
  id: string; slug: string; title: string; title_ar: string | null; teacher_id: string;
  category: string | null; lessons_count: number; lesson_minutes: number;
  level: string | null; lang: string; about: string | null; created_at: string;
};

function mapCourse(row: CourseRow, people: Record<string, Person>, myId: string | null): MappedCourse {
  return {
    id: row.id,
    title: row.title,
    ar: row.title_ar ?? "",
    teacher: people[row.teacher_id]?.name ?? "A teacher of the house",
    teacherId: row.teacher_id,
    mine: !!myId && row.teacher_id === myId,
    category: row.category ?? "Tafsīr",
    lessonsCount: row.lessons_count,
    lessonMin: row.lesson_minutes,
    level: row.level ?? "Beginner",
    lang: row.lang,
    about: row.about ?? "",
  };
}

async function peopleMap(db: Db, ids: string[]): Promise<Record<string, Person>> {
  const uniq = [...new Set(ids.filter(Boolean))];
  if (!uniq.length) return {};
  const { data } = await db.from("profiles").select("id, handle, name").in("id", uniq);
  const out: Record<string, Person> = {};
  for (const row of data ?? []) out[row.id] = personOf(row);
  return out;
}

export type CatalogResult = { courses: MappedCourse[]; people: Record<string, Person>; ok: boolean; error?: string };

export async function pullCatalog(): Promise<CatalogResult> {
  const empty: CatalogResult = { courses: [], people: {}, ok: false };
  if (!isCloudConfigured()) return empty;
  const db = await supabase();
  if (!db) return empty;
  try {
    const { data: sess } = await db.auth.getSession();
    const myId = sess.session?.user?.id ?? null;
    const { data: rows, error } = await db
      .from("courses")
      .select("id, slug, title, title_ar, teacher_id, category, lessons_count, lesson_minutes, level, lang, about, created_at")
      .order("created_at", { ascending: false })
      .limit(120);
    if (error || !rows) return { ...empty, error: error?.message };
    const people = await peopleMap(db, rows.map((r: CourseRow) => r.teacher_id));
    return { courses: rows.map((r: CourseRow) => mapCourse(r, people, myId)), people, ok: true };
  } catch (e) {
    return { ...empty, error: e instanceof Error ? e.message : "catalog unreachable" };
  }
}

function slugOf(title: string, uid: string): string {
  const base = title.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "course";
  return `${base}-${uid.slice(0, 8)}-${Date.now().toString(36)}`;
}

export async function pushCourse(draft: {
  title: string; category: string; level: string; lessonMinutes: number; about?: string; ar?: string;
}): Promise<{ ok: true; course: MappedCourse } | { ok: false; error: string }> {
  const db = await supabase();
  if (!db) return { ok: false, error: "cloud-not-configured" };
  const { data: sess } = await db.auth.getSession();
  const myId = sess.session?.user?.id;
  if (!myId) return { ok: false, error: "not-signed-in" };
  const { data, error } = await db.from("courses").insert({
    slug: slugOf(draft.title, myId),
    title: draft.title,
    title_ar: draft.ar ?? null,
    teacher_id: myId,
    category: draft.category,
    level: draft.level,
    lesson_minutes: draft.lessonMinutes,
    lessons_count: 0,
    about: draft.about ?? null,
    lang: "ar",
  }).select("id, slug, title, title_ar, teacher_id, category, lessons_count, lesson_minutes, level, lang, about, created_at").single();
  if (error || !data) return { ok: false, error: error?.message ?? "the course could not be written" };
  return { ok: true, course: mapCourse(data as CourseRow, { [myId]: personOf({ id: myId, handle: "me", name: null }) }, myId) };
}

export async function deleteCourse(id: string): Promise<boolean> {
  const db = await supabase();
  if (!db || !isServerId(id)) return false;
  const { error } = await db.from("courses").delete().eq("id", id);
  return !error;
}

export async function pullLessons(courseId: string): Promise<{ lessons: MappedLesson[]; ok: boolean; error?: string }> {
  if (!isCloudConfigured() || !isServerId(courseId)) return { lessons: [], ok: false };
  const db = await supabase();
  if (!db) return { lessons: [], ok: false };
  const { data: rows, error } = await db
    .from("lessons")
    .select("id, course_id, n, title, minutes, media_path")
    .eq("course_id", courseId)
    .order("n", { ascending: true });
  if (error || !rows) return { lessons: [], ok: false, error: error?.message };
  return {
    lessons: rows.map((r) => ({ id: r.id, n: r.n, title: r.title, min: r.minutes, mediaPath: r.media_path ?? null })),
    ok: true,
  };
}

export async function pushLesson(courseId: string, draft: { title: string; minutes: number; n: number }): Promise<{ ok: true; lesson: MappedLesson } | { ok: false; error: string }> {
  const db = await supabase();
  if (!db) return { ok: false, error: "cloud-not-configured" };
  const { data, error } = await db.from("lessons").insert({
    course_id: courseId,
    n: draft.n,
    title: draft.title,
    minutes: draft.minutes,
  }).select("id, course_id, n, title, minutes, media_path").single();
  if (error || !data) return { ok: false, error: error?.message ?? "the lesson could not be written" };
  return { ok: true, lesson: { id: data.id, n: data.n, title: data.title, min: data.minutes, mediaPath: data.media_path ?? null } };
}

export async function setLessonMedia(lessonId: string, mediaPath: string): Promise<boolean> {
  const db = await supabase();
  if (!db || !isServerId(lessonId)) return false;
  const { error } = await db.from("lessons").update({ media_path: mediaPath }).eq("id", lessonId);
  return !error;
}

export async function deleteLesson(lessonId: string): Promise<boolean> {
  const db = await supabase();
  if (!db || !isServerId(lessonId)) return false;
  const { error } = await db.from("lessons").delete().eq("id", lessonId);
  return !error;
}

export async function enrollCourse(courseId: string): Promise<boolean> {
  const db = await supabase();
  if (!db || !isServerId(courseId)) return false;
  const { data: sess } = await db.auth.getSession();
  const myId = sess.session?.user?.id;
  if (!myId) return false;
  const { error } = await db.from("enrollments").insert({ course_id: courseId, user_id: myId });
  return !error || /duplicate/i.test(error.message);
}

export async function pullMyStudies(): Promise<StudyState> {
  const empty: StudyState = { enrolled: {}, completions: {}, ok: false };
  if (!isCloudConfigured()) return empty;
  const db = await supabase();
  if (!db) return empty;
  try {
    const { data: sess } = await db.auth.getSession();
    if (!sess.session) return { ...empty, ok: true };
    const { data: ens, error: e1 } = await db.from("enrollments").select("course_id, progress_pct, current_lesson_n");
    if (e1) return { ...empty, error: e1.message };
    const { data: comps, error: e2 } = await db.from("lesson_completions").select("lesson_id");
    if (e2) return { ...empty, error: e2.message };
    const enrolled: Record<string, { pct: number; currentN: number }> = {};
    for (const e of ens ?? []) enrolled[e.course_id] = { pct: Number(e.progress_pct), currentN: e.current_lesson_n };
    const completions: Record<string, boolean> = {};
    for (const c of comps ?? []) completions[c.lesson_id] = true;
    return { enrolled, completions, ok: true };
  } catch (e) {
    return { ...empty, error: e instanceof Error ? e.message : "studies unreachable" };
  }
}

/* the honest ledger — the server attests the completion itself: it checks
   the seat, clamps the seconds to the lesson's own length, and recomputes
   the enrollment's progress from the course's real lesson count. The old
   direct upsert is closed by migration 0011. */
export async function markCloudLessonComplete(
  courseId: string, lessonId: string, secondsWatched: number,
): Promise<{ ok: boolean; pct: number; error?: string }> {
  const db = await supabase();
  if (!db || !isServerId(lessonId) || !isServerId(courseId)) return { ok: false, pct: 0, error: "not-a-server-lesson" };
  const { data: sess } = await db.auth.getSession();
  if (!sess.session?.user?.id) return { ok: false, pct: 0, error: "not-signed-in" };
  const { data, error } = await db.rpc("complete_lesson", { p_lesson: lessonId, p_seconds: Math.max(0, Math.floor(secondsWatched)) });
  if (error) return { ok: false, pct: 0, error: error.message };
  return { ok: true, pct: Math.round(Number(data ?? 0)) };
}

export type CertificateRow = { id: string; title: string; grade: string | null; serial: string; issuedAt: string };

export async function pullMyCertificates(): Promise<{ certs: CertificateRow[]; ok: boolean }> {
  if (!isCloudConfigured()) return { certs: [], ok: false };
  const db = await supabase();
  if (!db) return { certs: [], ok: false };
  const { data: rows, error } = await db.from("certificates").select("id, title, grade, serial, issued_at").order("issued_at", { ascending: false });
  if (error) return { certs: [], ok: false };
  return {
    certs: (rows ?? []).map((r) => ({ id: r.id, title: r.title, grade: r.grade ?? null, serial: r.serial, issuedAt: r.issued_at })),
    ok: true,
  };
}

/* THE TEACHER'S HAND — issuance is bound to a real roster seat on the
   teacher's own course with every lesson really complete; the database
   checks all of it itself and mints the serial (0011). The old free-form
   insert is closed. */
export async function teacherIssueCertificate(userId: string, courseId: string, grade?: string): Promise<{ ok: true; serial: string } | { ok: false; error: string }> {
  const db = await supabase();
  if (!db || !isServerId(userId) || !isServerId(courseId)) return { ok: false, error: "not-a-server-record" };
  const { data, error } = await db.rpc("teacher_issue_certificate", {
    p_user: userId, p_course: courseId, p_grade: grade ?? null,
  });
  if (error) {
    const msg = /not-your-course/.test(error.message) ? "Only this course's own teacher may issue it"
      : /student-not-on-roster/.test(error.message) ? "The student holds no seat in this course"
      : /course-not-complete/.test(error.message) ? "The course is not finished yet"
      : /already-issued/.test(error.message) ? "already-issued"
      : error.message;
    return { ok: false, error: msg };
  }
  return { ok: true, serial: String(data ?? "") };
}

/* THE PUBLIC VERIFY DESK — anyone (even a guest) may ask whether a serial
   is real; the database answers with the record it holds or nothing. */
export type VerifiedCert = { valid: boolean; serial?: string; title?: string; student?: string; teacher?: string; grade?: string | null; issuedAt?: string };

export async function verifyCertificateSerial(serial: string): Promise<VerifiedCert> {
  if (!isCloudConfigured() || !serial.trim()) return { valid: false };
  const db = await supabase();
  if (!db) return { valid: false };
  const { data, error } = await db.rpc("verify_certificate", { p_serial: serial.trim() });
  if (error || !data || (data as { valid?: boolean }).valid !== true) return { valid: false };
  const d = data as NonNullable<VerifiedCert> & { valid: true; issuedAt?: string };
  return { valid: true, serial: d.serial, title: d.title, student: d.student, teacher: d.teacher, grade: d.grade ?? null, issuedAt: d.issuedAt };
}

/* THE QUIZ PUMP — the server pours the bank without the answer key and
   grades the attempt itself; the key never crosses the wire (0011). */
export type QuizQuestionPublic = { id: string; q: string; options: string[] };

export async function fetchLessonQuiz(lessonId: string): Promise<{ questions: QuizQuestionPublic[]; ok: boolean; error?: string }> {
  if (!isCloudConfigured()) return { questions: [], ok: false, error: "cloud-offline" };
  const db = await supabase();
  if (!db || !isServerId(lessonId)) return { questions: [], ok: false, error: "not-a-server-lesson" };
  const { data, error } = await db.rpc("fetch_quiz", { p_lesson: lessonId });
  if (error) return { questions: [], ok: false, error: error.message };
  const rows = (data ?? []) as { id: string; q: string; options: string[] }[];
  return { questions: rows, ok: true };
}

export async function submitLessonQuiz(lessonId: string, answers: Record<string, number>): Promise<{ ok: boolean; correct?: number; total?: number; error?: string }> {
  const db = await supabase();
  if (!db || !isServerId(lessonId)) return { ok: false, error: "not-a-server-lesson" };
  const { data, error } = await db.rpc("submit_quiz", { p_lesson: lessonId, p_answers: answers });
  if (error) return { ok: false, error: error.message };
  const d = (data ?? {}) as { correct?: number; total?: number };
  return { ok: true, correct: d.correct ?? 0, total: d.total ?? 0 };
}

/* the teacher pours the bank — one question at a time, on their own
   course's lesson (RLS checks the teach hand) */
export async function pushQuizQuestion(lessonId: string, q: { q: string; options: string[]; correctIdx: number; why?: string }): Promise<{ ok: boolean; id?: string; error?: string }> {
  const db = await supabase();
  if (!db || !isServerId(lessonId)) return { ok: false, error: "not-a-server-lesson" };
  const { data, error } = await db.from("quiz_questions").insert({
    lesson_id: lessonId, q: q.q, options: q.options, correct_idx: q.correctIdx, why: q.why ?? null,
  }).select("id").single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, id: data?.id };
}

export async function deleteQuizQuestion(questionId: string): Promise<boolean> {
  const db = await supabase();
  if (!db || !isServerId(questionId)) return false;
  const { error } = await db.from("quiz_questions").delete().eq("id", questionId);
  return !error;
}

/* the teacher's own bank, key included — RLS shows the key only to the
   course's own teacher (0011 replaced the select policy) */
export type QuizQuestionFull = { id: string; q: string; options: string[]; correctIdx: number; why: string | null };

export async function pullLessonBank(lessonId: string): Promise<{ questions: QuizQuestionFull[]; ok: boolean; error?: string }> {
  const db = await supabase();
  if (!db || !isServerId(lessonId)) return { questions: [], ok: false, error: "not-a-server-lesson" };
  const { data, error } = await db.from("quiz_questions")
    .select("id, q, options, correct_idx, why").eq("lesson_id", lessonId).order("created_at");
  if (error) return { questions: [], ok: false, error: error.message };
  return {
    questions: (data ?? []).map((r: { id: string; q: string; options: string[]; correct_idx: number; why: string | null }) => ({ id: r.id, q: r.q, options: r.options, correctIdx: r.correct_idx, why: r.why })),
    ok: true,
  };
}

/* THE COMPLETION CEREMONY — the student claims the certificate; the
   database verifies every lesson really stands complete, then mints
   the serial with the course's own teacher as issuer. */
export async function claimCourseCertificate(courseId: string): Promise<{ ok: true; serial: string } | { ok: false; error: string }> {
  const db = await supabase();
  if (!db || !isServerId(courseId)) return { ok: false, error: "not-a-server-course" };
  const { data, error } = await db.rpc("issue_course_certificate", { p_course: courseId });
  if (error) {
    const msg = /not-signed-in/.test(error.message) ? "Sign in first"
      : /course-not-complete/.test(error.message) ? "The course is not finished yet"
      : error.message;
    return { ok: false, error: msg };
  }
  return { ok: true, serial: String(data ?? "") };
}

/* ============================================================
   THE READING ROOM — library items, saved things.
   ============================================================ */

export type MappedLibItem = LibItem & { authorId: string; mine: boolean; filePath: string | null; audioPath: string | null };

export async function pullLibrary(): Promise<{ items: MappedLibItem[]; people: Record<string, Person>; ok: boolean; error?: string }> {
  const empty = { items: [] as MappedLibItem[], people: {}, ok: false };
  if (!isCloudConfigured()) return empty;
  const db = await supabase();
  if (!db) return empty;
  try {
    const { data: sess } = await db.auth.getSession();
    const myId = sess.session?.user?.id ?? null;
    const { data: rows, error } = await db
      .from("library_items")
      .select("id, title, author_id, kind, meta, pages, cover_seed, file_path, audio_path, created_at")
      .order("created_at", { ascending: false })
      .limit(120);
    if (error || !rows) return { ...empty, error: error?.message };
    const people = await peopleMap(db, rows.map((r) => r.author_id));
    const KIND_UP: Record<string, LibItem["kind"]> = { book: "Book", research: "Research", article: "Article", pdf: "PDF", audio: "Audio" };
    return {
      items: rows.map((r) => ({
        id: r.id,
        title: r.title,
        author: people[r.author_id]?.name ?? "A voice of the house",
        kind: KIND_UP[r.kind] ?? "PDF",
        meta: (r.meta && typeof r.meta === "object" && "desc" in (r.meta as object) ? String((r.meta as Record<string, unknown>).desc) : "") || "",
        seed: r.cover_seed ?? r.id.slice(0, 6),
        authorId: r.author_id,
        mine: !!myId && r.author_id === myId,
        filePath: r.file_path ?? null,
        audioPath: r.audio_path ?? null,
      })),
      people,
      ok: true,
    };
  } catch (e) {
    return { ...empty, error: e instanceof Error ? e.message : "library unreachable" };
  }
}

export async function pushLibraryItem(draft: {
  title: string; kind: "book" | "research" | "article" | "pdf" | "audio";
  desc?: string; pages?: number; filePath?: string; audioPath?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const db = await supabase();
  if (!db) return { ok: false, error: "cloud-not-configured" };
  const { data: sess } = await db.auth.getSession();
  const myId = sess.session?.user?.id;
  if (!myId) return { ok: false, error: "not-signed-in" };
  const { error } = await db.from("library_items").insert({
    title: draft.title,
    author_id: myId,
    kind: draft.kind,
    meta: { desc: draft.desc ?? "" },
    pages: draft.pages ?? null,
    cover_seed: draft.title.slice(0, 6) || "lib",
    file_path: draft.filePath ?? null,
    audio_path: draft.audioPath ?? null,
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function deleteLibraryItem(id: string): Promise<boolean> {
  const db = await supabase();
  if (!db || !isServerId(id)) return false;
  const { error } = await db.from("library_items").delete().eq("id", id);
  return !error;
}

/* ---- saved things — a shelf that follows the hand ------------- */

export type SavedKind = "post" | "library_item" | "surah" | "lesson" | "course" | "replay" | "reel";

export async function pullMySaved(): Promise<{ saved: Record<string, boolean>; ok: boolean }> {
  if (!isCloudConfigured()) return { saved: {}, ok: false };
  const db = await supabase();
  if (!db) return { saved: {}, ok: false };
  const { data: rows, error } = await db.from("saved_items").select("entity_type, entity_id");
  if (error) return { saved: {}, ok: false };
  const saved: Record<string, boolean> = {};
  for (const r of rows ?? []) saved[`${r.entity_type}:${r.entity_id}`] = true;
  return { saved, ok: true };
}

export async function setSavedServer(kind: SavedKind, entityId: string, on: boolean): Promise<boolean> {
  const db = await supabase();
  if (!db) return false;
  if (!on) {
    const { error } = await db.from("saved_items").delete().eq("entity_type", kind).eq("entity_id", entityId);
    return !error;
  }
  const { data: sess } = await db.auth.getSession();
  const myId = sess.session?.user?.id;
  if (!myId) return false;
  const { error } = await db.from("saved_items").insert({ entity_type: kind, entity_id: entityId, user_id: myId });
  return !error || /duplicate/i.test(error.message);
}

/* ============================================================
   THE SHORTS WALL — real moments, real bytes, real hearts.
   The wall is the platform's growth engine: a short plays only
   real recorded bytes (a signed URL — the bucket is private),
   carries its source with it (the verified knowledge layer), and
   its counts come from the server's own truth.
   ============================================================ */

export type ReelSource = {
  type: "quran" | "hadith" | "scholar" | "book" | "none";
  ref: Record<string, unknown>;
};

export type MappedReel = {
  id: string; author: string; authorId: string; mine: boolean;
  caption: string; tag: string; summary: string[];
  videoPath: string | null;
  /* the playable url — a signed URL minted for this pull; the
     bytes stay private and the link expires */
  videoUrl: string | null;
  category: string;
  source: ReelSource;
  likeCount: number; liked: boolean;
  commentCount: number; viewCount: number;
};

export async function pullReelsFeed(): Promise<{ reels: MappedReel[]; people: Record<string, Person>; ok: boolean; error?: string }> {
  const empty = { reels: [] as MappedReel[], people: {}, ok: false };
  if (!isCloudConfigured()) return empty;
  const db = await supabase();
  if (!db) return empty;
  try {
    const { data: sess } = await db.auth.getSession();
    const myId = sess.session?.user?.id ?? null;
    const { data: rows, error } = await db
      .from("reels")
      .select("id, author_id, caption, tag, video_path, duration_s, summary, like_count, comment_count, view_count, category, source_type, source_ref, created_at")
      .order("created_at", { ascending: false })
      .limit(60);
    if (error || !rows) return { ...empty, error: error?.message };
    const { data: likes } = await db.from("reel_likes").select("reel_id");
    const likedSet = new Set((likes ?? []).map((l) => l.reel_id));
    const people = await peopleMap(db, rows.map((r) => r.author_id));
    /* every real film gets a playable link this pull — signed together,
       one breath; a film the vault cannot vouch for stays unplayed
       and says so with its absence, never with a spinner */
    const films = rows.filter((r) => r.video_path);
    const signed = new Map<string, string>();
    if (films.length) {
      const { data: urls } = await db.storage
        .from("reels")
        .createSignedUrls(films.map((r) => r.video_path as string), 7200);
      for (const u of urls ?? []) {
        if (u?.path && !u.error && typeof u.signedUrl === "string") signed.set(u.path, u.signedUrl);
      }
    }
    return {
      reels: rows.map((r) => ({
        id: r.id,
        author: people[r.author_id]?.name ?? "A voice of the house",
        authorId: r.author_id,
        mine: !!myId && r.author_id === myId,
        caption: r.caption ?? "",
        tag: r.tag ?? "",
        summary: Array.isArray(r.summary) ? (r.summary as string[]) : [],
        videoPath: r.video_path ?? null,
        videoUrl: signed.get(r.video_path ?? "") ?? null,
        category: r.category ?? "reminder",
        source: {
          type: (r.source_type ?? "none") as ReelSource["type"],
          ref: (r.source_ref && typeof r.source_ref === "object" && !Array.isArray(r.source_ref)
            ? (r.source_ref as Record<string, unknown>)
            : {}),
        },
        likeCount: r.like_count ?? 0,
        liked: likedSet.has(r.id),
        commentCount: r.comment_count ?? 0,
        viewCount: r.view_count ?? 0,
      })),
      people,
      ok: true,
    };
  } catch (e) {
    return { ...empty, error: e instanceof Error ? e.message : "reels unreachable" };
  }
}

export async function pushReel(draft: {
  caption: string; tag: string; videoPath: string; durationS?: number;
  category?: string; sourceType?: ReelSource["type"]; sourceRef?: Record<string, unknown>;
  transcript?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const db = await supabase();
  if (!db) return { ok: false, error: "cloud-not-configured" };
  const { data: sess } = await db.auth.getSession();
  const myId = sess.session?.user?.id;
  if (!myId) return { ok: false, error: "not-signed-in" };
  const { error } = await db.from("reels").insert({
    author_id: myId,
    caption: draft.caption,
    tag: draft.tag,
    video_path: draft.videoPath,
    duration_s: draft.durationS ?? null,
    summary: [],
    category: draft.category ?? "reminder",
    source_type: draft.sourceType ?? "none",
    source_ref: draft.sourceRef ?? {},
    ...(draft.transcript ? { transcript: draft.transcript } : {}),
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

/* ---- reel replies — a reply belongs to its reel, on the server ----
   The old wall wrote replies into the posts' comment table (a
   foreign key away from the reel, silently rejected, kept local
   only). The reply now stands where it belongs: reel_comments,
   written by real accounts, read by everyone. */

export type ReelComment = { id: string; authorName: string; authorInitials: string; body: string; at: number };

export async function pullReelComments(reelId: string, limit = 60): Promise<{ comments: ReelComment[]; ok: boolean; error?: string }> {
  const empty = { comments: [] as ReelComment[], ok: false };
  if (!isCloudConfigured()) return empty;
  const db = await supabase();
  if (!db || !isServerId(reelId)) return empty;
  try {
    const { data: rows, error } = await db
      .from("reel_comments")
      .select("id, author_id, body, created_at, profiles!inner(name, initials)")
      .eq("reel_id", reelId)
      .order("created_at", { ascending: true })
      .limit(limit);
    if (error || !rows) return { ...empty, error: error.message };
    return {
      comments: rows.map((r) => {
        const p = (r as { profiles?: { name?: string | null; initials?: string | null } }).profiles;
        return {
          id: r.id,
          authorName: p?.name ?? "A voice of the house",
          authorInitials: (p?.initials ?? "...").slice(0, 2).toUpperCase(),
          body: r.body,
          at: new Date(r.created_at).getTime(),
        };
      }),
      ok: true,
    };
  } catch {
    return { ...empty, error: "replies unreachable" };
  }
}

export async function addReelComment(reelId: string, body: string): Promise<{ ok: boolean; error?: string }> {
  const db = await supabase();
  if (!db) return { ok: false, error: "cloud-not-configured" };
  const { data: sess } = await db.auth.getSession();
  const myId = sess.session?.user?.id;
  if (!myId) return { ok: false, error: "not-signed-in" };
  const { error } = await db.from("reel_comments").insert({ reel_id: reelId, author_id: myId, body: body.trim() });
  return error ? { ok: false, error: error.message } : { ok: true };
}

/* ---- the honest watch — a view is a real hand's real seconds ---- */

export async function recordReelView(reelId: string, watchedS: number): Promise<boolean> {
  const db = await supabase();
  if (!db || !isServerId(reelId)) return false;
  const { data: sess } = await db.auth.getSession();
  const myId = sess.session?.user?.id;
  if (!myId) return false; /* a guest's glance is honestly not counted */
  if (watchedS < 1) return false;
  const { error } = await db.from("reel_views").upsert(
    { reel_id: reelId, user_id: myId, watched_s: Math.round(watchedS) },
    { onConflict: "reel_id,user_id" },
  );
  return !error;
}

export async function setReelLike(reelId: string, on: boolean): Promise<boolean> {
  const db = await supabase();
  if (!db || !isServerId(reelId)) return false;
  const { data: sess } = await db.auth.getSession();
  const myId = sess.session?.user?.id;
  if (!myId) return false;
  if (!on) {
    const { error } = await db.from("reel_likes").delete().eq("reel_id", reelId).eq("user_id", myId);
    return !error;
  }
  const { error } = await db.from("reel_likes").insert({ reel_id: reelId, user_id: myId });
  return !error || /duplicate/i.test(error.message);
}

/* ============================================================
   THE CIRCLES — groups, threads, replies.
   ============================================================ */

export type MappedGroup = Group & { hostId: string; mine: boolean; memberCount: number; joined: boolean };

export async function pullGroups(): Promise<{ groups: MappedGroup[]; people: Record<string, Person>; ok: boolean; error?: string }> {
  const empty = { groups: [] as MappedGroup[], people: {}, ok: false };
  if (!isCloudConfigured()) return empty;
  const db = await supabase();
  if (!db) return empty;
  try {
    const { data: sess } = await db.auth.getSession();
    const myId = sess.session?.user?.id ?? null;
    const { data: rows, error } = await db
      .from("groups")
      .select("id, name, name_ar, host_id, kind, about, created_at")
      .order("created_at", { ascending: false })
      .limit(80);
    if (error || !rows) return { ...empty, error: error?.message };
    const { data: mems } = await db.from("group_members").select("group_id, user_id");
    const people = await peopleMap(db, rows.map((r) => r.host_id));
    const kindUp: Record<string, Group["kind"]> = { interest: "Interest", class: "Class", institution: "Institution" };
    return {
      groups: rows.map((r) => ({
        id: r.id,
        name: r.name,
        ar: r.name_ar ?? "",
        host: people[r.host_id]?.name ?? "A host of the house",
        hostId: r.host_id,
        mine: !!myId && r.host_id === myId,
        kind: kindUp[r.kind] ?? "Interest",
        about: r.about ?? "",
        memberCount: (mems ?? []).filter((m) => m.group_id === r.id).length,
        joined: !!myId && (mems ?? []).some((m) => m.group_id === r.id && m.user_id === myId),
      })),
      people,
      ok: true,
    };
  } catch (e) {
    return { ...empty, error: e instanceof Error ? e.message : "circles unreachable" };
  }
}

export async function pushGroup(draft: { name: string; about: string; kind: "interest" | "class" | "institution" }): Promise<{ ok: boolean; error?: string }> {
  const db = await supabase();
  if (!db) return { ok: false, error: "cloud-not-configured" };
  const { data: sess } = await db.auth.getSession();
  const myId = sess.session?.user?.id;
  if (!myId) return { ok: false, error: "not-signed-in" };
  const { data: g, error } = await db.from("groups").insert({
    name: draft.name, about: draft.about, kind: draft.kind, host_id: myId,
  }).select("id").single();
  if (error || !g) return { ok: false, error: error?.message ?? "the circle could not be opened" };
  const { error: merr } = await db.from("group_members").insert({ group_id: g.id, user_id: myId, role: "host" });
  if (merr) {
    /* the circle opened but the seat did not hold — close it honestly
       rather than leave a circle no one may enter */
    await db.from("groups").delete().eq("id", g.id);
    return { ok: false, error: merr.message };
  }
  return { ok: true };
}

export async function joinGroup(groupId: string, on: boolean): Promise<boolean> {
  const db = await supabase();
  if (!db || !isServerId(groupId)) return false;
  if (!on) {
    const { error } = await db.from("group_members").delete().eq("group_id", groupId);
    return !error;
  }
  const { error } = await db.from("group_members").insert({ group_id: groupId, role: "member" });
  return !error || /duplicate/i.test(error.message);
}

export type MappedThread = { id: string; groupId: string; title: string; body: string; author: string; authorId: string; mine: boolean; pinned: boolean; replies: number; lastReplyAt: string | null };

export async function pullGroupThreads(groupId: string): Promise<{ threads: MappedThread[]; people: Record<string, Person>; ok: boolean; error?: string }> {
  const empty = { threads: [] as MappedThread[], people: {}, ok: false };
  if (!isCloudConfigured() || !isServerId(groupId)) return empty;
  const db = await supabase();
  if (!db) return empty;
  try {
    const { data: sess } = await db.auth.getSession();
    const myId = sess.session?.user?.id ?? null;
    const { data: rows, error } = await db
      .from("group_threads")
      .select("id, group_id, author_id, title, body, pinned, last_reply_at, created_at")
      .eq("group_id", groupId)
      .order("pinned", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(60);
    if (error || !rows) return { ...empty, error: error?.message };
    const { data: reps } = await db.from("group_thread_replies").select("thread_id");
    const people = await peopleMap(db, rows.map((r) => r.author_id));
    return {
      threads: rows.map((r) => ({
        id: r.id, groupId: r.group_id,
        title: r.title, body: r.body ?? "",
        author: people[r.author_id]?.name ?? "A voice of the circle",
        authorId: r.author_id,
        mine: !!myId && r.author_id === myId,
        pinned: r.pinned,
        replies: (reps ?? []).filter((x) => x.thread_id === r.id).length,
        lastReplyAt: r.last_reply_at,
      })),
      people,
      ok: true,
    };
  } catch (e) {
    return { ...empty, error: e instanceof Error ? e.message : "threads unreachable" };
  }
}

export async function pushGroupThread(groupId: string, title: string, body: string): Promise<{ ok: boolean; error?: string }> {
  const db = await supabase();
  if (!db || !isServerId(groupId)) return { ok: false, error: "not-a-server-circle" };
  const { data: sess } = await db.auth.getSession();
  const myId = sess.session?.user?.id;
  if (!myId) return { ok: false, error: "not-signed-in" };
  const { error } = await db.from("group_threads").insert({ group_id: groupId, title, body: body || null, author_id: myId });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export type MappedReply = { id: string; threadId: string; body: string; author: string; authorId: string; mine: boolean; at: string };

export async function pullThreadReplies(threadId: string): Promise<{ replies: MappedReply[]; people: Record<string, Person>; ok: boolean; error?: string }> {
  const empty = { replies: [] as MappedReply[], people: {}, ok: false };
  if (!isCloudConfigured() || !isServerId(threadId)) return empty;
  const db = await supabase();
  if (!db) return empty;
  try {
    const { data: sess } = await db.auth.getSession();
    const myId = sess.session?.user?.id ?? null;
    const { data: rows, error } = await db
      .from("group_thread_replies")
      .select("id, thread_id, author_id, body, created_at")
      .eq("thread_id", threadId)
      .order("created_at", { ascending: true });
    if (error || !rows) return { ...empty, error: error?.message };
    const people = await peopleMap(db, rows.map((r) => r.author_id));
    return {
      replies: rows.map((r) => ({
        id: r.id, threadId: r.thread_id, body: r.body,
        author: people[r.author_id]?.name ?? "A voice of the circle",
        authorId: r.author_id,
        mine: !!myId && r.author_id === myId,
        at: dayOf(r.created_at),
      })),
      people,
      ok: true,
    };
  } catch (e) {
    return { ...empty, error: e instanceof Error ? e.message : "replies unreachable" };
  }
}

export async function pushGroupThreadReply(threadId: string, body: string): Promise<{ ok: boolean; error?: string }> {
  const db = await supabase();
  if (!db || !isServerId(threadId)) return { ok: false, error: "not-a-server-thread" };
  const { data: sess } = await db.auth.getSession();
  const myId = sess.session?.user?.id;
  if (!myId) return { ok: false, error: "not-signed-in" };
  const { error } = await db.from("group_thread_replies").insert({ thread_id: threadId, body, author_id: myId });
  if (!error) {
    await db.from("group_threads").update({ last_reply_at: new Date().toISOString() }).eq("id", threadId);
  }
  return error ? { ok: false, error: error.message } : { ok: true };
}

/* ============================================================
   THE BELL'S MEMORY — notifications carry between hands and
   sessions, so nothing said to a hand is lost when it returns.
   ============================================================ */

export type CloudNotif = {
  id: string; category: string; priority: "normal" | "high" | "critical";
  title: string; body: string; link: string | null; kind: string | null;
  read: boolean; ts: number;
};

/* a peer's bell is written by the platform itself — notify_peer derives
   the title, body and link from the event kind; a hand's arbitrary text
   can never ride another hand's bell (migration 0011 closed the direct
   insert). The caller supplies only WHO and WHY, never WHAT it says. */
export async function pushPeerNotification(n: {
  userId: string;
  kind: "follow" | "like" | "comment" | "enroll" | "live-open" | "reel-like" | "reel-comment";
  actorName: string;
  ref?: string;
}): Promise<boolean> {
  const db = await supabase();
  if (!db || !isServerId(n.userId)) return false;
  const { data: sess } = await db.auth.getSession();
  const myId = sess.session?.user?.id;
  if (!myId || myId === n.userId) return false; /* no hand bells itself */
  const { error } = await db.rpc("notify_peer", {
    p_user: n.userId, p_kind: n.kind, p_actor_name: n.actorName, p_ref: n.ref ?? null,
  });
  return !error;
}

/* ============================================================
   THE INVITATION LEDGER — a letter is a row, its acceptance is
   written by the platform (0013). The inviter mints the row; the
   invited hand, once an account exists, consumes the code.
   ============================================================ */

export type InviteRow = { id: string; audience: string; code: string; status: "open" | "accepted" | "expired"; acceptedAt: string | null; createdAt: string };

/* mint a letter for one audience — one row per (inviter, code); a code
   that already exists is the same letter, not an error */
export async function mintInviteRow(audience: string, code: string): Promise<{ ok: boolean; code?: string; error?: string }> {
  const db = await supabase();
  if (!db) return { ok: false, error: "cloud-not-configured" };
  const { data: sess } = await db.auth.getSession();
  if (!sess.session?.user?.id) return { ok: false, error: "not-signed-in" };
  const { data, error } = await db.from("invites")
    .upsert({ inviter_id: sess.session.user.id, audience, code }, { onConflict: "code" })
    .select("code")
    .single();
  if (error || !data) return { ok: false, error: error?.message ?? "the letter could not be minted" };
  return { ok: true, code: (data as { code: string }).code };
}

export async function pullMyInviteRows(): Promise<{ invites: InviteRow[]; ok: boolean; error?: string }> {
  const db = await supabase();
  if (!db) return { invites: [], ok: false, error: "cloud-not-configured" };
  const { data, error } = await db.from("invites")
    .select("id, audience, code, status, accepted_at, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) return { invites: [], ok: false, error: error.message };
  return {
    invites: (data ?? []).map((r: { id: string; audience: string; code: string; status: string; accepted_at: string | null; created_at: string }) => ({
      id: r.id, audience: r.audience, code: r.code,
      status: (r.status === "accepted" ? "accepted" : r.status === "expired" ? "expired" : "open") as InviteRow["status"],
      acceptedAt: r.accepted_at, createdAt: r.created_at,
    })),
    ok: true,
  };
}

/* the arriving hand answers the letter — the platform writes the
   acceptance itself (0013); a code that is not an open letter changes
   nothing and says so */
export async function consumeInviteRow(code: string): Promise<boolean> {
  const db = await supabase();
  if (!db || !code.trim()) return false;
  const { data, error } = await db.rpc("consume_invite", { p_code: code.trim() });
  return !error && data === true;
}

/* the platform's own count of a hand's days — the server keeps the streak,
   the client only echoes what it earned (0011) */
export type ServerStreak = { current: number; longest: number; lastActive: string | null };

export async function pullMyStreak(): Promise<{ streak: ServerStreak | null; ok: boolean }> {
  const db = await supabase();
  if (!db) return { streak: null, ok: false };
  const { data, error } = await db.from("streaks").select("current_days, longest_days, last_active_on").maybeSingle();
  if (error || !data) return { streak: null, ok: false };
  const r = data as { current_days: number; longest_days: number; last_active_on: string | null };
  return { streak: { current: r.current_days ?? 0, longest: r.longest_days ?? 0, lastActive: r.last_active_on }, ok: true };
}

export async function touchActivityCloud(minutes = 1, kind = "study"): Promise<boolean> {
  const db = await supabase();
  if (!db) return false;
  const { error } = await db.rpc("touch_activity", { p_minutes: minutes, p_kind: kind });
  return !error;
}

/* the platform's own count of a hand's own shorts — creator analytics
   straight from the ledger (0011); nothing is invented here */
export type ReelStat = { id: string; caption: string; category: string | null; viewCount: number; likeCount: number; commentCount: number; fullViews: number; createdAt: string };

export async function pullMyReelStats(): Promise<{ stats: ReelStat[]; ok: boolean; error?: string }> {
  const db = await supabase();
  if (!db) return { stats: [], ok: false };
  const { data, error } = await db.rpc("my_reel_stats");
  if (error) return { stats: [], ok: false, error: error.message };
  const rows = (data ?? []) as Record<string, unknown>[];
  return {
    stats: rows.map((r) => ({
      id: String(r.id ?? ""), caption: String(r.caption ?? ""), category: (r.category as string) ?? null,
      viewCount: Number(r.view_count ?? 0), likeCount: Number(r.like_count ?? 0), commentCount: Number(r.comment_count ?? 0),
      fullViews: Number(r.full_views ?? 0), createdAt: String(r.created_at ?? ""),
    })),
    ok: true,
  };
}

/* the honest numbers the invite screen may quote — the platform counts
   its own hands; no milestone is ever invented (0011) */
export type PlatformCounts = { learners: number; teachers: number; hands: number; courses: number; circles: number; shorts: number };

export async function pullPlatformCounts(): Promise<{ counts: PlatformCounts | null; ok: boolean }> {
  if (!isCloudConfigured()) return { counts: null, ok: false };
  const db = await supabase();
  if (!db) return { counts: null, ok: false };
  const { data, error } = await db.rpc("platform_counts");
  if (error || !data) return { counts: null, ok: false };
  const d = data as Record<string, number>;
  return {
    counts: {
      learners: Number(d.learners ?? 0), teachers: Number(d.teachers ?? 0), hands: Number(d.hands ?? 0),
      courses: Number(d.courses ?? 0), circles: Number(d.circles ?? 0), shorts: Number(d.shorts ?? 0),
    },
    ok: true,
  };
}

export async function pullNotifications(limit = 40): Promise<{ notifs: CloudNotif[]; ok: boolean }> {
  if (!isCloudConfigured()) return { notifs: [], ok: false };
  const db = await supabase();
  if (!db) return { notifs: [], ok: false };
  const { data: rows, error } = await db
    .from("notifications")
    .select("id, category, priority, title, body, link, kind, read_at, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) return { notifs: [], ok: false };
  return {
    notifs: (rows ?? []).map((r) => ({
      id: r.id, category: r.category ?? "system",
      priority: (r.priority as CloudNotif["priority"]) ?? "normal",
      title: r.title, body: r.body ?? "", link: r.link, kind: r.kind,
      read: !!r.read_at, ts: new Date(r.created_at).getTime(),
    })),
    ok: true,
  };
}

export async function markNotificationsRead(ids?: string[]): Promise<boolean> {
  const db = await supabase();
  if (!db) return false;
  const patch = { read_at: new Date().toISOString() };
  if (ids?.length) {
    const { error } = await db.from("notifications").update(patch).in("id", ids).is("read_at", null);
    return !error;
  }
  const { error } = await db.from("notifications").update(patch).is("read_at", null);
  return !error;
}

/* ============================================================
   THE LIVE MEMORY — the gathering leaves a record: the session,
   the seats that were held, the words that were spoken, the
   replay's shelf. The bus remains the spine; this is the ledger.
   ============================================================ */

export async function openLiveSession(title: string, room: string): Promise<{ ok: true; sessionId: string } | { ok: false; error: string }> {
  const db = await supabase();
  if (!db) return { ok: false, error: "cloud-not-configured" };
  const { data: sess } = await db.auth.getSession();
  const myId = sess.session?.user?.id;
  if (!myId) return { ok: false, error: "not-signed-in" };
  const { data, error } = await db.from("live_sessions").insert({
    title, room, status: "live", starts_at: new Date().toISOString(), host_id: myId,
  }).select("id").single();
  if (!error && data) return { ok: true, sessionId: data.id };
  /* THE SECOND EVENING IN ONE ROOM — the schema (0001) held the room
     name unique forever, so a hall that met twice could never open
     its platform row again. 0014 makes the law "one LIVE evening per
     room"; until it lands, this hand re-opens its own row for the
     room: the evening is recorded, the hall does not silently lose
     its attendance, its kept words and its replay shelf. */
  const conflict = /duplicate key|unique|23505/i.test(error?.message ?? "");
  if (!conflict) return { ok: false, error: error?.message ?? "the session could not be opened" };
  const { data: prior, error: selErr } = await db.from("live_sessions")
    .select("id, status, host_id")
    .eq("room", room)
    .eq("host_id", myId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (selErr || !prior || prior.host_id !== myId) {
    return { ok: false, error: "this room's name is already held by another hand" };
  }
  const { error: updErr } = await db.from("live_sessions")
    .update({ title, status: "live", starts_at: new Date().toISOString(), ended_at: null })
    .eq("id", prior.id);
  if (updErr) return { ok: false, error: updErr.message };
  return { ok: true, sessionId: prior.id };
}

export async function endLiveSession(sessionId: string): Promise<boolean> {
  const db = await supabase();
  if (!db || !isServerId(sessionId)) return false;
  const { error } = await db.from("live_sessions").update({
    status: "ended", ended_at: new Date().toISOString(),
  }).eq("id", sessionId);
  return !error;
}

export async function registerForSession(sessionId: string): Promise<boolean> {
  const db = await supabase();
  if (!db || !isServerId(sessionId)) return false;
  const { data: sess } = await db.auth.getSession();
  const myId = sess.session?.user?.id;
  if (!myId) return false;
  /* registration flows through the platform's own RPC: the audience
     law (institution-only and followers-only sessions) is enforced by
     the server, and the direct-insert policy is retired (S-9). The
     call is idempotent — the host's own opening and the seat's pull
     can both arrive, and the unique law absorbs the second politely. */
  const { error } = await db.rpc("register_for_session", { p_session: sessionId });
  return !error;
}

export async function markMyAttendance(sessionId: string, minutes: number, spoke?: boolean): Promise<boolean> {
  const db = await supabase();
  if (!db || !isServerId(sessionId)) return false;
  /* the database keeps the sum — two honest closings of one evening
     accumulate, never collide, never leave a 409 in the console */
  const { error } = await db.rpc("record_attendance", {
    p_session: sessionId, p_minutes: Math.max(0, Math.floor(minutes)), p_spoke: !!spoke,
  });
  return !error;
}

export async function persistLiveChat(sessionId: string, body: string, elapsedS: number): Promise<boolean> {
  const db = await supabase();
  if (!db || !isServerId(sessionId) || !body.trim()) return false;
  const { data: sess } = await db.auth.getSession();
  const myId = sess.session?.user?.id;
  if (!myId) return false;
  const { error } = await db.from("live_chat_messages").insert({
    session_id: sessionId, sender_id: myId, body, elapsed_s: Math.max(0, Math.floor(elapsedS)),
  });
  return !error;
}

export async function hydrateLiveChat(sessionId: string, limit = 80): Promise<{ msgs: { id: string; senderId: string; senderName: string; body: string; at: number }[]; ok: boolean }> {
  if (!isCloudConfigured() || !isServerId(sessionId)) return { msgs: [], ok: false };
  const db = await supabase();
  if (!db) return { msgs: [], ok: false };
  const { data: rows, error } = await db
    .from("live_chat_messages")
    .select("id, sender_id, body, created_at")
    .eq("session_id", sessionId)
    .is("deleted_by", null)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) return { msgs: [], ok: false };
  const people = await peopleMap(db, (rows ?? []).map((r) => r.sender_id));
  return {
    msgs: (rows ?? []).reverse().map((r) => ({
      id: r.id, senderId: r.sender_id,
      senderName: people[r.sender_id]?.name ?? "A voice of the hall",
      body: r.body, at: new Date(r.created_at).getTime(),
    })),
    ok: true,
  };
}

export async function saveReplayPath(sessionId: string, path: string): Promise<boolean> {
  const db = await supabase();
  if (!db || !isServerId(sessionId)) return false;
  const { error } = await db.from("live_sessions").update({
    replay_path: path, replay_ready_at: new Date().toISOString(),
  }).eq("id", sessionId);
  return !error;
}

export type MappedLiveSession = {
  id: string; title: string; hostId: string; hostName: string;
  status: "soon" | "live" | "ended"; startsAt: string; endedAt: string | null;
  replayPath: string | null; mine: boolean; room: string;
};

export async function pullLiveSessions(limit = 30): Promise<{ sessions: MappedLiveSession[]; people: Record<string, Person>; ok: boolean; error?: string }> {
  const empty = { sessions: [] as MappedLiveSession[], people: {}, ok: false };
  if (!isCloudConfigured()) return empty;
  const db = await supabase();
  if (!db) return empty;
  try {
    const { data: sess } = await db.auth.getSession();
    const myId = sess.session?.user?.id ?? null;
    const { data: rows, error } = await db
      .from("live_sessions")
      .select("id, host_id, title, room, starts_at, ended_at, status, replay_path")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error || !rows) return { ...empty, error: error?.message };
    const people = await peopleMap(db, rows.map((r) => r.host_id));
    return {
      sessions: rows.map((r) => ({
        id: r.id, title: r.title, hostId: r.host_id,
        hostName: people[r.host_id]?.name ?? "The host",
        status: (r.status as MappedLiveSession["status"]) ?? "ended",
        startsAt: r.starts_at, endedAt: r.ended_at,
        replayPath: r.replay_path ?? null,
        mine: !!myId && r.host_id === myId,
        room: r.room,
      })),
      people,
      ok: true,
    };
  } catch (e) {
    return { ...empty, error: e instanceof Error ? e.message : "live record unreachable" };
  }
}

/* THE ROSTER — the seats taken in a teacher's own course: name,
   progress, completion. The database lets a teacher read only the
   enrollments of their own courses (0006), and nothing they may
   alter. */
export type RosterRow = { userId: string; name: string; handle: string; pct: number; currentN: number; joinedAt: string };

export async function pullCourseRoster(courseId: string): Promise<{ rows: RosterRow[]; ok: boolean; error?: string }> {
  if (!isCloudConfigured() || !isServerId(courseId)) return { rows: [], ok: false };
  const db = await supabase();
  if (!db) return { rows: [], ok: false };
  const { data: rows, error } = await db
    .from("enrollments")
    .select("user_id, progress_pct, current_lesson_n, created_at, profiles!inner(handle, name)")
    .eq("course_id", courseId)
    .order("created_at", { ascending: false });
  if (error || !rows) return { rows: [], ok: false, error: error?.message };
  return {
    rows: rows.map((r) => {
      const prof = (Array.isArray(r.profiles) ? r.profiles[0] : r.profiles) as { name: string | null; handle: string } | undefined;
      return {
        userId: r.user_id,
        name: prof?.name?.trim() || prof?.handle || "A student",
        handle: prof?.handle ?? "",
        pct: Number(r.progress_pct),
        currentN: r.current_lesson_n,
        joinedAt: r.created_at,
      };
    }),
    ok: true,
  };
}

export { isCloudConfigured };

/* ============================================================
   THE VERIFIED KNOWLEDGE LAYER — sources as data, ḥifẓ as truth.
   Nothing here fabricates: the memorization plan is the account's
   own rows (an honest empty for a guest), a source row carries
   its origin explicitly, and live notes persist to the platform
   instead of dying with the tab.
   ============================================================ */

/* ---- the account's own ḥifẓ — real rows, real progress ---- */

export type HifzItem = {
  id: string;
  surahN: number;
  verseRange: string | null;
  state: "new" | "learning" | "mastered";
  pct: number;
};

export async function pullHifz(): Promise<{ items: HifzItem[]; ok: boolean }> {
  const empty = { items: [] as HifzItem[], ok: false };
  if (!isCloudConfigured()) return empty;
  const db = await supabase();
  if (!db) return empty;
  try {
    const { data: sess } = await db.auth.getSession();
    if (!sess.session?.user?.id) return empty; /* a guest has no ḥifẓ rows — honestly */
    const { data: rows, error } = await db
      .from("memorization_items")
      .select("id, surah_n, verse_range, state, pct")
      .order("created_at", { ascending: true })
      .limit(60);
    if (error || !rows) return empty;
    return {
      items: rows.map((r) => ({
        id: r.id,
        surahN: r.surah_n,
        verseRange: r.verse_range ?? null,
        state: r.state === "mastered" || r.state === "learning" ? r.state : "new",
        pct: Number(r.pct) || 0,
      })),
      ok: true,
    };
  } catch {
    return empty;
  }
}

export async function putHifz(item: { surahN: number; verseRange?: string; state: HifzItem["state"]; pct: number }): Promise<{ ok: boolean; error?: string }> {
  const db = await supabase();
  if (!db) return { ok: false, error: "cloud-not-configured" };
  const { data: sess } = await db.auth.getSession();
  const myId = sess.session?.user?.id;
  if (!myId) return { ok: false, error: "not-signed-in" };
  const { error } = await db.from("memorization_items").insert({
    user_id: myId,
    surah_n: item.surahN,
    verse_range: item.verseRange ?? null,
    state: item.state,
    pct: item.pct,
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function patchHifz(id: string, patch: { state?: HifzItem["state"]; pct?: number }): Promise<boolean> {
  const db = await supabase();
  if (!db) return false;
  const { error } = await db.from("memorization_items").update(patch).eq("id", id);
  return !error;
}

/* ---- knowledge sources — the verified layer, readable by all ---- */

export type KnowledgeSourceRow = {
  id: string;
  kind: "quran" | "hadith" | "book" | "scholar" | "institution";
  title: string;
  titleAr: string | null;
  reference: string;
  arabic: string | null;
  translation: string | null;
  grade: string | null;
  verified: boolean;
};

export async function pullKnowledgeSources(kind?: string, limit = 40): Promise<{ sources: KnowledgeSourceRow[]; ok: boolean }> {
  const empty = { sources: [] as KnowledgeSourceRow[], ok: false };
  if (!isCloudConfigured()) return empty;
  const db = await supabase();
  if (!db) return empty;
  try {
    let q = db.from("knowledge_sources")
      .select("id, kind, title, title_ar, reference, arabic, translation, grade, verified")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (kind) q = q.eq("kind", kind);
    const { data: rows, error } = await q;
    if (error || !rows) return empty;
    return {
      sources: rows.map((r) => ({
        id: r.id,
        kind: r.kind,
        title: r.title,
        titleAr: r.title_ar ?? null,
        reference: r.reference,
        arabic: r.arabic ?? null,
        translation: r.translation ?? null,
        grade: r.grade ?? null,
        verified: !!r.verified,
      })),
      ok: true,
    };
  } catch {
    return empty;
  }
}

/* ---- live notes — kept words that survive the evening (P1-13) ---- */

export type LiveNoteRow = { id: string; atS: number; body: string; at: number };

export async function pullLiveNotes(sessionId: string): Promise<{ notes: LiveNoteRow[]; ok: boolean }> {
  const empty = { notes: [] as LiveNoteRow[], ok: false };
  if (!isCloudConfigured()) return empty;
  const db = await supabase();
  if (!db || !isServerId(sessionId)) return empty;
  try {
    const { data: rows, error } = await db
      .from("live_notes")
      .select("id, at_s, body, created_at")
      .eq("session_id", sessionId)
      .order("at_s", { ascending: true })
      .limit(200);
    if (error || !rows) return empty;
    return {
      notes: rows.map((r) => ({ id: r.id, atS: r.at_s, body: r.body, at: new Date(r.created_at).getTime() })),
      ok: true,
    };
  } catch {
    return empty;
  }
}

export async function addLiveNote(sessionId: string, atS: number, body: string): Promise<{ ok: boolean; error?: string }> {
  const db = await supabase();
  if (!db) return { ok: false, error: "cloud-not-configured" };
  const { data: sess } = await db.auth.getSession();
  if (!sess.session?.user?.id) return { ok: false, error: "not-signed-in" };
  const { error } = await db.from("live_notes").insert({ session_id: sessionId, user_id: sess.session.user.id, at_s: Math.max(0, Math.round(atS)), body: body.trim() });
  return error ? { ok: false, error: error.message } : { ok: true };
}

/* a note may be released — the platform's row goes with it, so a deleted
   note no longer returns with the next pull (the delete policy is the
   writer's own hand, 0011) */
export async function deleteLiveNote(noteId: string): Promise<boolean> {
  const db = await supabase();
  if (!db || !isServerId(noteId)) return false;
  const { error } = await db.from("live_notes").delete().eq("id", noteId);
  return !error;
}

/* ============================================================
   THE OPERATIONS DOORS — 0016's admin authority, in the client's
   hands. Every door returns { ok } and lets the SERVER refuse:
   the RPCs check is_admin() and write the audit log themselves.
   The client grants nothing — it asks, the platform answers.
   ============================================================ */

export type PlatformOverview = {
  hands: number;
  by_role: Record<string, number>;
  by_status: Record<string, number>;
  pending_applications: number;
  open_reports: number;
  courses: number;
  lessons: number;
  enrollments: number;
  certificates: number;
  posts: number;
  reels: number;
  groups: number;
  messages: number;
  live_sessions_open: number;
  audit_recent: { id: string; actor: string; action: string; target: string | null; at: string }[];
};

export async function pullPlatformOverview(): Promise<{ ov: PlatformOverview | null; ok: boolean }> {
  const db = await supabase();
  if (!db) return { ov: null, ok: false };
  try {
    const { data, error } = await db.rpc("platform_overview");
    if (error || !data) return { ov: null, ok: false };
    return { ov: data as PlatformOverview, ok: true };
  } catch {
    return { ov: null, ok: false };
  }
}

/* the real roster — the admin's own REST read, authorized by the
   profiles_update_admin RLS family (0011). Email never lives on the
   profile table; the handle is the directory's name. */
export type AdminProfile = {
  id: string;
  handle: string;
  name: string;
  initials: string;
  role: string;
  status: string;
  verified: boolean;
  country: string | null;
  joined: string;
};

export async function pullAdminProfiles(): Promise<{ people: AdminProfile[]; ok: boolean }> {
  const db = await supabase();
  if (!db) return { people: [], ok: false };
  try {
    const { data, error } = await db
      .from("profiles")
      .select("id, handle, name, initials, role, status, verified, country, created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error || !data) return { people: [], ok: false };
    return {
      people: data.map((r: Record<string, unknown>) => ({
        id: String(r.id),
        handle: String(r.handle ?? ""),
        name: String(r.name ?? r.handle ?? "—"),
        initials: String(r.initials ?? "—"),
        role: String(r.role ?? "student"),
        status: String(r.status ?? "active"),
        verified: !!r.verified,
        country: (r.country as string | null) ?? null,
        joined: String(r.created_at ?? ""),
      })),
      ok: true,
    };
  } catch {
    return { people: [], ok: false };
  }
}

export async function adminSetRole(userId: string, role: string): Promise<{ ok: boolean; error?: string; from?: string; to?: string }> {
  const db = await supabase();
  if (!db) return { ok: false, error: "cloud-not-configured" };
  const { data, error } = await db.rpc("admin_set_role", { p_user: userId, p_role: role });
  if (error) return { ok: false, error: error.message };
  return { ok: true, from: data?.from, to: data?.to };
}

export async function adminSetStatus(userId: string, status: string): Promise<{ ok: boolean; error?: string }> {
  const db = await supabase();
  if (!db) return { ok: false, error: "cloud-not-configured" };
  const { error } = await db.rpc("admin_set_status", { p_user: userId, p_status: status });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function adminReviewApplication(applicationId: string, decision: "approved" | "declined", note?: string): Promise<{ ok: boolean; error?: string; elevatedTo?: string }> {
  const db = await supabase();
  if (!db) return { ok: false, error: "cloud-not-configured" };
  const { data, error } = await db.rpc("admin_review_application", { p_application: applicationId, p_decision: decision, p_note: note ?? null });
  if (error) return { ok: false, error: error.message };
  return { ok: true, elevatedTo: data?.elevated_to };
}

export type ContentReportRow = {
  id: string;
  kind: string;
  targetId: string;
  reason: string;
  excerpt: string | null;
  state: string;
  reporterId: string;
  createdAt: string;
};

export async function pullContentReports(): Promise<{ reports: ContentReportRow[]; ok: boolean }> {
  const db = await supabase();
  if (!db) return { reports: [], ok: false };
  try {
    const { data, error } = await db
      .from("content_reports")
      .select("id, kind, target_id, reason, excerpt, state, reporter_id, created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error || !data) return { reports: [], ok: false };
    return {
      reports: data.map((r: Record<string, unknown>) => ({
        id: String(r.id),
        kind: String(r.kind),
        targetId: String(r.target_id),
        reason: String(r.reason),
        excerpt: (r.excerpt as string | null) ?? null,
        state: String(r.state),
        reporterId: String(r.reporter_id),
        createdAt: String(r.created_at),
      })),
      ok: true,
    };
  } catch {
    return { reports: [], ok: false };
  }
}

export async function adminResolveReport(reportId: string, state: "reviewing" | "resolved" | "dismissed", note?: string): Promise<{ ok: boolean; error?: string }> {
  const db = await supabase();
  if (!db) return { ok: false, error: "cloud-not-configured" };
  const { error } = await db.rpc("admin_resolve_report", { p_report: reportId, p_state: state, p_note: note ?? null });
  return error ? { ok: false, error: error.message } : { ok: true };
}

/* the door every signed-in hand holds — report anything reportable */
export async function reportContent(kind: string, targetId: string, reason: string, excerpt?: string): Promise<{ ok: boolean; duplicate?: boolean; error?: string }> {
  const db = await supabase();
  if (!db) return { ok: false, error: "cloud-not-configured" };
  const { data, error } = await db.rpc("report_content", { p_kind: kind, p_target: targetId, p_reason: reason.slice(0, 1000), p_excerpt: excerpt ?? null });
  if (error) return { ok: false, error: error.message };
  return { ok: true, duplicate: !!data?.duplicate };
}

/* the applications queue as the server holds it — admin's REST read,
   authorized by the applications_select_reviewer RLS */
export type ServerApplicationRow = {
  id: string;
  applicantId: string;
  handle: string;
  kind: string;
  institutionName: string | null;
  note: string | null;
  status: string;
  createdAt: string;
};

export async function pullServerApplications(): Promise<{ apps: ServerApplicationRow[]; ok: boolean }> {
  const db = await supabase();
  if (!db) return { apps: [], ok: false };
  try {
    const { data, error } = await db
      .from("applications")
      .select("id, applicant_id, kind, institution_name, note, status, created_at, profiles!applications_applicant_id_fkey(handle)")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error || !data) return { apps: [], ok: false };
    return {
      apps: data.map((r: Record<string, unknown>) => {
        const prof = r.profiles as Record<string, unknown> | null;
        return {
          id: String(r.id),
          applicantId: String(r.applicant_id),
          handle: String(prof?.handle ?? ""),
          kind: String(r.kind),
          institutionName: (r.institution_name as string | null) ?? null,
          note: (r.note as string | null) ?? null,
          status: String(r.status),
          createdAt: String(r.created_at),
        };
      }),
      ok: true,
    };
  } catch {
    return { apps: [], ok: false };
  }
}
