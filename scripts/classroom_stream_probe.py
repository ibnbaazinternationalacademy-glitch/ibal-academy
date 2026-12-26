"""
THE CLASSROOM STREAM PROBE — the flaw, proven fixed.

The flaw (owner-confirmed on /#/live/room, "WAITING FOR ITS HOST"):
no <video> element ever mounted in the room's DOM — the mihrab arch
was a static placeholder with nowhere for a host stream to attach,
and the camera switch moved nothing.

This probe walks the rebuilt flow end to end against the production
build, on ONE browser context with TWO tabs (host + guest viewer):

  pre-flight  — "Go live now" opens the CAMERA first: the host sees
                their own preview (Instagram/Google/Facebook law)
                with live mic/cam controls, before GO LIVE opens the
                room on the bus.
  the mount   — <video> elements must really mount and bind:
                videoWidth > 0, readyState >= 2, and DECODING MOVING
                FRAMES (two sample sums, different).
  the room    — GO LIVE opens the bus room; a guest tab that has
                been sitting in the honest "WAITING FOR ITS HOST"
                quiet room receives the WebRTC stream and decodes it.
  the close   — LEAVE ends the room for the host AND the viewer
                (the honest closing card).

Harness honesty notes:
- The sandbox owns no camera: Chromium's fake-device pipeline runs a
  real getUserMedia -> RTCPeerConnection -> decode; pixels synthetic.
- The Supabase realtime WebSocket is blocked from the host tab's
  init: the room runs on its same-device BroadcastChannel leg, so
  NO shared/live cloud realtime room is touched by this probe, and
  the classroom writes no ledger rows (verified in the code: no
  cloud.ts calls in LiveClassroom).
- The host account is the platform's own owner (read-only sign-in).
"""

import json
import os
import sys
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
      return protocols !== undefined ? new OrigWS(url, protocols) : new OrigWS(url);
    };
    window.WebSocket.prototype = OrigWS.prototype;
  } catch (e) { /* the patch must never break the page */ }
})();
"""

results = []

# The live cloud project is missing migrations 0010–0014 (owner action,
# documented in RELEASE_RUNBOOK.md). The endpoints below answer 4xx until
# the owner applies them; the app answers honestly in each case (empty
# states, the local-bus room, the row-reopening recovery). These are the
# ONLY tolerated console errors; anything else fails the gate. When
# 0010–0014 land, remove this tolerance and re-run clean.
KNOWN_MISSING_MIGRATION = (
    "rest/v1/rpc/platform_counts",        # 0011
    "rest/v1/reels?",                      # 0011 — comment_count/summary columns
    "rest/v1/rpc/live_room_open",          # 0010 — the room runs on its local bus
    "rest/v1/rpc/live_room_info",          # 0010
    "rest/v1/live_sessions?select=id",     # 0014 — insert conflict, recovery re-opens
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


def video_state(page, sel="video"):
    """The mount, honestly measured: existence + active dimensions + readyState."""
    return page.evaluate(
        """(sel) => {
          const v = document.querySelector(sel);
          if (!v) return null;
          return { w: v.videoWidth, h: v.videoHeight, ready: v.readyState, paused: v.paused };
        }""", sel)


def frame_pixels(page, sel="video"):
    """One decoded frame as a grayscale sum — proof of decode; two of these
    ~2s apart prove motion."""
    return page.evaluate(
        """(sel) => {
          const v = document.querySelector(sel);
          if (!v || !v.videoWidth) return null;
          const c = document.createElement('canvas');
          c.width = 48; c.height = 27;
          const ctx = c.getContext('2d', { willReadFrequently: true });
          ctx.drawImage(v, 0, 0, 48, 27);
          return ctx.getImageData(0, 0, 48, 27).data.reduce((a, p) => a + p, 0);
        }""", sel)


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
        host.goto(BASE + "/#/seminar", wait_until="domcontentloaded")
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
        host.wait_for_timeout(1800)  # the held breath (900ms) + the walk

        # ---------- PRE-FLIGHT: the camera before the room -------------
        pre = wait_for(host, lambda: host.get_by_text("THE ROOM WAITS — SEE YOURSELF FIRST").count(), timeout=15000)
        check("pre-flight: the room waits — see yourself first", bool(pre))

        def mounted():
            v = video_state(host)
            return v if v and v["w"] > 0 and v["ready"] >= 2 else None
        v0 = wait_for(host, mounted, timeout=25000)
        check("pre-flight: <video> mounts with active dimensions and readyState>0", bool(v0), str(v0))

        host.wait_for_timeout(1200)
        px1 = frame_pixels(host)
        host.wait_for_timeout(2000)
        px2 = frame_pixels(host)
        check("pre-flight: the preview decodes moving frames (the host sees themself)",
              px1 is not None and px2 is not None and px1 != px2, f"{px1}->{px2}")
        check("pre-flight: the honest label — THIS IS WHAT THE ROOM WILL SEE",
              bool(host.get_by_text("THIS IS WHAT THE ROOM WILL SEE").count()))

        # camera off -> the honest rest; on -> the preview returns
        host.get_by_label("Camera rests").last.click()
        rested = wait_for(host, lambda: host.get_by_text("THE CAMERA RESTS — YOUR VOICE AND WORDS CARRY THE ROOM").count(), timeout=8000)
        check("pre-flight: camera off is told honestly (the room keeps its voice)", bool(rested))
        host.get_by_label("Camera on").last.click()
        back = wait_for(host, mounted, timeout=15000)
        check("pre-flight: camera on returns the preview without leaving the room", bool(back), str(back))

        # ---------- the viewer waits in the quiet room -----------------
        viewer = context.new_page()  # same profile, new tab: BroadcastChannel leg
        viewer.set_viewport_size({"width": 390, "height": 844})  # a phone
        viewer.on("console", lambda m: console["viewer"].append({"type": m.type, "text": m.text[:200], "url": (m.location or {}).get("url", "") if isinstance(m.location, dict) else str(getattr(m.location, "url", "") or "")})
                  if m.type == "error" else None)
        viewer.goto(BASE + "/#/live/room", wait_until="domcontentloaded")
        waiting = wait_for(viewer, lambda: viewer.get_by_text("WAITING FOR ITS HOST").count(), timeout=15000)
        check("viewer: the quiet room says WAITING FOR ITS HOST (the honest placeholder)", bool(waiting))
        vw0 = video_state(viewer)
        check("viewer: no stream is attached yet — the video rests at zero dimensions",
              vw0 is not None and vw0["w"] == 0, str(vw0))

        # ---------- GO LIVE — the room opens -----------------------------
        host.get_by_text("GO LIVE — OPEN THE HALL").first.click()
        live_host = wait_for(host, lambda: host.locator("text=LIVE ·").count(), timeout=15000)
        check("host: GO LIVE opens the room — the lamp turns red", bool(live_host))

        # the waiting viewer is found by the room within a heartbeat
        live_viewer = wait_for(viewer, lambda: viewer.locator("text=LIVE ·").count(), timeout=20000)
        check("viewer: the quiet room wakes when the hall opens (no reload needed)", bool(live_viewer))

        # ---------- the stream finds the viewer --------------------------
        def viewer_stream():
            v = video_state(viewer)
            return v if v and v["w"] > 0 and v["ready"] >= 2 else None
        vv = wait_for(viewer, viewer_stream, timeout=30000)
        check("viewer: the host's WebRTC stream arrives — <video> live with readyState>0", bool(vv), str(vv))
        viewer.wait_for_timeout(1500)
        gpx1 = frame_pixels(viewer)
        viewer.wait_for_timeout(2000)
        gpx2 = frame_pixels(viewer)
        check("viewer: the stream decodes moving frames on a phone-sized screen",
              gpx1 is not None and gpx2 is not None and gpx1 != gpx2, f"{gpx1}->{gpx2}")

        # ---------- the close — honest for both ---------------------------
        # the immersive chrome hides itself after idle; a tap on the
        # stage wakes it so the desk is reachable again
        host.mouse.click(640, 300)
        host.wait_for_timeout(400)
        host.get_by_label("Leave the room").last.click()
        ended_host = wait_for(host, lambda: host.get_by_text("MINUTES TOGETHER").count(), timeout=12000)
        check("host: LEAVE ends the room with the closing card", bool(ended_host))
        ended_viewer = wait_for(viewer, lambda: viewer.get_by_text("MINUTES TOGETHER").count(), timeout=12000)
        check("viewer: the room tells the viewer it closed (never an eternal lamp)", bool(ended_viewer))

        # ---------- console cleanliness ------------------------------------
        for tag in ["host", "viewer"]:
            errs = [e for e in console[tag]
                    if "favicon" not in e["text"].lower()
                    and "realtime blocked" not in e["text"]
                    and not any(k in (e.get("url") or "") for k in KNOWN_MISSING_MIGRATION)]
            check(f"clean: {tag} console has no errors (beyond the documented missing-migration 404/400s)", len(errs) == 0,
                  "; ".join((e["text"][:60] + " @ " + (e.get("url") or "")[:80]) for e in errs[:3]))

        host.close(); viewer.close(); context.close(); browser.close()

    passed = sum(1 for _, ok, _ in results if ok)
    print("\n" + "=" * 64)
    print(f"CLASSROOM STREAM PROBE: {passed}/{len(results)} passed")
    print("=" * 64)
    json.dump([{"name": n, "ok": ok, "detail": d} for n, ok, d in results],
              open("/tmp/classroom-probe.json", "w"), indent=1)
    print("detail: /tmp/classroom-probe.json")
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
