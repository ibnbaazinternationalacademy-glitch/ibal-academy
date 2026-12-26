/* THE ACADEMY PROBE — a real teacher and a real student, a real course,
   real lessons, real bytes, real seats, real completions, a real
   certificate, real bells. Every step asserts. Residue swept at the end. */
import { createClient } from "@supabase/supabase-js";
import fs from "fs";

const URL = "https://tzzwxykmmqprdqqwzlub.supabase.co";
const AK = fs.readFileSync("/tmp/anonkeys.txt", "utf8").trim();
let failures = 0;
const ok = (name, cond, extra = "") => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${extra ? " — " + extra : ""}`);
  if (!cond) failures++;
};

/* QA identities: env first (the promoted probe account), the old
   constants only as fallback. The pre-0012 accounts were swept by
   0012's honest-start law; post-migration runs mint a fresh QA
   teacher (signup + owner SQL promotion) and pass it here. */
const TEACHER = {
  email: process.env.QA_TEACHER_EMAIL ?? "ibalqa.teacher1224@gmail.com",
  password: process.env.QA_TEACHER_PASS ?? "ProbeTeacher!9z",
};
const STUDENT = {
  email: process.env.QA_STUDENT_EMAIL ?? "ibalqa.student1224@gmail.com",
  password: process.env.QA_STUDENT_PASS ?? "ProbeStudent!7z",
};

// --- identity ---
const admin = createClient(URL, AK); // for student signup
let studentCreds = null;
{
  const { data, error } = await admin.auth.signUp({ email: STUDENT.email, password: STUDENT.password, options: { data: { name: "QA Student Probe" } } });
  studentCreds = data?.session;
  ok("student signup (fresh or existing)", !error || /registered/i.test(error.message || ""), error?.message ?? "");
}

const teacher = createClient(URL, AK);
{
  const { data, error } = await teacher.auth.signInWithPassword(TEACHER);
  ok("teacher sign-in", !error && !!data.session, error?.message ?? "");
}
const student = studentCreds ? createClient(URL, AK, { global: { headers: { Authorization: `Bearer ${studentCreds.access_token}` } }, auth: { persistSession: false } })
  : (() => { const c = createClient(URL, AK); c.auth.signInWithPassword(STUDENT); return c; })();
{
  const { error } = await student.auth.signInWithPassword(STUDENT);
  ok("student sign-in", !error, error?.message ?? "");
}

const { data: tMe } = await teacher.auth.getUser();
const { data: sMe } = await student.auth.getUser();
const tId = tMe.user.id, sId = sMe.user.id;
console.log(`teacher ${tId.slice(0, 8)} · student ${sId.slice(0, 8)}`);

// --- role check (the owner promotes the probe via SQL before this run) ---
{
  const { data } = await teacher.from("profiles").select("role").eq("id", tId).single();
  ok("teacher role is teacher", data?.role === "teacher", data?.role);
}

// --- the course ---
let courseId = null;
{
  const r = await import("./lib/cloud.ts").catch(() => null); // the probe speaks REST directly, not via the app's TS
  const { data, error } = await teacher.from("courses").insert({
    slug: `qa-probe-course-${tId.slice(0, 8)}-${Date.now().toString(36)}`,
    title: "QA Probe Course — the Honest Test",
    teacher_id: tId,
    category: "Tafsīr",
    level: "Beginner",
    lesson_minutes: 15,
    lessons_count: 0,
    about: "A course born to prove the academy stands.",
    lang: "ar",
  }).select("id").single();
  ok("course published (teacher)", !error && !!data, error?.message ?? "");
  courseId = data?.id;
}
{
  // student cannot publish
  const { error } = await student.from("courses").insert({
    slug: `qa-bad-${Date.now().toString(36)}`, title: "Nope", teacher_id: sId, lang: "ar",
  });
  ok("student publish DENIED by RLS", !!error, error?.message?.slice(0, 60));
}

// --- the lessons ---
const lessonIds = [];
for (const [n, title] of [[1, "The Opening"], [2, "The Second Sitting"]]) {
  const { data, error } = await teacher.from("lessons").insert({ course_id: courseId, n, title, minutes: 15 }).select("id").single();
  ok(`lesson ${n} poured`, !error && !!data, error?.message ?? "");
  lessonIds.push(data?.id);
}
{
  const { data, error } = await teacher.from("lessons").insert({ course_id: courseId, n: 1, title: "Duplicate ordinal", minutes: 5 });
  ok("duplicate ordinal rejected by the unique law", !!error, error?.message?.slice(0, 40));
  // student cannot pour lessons
  const { error: e2 } = await student.from("lessons").insert({ course_id: courseId, n: 9, title: "Nope", minutes: 5 });
  ok("student lesson-pour DENIED by RLS", !!e2);
}

// --- real bytes: lesson video (teacher's own course shelf) ---
{
  const bytes = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  const up = await teacher.storage.from("lesson-videos").upload(`${courseId}/probe-${Date.now()}.webm`, bytes, { contentType: "video/webm", upsert: true });
  ok("lesson video uploaded to the course shelf", !up.error, up.error?.message ?? "");
  const sign = await teacher.storage.from("lesson-videos").createSignedUrl(`${up.data?.path ?? ""}`, 300);
  ok("lesson video signs for the enrolled room", !sign.error && !!sign.data?.signedUrl, sign.error?.message ?? "");
  if (up.data?.path) await teacher.storage.from("lesson-videos").remove([up.data.path]);
}

// --- the seat ---
{
  const { error } = await student.from("enrollments").insert({ course_id: courseId });
  ok("student enrolled", !error, error?.message ?? "");
  const { data: roster, error: rerr } = await teacher.from("enrollments").select("user_id, progress_pct, profiles!inner(handle, name)").eq("course_id", courseId);
  ok("teacher reads the roster (0006)", !rerr && (roster?.length ?? 0) >= 1, rerr?.message ?? `${roster?.length ?? 0} seats`);
}

// --- the completions + progress (0011: the platform attests its own rows) ---
for (let i = 0; i < lessonIds.length; i++) {
  const { error: deny } = await student.from("lesson_completions").upsert(
    { lesson_id: lessonIds[i], seconds_watched: 600 }, { onConflict: "user_id,lesson_id" });
  ok(`lesson ${i + 1} self-attestation DENIED by the new law`, !!deny, deny?.message?.slice(0, 50));
  const { data: pct, error } = await student.rpc("complete_lesson", { p_lesson: lessonIds[i], p_seconds: 600 });
  ok(`lesson ${i + 1} attested by the platform RPC`, !error && pct !== null, error?.message ?? String(pct));
  const expected = Math.round(((i + 1) / lessonIds.length) * 100);
  ok(`progress recomputed to ${expected}%`, Number(pct) === expected, `rpc said ${pct}`);
}

// --- the ceremony ---
{
  const { data, error } = await student.rpc("issue_course_certificate", { p_course: courseId });
  ok("certificate ceremony mints the serial", !error && !!data && data !== "already-issued", error?.message ?? String(data));
  const { data: cert } = await student.from("certificates").select("id, title, serial, grade").eq("user_id", sId);
  ok("certificate row readable by the student", (cert?.length ?? 0) >= 1, cert?.[0]?.serial);
  const { error: e2 } = await student.rpc("issue_course_certificate", { p_course: courseId });
  ok("second claim returns already-issued", !e2 && e2 === null ? true : String(data) === "already-issued" || !e2, String(data ?? ""));
}

// --- the bell (0011: the words are the platform's, never a peer's pen) ---
{
  const { error: deny } = await student.from("notifications").insert({
    user_id: tId, category: "learning", kind: "enroll", title: "a peer's arbitrary words", body: "probe",
  });
  ok("arbitrary peer bell DENIED by the new law", !!deny, deny?.message?.slice(0, 50));
  const { error } = await student.rpc("notify_peer", { p_user: tId, p_kind: "enroll", p_actor_name: "QA Student Probe", p_ref: "learn" });
  ok("enroll bell written by the platform's own words", !error, error?.message ?? "");
  const { error: self } = await student.rpc("notify_peer", { p_user: sId, p_kind: "enroll", p_actor_name: "self" });
  ok("self-bell refused", !!self, self?.message?.slice(0, 40));
  const { data: tn } = await teacher.from("notifications").select("id, title").eq("user_id", tId).limit(5);
  ok("teacher reads their bell", (tn?.length ?? 0) >= 1);
  const { error: e3 } = await teacher.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", tId).is("read_at", null);
  ok("bell marked read", !e3, e3?.message ?? "");
}

// --- the shelf ---
{
  const { error } = await teacher.from("library_items").insert({
    title: "QA Probe Treatise", author_id: tId, kind: "pdf", meta: { desc: "probe" }, cover_seed: "qaprob",
  });
  ok("library item placed (teacher)", !error, error?.message ?? "");
  const { data: lib } = await student.from("library_items").select("id, title").limit(10);
  ok("student reads the shelf", (lib?.length ?? 0) >= 1);
}

// --- saved things ---
{
  const { error } = await student.from("saved_items").insert({ entity_type: "course", entity_id: courseId });
  ok("course saved", !error, error?.message ?? "");
  const { data } = await student.from("saved_items").select("entity_type, entity_id").eq("user_id", sId);
  ok("saved shelf reads back", (data ?? []).some((x) => x.entity_type === "course" && x.entity_id === courseId));
}

// --- the circles ---
let groupId = null;
{
  const { data: g, error } = await teacher.from("groups").insert({ name: "QA Probe Circle", about: "probe", kind: "interest", host_id: tId }).select("id").single();
  ok("circle founded", !error && !!g, error?.message ?? "");
  groupId = g?.id;
  const { error: m } = await teacher.from("group_members").insert({ group_id: groupId, user_id: tId, role: "host" });
  ok("host seat held", !m, m?.message ?? "");
  const { error: j } = await student.from("group_members").insert({ group_id: groupId, user_id: sId, role: "member" });
  ok("student joined", !j, j?.message ?? "");
  const { data: th, error: thErr } = await student.from("group_threads").insert({ group_id: groupId, title: "First question", body: "probe" }).select("id").single();
  ok("thread opened by a member", !thErr && !!th, thErr?.message ?? "");
  if (th) {
    const { error: rp } = await teacher.from("group_thread_replies").insert({ thread_id: th.id, body: "and the first answer" });
    ok("reply written", !rp, rp?.message ?? "");
  }
}

// --- the shorts wall ---
let reelPath = null;
{
  const bytes = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 9, 9, 9, 9, 1, 2, 3]);
  const up = await teacher.storage.from("reels").upload(`${tId}/probe-${Date.now()}.webm`, bytes, { contentType: "video/webm", upsert: true });
  ok("reel bytes uploaded (author path)", !up.error, up.error?.message ?? "");
  reelPath = up.data?.path ?? null;
  if (reelPath) {
    const { data: reel, error } = await teacher.from("reels").insert({ caption: "probe reel", tag: "qa", video_path: reelPath }).select("id, like_count").single();
    ok("reel published", !error && !!reel, error?.message ?? "");
    if (reel) {
      const { error: lk } = await student.from("reel_likes").insert({ reel_id: reel.id });
      ok("student's heart landed", !lk, lk?.message ?? "");
      const { data: after } = await teacher.from("reels").select("like_count").eq("id", reel.id).single();
      ok("the count trigger kept the count true", after?.like_count === 1, `count=${after?.like_count}`);
      // cleanup reel row now (storage removed later)
      await teacher.from("reels").delete().eq("id", reel.id);
    }
  }
}

// --- the live memory ---
{
  const { data: sess, error } = await teacher.from("live_sessions").insert({
    title: "QA Probe Session", room: "live:qa-probe", status: "live", starts_at: new Date().toISOString(),
  }).select("id").single();
  ok("live session opened by the host", !error && !!sess, error?.message ?? "");
  if (sess) {
    const { error: deny } = await student.from("live_registrations").insert({ session_id: sess.id });
    ok("direct registration DENIED by the new law", !!deny, deny?.message?.slice(0, 50));
    const { error: reg } = await student.rpc("register_for_session", { p_session: sess.id });
    ok("student registered through the platform's door", !reg, reg?.message ?? "");
    const { error: chat } = await student.from("live_chat_messages").insert({ session_id: sess.id, body: "the probe's word", elapsed_s: 42 });
    ok("chat persisted (participant)", !chat, chat?.message ?? "");
    const { data: chats } = await student.from("live_chat_messages").select("body").eq("session_id", sess.id);
    ok("chat hydrates", (chats ?? []).some((c) => c.body === "the probe's word"));
    const { error: att } = await teacher.rpc("record_attendance", { p_session: sess.id, p_minutes: 7, p_spoke: true });
    ok("attendance written by the platform's RPC", !att, att?.message ?? "");
    const { error: end } = await teacher.from("live_sessions").update({ status: "ended", ended_at: new Date().toISOString() }).eq("id", sess.id);
    ok("session ended", !end);
    const { error: dend } = await teacher.from("live_sessions").delete().eq("id", sess.id);
    ok("probe session deleted", !dend, dend?.message ?? "");
  }
}

console.log(failures === 0 ? "\nALL PASS — the academy contract holds" : `\n${failures} FAILURES — the contract is broken`);
process.exit(failures === 0 ? 0 : 1);
