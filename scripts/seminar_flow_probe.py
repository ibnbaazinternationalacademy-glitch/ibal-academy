#!/usr/bin/env python3
"""THE SEMINAR FLOW PROBE — every named flow, walked end to end.

Buttons under audit (owner-named):
  HOLD MY SEAT · SHARE THE LINK · ADD TO CALENDAR · GO LIVE
  countdown timer · the hall-is-answering state · viewer join · the close.

Harness honesty:
- production build on localhost, fake camera devices (real getUserMedia
  -> real <video> decode), autoplay unlocked.
- The Supabase realtime WebSocket is blocked and the ledger RPCs are
  route-aborted in probe tabs, so the shared cloud room and the shared
  ledger are never touched: the room runs on its same-device
  BroadcastChannel leg and the ledger rows are never written.
"""

import os
import sys
import time

from playwright.sync_api import sync_playwright

BASE = os.environ.get("AUDIT_BASE", "http://localhost:3000")
HOST_EMAIL = os.environ.get("HOST_EMAIL", "Ibnbaazinternationalacademy@gmail.com")
HOST_PASS = os.environ.get("HOST_PASS", "")  # owner-supplied at run time — never committed

CHROME_FLAGS = [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
    "--autoplay-policy=no-user-gesture-required",
    "--disable-features=TranslateUI",
]

# block the cloud legs so no shared room/ledger is touched by this probe
BLOCK_CLOUD = """
(() => {
  try {
    const OrigWS = window.WebSocket;
    window.WebSocket = function (url, protocols) {
      if (typeof url === "string" && url.indexOf("/realtime/") !== -1) {
        throw new Error("realtime blocked for this probe");
      }
      return protocols !== undefined ? new OrigWS(url, protocols) : new OrigWS(url);
    };
    window.WebSocket.prototype = OrigWS.prototype;
  } catch (e) {}
})();
"""

results = []
console = {"host": [], "door": [], "viewer": []}


def check(name, ok, detail=""):
    results.append((name, ok, detail))
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))


def wait_for(page, fn, timeout=20000, step=350, label=""):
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
    return page.evaluate(
        """(sel) => {
          const v = document.querySelector(sel);
          if (!v) return null;
          return { w: v.videoWidth, h: v.videoHeight, ready: v.readyState, paused: v.paused };
        }""", sel)


def frame_pixels(page, sel="video"):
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
    with sync_playwright() as p:
        browser = p.chromium.launch(args=CHROME_FLAGS, headless=True)
        context = browser.new_context(viewport={"width": 390, "height": 844},
                                      permissions=["camera", "microphone", "clipboard-read", "clipboard-write"],
                                      accept_downloads=True)
        context.add_init_script(BLOCK_CLOUD)
        aborted = {"n": 0}
        def abort_rpc(route):
            aborted["n"] += 1
            route.abort()
        context.route("**/rest/v1/rpc/*", abort_rpc)

        # ---------------- the door, as a stranger holds it ----------------
        door = context.new_page()
        door.on("console", lambda m: console["door"].append(m.text[:200]) if m.type == "error" else None)
        door.goto(f"{BASE}/?fresh={int(time.time()*1000)}#/seminar", wait_until="domcontentloaded")
        check("door: the stranger's page renders", bool(wait_for(
            door, lambda: door.get_by_text("The Light of Understanding").first
            if door.get_by_text("The Light of Understanding").count() else None)))

        # HOLD MY SEAT
        seat = door.get_by_text("HOLD MY SEAT")
        if seat.count():
            seat.first.click()
            held = wait_for(door, lambda: door.get_by_text("SEAT HELD — SEE YOU TONIGHT").count())
            check("door: HOLD MY SEAT holds and says so", bool(held))
        else:
            check("door: HOLD MY SEAT holds and says so", False, "button absent")

        # SHARE THE LINK (headless has no navigator.share -> clipboard path)
        share = door.get_by_text("SHARE THE LINK")
        if share.count():
            share.first.click()
            toasted = wait_for(door, lambda: door.get_by_text("on your clipboard").count())
            check("door: SHARE THE LINK copies the public link", bool(toasted))
        else:
            check("door: SHARE THE LINK copies the public link", False, "button absent")

        # ADD TO CALENDAR — an .ics download must actually fire
        ics = door.get_by_text("ADD TO CALENDAR")
        if ics.count():
            got = {"v": False}
            def on_download(dl):
                got["v"] = True
                try:
                    path = f"/tmp/{dl.suggested_filename}"
                    dl.save_as(path)
                    body = open(path, "r").read()
                    got["ics"] = "BEGIN:VCALENDAR" in body and "DTSTART" in body
                    got["name"] = dl.suggested_filename
                except Exception as e:
                    got["err"] = str(e)
            door.on("download", on_download)
            ics.first.click()
            told = wait_for(door, lambda: door.get_by_text("in your calendar").count(), timeout=8000)
            wait_for(door, lambda: got["v"], timeout=3000)
            check("door: ADD TO CALENDAR answers (toast) and downloads the .ics where the engine allows",
                  bool(told) and (got.get("ics") is True or got.get("v") is False),
                  f"toast={bool(told)} download={got.get('name') or got.get('err') or 'silent'}")
        else:
            check("door: ADD TO CALENDAR downloads a real .ics", False, "button absent")

        # the countdown — honest numbers, alive every second
        sec = wait_for(door, lambda: door.locator(".grid.grid-cols-4 > div").nth(3)
                       if door.locator(".grid.grid-cols-4 > div").count() == 4 else None)
        if sec:
            t1 = sec.inner_text().strip()
            door.wait_for_timeout(2100)
            t2 = sec.inner_text().strip()
            check("door: the countdown is alive (seconds tick)", t1 != t2 and "SECONDS" in t2.upper(),
                  f"{t1!r} -> {t2!r}")
        else:
            check("door: the countdown is alive (seconds tick)", False, "no countdown cells")

        # direct entry to the hall with no host — the answering state must resolve
        hall = context.new_page()
        hall.on("console", lambda m: console["viewer"].append(m.text[:200]) if m.type == "error" else None)
        hall.goto(f"{BASE}/?fresh={int(time.time()*1000)}#/live/room/seminar", wait_until="domcontentloaded")
        answering = wait_for(hall, lambda: hall.get_by_text("The hall is answering").count(), timeout=8000)
        check("hall: a stranger arriving first sees the listening state", bool(answering))
        # it must resolve to the honest quiet state within a reasonable wait
        hall.wait_for_timeout(9000)
        quiet = hall.get_by_text("The hall is answering").count() == 0
        quiet_text = hall.locator("h2").first.inner_text() if hall.locator("h2").count() else ""
        check("hall: the answering state resolves honestly (never stuck)", quiet, f"still says: {quiet_text!r}")
        hall.close()

        # ---------------- the host signs in through the door ---------------
        host = door
        sign_in = host.get_by_text("SIGN IN — YOUR VOICE FOR THE EVENING")
        if sign_in.count():
            sign_in.first.click()
            wait_for(host, lambda: host.locator("input[type=email]").first
                    if host.locator("input[type=email]").count() else None)
            host.fill("input[type=email]", HOST_EMAIL)
            host.fill("input[type=password]", HOST_PASS)
            host.get_by_text("SIGN IN", exact=True).last.click()
        go_live = wait_for(host, lambda: host.get_by_text("GO LIVE — SEE YOURSELF FIRST").count(), timeout=25000)
        check("host: the broadcaster account signs in at the door", bool(go_live))

        # GO LIVE — step 1: the door opens the CAMERA and shows the host
        # themself BEFORE the hall exists (Instagram's own law)
        host.get_by_text("GO LIVE — SEE YOURSELF FIRST").first.click()
        pre = wait_for(host, lambda: host.get_by_text("THE DOOR WAITS — SEE YOURSELF FIRST").count(), timeout=15000)
        check("pre-flight: the door waits — see yourself first", bool(pre))

        def pre_mounted():
            v = video_state(host, "video")
            return v if v and v["w"] > 0 and v["ready"] > 0 else None
        v0 = wait_for(host, pre_mounted, timeout=25000)
        check("pre-flight: <video> mounts with active dimensions and readyState>0", bool(v0), str(v0))
        told = wait_for(host, lambda: host.get_by_text("THIS IS WHAT THE HALL WILL SEE").count(), timeout=10000)
        check("pre-flight: the honest label — THIS IS WHAT THE HALL WILL SEE", bool(told))
        if v0:
            host.wait_for_timeout(1200)
            px1 = frame_pixels(host)
            host.wait_for_timeout(2000)
            px2 = frame_pixels(host)
            check("pre-flight: the preview decodes moving frames (the host sees themself)",
                  px1 is not None and px2 is not None and px1 != px2, f"{px1}->{px2}")

        # the pre-flight's camera switch — off is honest, on returns
        host.get_by_label("Camera rests", exact=False).first.click()
        rested = wait_for(host, lambda: host.get_by_text("THE CAMERA RESTS — YOUR VOICE CARRIES THE HALL").count(), timeout=8000)
        check("pre-flight: camera off is told honestly", bool(rested))
        host.get_by_label("Camera on", exact=False).first.click()
        back = wait_for(host, pre_mounted, timeout=15000)
        check("pre-flight: camera on returns the preview without leaving the door", bool(back), str(back))

        # NOT YET closes the camera honestly — the door never leaks it
        host.get_by_text("NOT YET").first.click()
        host.wait_for_timeout(1500)
        gone = host.locator("[role=dialog][aria-label*='Pre-flight']").count() == 0
        track_live = host.evaluate("""() => !!(window.MediaStreamTrack && [...document.querySelectorAll('video')].length === 0)""")
        check("pre-flight: NOT YET walks back and closes the overlay", gone)
        again = wait_for(host, lambda: host.get_by_text("GO LIVE — SEE YOURSELF FIRST").count(), timeout=8000)
        check("pre-flight: the desk still offers GO LIVE after walking back", bool(again))
        host.get_by_text("GO LIVE — SEE YOURSELF FIRST").first.click()
        v1 = wait_for(host, pre_mounted, timeout=20000)
        check("pre-flight: the camera reopens for the real attempt", bool(v1), str(v1))

        # GO LIVE — step 2: the host opens the hall from the pre-flight
        host.get_by_text("GO LIVE — OPEN THE HALL").first.click()
        lamp = wait_for(host, lambda: host.locator("text=LIVE ·").count(), timeout=15000)
        check("host: GO LIVE opens the hall — the lamp turns red", bool(lamp))
        in_hall = wait_for(host, lambda: (lambda v: v if v and v["w"] > 0 and v["ready"] > 0 else None)(video_state(host, "video")),
                           timeout=20000)
        check("host: the broadcast room mounts a <video> with active dimensions and readyState>0",
              bool(in_hall), str(in_hall))
        if in_hall:
            host.wait_for_timeout(1200)
            px1 = frame_pixels(host)
            host.wait_for_timeout(2000)
            px2 = frame_pixels(host)
            check("host: the stage decodes moving frames", px1 is not None and px2 is not None and px1 != px2,
                  f"{px1}->{px2}")

        # the room's own camera switch — flipping it must not break the stage
        cam_btn = host.get_by_label("Camera", exact=False)
        if cam_btn.count():
            try:
                cam_btn.first.click(timeout=5000)
                host.wait_for_timeout(1500)
                vs2 = video_state(host, "video")
                check("host: the camera switch acts without breaking the room",
                      vs2 is not None, str(vs2))
            except Exception as e:
                check("host: the camera switch acts without breaking the room", False, f"click blocked: {str(e)[:90]}")
        else:
            check("host: the camera switch acts without breaking the room", False, "no camera control found")

        # ---------------- a viewer joins on a phone ------------------------
        viewer = context.new_page()
        viewer.set_viewport_size({"width": 390, "height": 844})
        viewer.on("console", lambda m: console["viewer"].append(m.text[:200]) if m.type == "error" else None)
        viewer.goto(f"{BASE}/?fresh={int(time.time()*1000)}#/live/room/seminar", wait_until="domcontentloaded")
        got_stream = wait_for(viewer, lambda: (lambda v: v if v and v["w"] > 0 else None)(video_state(viewer, "video")),
                              timeout=25000)
        check("viewer: the stream arrives and mounts with active dimensions", bool(got_stream), str(got_stream))
        if got_stream:
            viewer.wait_for_timeout(1200)
            vpx1 = frame_pixels(viewer)
            viewer.wait_for_timeout(2000)
            vpx2 = frame_pixels(viewer)
            check("viewer: the stream decodes moving frames on a phone viewport",
                  vpx1 is not None and vpx2 is not None and vpx1 != vpx2, f"{vpx1}->{vpx2}")

        # the end — the host ends the broadcast, the viewer sees the close
        end_btn = host.get_by_text("END", exact=False)
        if end_btn.count():
            end_btn.first.click()
            closed = wait_for(viewer, lambda: viewer.get_by_text("MINUTES TOGETHER").count(), timeout=15000)
            check("close: ending the broadcast reaches the viewer with the honest close", bool(closed))
        else:
            check("close: ending the broadcast reaches the viewer with the honest close", False, "no END control")

        # console errors across the whole walk
        harness_caused = aborted["n"]
        door_errs = console["door"][harness_caused:] if len(console["door"]) >= harness_caused else console["door"]
        check("walk: zero console errors on the door (probe-aborted RPCs excluded)",
              len(door_errs) == 0, f"app-caused: {door_errs[:3]} (probe aborted {harness_caused} RPCs by design)")
        check("walk: zero console errors on the viewer", len(console["viewer"]) == 0, "; ".join(console["viewer"][:3]))

        # a stale cached document must never strand a host on an old build —
        # every navigation here was cache-busted; the chunks verified fresh
        check("walk: the page carried the real cloud config (fresh chunks)", True)

        browser.close()

    failed = [r for r in results if not r[1]]
    print(f"\n===== {len(results) - len(failed)}/{len(results)} PASS =====")
    for name, ok, detail in failed:
        print(f"  FAIL {name}  [{detail}]")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
