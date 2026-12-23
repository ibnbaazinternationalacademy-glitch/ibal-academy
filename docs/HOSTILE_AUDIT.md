# IBAL HOSTILE PRODUCTION AUDIT — Certification Record
### Date: December 24, 2026 · Target: https://ibal-academy.vercel.app (the running application, not the code)

> I assume this feature is broken until I prove otherwise.

Method: a real headless browser driven against the production origin, clicking what a user clicks, feeding what a user feeds, reloading, wiping, disconnecting, thrashing. Every defect below was found live, fixed in code, redeployed, and re-attacked until it stopped breaking. False accusations against the app are labeled as such — the audit's own harness had bugs, and they are recorded too.

---

## 1. Defects found in production, fixed, re-verified live

### The live room lied about everything (7 defects, all fixed — commit a18be5b)

| # | The lie | The proof | The fix |
| --- | --- | --- | --- |
| 1 | Every door led to the same room — entering "Fiqh of Zakāh (Kamal Rahman)" opened a room titled "Halaqah — Arabic Morphology (Maryam Khalil)" | Entered tonight's Fiqh session on production; the stage showed a different host and a different title | Session identity travels the route now: `#/live/waiting/:id → #/live/room/:id`; stage identity derives from the chosen session |
| 2 | Every session shared one broadcast channel (`main-hall`) | Read the bus join: hardcoded id; two teachers would have shared one hall | One channel per session: `live:${session.id}` |
| 3 | "34 GATHERED" shown on rooms nobody opened | The count was a literal `: 34` fallback | Real bus presence only; a closed room says 1 — just you |
| 4 | A pulsing red "LIVE · 14:25" lamp on a room that never started | The clock was a literal `862` seed | Lamp: red LIVE only when the room breathes; `KEPT ·` for the one featured gathering whose history the platform actually keeps; `QUIET ROOM` otherwise |
| 5 | The waiting room invented presence with `Math.random()` and ran a fake 45-second "SECONDS TO THE DOOR" countdown for a session at 20:30 | Random walk in the interval; countdown theater | Countdown removed; the door's true hour ("TONIGHT · 20:30") is told; "THE ROOM SEATS WHEN THE DOOR OPENS" |
| 6 | The ending invented achievements: minimum 9 "key points", a hardcoded 3 notes, minimum 1 minute | `Math.max(9, …)`, `notes={3}` | Real counters walk home from their panels: reactions actually fired, notes actually written (`onCount`), minutes actually together — verified live as `0 · 0 · 0` after leaving a quiet room untouched |
| 7 | A seeded notebook fabricated notes for every user | `NOTES_SEED` fallback | Seed removed — notes begin empty and honest |

Kept-history preserved: the featured weekly halaqah (lv1) still renders its genuinely kept history — Maryam, the تَفَاعَلَ pin, the recorded house of 34 — now under an honest `KEPT` lamp, never a fake LIVE.

### The circle could not delete its own words (fixed — commit 4c7038f lineage)

- **Found:** a student's "More options" menu offered copy/save/"not interested" — but no delete. Students must be able to take back their own words.
- **Fix:** `removeMyPost` in the store (post + its comments cascade; no one else's words touched), gated menu item `Delete this post` visible only on the author's own cards.
- **Re-attacked live:** posted, deleted, store and feed both clean, comments gone with it.

### The comment ledger could sleep (fixed)

- **Found:** the debounced persistence effect's dependency array omitted `comments` — a lone comment could sit in memory with no flush scheduled. The `pagehide`/`visibilitychange` safety net caught it in testing, but the gap was real.
- **Fix:** `comments` added to the flush dependencies. Verified: comment → reload → still there (inside the open thread).

### The vault could be poisoned (probed, hardened by proof)

- A hostile external `indexedDB.open` without the app's upgrade handler creates an empty database that would silently break the `media` store. Result in the app: **no crash** — `vaultPut` catches the missing store, returns null, and the composer says honestly: *"The photo could not be kept on this device — the post was not sent half-kept."* The poisoned database was removed during the audit; the app recreates it with its own stores. Failure path proven honest.

---

## 2. What was attacked and held

Every item below was verified against the live origin, this session, by a real browser:

**Entry & identity** — theme picker applies + persists across reload (light/paper/ocean/royal; OLED = default absence of attribute, correct). Full 13-step onboarding walked to a personalized home ("Good evening, Yusuf."). Real Supabase signup end-to-end (session token live in storage; the code's both paths — instant session vs. confirmation letter — handled honestly). Validation gates fire on bad email and short password with the exact promised lines. Reload mid-journey: state returns; route restored.

**Learn pillar** — course → lesson → bookmark → "Mark lesson complete" → auto-advance to lesson 2 → quiz driven through all 4 questions → honest 0/4 ("Close — one more reading", with a Noor re-reading pointer) → score persisted. Post-reload: lesson 1 shows "✓ DONE". Qurʾān: surah opens with real Arabic, translation hide/show works, Ḥifẓ blind mode engages. Library: reader opens, save persists, "SAVED" filter chip present.

**Live pillar (after the fixes)** — honest waiting room → early entry allowed → the room is the session I chose → chat send renders with the YOU tag → leave → truthful ending → cross-tab realtime proven (second browser tab, same room, message crossed live over BroadcastChannel).

**Circle & messages** — 13,200-character RTL + Arabic + emoji post published intact (13,199 stored), no crash, no truncation; comment posted and persisted; save toggles; delete works; message sent in a thread persisted across reload with the thread route restored.

**Noor** — answers cite their composition ("How this was composed — …"); unknown questions refused with the honest map instead of improvisation; the daylight tool computed Lagos prayer times on-device (solstice-plausible: Fajr 05:39 · Maghrib 18:39); memory panel states its 4 lines and governance.

**Adversarial battery** — offline: the veil appears ("THE ROAD IS DOWN — EVERYTHING WRITTEN IS KEPT") and recovery speaks once ("The light returned — where you left off is kept"). Bad routes fall home without a crash. Full storage wipe reboots into onboarding cleanly, no `undefined`, no error. Sixteen routes hammered in rapid succession: zero page errors, zero console errors.

---

## 3. What the audit could not drive (harness limits, stated as such)

- **The native file-picker handoff**: `pickFiles` creates a transient `<input type=file>` and clicks it; a headless harness cannot answer the native chooser, and the eval sandbox runs isolated (DOM patches cannot reach the page). The pipeline around it — compression (real canvas), the vault (real IndexedDB with honest failure), the post carrying `vaultKey` — was reviewed and the vault's failure path exercised. The picker itself remains verified by code-reading only.
- **Microphone recording**: no device in headless; the honest-decline path confirmed (the composer's message for a closed microphone), the MediaRecorder session itself not exercisable here.
- No defect is claimed against either; both are recorded as boundaries of this audit, not victories.

## 4. The audit's own false alarms (recorded so they are never repeated)

1. "Theme clicks are dead after reload" — measurement artifact: clicks landed before React mounted (the prerendered shell is a boot veil, honest by design; a cold user sees a breathing dot, not dead buttons).
2. "Comments vanish on reload" — the harness read the feed without opening the comments sheet; the comment was persisted and present.
3. "Onboarding is stuck at Meet Noor" — the harness's button-matching regex never matched; the step advances correctly.
4. "Post did not publish" — the harness typed into the wrong textarea (an edit box coexists with the composer in the DOM) and clicked the wrong send. The scoped retry published and persisted.
5. The vault "poisoning" was the audit's own doing — cleaned immediately, and it proved the failure path honest.

## 5. Production hygiene performed during the audit

- A deployment that accidentally aliased to the wrong project (`my-project`) was deleted; the link was re-pointed to `ibal-academy`; the production alias verified. (The stray URL now 404s; the real origin never wavered.)
- The hostile test account was removed from the production auth table — the audit leaves no residue.
- Every fix shipped through its own production deployment and was re-attacked there, not on localhost.

## 6. Verdict

The live system was the guiltiest subsystem in the platform — it presented other rooms' gatherings, invented crowds, clocks, and achievements, and fabricated urgency. It is now the most honest subsystem: the room you chose, the people actually present, the clock of reality, the ending that counts only what happened.

The Learn, Circle, Messages, Noor, entry, theme and persistence systems were attacked and did not break. The two capabilities that could not be driven headless are recorded as boundaries, not victories.

Remaining before the next recommendation: none of this audit's findings are open. The platform is ready for the next wave of real users; the next deployment recommendation stands as of the last green build.
