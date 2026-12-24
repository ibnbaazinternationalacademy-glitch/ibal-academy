"use client";

import type { Post, Msg } from "@/lib/data-core";
import type { PostComment } from "@/lib/store";
import { supabase, isCloudConfigured } from "@/lib/supabase";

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
export async function pullOwnProfile(): Promise<{ person: Person; name: string | null; initials: string | null; role: string } | null> {
  if (!isCloudConfigured()) return null;
  const db = await supabase();
  if (!db) return null;
  const { data: sess } = await db.auth.getSession();
  const uid = sess.session?.user?.id;
  if (!uid) return null;
  const { data, error } = await db
    .from("profiles")
    .select("id, handle, name, initials, role")
    .eq("id", uid)
    .maybeSingle();
  if (error || !data) return null;
  return {
    person: personOf(data as { id: string; name: string | null; handle: string }),
    name: (data as { name: string | null }).name,
    initials: (data as { initials: string | null }).initials,
    role: (data as { role: string }).role,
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

export { isCloudConfigured };
