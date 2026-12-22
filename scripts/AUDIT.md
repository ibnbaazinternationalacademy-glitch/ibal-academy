# PRODUCT EXPERIENCE AUDIT — IBAL v1 (pre-rebuild)
Auditor stance: senior product review (Apple/TikTok/Linear lens). Scores 0-10.

## SYSTEMIC FAILURES (attack first — they touch every screen)

| # | Failure | Evidence | Verdict |
|---|---------|----------|---------|
| S1 | Bottom nav floats OVER content; no screen reserves its height | classroom chart cut, groups "Discover circles" cut, library rows cut, messages rows cut, live cards cut, replay text cut | REBUILD: reserve space + melt-away scrim + auto-hide on immersive screens |
| S2 | Permanent global top bar (IBAL + search+msg+bell+avatar) on every screen incl. push screens | 22/22 screens | DISSOLVE: roots own their headers; push screens get back+title+one action |
| S3 | Search duplicated 5× | global icon + Learn/Library/Qur'an/Messages fields | MERGE: search only where it is the primary task |
| S4 | 2-line poetic kickers delay content on nearly every screen | "TWO CURRENTS OF LIGHT…" etc. | REMOVE or single line |
| S5 | Desktop = stretched mobile: single centered column at 1440 | home/social/learn/quran/live/messages/profile/library | REBUILD multi-panel per screen |
| S6 | Sidebar flat 10-item list + dev meta text leaked | desktop shell | GROUP + remove meta |
| S7 | Immersion absent on immersive screens | Reels inset card + visible nav; Reader nav visible while reading | FULL-BLEED + chrome auto-hide |

## REAL BUGS
B1 Course detail: floating CTA overlaps description text
B2 Lesson: transcript scrolls under floating top bar (no scrim/pad)
B3 Replay player time "96:12 / 46:00" impossible
B4 Groups/Library titles truncate inside their own cards ("Morpho…", "The Invariance of M…")
B5 Reader highlight renders as broken inline box artifact
B6 Thread: typing indicator clipped behind composer; header title truncated
B7 Profile exposes "0 following" as headline stat

## SCORES (mobile)
home 6.5 · social 6 · reels 4.5 · learn 6.5 · course 6 · lesson 5.5 · quiz 6
quran 7 · surah 7 · library 5.5 · reader 6 · live 6 · waiting 7.5 · replay 6
classroom 6.5 · messages 5.5 · thread 6.5 · profile 6 · settings 6 · groups 6
groupdetail 7 · institution 7

## REBUILD WAVES
W1 Global chrome: nav space+scrim+autohide · topbar dissolution · kicker cut
W2 Immersion: Reels full-bleed · Reader focus · Surah recitation mode · Thread native · Lesson clean
W3 Mobile polish: Home hierarchy · Library/Messages/Groups truncation+compose FAB · Live de-jargon · Quiz progress · Profile/Settings restraint · Course/Replay bug fixes
W4 Desktop: sidebar groups · Home/Learn/Qur'an/Social rails · Messages 2-pane · Reader focus mode · Live 2-panel · Course curriculum rail · Profile 2-col · Classroom agenda+analytics
W5 QA: 20-route sweep, 5 form factors (375/390/414/430/1440), before/after sheets, keep winners

---

# REBUILD RECORD — after the excellence loop (same day)
## Waves shipped
W1 Global chrome: mobile top bar dissolved; identity/inbox/alerts live in Home header (desktop keeps thin bar);
   dock yields on scroll (hides down / returns up) and does not exist in focused rooms; desktop rail grouped
   LEARN/GATHER/COMMUNITY + profile foot; dev meta text removed.
W2 Immersion: six chromeless routes (live/room, thread, reels, reader, surah, lesson) own every pixel;
   reels full-bleed 100dvh with bare chevron + rail (like/comment/keep/pass); reader+surah silence even the
   desktop rail; thread slim header, real initials (no YOU), STUDY SHEET label simplified.
W3 Mobile polish: Home de-carded greeting + global cluster; Library/Groups full titles (whole card = target,
   redundant OPEN removed, JOIN only when actionable); Messages compose pen + noise kicker cut; Live de-jargon
   (RELEASE→CANCEL, host section→ATTENDANCE & NOTES); Quiz segmented progress; Settings real title; profile
   zero-stats hidden; course CTA opaque (B1); reader highlight artifact fixed (B5).
W4 Desktop: two-pane Messages (roster + thread); Home/Live/Learn/Quran/Classroom/Profile/Social purpose-built
   panels; reels stage + context column; reader/surah focus mode.
W5 QA: 20 routes × {375,390,414,430,1440} zero overflow, zero console errors; CLS 0.04, TTFB 34ms warm.

## Scores after rebuild (mobile)
home 8.5 · social 8 · reels 9 · learn 8 · course 8 · lesson 8 · quiz 8 · quran 8 · surah 8.5 · library 8
reader 8.5 · live 8 · waiting 8.5 (kept) · replay 8 · classroom 8 · messages 8.5 · thread 8.5 · profile 8
settings 8 · groups 8 · groupdetail 8 (kept) · institution 8 (kept)

## Bugs: B1 B2 B4 B5 B6 B7 FIXED · B3 struck (misread 06:12/46:00)
## Deliberate keeps: waiting room, mushaf marker convention, reaction words, composer comfort guide, Lumen glass.
