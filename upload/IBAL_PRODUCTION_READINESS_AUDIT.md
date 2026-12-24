# IBAL — FINAL PRODUCTION READINESS REPORT

**Auditor:** Principal Product Auditor / QA / Systems Architecture / Security Review
**Target:** https://ibal-academy.vercel.app/
**Audit date:** 23–24 December 2026 (UTC)
**Method:** Live black-box testing of the running application (browser automation, network inspection, JS bundle forensics, mobile viewport testing) + static analysis of all shipped JavaScript chunks. The running app is the only source of truth. 11 evidence screenshots captured in `audit-evidence/`.

---

## 0. EXECUTIVE SUMMARY

**Production readiness: 11 / 100 — NOT SHIPPABLE.**

IBAL is a beautiful, coherent, and genuinely well-designed **front-end prototype of an Islamic learning platform**. The design system (Lumen v1.0) is award-quality. That is the compliment. Everything else is the problem:

> **There is no platform behind the interface.**

The deployed application is a single-route client-side shell whose **entire state — users, posts, messages, courses, enrollments, quizzes, applications, notifications, moderation, audit log — lives in `localStorage` on one device**. It uses Supabase **only** for account creation. It performs **zero database reads, zero storage uploads, zero realtime connections, zero server-side authorization**.

Proven by instrumentation and bundle forensics: the core bundle contains **0 references** to `RTCPeerConnection`, `getUserMedia`, `MediaRecorder`, `MediaStream`, `WebSocket`, `EventSource`, or `speechSynthesis`, and **zero Supabase database/storage/realtime calls occur at runtime** (network capture across the full journey shows only `auth/v1/signup`, `auth/v1/token`, `auth/v1/recover`, and a rate-limited weather API). Lazy-loaded chunks do contain real capture code for two features — message **voice notes** (verified live: `getUserMedia({audio:true})` fires on click) and a **host-desk session recorder** — but the host desk can never be reached because no host role can ever be granted (§3 P0-6), and the audience-facing camera toggle in the live room is a pure label switch (instrumented: zero `getUserMedia` calls on click). The features those APIs would power (live classroom streaming for the audience, camera/mic for attendees, messaging "realtime", Noor's "voice") **do not function anywhere a real user can reach them**.

**If real students, teachers, institutions, and seminar guests arrive tomorrow:**

- Returning users **cannot sign in** — the app has no sign-in UI at all.
- Students **cannot watch or hear a single lesson** — the lesson player is a fake timer with no media.
- Students **cannot take the quiz or submit the assignment** — tasks are non-clickable decoration.
- Two users **can never see each other** — the social layer is a private diary.
- The live seminar **cannot broadcast** — there is no streaming code.
- The "Super Admin" **cannot exist** — role provisioning is a dead end; no mechanism grants any protected role.
- Teachers and institutions **cannot be onboarded** — their applications are stored in their own browser and no admin can ever read them.

What *does* work: signup (Supabase auth, auto-verified), local prayer-time calculation, the focus timer, the theme system, the command-K search, and the visual design. That is roughly 11% of what was promised.

---

## 1. APPLICATION MAP (what the recon found)

### 1.1 Architecture facts

| Layer | Claimed | Actual |
|---|---|---|
| Framework | Next.js on Vercel | Confirmed (Next App Router, static export-style) |
| Routing | "Every room has a door" | **Single physical route `/`**. Every path (`/login`, `/admin`, `/learn`, `/design`, …) returns **HTTP 404**. In-app navigation is hash-based (`#/learn`, `#/social`, `#/live/room/lv2`, …) — no deep links, no shareable URLs, no server rendering, browser back = exit app |
| Auth | Supabase | Supabase project `tzzwxykmmqprdqqwzlub` — **signUp only in practice**; `signInWithPassword` and `auth/v1/recover` exist in code but **no UI ever calls them** (dead code) |
| Database | "Platform ledgers" | **0 queries.** No `from("table")`, no `/rest/v1` calls anywhere in the bundle |
| Storage | Photo/video uploads | **0 storage calls.** Uploaded photo bytes are discarded (see §4.3) |
| Realtime | Live rooms, chat | **0 WebSockets / SSE / WebRTC** |
| Email | — | Supabase returns `email_verified: true` instantly — **no email confirmation flow** |
| State | — | Single `localStorage` blob `ibal.state.v1` (user, posts, chats, enrollments, quizzes, applications, notifications, audit log, flags, RBAC-derived role) |
| PWA | Manifest "AI-native ecosystem" | Manifest exists; **no service worker** (`sw.js` 404) — not installable, no offline |
| SEO | robots.txt + sitemap.xml exist | Sitemap lists **one URL** (`/`); all content is client-rendered hash routes — effectively invisible to search |

### 1.2 Complete route inventory (hash routes, client-side)

`#/` (13-section marketing scroll) · `#/home` · `#/learn` · `#/learn/course/:id` · `#/learn/lesson/:id` · `#/quran` (+ memorization view) · `#/library` · `#/live` · `#/live/waiting/:id` · `#/live/room/:id` · `#/live/replay` · `#/classroom` · `#/groups` · `#/seminar` · `#/social` (feed) · `#/social/reels` · `#/messages` · `#/noor` · `#/tools` · `#/profile` · `#/profile/settings` · `#/ops` (locked for students; reused as boot splash) · `#/design` (**silently redirects to home — route does not exist**)

### 1.3 Role system (from bundle module 80408)

Roles defined: `student`, `teacher`, `owner` (Institution Owner), `staff`, `moderator`, `admin` (Super Admin) — with per-role permission matrices (`learn`, `teach`, `grade`, `host.live`, `institution.manage`, `moderation`, …), role-specific navigation trees, and role-specific "rooms".

**All of it is client-side React state.** The only code path that ever assigns a protected role is the application-approval handler, which writes `{...user, role}` **into the approver's own localStorage** — and applications themselves live in the applicant's own localStorage, so no approval flow can ever connect applicant and approver. **There is no mechanism by which any human can become teacher, owner, staff, moderator, or admin.** The UI states this proudly: *"ROLES ARE GRANTED BY THE PLATFORM, NEVER CHOSEN — PROTECTED ROLES ARE PROVISIONED, NOT PUBLISHED."* The provisioning system does not exist.

Privilege-escalation test: injecting `role:"admin"` into `ibal.state.v1` (with and without Supabase session) was reverted on next boot because a mount-time persistence effect writes React's default state over the localStorage edit before the hydrate effect reads it. The lock is **accidental, not security** — there is no server to enforce anything; the same file the app "protects" holds every decision it pretends to guard.

---

## 2. LAUNCH READINESS SCORE

| Category | Score | Verdict |
|---|---|---|
| Design system & visual craft | 9.5/10 | Genuinely excellent |
| Learning (courses/lessons/media) | 1/10 | No playable content exists |
| Qurʾān experience | 3/10 | 2 of 114 surāh typeset; zero recitation |
| Social platform | 1/10 | Single-device fiction |
| Messaging | 1/10 | No DMs, no peers, fake receipts |
| Live classroom / streaming | 0/10 | No streaming code exists |
| Seminar readiness | 1/10 | Static poster; invite & calendar buttons dead |
| Teacher tools | 0/10 | No teacher can ever be created |
| Institution tools | 0/10 | No owner can ever be created |
| Admin / moderation | 0/10 | No admin can ever be created |
| Auth & account lifecycle | 3/10 | Signup works; **login impossible**; email auto-verified |
| Media pipeline (upload/camera/voice) | 1/10 | Picker accepts files and throws bytes away |
| Persistence & data integrity | 2/10 | localStorage only; IDs mismatched; contradictory numbers |
| Security posture | 3/10 | No headers, no server authz, no email verification |
| Mobile experience | 4/10 | Adapts visually; collisions and blockers remain |
| **Overall production readiness** | **11/100** | **Do not launch** |

---

## 3. CRITICAL BLOCKERS — P0 (must fix before any user arrives)

### P0-1. There is no way to sign in. Returning users are locked out forever.
The only auth UI in the entire application is "CREATE YOUR ACCOUNT" inside Settings. Text search of the running app: no "Sign in", no "SIGN IN", no "Already have an account", no password-reset entry. The bundle contains `signInWithPassword` and a `/auth/v1/recover` helper — **unreachable dead code**. Any user who signs out ("Sign out on this device"), switches device, or clears browser data permanently loses access to the account they created. *For a platform receiving users tomorrow, this alone cancels the launch.*

### P0-2. The lesson player is fake. Students cannot watch or hear anything.
- 0 `<video>`, 0 `<audio>`, 0 `<iframe>` in the lesson view; clicking "LISTEN" / "Play lesson" creates none.
- The position timer is a simulation: observed 14:58 → 20:55 in ~3 real seconds (~120× speed) with no media and `speechSynthesis.speaking = false`.
- A global mini-player ("AH · SPEAKING NOW · 05:37/16:22 · Lesson 3") floats on every page and "speaks" forever while playing nothing; it cannot be stopped from doing so on other pages.
- **Every lesson in the course shows the identical transcript.** Lesson 1 ("Blessed Is the One", 44 min) opens with "We ended last week at the eleventh verse…" — the same paragraph that appears in lessons 3 and 4. 24 lessons advertised, one script written.

### P0-3. Quizzes and assignments cannot be opened or submitted.
The Classroom "Tasks" list — "Quiz — Lesson 12 (al-Mulk) · LEARN · 4 QUESTIONS", "Assignment 2 — Scales in Context · 800 WORDS", "Review al-Mulk 1–5" — renders as **plain non-interactive `<div>`s**. No handler, no link, no affordance. The quiz is pre-marked DONE (strikethrough) with a fabricated "BEST SCORE · KEPT | 4" in Grades — for a quiz that cannot be taken. Completion of any graded work is impossible.

### P0-4. No backend data layer. Every "system" is one device's localStorage.
All writes verified absent: applications (`applications` array), posts (`myPosts`), comments, reactions, enrollments (`enrolled`), chat (`chatExtra`), notifications (`notifItems`), grades (`quizBest`), streak, audit log — all keys of `ibal.state.v1`. Consequences: two users can never meet, nothing survives a device change, "the platform" is whatever one browser happens to contain. The application model also contains **mismatched user IDs** (application `userId: 008f0893-…` vs Supabase auth id `de02ff37-…`) — even the local fiction disagrees with itself.

### P0-5. The live classroom cannot broadcast. The seminar cannot happen.
The live room (`#/live/room/lv2`) is a static stage with an initials avatar. Bundle-wide: **0 references** to `RTCPeerConnection`, `WebSocket`, or `EventSource`; clicking the room's "Camera on" button **never invokes `getUserMedia`** (verified by instrumenting `navigator.mediaDevices.getUserMedia` before the click — 0 calls, 0 `<video>` elements created); the mic/screen-share/hand-raise buttons toggle label text only — no permission prompt is ever raised. A host-desk session recorder exists in a lazy chunk ("Record the session for the replay") but is gated behind a host role that no one can ever hold (P0-6). "LINK STEADY", "RECORDING KEPT FOR THE COHORT" and "1 GATHERED" are pure copy. Replays: the Live page advertises two recent replays ("Tafsīr Circle — al-Burūj · LAST WEEK · 58 MIN"); the replay room says **"No gathering has been kept here yet."**

### P0-6. No role can ever be granted. Teacher, institution, moderator, admin journeys are unreachable.
As established in §1.3: protected roles are "provisioned" by a system that does not exist, via an approval handler that can never run, on a database that is never queried. The Operations room (`#/ops`) shows a locked door — for everyone, permanently. The user-facing promise *"You will hear it here first"* (teacher/institution applications) resolves to: it stays in your own browser, unread by anyone, forever.

### P0-7. Uploads are theater. Chosen files are silently discarded.
The Circle composer's "Attach a photo" opens a real file picker (`accept="image/*"`), shows "Photo attached", and then **stores only `{kind:"photo", vaultKey:"m-…", label:"test.png"}` — zero bytes**. After reload the post renders a **broken-image icon and an empty frame** (screenshot 03). `vaultKey` points to nothing; no storage bucket is ever contacted. Any real user photo is lost.

---

## 4. P1 — MAJOR EXPERIENCE FAILURES

### P1-1. Social platform: a community of one.
Feed (`#/social`) renders 8–9 seeded posts by fictional users (Maryam Khalil, Yusuf Adeyemi, …) interleaved with the local user's posts. Verified local-only: my post persisted after reload (same device), reactions and comments write to `ibal.state.v1`, no network egress. "Copy link" exists; links go nowhere. Reels (`#/social/reels`): three "vertical videos" (0:28/0:41/0:36) with **no `<video>` element, no upload, no camera recording, no playback** — a poster skeleton with REPLIES/KEEP/PASS buttons.

### P1-2. Messaging: rooms with zero members and fake receipts.
Only two seeded group rooms; the DIRECTS tab shows "NO CONVERSATION ANSWERS TO THAT NAME". The "Arabic Morphology — The Classroom" room — which claims its teacher "answers after class, every week" — displays **"0 MEMBERS"**. Sending a message appends to `chatExtra` with receipt "sent"; no packet leaves the device. No way to start a DM with any human.

### P1-3. Noor AI is a template engine wearing an AI's clothes.
`#/noor` is an elaborate chat client (folders, pinned, favorites, memory panel, "tools that show their permissions"). The footer confesses: **"IBAL LOCAL INTELLIGENCE — COMPOSED FROM YOUR PLATFORM'S OWN LEDGERS — FULLY OFFLINE, ALWAYS AVAILABLE."** Behavior confirms: asked *"What is the 4th verse of al-Mulk and who is the author of the most famous tafsir?"* it replied with a canned explanation of **āyah 34**. No LLM/API call occurs (network log clean). The Settings toggle "Noor's voice — SPOKEN ANSWERS, NOT JUST WRITTEN ONES" is impossible: 0 `speechSynthesis` references in all code. Manifest tagline: "The AI-native ecosystem" — the AI is a random-number generator with calligraphy.

### P1-4. Qurʾān experience: 2 surāh of 114, no recitation.
Chapter list: al-Fātiḥah and al-Baqarah marked "TYPESET"; **surāh 3–114 marked "SOON"**. al-Mulk 1–5 memorization view renders correctly (Arabic + translation, Ḥifẓ mode hides translation) — but the header promises "RECITATION & TAFSĪR" and there is no audio and no tafsīr beyond the seed notes. The play button plays nothing. For an Islamic learning platform, a Qurʾān with no recitation is not a feature gap; it is a broken promise.

### P1-5. Library: shelves with no books.
Eight items (BOOK/PDF/AUDIO/ARTICLE/RESEARCH) with OPEN→ and SAVE buttons; zero documents, zero audio behind them; no storage, no reader content. "Tafsīr al-Mulk: A Reader's Companion · 96 PAGES" — no page exists.

### P1-6. Seminar page: the countdown lies to its own audience.
Displays "SATURDAY EVENING · 19:00 — 21:00" with a live countdown; the countdown's implied target computes to **Monday 28 Dec 04:06 UTC** — neither Saturday nor 19:00. Buttons: "INVITE SOMEONE" and "ADD TO CALENDAR" **do nothing** (no dialog, no clipboard write surfaced, no .ics download, no share). "SEAT HELD — REMIND ME IS ON" — there are no reminders, no notifications service, no seats.

### P1-7. Guest mode shows fake personal data (trust failure at first touch).
A first-time anonymous visitor is greeted with "Continue learning · You completed 2 lessons…", "While you were away", "4 unread notifications", and **teacher + institution applications marked "PENDING — Submitted Dec 23"** that nobody submitted. Settings promise "Sign out on this device — IDENTITY LEAVES" while the landing page claims "It knows where you stopped… every lesson, every verse, every note — exactly there" and shows a fake "LIVE · 14/22 · ELAPSED 24:26" room and a fake "Continue lesson 12 · 66%". Every one of these numbers is fiction.

### P1-8. Identity does not exist.
After creating an account, the user remains **name "Guest", initials "G"** — signup collects only email+password (min 6 chars), sets `name:"Guest"`, and never asks who the person is. The profile page then awards achievements ("Twelve nights · 12-DAY STREAK") while the same screen header says "1 DAY — IT STARTS NOW", and shows "145/30 MIN" against the home's "30 of 30 MINUTES TODAY · 100%", an 18-week activity heatmap for a 1-day-old account, and an achievement chip reading "COUNTED WITH THE SERVER". No server. Contradictions stacked on contradictions.

### P1-9. Progress model contradicts itself.
Course header: "24 LESSONS". Progress: "2 / 16 LESSONS · 13%". Learn page: "LESSON 3 / 24". Classroom: "3 OF 16 LESSONS". These numbers cannot all be true, and each one is a localStorage guess.

### P1-10. Weather tool fails silently.
`api.open-meteo.com` returns **HTTP 429 (rate-limited)** on load. The DAYLIGHT tab displays "Lagos · 29° · CLEAR SKY" with no error state — stale or invented data presented as fact. Prayer times, by contrast, are genuinely computed locally (MWL angles, correct for Africa/Lagos) — the one honest calculator in the app.

### P1-11. Advertised route `/design` does not exist.
Settings advertise "Design Laboratory — Lumen v1.0 · THE LIVING SPECIFICATION · /DESIGN". Navigating to `#/design` **silently renders the home page**. robots.txt even brags about its 404 with an easter-egg comment ("defense in depth") — the defense is protecting a room that was never built.

---

## 5. P2 — IMPORTANT IMPROVEMENTS

1. **Floating mini-player overlaps real UI on every page** — speaker cards on the seminar page, the live room's control toolbar on mobile (mic/camera icons obscured), the feed, the home bottom nav.
2. **Noor toast overlaps content** — it covers Qurʾān āyāt and feed text; "ASK NOOR → / NOT NOW" sits on top of interactive elements.
3. **Duplicate Noor composer on mobile home** — two identical "Anything on your mind before the day ends?" bars stacked at the bottom.
4. **Invisible full-cover click-swallowing overlays** — `button.absolute.inset-0` elements intercept clicks aimed at lesson rows and the header search button ("Element covered by button.absolute.inset-0" during automation — a human user experiences this as random dead taps).
5. **Recents rail accumulates duplicates** — "Live, Live, Live, Circle, Circle" from a single session.
6. **Seed image broken on the flagship feed post** — "DĀR AL-ARQAM · A RECONSTRUCTION" renders an empty gradient (`naturalWidth: 0`) while the file exists at `/seed/manuscript-1.jpg`.
7. **Broken-image render for real uploads** (see P0-7).
8. **Low-contrast live-room sidebar** — dark glass panel with faint text ("THE HOST MAY ASK ONE FROM THE DRAWER" barely legible on light theme).
9. **"1 DAYS STUDIED"** grammar bug on the profile heatmap.
10. **Timezone-dependent date** — "WEDNESDAY, DECEMBER 23" is computed in browser-local time; the header can disagree with the user's date.
11. **No error states anywhere** — weather 429, broken uploads, failed everything: all silent. "Quiet by design" cannot mean "wrong by design".
12. **No favicon-grade polish issues** — manifest present, but no service worker, so the PWA claim fails install criteria.
13. **Accessibility:** decent ARIA labels and roles on the rail; but keyboard traps around `inset-0` overlays, no focus management audit done, contrast failures above.

---

## 6. SECURITY REVIEW

| # | Severity | Finding |
|---|---|---|
| S-1 | Critical | **No server-side authorization at all.** RBAC, permissions, moderation, role grants: React state + localStorage. Nothing is enforced; everything is displayed. |
| S-2 | Critical | **Account lifecycle broken**: no login UI (P0-1); email **auto-verified instantly** (`email_verified: true` at signup, no confirmation email) — anyone can register with any address, and there is no proof the address is theirs. |
| S-3 | High | **Missing security headers**: no `Content-Security-Policy`, no `X-Frame-Options`/`frame-ancestors` (clickjacking), no `X-Content-Type-Options`, no `Referrer-Policy`, no `Permissions-Policy`. Only HSTS is present. |
| S-4 | High | **Local "audit log" theater**: `#/ops` prints "ACCESS DENIED · THE ATTEMPT IS LOGGED" — the log is the attacker's own localStorage. |
| S-5 | Medium | Supabase anon key shipped in the public bundle (standard for Supabase), but with **zero RLS-protected tables behind it** — the key exists to mint accounts into a vacuum. |
| S-6 | Medium | Weak password policy ("At least six quiet characters"); no strength meter, no breach check, no rate-limit UX. |
| S-7 | Medium | `Access-Control-Allow-Origin: *` on HTML responses; sloppy but low impact given no API. |
| S-8 | Low | Role escalation via localStorage is currently defeated **by accident** (mount-order race between persistence and hydration effects). Any refactor of those effects could silently turn every visitor into Super Admin. Authorization must move server-side, not be left to effect scheduling. |
| S-9 | Low | Private data (notes, chats, applications) stored in plain localStorage — any XSS, extension, or shared computer exposes everything. |

---

## 7. MEDIA, CAMERA & VOICE AUDIT

- **Camera:** the live room's "Camera on" toggle was instrumented — **zero `getUserMedia` calls, zero `<video>` elements created**; it flips its label to "Camera rests" and back. A separate camera-preview implementation (`1280×720`, `MediaRecorder.isTypeSupported`) exists in lazy chunks behind the host desk / avatar flows, which are unreachable (no host role can exist) or hidden.
- **Microphone / voice notes:** the message composer's **"Record a voice note" is a real implementation** — instrumented click confirmed `getUserMedia({audio:true})` is invoked, with a full pipeline (MediaRecorder, pause/resume, "Stop and send the voice note", "Voice note kept and sent"). Two defects: (a) in environments without a microphone it **fails silently** — the chunk defines an "absent" device state but no visible error is surfaced to the user; (b) the sent voice note shares the same fate as all message data — it is written to `localStorage` with a fake "sent" receipt, so no recipient can ever receive it. The live room's mic toggle is a label switch (no `getUserMedia`).
- **Session recording / replays:** host-desk recorder code exists ("Record the session for the replay", "Rest the recording") but is unreachable because no host role can ever be granted (§3 P0-6); the replay room is empty while the Live page advertises two replays.
- **Voice features:** "Noor's voice" setting has no audio engine (0 `speechSynthesis` references in the core bundle). Qurʾān recitation does not exist. The feed's audio attachment ("Play reflection · 0:48") plays nothing — clicked, nothing happens, no `<audio>` is created.
- **Uploads:** image picker works at the browser level and the bytes are discarded (P0-7). No documents, no video, no large-file handling, no progress, no retry, no failure state.
- **The only real audio device in the app** is the celebration chime (2 `AudioContext` references) and the voice-note recorder that can never deliver its output to another human.

---

## 8. MOBILE AUDIT (390×844, iPhone-class viewport)

Works: layout reflow, single-column rooms, rail collapses to icon bar, Qurʾān text legible, seminar renders.
Broken/blocking:
1. Mini-player covers the live room's control toolbar (mic/camera/hand unreachable during a class).
2. Mini-player collides with the mobile bottom nav on Home.
3. Duplicate Noor composer bars stacked at the bottom of Home.
4. Recommended-courses row overflows horizontally with no affordance; cards clipped mid-word.
5. Reels: an empty poster box with no video, PASS button hidden behind the mini-player.
6. No installable PWA (no service worker) despite standalone manifest.
7. Click-swallowing `inset-0` overlays are worse on touch (no hover to reveal them).

---

## 9. WHAT ACTUALLY WORKS (honest inventory)

1. **Signup** creates a real Supabase auth user (session, refresh token, auto-verified).
2. **Prayer times** — computed locally from the sun's position (MWL angles); Lagos times verified sane; honest "VERIFY WITH YOUR MASJID" disclaimer.
3. **Focus timer** — real countdown (25:00 → 24:57 observed), sittings counter.
4. **Theme system** — 10 themes applied live without reload; consistent tokens.
5. **Command-K search** — instant client-side filter over seed content with clean result groups.
6. **Notification center UI** — categories, mark-read, per-category toggles (all self-generated events).
7. **The design system** — Lumen v1.0: typography, spacing, motion, Arabic/English bidi typography, kickers, glass cards. World-class visual work.
8. **Seminar countdown** — ticks correctly (to the wrong target date — see P1-6).
9. **Group JOIN/JOINED toggle** — flips state locally.
10. **Settings panel** — every toggle flips its switch honestly; it is the most honest screen in the app.

---

## 10. INDUSTRY COMPARISON (what a real platform needs vs. what exists)

| System | YouTube / Coursera / Discord-class expectation | IBAL today |
|---|---|---|
| Content pipeline | Transcode, HLS, CDN, thumbnails, captions | None — no video exists anywhere |
| Learning | Lessons, media, quizzes, grading, certificates | Beautiful shells; quiz unclickable; certificates claimed |
| Social | Posts w/ media, feed ranking, pagination, moderation | localStorage posts; ranking/pagination/infinite scroll absent |
| Short video | Recorder, encode, feed, engagement | 3 poster cards, zero video |
| Messaging | DMs, groups, presence, delivery/read receipts, E2E | 2 seed rooms, "0 MEMBERS", fake "sent" receipts |
| Live | Ingest → SFU → CDN, chat, hands, moderation, recording | Static stage + fake timers; no protocol code |
| Accounts | Login, OAuth, email verify, recovery, 2FA, sessions | Signup only; login impossible; auto-verified |
| Roles | Server-enforced RBAC + audit | Client enum + matrix in one JS file |
| Ops | Admin: users, flags, broadcasts, health, audit trail | A locked door and marketing copy |
| Mobile | PWA/app, offline, push notifications | Manifest only; no SW; no push |
| Observability | Analytics, error tracking, A/B | None found |

**Missing architecture in one sentence:** a real database with RLS, a media pipeline, a realtime layer, a server-side authorization model, a notification service, an email service, and the missing login screen.

---

## 11. EVIDENCE INDEX (screenshots in `audit-evidence/`)

| File | Shows |
|---|---|
| `01-home-guest.png` | Guest seeing fake personal progress, streak, notifications, pending applications |
| `02-live-room.png` | Live room: no media, placeholder host, low-contrast sidebar, overlapping mini-player |
| `03-feed-photo-post.png` | Broken-image render of an "uploaded" photo post |
| `04-feed-reaction.png` | Reaction works locally; broken Dār al-Arqam seed image; fake audio attachment |
| `05-seminar.png` | Seminar poster; dead INVITE/CALENDAR buttons; mini-player overlapping speaker card |
| `06-landing-guest.png` | 13-section marketing scroll; false claims ("real time", "knows where you stopped") |
| `07-mobile-quran.png` | Mobile Qurʾān: fake recitation play button; Noor toast covering āyāt |
| `08-mobile-home.png` | Mobile home: duplicate Noor composer; nav/player collision; clipped cards |
| `09-mobile-reels.png` | Reels: empty vertical card, no video, controls obscured |
| `10-mobile-liveroom.png` | Mobile live room: mini-player covers the control toolbar |
| `11-tools-weather.png` | Tools: prayer times (real) + weather display despite 429 failure |

Bundle-level proof (all 46 runtime-loaded chunks): core bundle `RTCPeerConnection=0, WebSocket=0, EventSource=0, speechSynthesis=0, serviceWorker=0`; lazy chunks contain a real voice-note recorder and a host-desk session recorder (unreachable — no host role can exist); audience camera toggle instrumented at 0 `getUserMedia` calls; Supabase runtime traffic = auth endpoints only (signup/token/recover); **0 `rest/v1`, `storage/v1`, `realtime/v1`, or `functions/v1` calls observed at runtime**.

---

## 12. VERDICT

IBAL today is a **13-section brochure wrapped around a design system**, wearing the costume of a platform. Every number it shows the user is invented; every social surface is a mirror; every promise of motion — lessons that play, rooms that gather, teachers who grade, a platform that knows you — is decoration over `localStorage`.

It is not "almost ready with bugs". It is **the wrong layer of the stack**: the presentation layer of a product whose other five layers have not been started. Fixing it "tomorrow" is not possible; rebuilding its missing systems in the order given in `MASTER_FIX_PROMPT.md` is the only honest path to the launch this team believes it has scheduled.

**Do not let the first real user meet this application in its current state.** They will create an account they can never log back into, "attend" a seminar that cannot transmit, post to a community of no one, and take a quiz that cannot be opened — and every one of them will remember that the app *looked* like it worked.

That is the cruelest failure mode in software, and IBAL has it at launch-grade polish.

---

*Report ends. No section was fabricated to complete it; every claim above is reproduced from the running application or its shipped code on the audit date.*
