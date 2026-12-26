"""
THE CAMERA DEATH PROBE — a real-device simulation.

The fake-device tests grant the camera instantly; a real phone takes
1-4 seconds to warm up and the user watches the light. This probe
wraps the media pipeline with a forensics recorder: every getUserMedia
call (with its delay and stack), every track.stop() (with the caller's
stack), every track 'ended' event, every route change — then replays
the exact host flow with a SLOW camera (2.5s warm-up):

  sign in on the door → GO LIVE → grant → watch the rig.

Whatever kills the camera names itself in the timeline.
"""

import os
import sys
import time

from playwright.sync_api import sync_playwright

BASE = os.environ.get("AUDIT_BASE", "http://localhost:3100")
HOST_EMAIL = os.environ.get("HOST_EMAIL", "Ibnbaazinternationalacademy@gmail.com")
HOST_PASS = os.environ.get("HOST_PASS", "")  # owner-supplied at run time — never committed
SLOW_MS = int(os.environ.get("CAM_DELAY_MS", "2500"))

CHROME_FLAGS = [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
    "--autoplay-policy=no-user-gesture-required",
    "--disable-features=TranslateUI",
]

FORENSICS = """
(() => {
  const log = [];
  window.__camLog = log;
  const ts = () => (performance.now() / 1000).toFixed(2);
  const short = (s) => (s || "").split("\\n").slice(1, 6).map(l => l.trim().replace(/^at /, "").replace(/:\\\\d+:\\\\d+$/, "")).join(" <- ");

  const gum = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia = (...args) => {
    const entry = { ev: "getUserMedia", at: ts(), args: JSON.stringify(args[0]), stack: short(new Error().stack) };
    log.push(entry);
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        gum(...args).then((stream) => {
          entry.result = "ok tracks=" + stream.getTracks().map(t => t.kind).join(",");
          log.push({ ev: "gum-resolved", at: ts(), kind: entry.result });
          resolve(stream);
        }).catch((e) => {
          entry.result = "ERR " + e.name;
          log.push({ ev: "gum-rejected", at: ts(), name: e.name, msg: (e.message || "").slice(0, 120) });
          reject(e);
        });
      }, """ + str(SLOW_MS) + """);
    });
  };

  const origStop = MediaStreamTrack.prototype.stop;
  MediaStreamTrack.prototype.stop = function () {
    log.push({ ev: "track.stop", at: ts(), kind: this.kind, label: (this.label || "").slice(0, 30), ready: this.readyState, stack: short(new Error().stack) });
    return origStop.call(this);
  };

  const origEnd = Object.getOwnPropertyDescriptor(MediaStreamTrack.prototype, "onended");
  window.addEventListener("ibal-track-ended", (e) => log.push(e.detail));

  const desc = Object.getOwnPropertyDescriptor(MediaStreamTrack.prototype, "readyState");
  let hash = location.hash;
  setInterval(() => {
    if (location.hash !== hash) { hash = location.hash; log.push({ ev: "route", at: ts(), hash }); }
  }, 120);

  window.__rigStatus = () => {
    try {
      const w = window.__IBAL_RIG_PROBE__;
      return w ? w() : null;
    } catch { return null; }
  };
})();
"""

TRACK_ENDED_HOOK = """
(() => {
  const log = window.__camLog || [];
  const ts = () => (performance.now() / 1000).toFixed(2);
  const origAdd = MediaStreamTrack.prototype.addEventListener;
  MediaStreamTrack.prototype.addEventListener = function (type, ...rest) {
    if (type === "ended") {
      const t = this;
      origAdd.call(t, type, () => {
        log.push({ ev: "track.ended", at: ts(), kind: t.kind, label: (t.label || "").slice(0, 30) });
      }, ...rest);
      return;
    }
    return origAdd.call(this, type, ...rest);
  };
})();
"""


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(args=CHROME_FLAGS, headless=True)
        ctx = browser.new_context(viewport={"width": 1280, "height": 800})
        page = ctx.new_page()
        page.add_init_script(FORENSICS)
        page.add_init_script(TRACK_ENDED_HOOK)

        page.goto(BASE + "/#/seminar", wait_until="domcontentloaded")
        page.wait_for_timeout(4000)

        # sign in through the door's sheet
        page.get_by_text("SIGN IN — YOUR VOICE FOR THE EVENING").first.click()
        page.wait_for_selector("input[type=email]", timeout=10000)
        page.fill("input[type=email]", HOST_EMAIL)
        page.fill("input[type=password]", HOST_PASS)
        page.get_by_text("SIGN IN", exact=True).last.click()
        page.wait_for_timeout(4000)
        print("signed in. route:", page.url.split("#")[-1])

        # GO LIVE — the slow camera path
        btn = page.get_by_text("GO LIVE — OPEN THE HALL").first
        btn.click()
        print("GO LIVE pressed — camera warming up", SLOW_MS, "ms…")
        page.wait_for_timeout(SLOW_MS + 6000)

        live = page.locator("text=LIVE ·").count()
        print("LIVE lamp:", live)
        end_btn = page.get_by_label("End the broadcast").count()
        print("End control:", end_btn)
        cam_off = page.get_by_label("Camera off").count()
        print("Camera-off control:", cam_off)

        # the video element's truth
        vid = page.evaluate("() => { const v = document.querySelector('video'); return v ? { w: v.videoWidth, h: v.videoHeight, ready: v.readyState, src: !!v.srcObject, paused: v.paused } : null }")
        print("host preview video:", vid)

        page.wait_for_timeout(6000)  # more heartbeats — see if it dies late
        live2 = page.locator("text=LIVE ·").count()
        end2 = page.get_by_label("End the broadcast").count()
        print("after 6s more → LIVE lamp:", live2, " End control:", end2)

        # the rig's own state if reachable
        rig = page.evaluate("() => { const v = document.querySelector('video'); const t = v && v.srcObject ? v.srcObject.getVideoTracks()[0] : null; return t ? { kind: t.kind, state: t.readyState, enabled: t.enabled } : { stream: null } }")
        print("track truth:", rig)

        print("\n===== CAMERA FORENSICS TIMELINE =====")
        log = page.evaluate("() => window.__camLog || []")
        for e in log:
            print(f"  [{e.get('at','?')}] {e.get('ev')}" + (f" kind={e['kind']} label={e.get('label','')} state={e.get('ready','')}" if e.get("ev") in ("track.stop", "track.ended") else "") + (f" → {e['result']}" if e.get("result") else "") + (f" {e.get('name','')}: {e.get('msg','')}" if e.get("ev") == "gum-rejected" else ""))
            if e.get("stack"):
                print("        stack:", e["stack"][:260])

        browser.close()
        return 0


if __name__ == "__main__":
    sys.exit(main())
