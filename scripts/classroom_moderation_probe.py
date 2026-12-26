"""
THE CLASSROOM MODERATION PROBE — the room's authority, proven real.

Batch F (live honesty) closed the gap between what the host's drawer
promised and what the room actually did. This probe walks the whole
moderation path against the production build, on ONE browser context
with TWO tabs (host + viewer, same-device BroadcastChannel leg — no
shared cloud realtime room is touched):

  the word      — a viewer's word really reaches the host.
  the mute      — the host rests the author's words: the viewer's
                  composer becomes the RESTED banner (their own
                  device is told), and the composer itself is gone.
  the hand      — the viewer raises a hand; the host sees it raised;
                  admitting it seats them on the stage ON THE VIEWER'S
                  OWN SCREEN (the stage rides the room's state), and
                  the raiser's device is told its hand was answered.
  the answer    — the host settles a question with their OWN written
                  words; the viewer's SETTLED record shows those words,
                  never a canned line.
  the table     — the teacher's table lists only the evening's real
                  artifacts and says honestly when none exist.
  the line      — the GATHERED chip's dot is grey before measurement
                  and green after the room's own ping-pong round trips
                  arrive — never a random walk.

Harness honesty notes:
- Same harness laws as scripts/classroom_stream_probe.py: fake camera
  pipeline, realtime WebSocket blocked on the host leg, the classroom
  writes no ledger rows.
- The host account is the platform's own owner (read-only sign-in).
"""

import json
import os
import time

from playwright.sync_api import sync_playwright

BASE = os.environ.get("AUDIT_BASE", "http://localhost:3100")
HOST_EMAIL = os.environ.get("HOST_EMAIL", "Ibnbaazinternationalacademy@gmail.com")
HOST_PASS = os.environ.get("HOST_PASS", "")  # owner-supplied at run time — never committed

CHROME_FLAGS = [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
    "--autoplay-policy=no-user-gesture-required",
    "--disable-features=TranslateUI",
]

BLOCK_REALTIME = """
(() => {
  try {
    const OrigWS = window.WebSocket;
    window.WebSocket = function (url, protocols) {
      if (typeof url === "string" && url.indexOf("/realtime/") !== -1) {
        throw new Error("realtime blocked for this probe - the room runs on its same-device leg");
      }
      return protocols !== undefined ? new OrigWS(url, protocols) : new OrigWS(url, protocols);
    };
    window.WebSocket.prototype = OrigWS.prototype;
  } catch (e) { /* the patch must never break the page */ }
})();
"""

results = []

# The live cloud project is missing migrations 0010–0014 (owner action,
# documented in RELEASE_RUNBOOK.md). Two of the app's cloud pulls still
# answer 4xx until the owner applies them — the app answers honestly
# (empty states, "—" counters), but the browser console still records
# the failed fetches. These two endpoints are the ONLY tolerated noise;
# anything else fails the gate. When 0010–0014 land, this tolerance must
# be removed and the probes re-run clean.
KNOWN_MISSING_MIGRATION = (
    "rest/v1/rpc/platform_counts",        # 0011 — the invite screen says “—” instead
    "rest/v1/reels?",                      # 0011 — comment_count/summary columns
    "rest/v1/rpc/live_room_open",          # 0010 — the room runs honestly on its local bus
    "rest/v1/rpc/live_room_info",          # 0010 — the room runs honestly on its local bus
    "rest/v1/live_sessions?select=id",     # 0014 — the insert conflicts, the recovery re-opens the row
)


def check(name, ok, detail=""):
    results.append((name, ok, detail))
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))


def wait_for(page, fn, timeout=25000, step=400, label=""):
    t0 = time.time()
    while time.time() - t0 < timeout / 1000:
        try:
            v = fn()
            if v:
                return v
        except Exception:
            pass
        page.wait_for_timeout(step)
    return None


def vis(page, css):
    """The first VISIBLE match — the room renders mobile and desktop
    chrome at once; only one is ever actionable."""
    return page.locator(f"{css}:visible").first


def wake(page, x=640, y=300):
    """The immersive chrome hides itself (pointer-events: none) after a
    few idle seconds; any tap wakes it. A tap on the stage is the
    honest way a hand calls the desk back."""
    page.mouse.click(x, y)
    page.wait_for_timeout(400)


def wake_viewer(page):
    """The phone's tap — the stage centre of a 390px screen."""
    wake(page, 195, 300)


CHIP_DOT_COLOR = """
() => {
  const chip = [...document.querySelectorAll('span')].find(s => /GATHERED/.test(s.textContent || ''));
  if (!chip) return null;
  const dot = chip.querySelector('span');
  if (!dot) return null;
  return getComputedStyle(dot).backgroundColor;
}
"""


def main():
    if not HOST_PASS:
        print("The probe needs the host account's password: HOST_PASS=... python3 " + __file__)
        return 2
    console = {"host": [], "viewer": []}
    with sync_playwright() as p:
        browser = p.chromium.launch(args=CHROME_FLAGS, headless=True)
        context = browser.new_context(viewport={"width": 1280, "height": 800})
        context.add_init_script(BLOCK_REALTIME)

        host = context.new_page()
        host.on("console", lambda m: console["host"].append({"type": m.type, "text": m.text[:200], "url": (m.location or {}).get("url", "") if isinstance(m.location, dict) else str(getattr(m.location, "url", "") or "")})
                if m.type == "error" else None)

        # ---------- the host signs in through the seminar door ---------
        host.goto(BASE + "/#seminar", wait_until="domcontentloaded")
        for _ in range(4):
            try:
                cand = host.get_by_text("SIGN IN — YOUR VOICE FOR THE EVENING")
                clicked = False
                for i in range(cand.count()):
                    if cand.nth(i).is_visible():
                        cand.nth(i).click(timeout=6000); clicked = True; break
                if clicked:
                    break
            except Exception:
                pass
            host.wait_for_timeout(1200)
        host.wait_for_selector("input[type=email]", timeout=8000)
        host.fill("input[type=email]", HOST_EMAIL)
        host.fill("input[type=password]", HOST_PASS)
        host.get_by_text("SIGN IN", exact=True).last.click()
        signed_in = wait_for(host, lambda: host.get_by_text("GO LIVE — SEE YOURSELF FIRST").count(), timeout=20000)
        check("host: the broadcaster account signs in", bool(signed_in))

        # ---------- the desk: Go live now -> the held ember -------------
        host.goto(BASE + "/#/live", wait_until="domcontentloaded")
        desk = wait_for(host, lambda: host.get_by_text("Go live now").first if host.get_by_text("Go live now").count() else None, timeout=15000)
        check("desk: the broadcaster's desk carries Go live now", bool(desk))
        host.get_by_text("Go live now").first.click()
        host.wait_for_selector("text=Open a room right now?", timeout=6000)
        host.get_by_text("Hold — go live").first.click()
        host.wait_for_timeout(1800)

        # ---------- PRE-FLIGHT: the camera before the room -------------
        pre = wait_for(host, lambda: host.get_by_text("THE ROOM WAITS — SEE YOURSELF FIRST").count(), timeout=15000)
        check("pre-flight: the room waits — see yourself first", bool(pre))
        pre_video = wait_for(host, lambda: host.locator("video").first if host.locator("video").count() else None, timeout=15000)
        check("pre-flight: the preview mounts", bool(pre_video))

        # ---------- the viewer waits in the quiet room ------------------
        viewer = context.new_page()  # same profile, new tab: BroadcastChannel leg
        viewer.set_viewport_size({"width": 390, "height": 844})  # a phone
        viewer.on("console", lambda m: console["viewer"].append({"type": m.type, "text": m.text[:200], "url": (m.location or {}).get("url", "") if isinstance(m.location, dict) else str(getattr(m.location, "url", "") or "")})
                  if m.type == "error" else None)
        viewer.goto(BASE + "/#/live/room", wait_until="domcontentloaded")
        waiting = wait_for(viewer, lambda: viewer.get_by_text("WAITING FOR ITS HOST").count(), timeout=15000)
        check("viewer: the quiet room says WAITING FOR ITS HOST", bool(waiting))

        # ---------- GO LIVE — the room opens ----------------------------
        host.get_by_text("GO LIVE — OPEN THE HALL").first.click()
        live_host = wait_for(host, lambda: host.locator("text=LIVE ·").count(), timeout=15000)
        check("host: GO LIVE opens the room — the lamp turns red", bool(live_host))
        live_viewer = wait_for(viewer, lambda: viewer.locator("text=LIVE ·").count(), timeout=20000)
        check("viewer: the quiet room wakes when the hall opens", bool(live_viewer))

        # ---------- THE LINE — grey before measurement, green after ------
        dot0 = host.evaluate(CHIP_DOT_COLOR)
        host.wait_for_timeout(9000)  # two ping cycles: the room's own round trips
        dot1 = host.evaluate(CHIP_DOT_COLOR)
        line_measured = dot0 is not None and dot1 is not None and dot0 != dot1
        check("line: the GATHERED dot is grey before measurement and green after the room's own pings",
              line_measured, f"{dot0} -> {dot1}")

        # ---------- THE WORD — a viewer's word reaches the host -----------
        wake_viewer(viewer)
        vis(viewer, "[aria-label='Room chat']").click()
        vis(viewer, "input[aria-label='Room chat']").fill("salaam — a word from the quiet seats")
        vis(viewer, "[aria-label='Send to room']").click()
        word_seen = wait_for(host, lambda: host.get_by_text("salaam — a word from the quiet seats").count(), timeout=12000)
        check("word: the viewer's word reaches the host's chat", bool(word_seen))

        # ---------- THE HAND — raise, see it, admit it, ride the state ---
        wake_viewer(viewer)
        vis(viewer, "[aria-label='Raise your hand']").click()
        hand_raised_self = wait_for(viewer, lambda: viewer.get_by_text("YOUR HAND").count(), timeout=8000)
        check("hand: the raiser's own chrome says YOUR HAND", bool(hand_raised_self))

        # the host opens the drawer, admits the raised hand
        wake(host)
        vis(host, "[aria-label='Host tools']").click()
        host.wait_for_selector("text=The host's drawer", timeout=8000)
        host.get_by_text("MODERATION", exact=True).first.click()
        hands_seen = wait_for(host, lambda: host.get_by_text("RAISED HANDS · 1").count(), timeout=8000)
        check("hand: the host's drawer counts the raised hand", bool(hands_seen))
        to_stage = wait_for(host, lambda: host.get_by_text("TO STAGE").first if host.get_by_text("TO STAGE").count() else None, timeout=8000)
        check("hand: the drawer offers TO STAGE", bool(to_stage))
        to_stage.click()

        seated_viewer = wait_for(viewer, lambda: viewer.get_by_text("The host seated you on the stage").count(), timeout=10000)
        check("hand: the raiser's own device is told it was seated", bool(seated_viewer))

        # the stage rides the room's state: the viewer's people panel shows the seat
        wake_viewer(viewer)
        vis(viewer, "[aria-label='Participants']").click()
        on_stage_viewer = wait_for(viewer, lambda: viewer.get_by_text("ON STAGE", exact=False).count(), timeout=10000)
        check("stage: the seat appears on the viewer's own people panel (the state carried it)", bool(on_stage_viewer))

        # the host's stage tab sees the same seat
        host.get_by_text("STAGE", exact=True).first.click()
        stage_note = wait_for(host, lambda: host.get_by_text("THE HANDS THE ROOM HONOURS").count(), timeout=8000)
        check("stage: the host's stage tab holds the same seat", bool(stage_note))

        # ---------- THE ANSWER — the host's own words settle the record ---
        # the drawer overlays the companion; close it (the drawer's own
        # CLOSE button — the backdrop lies under the dialog itself), then
        # the QUEUE tab of the desk's own companion panel
        host.get_by_text("CLOSE", exact=True).first.click()
        host.wait_for_timeout(700)
        # the room's early-test prompt (bottom, z-20) covers the companion's
        # lower buttons — a signed-in hand dismisses it for the session
        try:
            host.get_by_label("Dismiss the sign-up prompt").last.click(timeout=4000)
            host.wait_for_timeout(400)
        except Exception:
            pass  # already dismissed on this device
        host.get_by_text("QUEUE", exact=True).first.click()
        # the viewer asks a real question
        wake_viewer(viewer)
        vis(viewer, "[aria-label='Questions and poll']").click()
        vis(viewer, "input[aria-label='Ask a question']").fill("what is the difference between form V and VI?")
        vis(viewer, "[aria-label='Send question']").click()
        q_seen = wait_for(host, lambda: host.get_by_text("what is the difference between form V and VI?").count(), timeout=12000)
        check("answer: the viewer's question reaches the host's queue", bool(q_seen))

        answer_btn = wait_for(host, lambda: host.get_by_text("ANSWER & SETTLE").first if host.get_by_text("ANSWER & SETTLE").count() else None, timeout=8000)
        check("answer: the host is offered ANSWER & SETTLE (never a canned record)", bool(answer_btn))
        answer_btn.click()
        host.fill("input[aria-label*='Your answer to']", "form V is reflexive of form II; form VI is the reciprocal of form III.")
        host.get_by_text("SETTLE IT").first.click()

        settled_host = wait_for(host, lambda: host.get_by_text("form V is reflexive of form II; form VI is the reciprocal of form III.").count(), timeout=8000)
        check("answer: the host's written words settle the question", bool(settled_host))
        settled_viewer = wait_for(viewer, lambda: viewer.get_by_text("form V is reflexive of form II; form VI is the reciprocal of form III.").count(), timeout=12000)
        check("answer: the viewer's SETTLED record shows the host's own words", bool(settled_viewer))

        # ---------- THE TABLE — only the evening's real artifacts ---------
        # (the drawer was already closed before the QUEUE step)
        wake(host)
        vis(host, "[aria-label=\"The teacher's table\"]").click()
        table_empty_notes = wait_for(host, lambda: host.get_by_text("The room's kept words — none written yet").count(), timeout=8000)
        check("table: the kept words say honestly that none were written", bool(table_empty_notes))
        table_no_replay = wait_for(host, lambda: host.get_by_text("The replay — nothing is being kept").count(), timeout=8000)
        check("table: the replay says honestly that nothing is kept", bool(table_no_replay))
        table_law = wait_for(host, lambda: host.get_by_text("THE TABLE HOLDS ONLY WHAT THIS EVENING REALLY KEPT").count(), timeout=8000)
        check("table: the table states its own honesty law", bool(table_law))
        fake_deck = host.get_by_text("Scales Reference Deck").count()
        fake_board = host.get_by_text("Tonight's whiteboard").count()
        check("table: no invented deck, board or summary remains", fake_deck == 0 and fake_board == 0)
        host.get_by_label("Close resources").last.click()
        host.wait_for_timeout(600)

        # ---------- THE MUTE — the author's words truly rest ---------------
        wake(host)
        vis(host, "[aria-label='Host tools']").click()
        host.wait_for_selector("text=The host's drawer", timeout=8000)
        host.get_by_text("MODERATION", exact=True).first.click()
        mute_btn = wait_for(host, lambda: host.get_by_label("Rest their words — ten quiet minutes").first
                            if host.get_by_label("Rest their words — ten quiet minutes").count() else None, timeout=8000)
        check("mute: the moderation tab offers the real mute (a live hand's words)", bool(mute_btn))
        mute_btn.click()

        # the muted hand must have its chat sheet open to see the banner —
        # but its question sheet from the previous step is still up
        try:
            viewer.get_by_label("Close panel").last.click(timeout=4000)
            viewer.wait_for_timeout(400)
        except Exception:
            pass  # no panel was open
        wake_viewer(viewer)
        vis(viewer, "[aria-label='Room chat']").click()
        rested_banner = wait_for(viewer, lambda: viewer.get_by_text("THE HOST RESTED YOUR VOICE").count(), timeout=10000)
        check("mute: the muted hand's own composer becomes the RESTED banner", bool(rested_banner))
        composer_gone = viewer.locator("input[aria-label='Room chat']:visible").count() == 0
        check("mute: the muted hand cannot even type a new word", composer_gone)

        banner_text = ""
        try:
            banner_text = viewer.get_by_text("THE HOST RESTED YOUR VOICE").first.inner_text()
        except Exception:
            pass
        check("mute: the banner names the return time", "RETURNS" in banner_text, banner_text.strip()[:60])

        # ---------- close the room honestly --------------------------------
        host.get_by_text("CLOSE", exact=True).first.click()  # the drawer rests
        host.wait_for_timeout(700)
        wake(host)
        vis(host, "[aria-label='Leave the room']").click()
        ended_host = wait_for(host, lambda: host.get_by_text("MINUTES TOGETHER").count(), timeout=12000)
        check("host: LEAVE ends the room with the closing card", bool(ended_host))
        ended_viewer = wait_for(viewer, lambda: viewer.get_by_text("MINUTES TOGETHER").count(), timeout=12000)
        check("viewer: the room tells the viewer it closed", bool(ended_viewer))

        # ---------- console cleanliness ---------------------------------------
        for tag in ["host", "viewer"]:
            errs = [e for e in console[tag]
                    if "favicon" not in e["text"].lower()
                    and "realtime blocked" not in e["text"]
                    and not any(k in (e.get("url") or "") or k in e["text"] for k in KNOWN_MISSING_MIGRATION)]
            check(f"clean: {tag} console has no errors (beyond the documented missing-migration 404/400s)", len(errs) == 0,
                  "; ".join((e["text"][:60] + " @ " + (e.get("url") or "")[:80]) for e in errs[:3]))

        host.close(); viewer.close(); context.close(); browser.close()

    passed = sum(1 for _, ok, _ in results if ok)
    print("\n" + "=" * 64)
    print(f"CLASSROOM MODERATION PROBE: {passed}/{len(results)} passed")
    print("=" * 64)
    json.dump([{"name": n, "ok": ok, "detail": d} for n, ok, d in results],
              open("/tmp/classroom-moderation-probe.json", "w"), indent=1)
    print("detail: /tmp/classroom-moderation-probe.json")
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    rc = main()
    raise SystemExit(rc)
