# MASTER_FIX_PROMPT.md — IBAL Recovery Mission (Coding Agent Handoff)

> **Read this completely before writing any code.** This file is the single source of truth for what is broken and in what order it must be fixed. The companion `AGENT.md` defines the rules you must never violate. The full evidence lives in `IBAL_PRODUCTION_READINESS_AUDIT.md`.

---

## MISSION

Transform IBAL (https://ibal-academy.vercel.app/) from a localStorage design-prototype into a real production platform **before its first users arrive**. The application currently has: a beautiful Lumen v1.0 design system, a working signup (Supabase auth), locally computed prayer times, and a focus timer. Everything else you see in the UI is fake. Your job is to make the fake things real, in the priority order below, with tests.

**Success definition:** a student can sign up, sign in (from any device), watch a real lesson, take a real quiz, post to a feed another human can see, message another human, join a real live room, and receive a certificate — and an operator can approve teacher/institution applications from a real admin room. If any of those verbs still routes through `localStorage`, the mission is not complete.

---

## CONTEXT YOU MUST ACCEPT

1. **Backend reality:** Supabase project `tzzwxykmmqprdqqwzlub` exists and ONLY auth is used. Zero database tables are read or written by the app today. Zero storage objects. Zero realtime. Zero edge functions.
2. **Frontend reality:** One deployed route (`/`), hash-based client routing (`#/learn`, `#/social`, `#/live/room/lv2`, …). Every other path 404s. All state in `localStorage["ibal.state.v1"]`.
3. **The UI is the spec.** The design system, room structure, role navigation trees, and copy are all already built and are excellent. Do NOT redesign. Keep every screen; replace its engine.
4. **Do not delete any existing UI.** You are re-plumbing, not re-skinning.

---

## PRIORITIES (fix in this exact order)

### PRIORITY 0 — Account lifecycle (day 1, hours 0–4)

**Problem:**
- There is NO sign-in UI anywhere. `signInWithPassword` exists in the bundle with no caller. Password recovery (`/auth/v1/recover`) is dead code. A signed-out user is locked out forever.
- Signup auto-verifies email (`email_verified: true` instantly) — no confirmation email flow.

**Deliver:**
1. Add a Sign In screen reachable from the landing page ("Begin the journey" area) and from Settings. Email + password + "Forgot password" + error states for wrong credentials.
2. Wire the existing `signInWithPassword` path to it. On success, hydrate app state from the server (see Priority 1).
3. Add "Reset password" flow using Supabase recovery email; build the reset form.
4. Enable Supabase email confirmation (`confirm_email` on) OR clearly gate features behind unverified state with a "verify your email" banner + resend button.
5. Require name (or display name) at signup; propagate to profile, initials, and all "Guest" surfaces.
6. Raise password minimum to 10+ chars or add strength meter.

**Tests:** sign out → sign in on a fresh browser profile → same user, same server-backed data. Wrong password shows an error. Password reset email arrives and the reset form completes.

### PRIORITY 1 — Real database schema + data layer (day 1, hours 2–10)

**Problem:** every feature writes to `localStorage["ibal.state.v1"]`. Mismatched IDs exist even in that fiction (application `userId 008f0893-…` vs auth id `de02ff37-…`).

**Deliver (Supabase migrations, in order):**
1. `profiles` (id = auth.users.id, display_name, avatar, role, institution_id, arabic_level, goal_minutes, created_at) — with **RLS: users read all, write only self**.
2. `courses`, `lessons` (title, order, duration, media_url, transcript, notes), `enrollments` (user, course, progress), `lesson_progress` (user, lesson, position_seconds, completed_at).
3. `quizzes` + `quiz_questions` + `quiz_attempts` (score, answers) and `assignments` + `submissions` (text/file_url, submitted_at, grade, feedback).
4. `certificates` (user, course, issued_at, serial).
5. `posts` (author, body, media: jsonb, created_at), `comments`, `reactions`, `follows`.
6. `conversations` + `conversation_members` + `messages` (delivery state, read_at) — types: direct/group/classroom/institution/live.
7. `groups` (circles) + `group_members`.
8. `live_sessions` (host, title, scheduled_at, status, room_id, recording_url) + `live_attendance`.
9. `applications` (user_id, kind: teacher|institution, payload jsonb, status, reviewer_id, decided_at) + `audit_log` (actor, action, target, at) — server-side.
10. `notifications` (user, category, kind, title, body, link, read_at) — generated server-side (triggers/edge functions), not client-side.
11. **RLS policies on every table.** No policy-less table ships. Test denial with anon key.

**Client:** replace the localStorage store with a typed data layer (React Query or equivalent). Keep localStorage ONLY for UI preferences (theme, sound toggles, motion). Migration path: on first authenticated boot, attempt one-time import of `ibal.state.v1` into server tables, then stop reading it.

**Tests:** two browsers (two accounts) see the same post/message/enrollment. Killing the browser and reopening restores state. Anon role cannot read private tables.

### PRIORITY 2 — Real lesson content pipeline (day 1–2)

**Problem:** no `<video>/<audio>` anywhere; lesson timer is a fake simulator running ~120× speed; all lessons share one copy-pasted transcript ("We ended last week at the eleventh verse…" on Lesson 1); course claims 24 lessons while progress says /16.

**Deliver:**
1. Media storage: Supabase Storage buckets `lesson-videos`, `lesson-audio`, `library-docs`, `avatars`, `post-media` with correct public/private policies.
2. Real `<video>`/`<audio>` player in `#/learn/lesson/:id`: honest duration, position, resumable position (persist `position_seconds` server-side), speed control, keyboard control, buffering & error states.
3. Real per-lesson transcripts + Noor notes (seed real content per lesson; hire/author content — you need actual material for 24 lessons, not one).
4. Fix all progress math to a single source of truth (`lesson_progress`), and reconcile 24-vs-16 everywhere.
5. Replace the fake global mini-player with a real media session bound to actual playback (or remove it until it can be real).

**Tests:** play a lesson → timer matches real time; reload → resumes within 5s of where you stopped; every lesson has its own distinct transcript.

### PRIORITY 3 — Quizzes, assignments, certificates (day 2)

**Problem:** classroom tasks are non-interactive `<div>`s; quiz pre-marked done with fabricated score "4"; grades fictional; certificates promised.

**Deliver:** clickable task cards → real quiz runner (questions from DB, server-scored attempt, saved score), assignment submit (text + file upload to Storage), grade display from DB, certificate generation on 100% lesson completion (PDF + serial number).

**Tests:** take the 4-question quiz → score persists; submit assignment → teacher with `teacher` role sees and grades it → student sees the grade; complete all lessons → certificate issues once.

### PRIORITY 4 — Social layer for real humans (day 2)

**Problem:** posts/comments/reactions/follows are localStorage; uploads discard bytes; reels have zero video; "0 MEMBERS" rooms.

**Deliver:** posts with real image upload (multipart → Storage → public/signed URL stored on the row; show progress + retry + failure), comments and reactions from DB, follows from DB, working pagination (keyset) and refresh. **Reels: either implement vertical video (upload → transcode → playback via HLS, e.g. Mux/Cloudflare Stream) or REMOVE the reels room and the "Shorts — knowledge in 30s" tile until real. A poster skeleton with no video must not ship.**

**Tests:** two accounts interact with the same post; uploaded image renders after reload; video reel plays on mobile Safari and Chrome Android.

### PRIORITY 5 — Messaging with real delivery (day 2–3)

**Problem:** no way to start a DM; seeded rooms show "0 MEMBERS"; receipts are fake. Note: the composer's voice-note recorder is **real code** (verified: `getUserMedia({audio:true})` fires) — keep it, but it fails silently without a microphone and its output goes nowhere.

**Deliver:** conversations from DB; Supabase Realtime (postgres_changes or broadcast) for message delivery + typing + presence; honest delivery/read receipts; member lists with real counts; "New message" composer to start DMs with real users; classroom channels auto-created on enrollment with the teacher as member.

**Tests:** two browsers exchange messages in realtime; receipts change state on read; classroom channel has the real teacher + enrolled students as members.

### PRIORITY 6 — Live classroom + seminar (day 3–4) — BLOCKS THE SEMINAR

**Problem:** 0 WebRTC/WebSocket code reachable by users. Mic/camera/screen-share/hands are label toggles (audience camera instrumented at 0 `getUserMedia` calls). A host-desk session recorder and a camera-preview implementation exist in lazy chunks but are gated behind a host role that can never be granted — unreachable in practice. Replays advertised but the replay room is empty. Seminar INVITE + ADD TO CALENDAR do nothing; countdown contradicts the schedule (Monday 04:06 UTC vs "Saturday evening 19:00–21:00").

**Deliver:**
1. Choose a real provider (100ms / Daily / LiveKit / Agora / Jitsi-on-your-infra) and integrate WebRTC rooms: host audio+video, audience view, raise hand, chat (via Realtime), polls, moderation (mute/eject), recording saved to storage.
2. Host controls behind `teach`/`host.live` permissions enforced server-side (edge function issues room tokens only for permitted roles).
3. Replays: real recordings from the provider stored on `live_sessions.recording_url`; replay player with seek; the Live page lists only replays that exist.
4. Seminar: fixed date/time stored in DB with correct timezone rendering; working "Add to calendar" (.ics download or Google/Outlook link); working "Invite someone" (Web Share API with clipboard fallback + explicit confirmation); reminder emails via an email service (Resend/Postmark) at T-24h and T-15m; a load-tested entry route (seat cap, queue if needed).
5. Load test: simulate 200+ concurrent viewers; measure join time; verify chat scale; verify mobile behavior.

**Tests:** two-device live session with real audio/video both ways; recording produces a playable replay; calendar file opens correctly; reminder email received.

### PRIORITY 7 — Role provisioning that can actually run (day 3)

**Problem:** no mechanism grants any role; approval handler writes to the approver's localStorage; the first admin can never exist.

**Deliver:**
1. Server-side roles: `profiles.role` readable by any authenticated user, writable ONLY by an edge function/DB function with `security definer` (never by client RLS).
2. Bootstrap: a CLI/SQL script provisions the first Super Admin(s) from a env-listed allowlist of emails (`PROVISIONED_ADMINS`). Document it.
3. Operations room: applications list from DB (teacher + institution), approve/reject actions calling an edge function that validates the actor's role, updates `profiles.role`, writes `audit_log`, and notifies the applicant (real notification + email).
4. Institution onboarding: approval creates `institutions` row, sets owner role + `institution_id`, seeds institution rooms.
5. Moderator queue: reports table + moderation actions with server enforcement.

**Tests:** provisioned admin sees a real application submitted from another device; approving it grants the role server-side (verify in DB, not UI); rejected flows notify the applicant.

### PRIORITY 8 — Qurʾān, library, Noor honesty (day 4–5)

1. Qurʾān: license a mushaf text source (e.g., QUL/KFGQPC Uthmanic data) and render all 114 surāh; recitation audio (e.g., everyayah.com or licensed audio); remove "SOON" states; honest header (remove "RECITATION & TAFSĪR" until both exist).
2. Library: either real documents behind OPEN (PDFs in storage) or remove items. No fake page counts.
3. Noor: pick a real LLM (API-based) with RAG over your lesson content and Qurʾān sources; keep the "sources cited" contract; OR relabel the current template engine as "guided shortcuts" and delete the AI marketing ("AI-native", "Noor AI", "voice"). The voice toggle must either use real TTS or be removed.
4. Tools: weather needs an error/retry state and a fallback API; keep the (excellent) local prayer-time engine.

### PRIORITY 9 — Security & headers (day 4)

1. Add headers (vercel.json): CSP (allow Supabase, your media CDNs, provider domains), `X-Frame-Options: DENY` or frame-ancestors, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera/mic/geolocation self).
2. Remove marketing claims that are untrue until they are true ("real time", "knows where you stopped", "COUNTED WITH THE SERVER", "AI-native", "LIVE · 14/22", fake landing metrics, guest "PENDING" applications, "4 unread" for guests).
3. Decide: guests must see a clean anonymous home (no personal data, no fake applications, no fake notifications).
4. Rate limiting on auth (Supabase defaults + Turnstile/CAPTCHA on signup), RLS audit, session audit.

### PRIORITY 10 — Routing, SEO, PWA, mobile polish (day 5)

1. Move hash routing to real Next.js routes (`/learn`, `/learn/[courseId]/[lessonId]`, `/live/[roomId]`, …) so URLs are shareable, back works, and SSR/SEO exists. Redirect hash URLs for compatibility.
2. Fix `#/design` dead route: build the Design Lab or remove the advertised entry.
3. Add a service worker (offline shell + media caching), make PWA install real.
4. Mobile fixes: mini-player must never cover room controls or the bottom nav (move it, or collapse it into the control bar); remove duplicate Noor composer; fix horizontal overflow of the recommended row; fix `inset-0` overlays swallowing taps (raise z-index semantics, make the whole card the button); fix "1 DAYS STUDIED"; dedupe recents; fix broken seed image reference; add error states for weather; align seminar countdown with the real scheduled date; consistent course lesson counts (24 vs 16).

---

## IMPLEMENTATION EXPECTATIONS

- **Stack:** keep Next.js + Vercel + Supabase (Postgres, Storage, Realtime, Edge Functions). Add: media provider (live + video), email provider, LLM provider for Noor.
- **Data access:** one typed client module per table; React Query (or equivalent) for server state; NO direct `localStorage` reads for domain data.
- **Auth:** server-side session per request; every privileged UI element backed by a server permission check; role checks happen in edge functions/RLS, never in React.
- **Media:** uploads go to Storage with progress + resumable retry; playback via CDN/HLS; recordings archived; signed URLs for private media.
- **Errors:** every network path has loading, empty, error, retry states. No silent failures. Ever.
- **Copy honesty:** any string that describes system behavior must describe real behavior. The existing poetic voice is an asset — keep the poetry, delete the lies.

## TESTING REQUIREMENTS (per feature, non-negotiable)

1. Unit tests for all data transforms and permission logic.
2. Integration tests for every API/edge function (authored vs anon, allowed vs denied).
3. E2E (Playwright) golden paths: signup → verify → onboard → lesson → quiz → certificate; post → comment → react; message in two contexts; live room two-device join/leave; admin approve application.
4. Two-browser data isolation test: what A writes, B sees; what A deletes, B stops seeing.
5. Mobile Safari + Chrome Android passes for every user-facing screen (video, mic, camera, upload).
6. Load test the seminar route (200+ concurrent viewers).
7. Accessibility pass: keyboard-only navigation of every flow, focus traps closed, contrast ≥ AA.

## COMPLETION CRITERIA (definition of "done" for the whole mission)

- [ ] Sign-in UI exists and works from any device; password reset works.
- [ ] Zero domain reads/writes to localStorage; schema covers all 10 domains above with RLS on every table.
- [ ] A lesson plays real media for its real duration and resumes across devices.
- [ ] Quiz attempts are server-scored; assignments submit; certificates issue.
- [ ] Two accounts see each other's posts/comments/reactions; uploads persist and render.
- [ ] Two accounts message in realtime with honest receipts; rooms have real member counts.
- [ ] A live session carries real audio/video both ways; recording produces a replay.
- [ ] Admin room lists real applications and approving grants the role server-side; audit log is server-side.
- [ ] The 114-surāh Qurʾān with recitation ships or the scope is explicitly cut with the copy updated.
- [ ] Security headers + CSP live; RLS audit passes; email verification or a verified-state gate live.
- [ ] Real Next.js routes replace hash routing; sitemap covers real pages.
- [ ] Every feature the UI advertises either works end-to-end or its UI/copy has been removed until it does.
- [ ] All E2E tests green; two-browser isolation test green; mobile passes green.

**Rule of engagement:** if you cannot complete a system to these criteria, you must shrink the UI to match reality rather than ship a facade. Report exactly what you shipped and what you cut. Evidence over assertions — screenshots or it didn't happen.
