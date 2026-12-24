# IBAL HOSTILE PRODUCTION AUDIT — Certification Record

### Wave 3: December 24, 2026 · The De-fabrication Sprint

> I assume this feature is broken until I prove otherwise.
> Never claim something works. Prove it.

Method: live backend forensics (Supabase Management API + authenticated REST + raw Realtime WebSockets), two isolated browser profiles ("devices") against the production origin, real accounts, real writes, real deletes. Every claim below carries its evidence. Where the harness itself was wrong, that is recorded too.

---

## 1. Integration audit — every connection, proven or honestly bounded

| Connection | Verdict | Evidence |
| --- | --- | --- |
| Supabase Auth | **PROVEN** | Two real signups on production this wave (A + B); JWT issued; rate limiter never tripped |
| Supabase Database (REST + RLS) | **PROVEN** | conversations INSERT 201, conversation_members 201, messages 201 — the "schema drift blocker" of Wave 2 was the wave's own probe bug (a readonly `UID` bash variable put `"1001"` in `created_by`; the 403/400 never was a policy failure) |
| Supabase Storage | **PROVEN** | Full round trip on `chat-media`: upload 200 → authenticated download 200 (md5 identical: `9ed333ca…`) → anon download denied → delete 200. Path law: `{user_uid}/{conversation_uuid}/file`, membership-checked by RLS |
| Supabase Realtime | **PROVEN** | Raw WebSocket cross-socket relay first (two sockets, one broadcast each way); then in-app: DM words and live-room events cross devices in production |
| Cloudflare API | **VALID, honest boundary** | `GET /accounts/{id}` → `success: true` with Bearer format (the earlier confusion was `/user/tokens/verify`, which rejects account-scoped tokens by design). R2 activation: **not enabled on the account** — proven three ways (API 10042 on bucket list, 10042 on bucket create, and the S3 endpoint refuses TLS at Cloudflare's edge while the generic `r2.cloudflarestorage.com` handshake completes). One owner dashboard action activates it; the S3 keys stand ready |
| Vercel | **PROVEN** | Three production deployments this sprint (`whoami` → `berikisusani-9954`), verified live each time |
| Live rooms | **PROVEN CROSS-DEVICE** | See §3 |

## 2. The de-fabrication — what was removed

The platform no longer fabricates a world. Every dataset that pretended to be real was removed or isolated:

- **Seed faculty (PEOPLE), catalog (COURSES, MULK_LESSONS, COURSE_COVERS), the seeded Circle (POSTS), the schedule (LIVE), host events (HOST_EVENTS), library shelf (LIBRARY), shorts (REELS), study circles (GROUPS), the institution (INSTITUTION), classroom tasks (STUDENT_TASKS), transcripts and quizzes, ops fictions (PLATFORM_USERS, MOD_QUEUE, SECURITY_SIGNALS, PLATFORM_METRICS_7D, AUDIT_SEED, REFERRAL_STATS)** — all emptied. Screens now render honest empty states ("The catalog opens with the first real course", "The Circle is quiet", "No institution is hosted yet").
- **The live room's fabricated interior** — CHAT_SEED (6 pretend messages), SEATS_SEED (4 pretend stage seats), HANDS_SEED, POLL_SEED (123 invented votes), the "34 gathered" featured-room count, the "KEPT · 14:25" pretend history — all gone. An empty room says it is empty.
- **Fabricated streak claims** ("twelve nights now" on lesson completion, "Twelve nights into al-Mulk" whispers, invented revision notes in the lesson margin) — replaced with record-true language.
- **Onboarding's pretend institutions** (three banner options for academies that do not exist) — removed; the choice is honest.
- **The landing page's invented "LIVE · 14/22" badge** — replaced by the real seminar's card.
- **Kept, honestly**: the SEMINAR (the one real event — today, 19:00), the Qurʾān corpus, UI affordances (sticker phrases, invite copy templates, achievement definitions gated on the account's own record — verified: `streak.current`, certificates, quizBest, lessonsDone, myPosts), and the design lab's LAB bench — isolated behind the gated, noindexed `/design` route and labeled as a bench.

## 3. The live room is real across devices — today's seminar, verified

The live bus gained a second leg: every event now travels on BroadcastChannel (same device) AND Supabase Realtime broadcast (cross device), stamped with a unique id so a receiver that sees the same event twice counts it once.

Proven in production, two isolated browser profiles, both on the seminar room `#/live/room/seminar`:

| Proof | Result |
| --- | --- |
| Host opens the room (teacher role provisioned server-side) | "LIVE · 00:07" on the host |
| Second device joins LATER | Receives the open state within seconds — "LIVE · 00:08" (a real bug was found and fixed here: the host announced the open state only once, so late joiners never learned the room was live; the host now re-announces on every heartbeat) |
| Chat cross-device | B: "Salam from device B…" → arrived in A's chat live, no reload; A: "Wa alaikum salaam from device A…" → arrived in B's chat live |
| Presence | "2 GATHERED" on BOTH devices — real heartbeats, honestly counted |

## 4. Bugs found by this wave's attack (found → fixed → redeployed → re-attacked)

1. **Decorative overlays intercepted clicks** — the live room's grain/gradient layers had `pointer-events: auto` and sat on top of the Host tools button; a real user's click would have landed on nothing. Fixed (pointer-events-none on decorative layers + the canvas made display-only), deployed, re-attacked: Host tools opens.
2. **Late joiners never saw an open room** (§3) — the state announce loop ran only for joiners, never the host. Fixed and re-proven (the late joiner now catches the LIVE state within one heartbeat).
3. **The Wave 2 "conversations schema drift" blocker was a harness bug** — the readonly `UID` bash builtin. The messaging server path was never broken. Recorded so it is never repeated.

## 5. The residue cleanup (the server now holds only real things)

The audit waves left residue: 61 test accounts, 13 marker posts, probe conversations, one probe application. All deleted (posts → comments → likes → messages → members → conversations → applications → profiles → auth.users, in FK order).

**Final server state: 4 auth users, 4 profiles, 1 post** — a real user's own word ("MASHALLAH SERVERS ONLINE"). Verified an authenticated reader sees exactly that post through RLS; anonymous visitors see an honest quiet Circle.

## 6. Regression record

- Desktop production sweep: **19/19 routes, zero console errors**.
- Mobile production sweep (390×844): **13/13 routes, zero horizontal overflow, zero console errors**.
- Cross-account social (post → comment → read-back) and bidirectional DMs: re-proven after the cleanup deployment.
- tsc clean; build 208 kB first load; deployed to `https://ibal-academy.vercel.app`.

## 7. Honest boundaries, stated

- **Guest/anonymous visitors see no server posts** — RLS decides; the Circle says it is quiet rather than pretending.
- **The seminar room's audio/video media path** (getUserMedia capture, recording) is host-device-captured and vault-kept; there is no server media relay — the room's words, presence, state and reactions are what cross devices today. Nothing pretends otherwise.
- **R2 remains one owner-side dashboard action away**; the media pipeline runs on the proven Supabase Storage (9 buckets, RLS-gated paths) until then.
- **Today's seminar runs on a room proven across devices**: chat, presence, reactions, host authority, live state. The words are real; the count is real; the door is open.

*Every claim above was reproduced against the running production system this session. Where a thing could not be proven, it is written as a boundary, not as done.*
