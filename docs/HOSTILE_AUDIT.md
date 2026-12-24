# IBAL HOSTILE PRODUCTION AUDIT — Certification Record

### Wave 2: December 24, 2026 · Target: the running application, not the code

> I assume this feature is broken until I prove otherwise.

Method: isolated browser contexts (two "devices") driven against a production build speaking to the real Supabase cloud, plus direct REST forensics with an authenticated JWT. Every claim below carries its evidence. Where the harness itself was wrong, that is recorded too — this wave's false alarms outnumber its excuses.

---

## 1. The finding that started this wave (proven live, then fixed, then re-proven)

**The platform's entire social layer was still a localStorage fiction.** Supabase carried auth and nothing else.

Evidence before the fix (production, real accounts, two isolated contexts):

| Check | Result |
| --- | --- |
| A posts a marked post | sent (lives in A's own `ibal.state.v1`) |
| **B (other context, other account) sees A's post** | **FAIL — not visible. The "community" was a mirror** |
| **Network forensics, full journey** | **0 `/rest/v1` calls** across signup + onboarding + posting |
| Server `posts` table (authenticated read) | 0 rows |
| `comments`, `conversations`, `messages`, `applications` | 0 rows |
| `profiles` | rows exist — `handle_new_user` works, but the name the user typed never reached it (email-prefix names) |

Code forensics agreed: `lib/data-core.ts` line 282 — *"a vault key now, a Storage path **later**"*; `lib/liveBus.ts` — *"the server half of this contract is Supabase Realtime"* (i.e. not connected); zero `.from()` calls in the entire client.

## 2. The fix (this wave, commit-to-commit)

A real cloud data layer (`lib/cloud.ts`) was built and the store wired to it. The UI is untouched; the engine beneath it changed:

- **Identity** — the name a hand writes at the door now travels in the signup metadata (`signUp(email, pass, name)`); the server's `handle_new_user` derives the real profile; on every boot the profile is pulled and **name + role are synced from the server**, never from the device's claim.
- **Circle** — posts, comments, reactions, likes and follows are written to the database under RLS and pulled at the door (mount) and by the hand (pull-to-refresh). Server-minted UUIDs replace client-minted ids; optimistic copies are replaced by the server's own row on ack.
- **Comments carry their author** — the sheet no longer renders every voice under the viewer's name; each comment carries `authorId / authorName / authorInitials`, mine or not.
- **Delete cascade** — an author may take back their post; the server cascade carries the comments with it (verified on both sides).
- **Photos** — self-contained verse cards travel; photographs remain on the author's device and say so ("KEPT ON ITS AUTHOR'S DEVICE") instead of a fake "KEEPING…" forever.
- **Seed voices labeled** — the Circle's fictional writers are now marked "SAMPLE VOICE" so no one mistakes them for community members.
- **Messaging (client, complete)** — a directory of real hands (server profile search), `ensureDM`, durable messages with server receipts, realtime broadcast relay between open devices, and thread resolution that no longer falls back to `CONVERSATIONS[0]` (the "every door leads to one room" bug, found still alive in messaging and killed).
- **Receipt honesty** — the 900 ms timer that upgraded "sent" → "delivered" with no server behind it (ThreadScreen, the production thread) is removed. The receipt now upgrades **only** when the server answers with its own row.
- **Security headers** — CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` added to the build (verified live on the local production server; ships with the next deploy).
- **Applications** — teacher/institution intent is written to the server's own `applications` table.
- **Likes** — the heart writes to `post_likes` under RLS.

## 3. What the re-attack proved (back-to-back, on the production build, real cloud)

Two consecutive waves, no cool-down between them — **13/13 checks per wave, zero flakes**:

```
WAVE 1  two-contexts 6/6 + circle 7/7
WAVE 2  two-contexts 6/6 + circle 7/7   (immediately after)
```

| Proof | Evidence |
| --- | --- |
| Cross-account visibility | A posts → B sees it (two isolated contexts, fresh signups), both waves |
| Comments across accounts | B comments on A's post → A reads it, under **B's own name** |
| Reactions across accounts | B loves A's post; the heart is a real `post_likes` row |
| Delete cascade | A deletes → gone from A's feed AND from B's next pull |
| Server truth | authenticated reads: posts 11 rows (this wave's words), comment 1 (cascade pruned the rest) |
| RLS law | anon: 0 rows on every table + INSERT → 401; **spoofed `author_id` → 403**; own → 201 |
| Names travel | profiles now carry "Amina Zahra"/"Bilal Karim", not email prefixes (verified in the table) |
| Routes | 19 routes, desktop: **20/20, zero console errors, zero page errors** |
| Mobile 390×844 | 10 pillars: no overflow, controls reachable, **13/13, console clean** |
| Headers | CSP et al. present on every response (local prod build) |

## 4. What the audit broke in its own harness (recorded so it is never repeated)

1. **"Anon sees 0 rows" was read as "tables empty"** — wrong: RLS hides rows from anon by design. All counts were re-taken with an authenticated JWT.
2. **"The app crashes on mobile"** — harness artifact: a zombie `next-server` from an earlier wave was serving the old chunk set; the "Application error" was a chunk-hash mismatch. Killed by port, re-ran: 13/13.
3. **"Posts never reach the server"** — true finding, but the first push attempt also failed on my own bug: `posts_insert_own` requires `author_id` on the row and supabase-js does not auto-fill it. The app's honest failure toast fired correctly *while my code was wrong*. Fixed; insert 201.
4. **"Sign-in is broken"** — false at the time of the claim: REST sign-in returned 200 repeatedly. What broke later was **Supabase's own auth rate limiter** after ~40 signups + ~25 sign-in attempts from one IP inside an hour of hostile churn. The platform surfaced it honestly ("The door is resting…") and did not fake success. This is a **positive security finding**, and it is the reason the final wave's sign-in battery shows FAILs: the auditor tripped the alarm and kept pulling it.

## 5. What is blocked, and exactly what unblocks it

1. **Conversations cannot be created — live schema drift.** Behavioral fingerprint: `posts` policy matches the migration exactly (own author 201, spoofed 403); `conversations` insert rejects **both** own and foreign `created_by` (403) — the live table has no working insert policy, an earlier draft of the schema was applied to the project. The client is correct against the documented schema; one SQL migration restores the door:

```sql
drop policy if exists conversations_insert_creator on public.conversations;
create policy conversations_insert_creator on public.conversations
  for insert to authenticated with check (created_by = public.auth_uid());

drop policy if exists conv_members_insert_creator on public.conversation_members;
create policy conv_members_insert_creator on public.conversation_members
  for insert to authenticated
  with check (
    public.is_admin()
    or exists (select 1 from public.conversations c
               where c.id = conversation_id and c.created_by = public.auth_uid())
  );
```

Requires: the Supabase Management API token (the one used for `scripts/apply-migration.py`) or a Dashboard SQL run by the owner. **Messaging's client path is complete and waits only for this.**

2. **Production deployment — no Vercel token.** The previous wave's token was deleted by credential hygiene (correctly). The build is green (tsc clean, 22.8 kB route, CSP live locally); `VERCEL_TOKEN=<token> bash scripts/vercel-deploy.sh` ships it.

3. **Learn progress is still device-local.** `lesson_completions` needs real `lessons` rows (FK) and the cloud courses table is empty; seeding content requires service-role access. Disclosed, not hidden — the progress surfaces make no server claims.

4. **Live remains same-device** (BroadcastChannel). Cross-device live needs the realtime leg the schema drift also touches; honest labels hold (`QUIET ROOM` / `KEPT`).

5. **Audit residue** — this wave's probe rows (markers "IBAL-AUDIT-MARKER-*", "CIRCLE-COMMENT-TARGET-*", one "RLS echo probe") plus 1 teacher application from the RLS probe remain on the server, invisible to the deployed build (it never reads those tables). Cleanup SQL for the owner:
```sql
delete from public.posts where body like '%probe%' or body like 'IBAL-AUDIT-MARKER%' or body like 'CIRCLE-COMMENT-TARGET%';
delete from public.applications where note is null and kind = 'teacher' and applicant_id in (select id from public.profiles where handle like 'dma-%');
```

## 6. Verdict

The gap between what the pixels promise and what the system does — the enemy this whole mission exists to fight — **was found again at the social layer and has been closed with evidence**: two humans on two devices now meet through a real database, under real RLS, with receipts only the server can mint. The route sweep is clean on desktop and mobile. The rate limiter holds under hostile load. What remains blocked is blocked by missing owner credentials, not by the application — and each block comes with its key in hand.

*Every claim above was reproduced against the running build this session. Where the claim could not be proven, it is written as blocked, not as done.*
