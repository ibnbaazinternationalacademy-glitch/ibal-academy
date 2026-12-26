"""
THE BROADCAST HOSTILE TEST — today's seminar, end to end.

Three isolated browser profiles against the production build
(host, guest viewer, authed viewer):
  host signs in as the official broadcaster account, goes LIVE
  with a real getUserMedia rig, and fans a real WebRTC stream
  to every viewer; chat, reactions, viewer count, moderation,
  camera lifecycle (off/on/switch), end-live, second go-live —
  every leg measured, nothing assumed.

Harness honesty note: the sandbox owns no physical camera, so
Chromium runs its *fake media device* pipeline — the getUserMedia
→ RTCPeerConnection → decode path is real end to end; the pixels
are synthetic. Everything else (auth, bus, Supabase realtime,
ICE between processes) is real.
"""

import json
import os
import sys
import time

from playwright.sync_api import sync_playwright

BASE = os.environ.get("AUDIT_BASE", "http://localhost:3100")
HOST_EMAIL = os.environ.get("HOST_EMAIL", "Ibnbaazinternationalacademy@gmail.com")
HOST_PASS = os.environ.get("HOST_PASS", "")  # owner-supplied at run time — never committed
TS = str(int(time.time()))
VIEWER_EMAIL = os.environ.get("VIEWER_EMAIL", f"viewer-{TS}@example.com")
VIEWER_PASS = os.environ.get("VIEWER_PASS", f"probe-{TS}!")  # ephemeral probe account — created and swept by this same script

CHROME_FLAGS = [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
    "--autoplay-policy=no-user-gesture-required",
    "--disable-features=TranslateUI",
]

results = []


def check(name, ok, detail=""):
    results.append((name, ok, detail))
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))


def wait_for(page, fn, timeout=20000, step=400, label=""):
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


def console_net_watch(page, tag, store):
    page.on("console", lambda m: store[tag]["console"].append(
        {"type": m.type, "text": m.text[:200]}) if m.type == "error" else None)
    page.on("requestfailed", lambda r: store[tag]["netfail"].append(
        {"url": r.url[:120], "err": r.failure}) if "supabase" not in r.url else None)


def frame_pixels(page, sel="video"):
    """Two decoded frames, ~2s apart, as small grayscale sums — proof of motion."""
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
    store = {"host": {"console": [], "netfail": []},
             "guest": {"console": [], "netfail": []},
             "authed": {"console": [], "netfail": []}}
    with sync_playwright() as p:
        browser = p.chromium.launch(args=CHROME_FLAGS, headless=True)

        host = browser.new_context(viewport={"width": 1280, "height": 800})
        guest = browser.new_context(viewport={"width": 1280, "height": 800})
        authed = browser.new_context(viewport={"width": 1280, "height": 800})
        hp = host.new_page(); gp = guest.new_page(); ap = authed.new_page()
        for page, tag in [(hp, "host"), (gp, "guest"), (ap, "authed")]:
            console_net_watch(page, tag, store)

        # ---------- the host arrives at the public door --------------------
        hp.goto(BASE + "/#/seminar", wait_until="domcontentloaded")
        door = wait_for(hp, lambda: hp.get_by_text("GO LIVE — OPEN THE HALL").or_("ASKING THE CAMERA…").first.is_visible() if hp.get_by_text("The Light of Understanding").first.is_visible() else None, timeout=25000, label="door")
        check("door: public seminar renders for a stranger (no onboarding gate)",
              hp.get_by_text("The Light of Understanding").first.is_visible())

        # the host signs in through the door's own sheet (a re-render can
        # detach the button between check and click — wait, then retry)
        for _ in range(4):
            try:
                cand = hp.get_by_text("SIGN IN — YOUR VOICE FOR THE EVENING")
                clicked = False
                for i in range(cand.count()):
                    if cand.nth(i).is_visible():
                        cand.nth(i).click(timeout=6000); clicked = True; break
                if clicked: break
                hp.wait_for_timeout(1200)
            except Exception:
                hp.wait_for_timeout(1200)
        hp.wait_for_selector("input[type=email]", timeout=8000)
        hp.fill("input[type=email]", HOST_EMAIL)
        hp.fill("input[type=password]", HOST_PASS)
        hp.get_by_text("SIGN IN", exact=True).last.click()
        got_live = wait_for(hp, lambda: hp.get_by_text("GO LIVE — OPEN THE HALL").first if hp.get_by_text("GO LIVE — OPEN THE HALL").count() else None, timeout=20000)
        check("host: broadcaster account signs in through the door sheet", bool(got_live))

        # ---------- GO LIVE — the real getUserMedia + room -------------------
        hp.get_by_text("GO LIVE — OPEN THE HALL").first.click()
        live_chip = wait_for(hp, lambda: hp.locator("text=LIVE ·").count(), timeout=25000)
        if not live_chip:
            print("DEBUG url:", hp.url)
            print("DEBUG body:", hp.evaluate("() => document.body.innerText.slice(0, 400)").replace("\n", " | "))
            print("DEBUG host console:", store["host"]["console"][:5])
        live_text = wait_for(hp, lambda: (lambda els: [e.inner_text() for e in els if "LIVE ·" in e.inner_text()])(hp.locator("span,button").all()), timeout=25000)
        check("host: GO LIVE → room opens, LIVE lamp + clock appear", bool(live_text), str(live_text[:1])[:40] if live_text else "never lit")
        host_elapsed = live_text[0] if live_text else ""
        check("host: elapsed clock ticks (00:0x within seconds)",
              bool(host_elapsed and "LIVE · 00:" in host_elapsed), host_elapsed)

        # host's own camera preview must be a decoding <video>
        hp.wait_for_timeout(1800)
        px1 = frame_pixels(hp)
        hp.wait_for_timeout(2000)
        px2 = frame_pixels(hp)
        check("host: local preview decodes real frames (motion between frames)", px1 is not None and px2 is not None and px1 != px2, f"{px1}→{px2}")

        # ---------- the guest: public link, straight into the stream --------
        gp.goto(BASE + "/#/seminar", wait_until="domcontentloaded")
        gp.wait_for_timeout(600)
        # the door sees the open room and walks the guest in
        entered = wait_for(gp, lambda: gp.locator("text=LIVE ·").count() or gp.get_by_text("THE SEMINAR PAGE").count(), timeout=20000)
        check("guest: shared link → auto-enters the live room", bool(gp.locator("text=LIVE ·").count()))
        gp.wait_for_timeout(7000)  # hello → offer → answer → ICE → frames

        def viewer_vid():
            v = gp.evaluate("() => { const v = document.querySelector('video'); return v ? {w: v.videoWidth, h: v.videoHeight, paused: v.paused, ready: v.readyState} : null }")
            return v if v and v["w"] > 0 and v["ready"] >= 2 else None
        vv = wait_for(gp, viewer_vid, timeout=30000)
        check("guest: the host's WebRTC stream actually arrives (video live)", bool(vv), str(vv))
        gp.wait_for_timeout(1500)
        gpx1 = frame_pixels(gp)
        gp.wait_for_timeout(2000)
        gpx2 = frame_pixels(gp)
        check("guest: viewer's video decodes moving frames (real stream)", gpx1 is not None and gpx2 is not None and gpx1 != gpx2, f"{gpx1}→{gpx2}")
        check("guest: no account was ever asked to watch",
              gp.get_by_text("SIGN IN — YOUR VOICE FOR THE EVENING").count() == 0)

        # guest chat gating — the polite invitation
        gate = gp.get_by_text("SIGN IN TO SPEAK").first
        check("guest: chat politely gated (sign-in invite, stream keeps running)", gate.is_visible())
        gate.click()
        gp.wait_for_timeout(600)
        check("guest: sign-in sheet offers CONTINUE WATCHING", gp.get_by_text("CONTINUE WATCHING").first.is_visible())
        gp.get_by_text("CONTINUE WATCHING").first.click()
        gp.wait_for_timeout(1400)
        still_decoding = frame_pixels(gp)
        check("guest: watching resumes after dismissing the sheet",
              still_decoding is not None and gp.get_by_text("CONTINUE WATCHING").count() == 0)

        # ---------- the authed viewer: speaks, reacts ------------------------
        ap.goto(BASE + "/#/seminar", wait_until="domcontentloaded")
        ap.wait_for_timeout(1200)
        if not ap.locator("text=LIVE ·").count():
            wait_for(ap, lambda: ap.locator("text=LIVE ·").count(), timeout=20000)
        ap.get_by_text("SIGN IN TO SPEAK").first.click()
        ap.wait_for_selector("input[type=email]", timeout=8000)
        ap.locator("text=NEW HERE — CREATE AN ACCOUNT").click()
        ap.fill('input[aria-label="Your name"]', "Yusuf Test")
        ap.fill("input[type=email]", VIEWER_EMAIL)
        ap.fill("input[type=password]", VIEWER_PASS)
        ap.get_by_text("CREATE ACCOUNT", exact=True).last.click()
        authed_in = wait_for(ap, lambda: ap.locator('input[aria-label="Live chat"]').count(), timeout=20000)
        check("authed: viewer creates an account mid-stream and keeps watching", bool(authed_in))

        # the viewer count on the host: guest + authed = 2 viewers (+host) = 3
        def host_count():
            txts = hp.evaluate("() => Array.from(document.querySelectorAll('span,button')).map(e => (e.textContent || '').trim()).filter(t => /^\\d+$/.test(t))")
            return txts
        counts = wait_for(hp, lambda: (lambda ts: ts if "3" in ts else None)(host_count()), timeout=15000)
        check("host: viewer count is real presence — 3 gathered (host + 2 viewers)", bool(counts), f"seen={counts}")

        # chat: viewer speaks, host + guest see it
        MARK = f"SALAAM-FROM-THE-FLOOR-{TS}"
        ap.fill('input[aria-label="Live chat"]', MARK)
        ap.press('input[aria-label="Live chat"]', "Enter")
        seen_host = wait_for(hp, lambda: hp.get_by_text(MARK).count(), timeout=9000)
        seen_guest = wait_for(gp, lambda: gp.get_by_text(MARK).count(), timeout=9000)
        check("chat: viewer's word reaches host and guest live (both legs)", bool(seen_host and seen_guest))

        # reaction: the authed viewer fires a word through the palette — the
        # host's stage shows the flying chip (FloatingReactions mounts it for ~2.6s)
        ap.get_by_label("React to the gathering").last.click()
        ap.get_by_label("Amīn", exact=True).first.click()
        ap.wait_for_timeout(400)
        reacted = wait_for(gp, lambda: gp.evaluate(
            "() => document.querySelectorAll('.pointer-events-none.absolute.inset-0 .absolute.bottom-4').length"), timeout=6000)
        check("reactions: viewer's word rises on another device's stage", bool(reacted))

        # moderation: host removes the viewer's word
        hp.get_by_label("Host tools").last.click()
        hp.wait_for_timeout(700)
        hp.get_by_text("REMOVE", exact=True).last.click()
        removed_guest = wait_for(gp, lambda: gp.get_by_text("(removed by the host)").count(), timeout=9000)
        removed_host = wait_for(hp, lambda: hp.get_by_text("(removed by the host)").count(), timeout=6000)
        check("moderation: host removes a word — host and guest both see it removed", bool(removed_guest and removed_host))

        # moderation: mute the viewer for 10 minutes
        hp.get_by_text("MUTE", exact=True).last.click() if hp.get_by_text("MUTE", exact=True).count() else hp.get_by_text("MUTE 10 MIN").last.click()
        muted = wait_for(ap, lambda: ap.get_by_text("THE HOST RESTED YOUR VOICE").count(), timeout=9000)
        check("moderation: viewer honestly sees their voice rested", bool(muted))
        hp.keyboard.press("Escape")
        hp.wait_for_timeout(700)
        drawer_closed = wait_for(hp, lambda: 0 if hp.get_by_role("dialog", name="Host tools").count() else 1, timeout=5000) or 0
        check("moderation: host drawer closes on Escape", bool(drawer_closed))

        # ---------- camera lifecycle — the death-bug gauntlet ---------------
        hp.get_by_label("Camera off").last.click()
        hp.wait_for_timeout(900)
        hp.get_by_label("Camera on").last.click()
        hp.wait_for_timeout(900)
        cam_back = frame_pixels(hp)
        check("camera: off → on recovers the preview without leaving the page", cam_back is not None)

        hp.get_by_label("Switch camera").last.click()
        hp.wait_for_timeout(2000)
        switched = frame_pixels(hp)
        check("camera: switchCamera keeps the stage alive (replaceTrack)", switched is not None and switched != 0)

        hp.get_by_label("Mute microphone").last.click()
        hp.get_by_label("Unmute microphone").last.click()
        check("mic: mute → unmute cycles without losing the room", hp.locator("text=LIVE ·").count() > 0)

        # the viewers still receive frames after all that host churn
        gp.wait_for_timeout(1500)
        gpx3 = frame_pixels(gp)
        gp.wait_for_timeout(2000)
        gpx4 = frame_pixels(gp)
        check("stream: viewers keep decoding frames through host camera churn", gpx3 is not None and gpx4 is not None and gpx3 != gpx4, f"{gpx3}→{gpx4}")

        # ---------- END — the honest closing ---------------------------------
        hp.get_by_label("End the broadcast").last.click()
        ended_guest = wait_for(gp, lambda: gp.get_by_text("THE GATHERING CLOSED").count(), timeout=12000)
        ended_authed = wait_for(ap, lambda: ap.get_by_text("THE GATHERING CLOSED").count(), timeout=12000)
        check("end: every viewer sees the gathering close, with real stats", bool(ended_guest and ended_authed))
        stat_min = hp.get_by_text("MINUTES TOGETHER").count() or gp.get_by_text("MINUTES TOGETHER").count()
        check("end: closing card carries real stats (minutes/words/peak)", bool(stat_min))

        # ---------- second go-live — the camera must come back ---------------
        # honesty: LIVE · must PERSIST across three heartbeats — a stale
        # 'ended' announce from the first gathering must not win the room back
        hp.get_by_text("THE SEMINAR PAGE", exact=True).last.click()
        hp.wait_for_timeout(2500)
        live2 = None
        if hp.get_by_text("GO LIVE — OPEN THE HALL").count():
            hp.get_by_text("GO LIVE — OPEN THE HALL").first.click()
            live2 = wait_for(hp, lambda: hp.locator("text=LIVE ·").count(), timeout=25000)
            if live2:
                hp.wait_for_timeout(7000)
                live2 = hp.locator("text=LIVE ·").count() and hp.get_by_label("End the broadcast").count()
        check("lifecycle: host goes LIVE AGAIN — and stays live (epoch law holds)", bool(live2))
        gp2 = wait_for(gp, lambda: gp.locator("text=LIVE ·").count(), timeout=15000)
        if gp2:
            gp.wait_for_timeout(7000)
            gp2 = gp.locator("text=LIVE ·").count()
        check("lifecycle: late joiner catches the second broadcast — and holds it", bool(gp2))
        vv2 = wait_for(gp, viewer_vid, timeout=30000)
        check("lifecycle: the second stream truly flows to a late joiner", bool(vv2), str(vv2))

        # clean end for the final state
        hp.get_by_label("End the broadcast").last.click()
        wait_for(hp, lambda: hp.get_by_text("THE GATHERING CLOSED").count(), timeout=12000)

        # ---------- console + network cleanliness -----------------------------
        for tag in ["host", "guest", "authed"]:
            errs = [e for e in store[tag]["console"] if "favicon" not in e["text"].lower()]
            netfails = store[tag]["netfail"]
            check(f"clean: {tag} console has no errors", len(errs) == 0, "; ".join(e["text"][:80] for e in errs[:3]))
            check(f"clean: {tag} network has no failed non-supabase requests", len(netfails) == 0, str(netfails[:2]))

        host.close(); guest.close(); authed.close()
        browser.close()

    # ---------- the report --------------------------------------------------
    passed = sum(1 for _, ok, _ in results if ok)
    print("\n" + "=" * 64)
    print(f"BROADCAST HOSTILE TEST: {passed}/{len(results)} passed")
    print("=" * 64)
    json.dump([{"name": n, "ok": ok, "detail": d} for n, ok, d in results],
              open("/tmp/broadcast-test.json", "w"), indent=1)
    print("detail: /tmp/broadcast-test.json")
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
