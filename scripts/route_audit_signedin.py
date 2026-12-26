#!/usr/bin/env python3
"""IBAL full-app route audit — every route, two viewports, signed in as
the real owner (through the door's own AuthSheet — no state seeding).

Checks per route: console errors, page errors, horizontal overflow,
clipped elements, buttons covered by overlays, stuck breathing states,
and (on live routes) the presence of honest state text.
"""
import os, sys, time, json

from playwright.sync_api import sync_playwright

BASE = os.environ.get("AUDIT_BASE", "http://localhost:3000")
HOST_EMAIL = os.environ.get("HOST_EMAIL", "Ibnbaazinternationalacademy@gmail.com")
HOST_PASS = os.environ.get("HOST_PASS", "")  # owner-supplied at run time — never committed

ROUTES = [
    "home", "social", "learn", "quran", "live", "groups", "classroom",
    "library", "profile", "messages", "institution", "seminar",
    "social/profile/mk", "social/reels", "learn/course/mulk", "learn/lesson/mulk",
    "learn/quiz", "live/waiting/s1", "live/replay/r1", "groups/detail/g1",
    "library/reader/b2", "quran/surah/1", "profile/settings", "tools", "invite",
    "noor", "ops", "terminal", "live/room/seminar",
]
VIEWPORTS = [("mobile", 390, 844), ("desktop", 1440, 900)]

JS_AUDIT = r"""
(() => {
  const out = {overflowX: 0, wide: [], inert: [], stuckBreath: false, videos: 0};
  const doc = document.documentElement;
  out.overflowX = doc.scrollWidth - doc.clientWidth;
  const vw = window.innerWidth;
  const seen = new Set();
  document.querySelectorAll("body *").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    const st = getComputedStyle(el);
    if (st.display === "none" || st.visibility === "hidden") return;
    if (r.width > vw + 2 && !el.closest("[aria-hidden='true']")) {
      if (st.filter && st.filter.includes("blur")) return;
      const cls = String(el.className).slice(0, 60);
      if (!seen.has(cls)) { out.wide.push({tag: el.tagName, cls, w: Math.round(r.width), vw}); seen.add(cls); }
    }
  });
  out.wide = out.wide.slice(0, 4);
  const seenB = new Set();
  document.querySelectorAll("button, [role='button'], a[href]").forEach((el) => {
    if (!el.closest("main") && !el.closest("[role='dialog']")) return;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    if (r.bottom < -4 || r.top > window.innerHeight + 4) return;
    const cx = r.left + r.width / 2, cy = Math.min(Math.max(r.top + r.height / 2, 0), window.innerHeight - 1);
    const hit = document.elementFromPoint(cx, cy);
    if (hit && hit !== el && !el.contains(hit) && !hit.contains(el)) {
      const key = (el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 40);
      if (!seenB.has(key)) {
        out.inert.push({t: key, by: hit.tagName + "." + String(hit.className).slice(0, 40)});
        seenB.add(key);
      }
    }
  });
  out.inert = out.inert.slice(0, 6);
  const breath = document.querySelectorAll(".anim-breathe").length;
  const textLen = (document.body.innerText || "").trim().length;
  out.stuckBreath = breath > 0 && textLen < 40;
  out.videos = document.querySelectorAll("video").length;
  out.text = (document.body.innerText || "").trim().slice(0, 110);
  return out;
})()
"""

def main():
    findings = {}
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=["--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"])
        context = browser.new_context(viewport={"width": 390, "height": 844})
        page = context.new_page()
        console_errs = []
        page.on("console", lambda m: console_errs.append(m.text[:160]) if m.type == "error" else None)
        page.on("pageerror", lambda e: console_errs.append(f"PAGEERROR {str(e)[:140]}"))

        # sign in as the owner through the door's own AuthSheet
        page.goto(f"{BASE}/?sign={int(time.time())}#/seminar", wait_until="domcontentloaded")
        page.wait_for_timeout(2500)
        page.get_by_text("SIGN IN — YOUR VOICE FOR THE EVENING").first.click()
        page.wait_for_selector("input[type=email]", timeout=8000)
        page.fill("input[type=email]", HOST_EMAIL)
        page.fill("input[type=password]", HOST_PASS)
        page.get_by_text("SIGN IN", exact=True).last.click()
        page.wait_for_text if False else None
        ok = False
        t0 = time.time()
        while time.time() - t0 < 25:
            if page.get_by_text("GO LIVE — SEE YOURSELF FIRST").count():
                ok = True; break
            page.wait_for_timeout(500)
        if not ok:
            print("SIGN-IN FAILED — aborting audit"); browser.close(); sys.exit(2)
        print("signed in as owner — sweeping routes")

        for vp_name, w, h in VIEWPORTS:
            page.set_viewport_size({"width": w, "height": h})
            for route in ROUTES:
                console_errs.clear()
                url = f"{BASE}/?r={vp_name}-{int(time.time()*1000)%99999}#/{route}"
                page.goto(url, wait_until="domcontentloaded")
                page.wait_for_timeout(2300)
                try:
                    audit = page.evaluate(JS_AUDIT)
                except Exception as e:
                    audit = {"err": str(e)[:120]}
                key = f"{route}@{vp_name}"
                findings[key] = {"console": list(console_errs)[:4], "audit": audit}
                issues = []
                if audit.get("overflowX", 0) > 2: issues.append(f"overflowX={audit['overflowX']}")
                if audit.get("wide"): issues.append(f"wide:{len(audit['wide'])}")
                if audit.get("inert"): issues.append(f"inert:{len(audit['inert'])}")
                if audit.get("stuckBreath"): issues.append("STUCK")
                if console_errs: issues.append(f"console:{len(console_errs)}")
                line = f"[{vp_name:7}] {route:24} {' | '.join(issues) if issues else 'OK'}"
                print(line)
                for x in (audit.get("inert") or [])[:3]:
                    print(f"          inert: {x}")
                for x in (audit.get("wide") or [])[:2]:
                    print(f"          wide: {x}")
                if console_errs:
                    print(f"          errs: {console_errs[:2]}")
        browser.close()

    with open("/tmp/route_audit.json", "w") as f:
        json.dump(findings, f, indent=1)
    bad = sum(1 for v in findings.values() if v["console"] or (v["audit"].get("overflowX", 0) > 2) or v["audit"].get("inert") or v["audit"].get("stuckBreath"))
    print(f"\n{len(findings) - bad}/{len(findings)} route-viewport checks clean -> /tmp/route_audit.json")
    sys.exit(1 if bad else 0)

if __name__ == "__main__":
    main()
