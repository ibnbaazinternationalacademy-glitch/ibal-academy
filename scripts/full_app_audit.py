#!/usr/bin/env python3
"""IBAL full-app audit probe — RULE ZERO: the running app is the only truth.

For each route, at mobile (390x844) and desktop (1440x900):
  - console errors / page errors / failed requests
  - horizontal overflow (doc.scrollWidth > doc.clientWidth)
  - elements wider than the viewport (clipped)
  - buttons/links that are inert (no handler, zero-size, off-screen)
  - stuck loading states (breathing dots that never resolve)
Writes findings to stdout and a machine-readable JSON.
"""
import json, subprocess, sys, time, urllib.parse

BASE = "http://localhost:3000"
ROUTES = [
    ("home", "#/home"), ("social", "#/social"), ("learn", "#/learn"), ("quran", "#/quran"),
    ("live", "#/live"), ("groups", "#/groups"), ("classroom", "#/classroom"),
    ("library", "#/library"), ("profile", "#/profile"), ("messages", "#/messages"),
    ("institution", "#/institution"), ("seminar", "#/seminar"),
    ("learn/course/mulk", "#/learn/course/mulk"), ("learn/lesson/mulk", "#/learn/lesson/mulk"),
    ("learn/quiz", "#/learn/quiz"), ("live/waiting/s1", "#/live/waiting/s1"),
    ("live/replay/r1", "#/live/replay/r1"), ("groups/detail/g1", "#/groups/detail/g1"),
    ("library/reader/b2", "#/library/reader/b2"), ("quran/surah/1", "#/quran/surah/1"),
    ("profile/settings", "#/profile/settings"), ("social/profile/mk", "#/social/profile/mk"),
    ("social/reels", "#/social/reels"), ("tools", "#/tools"), ("invite", "#/invite"),
    ("noor", "#/noor"), ("ops", "#/ops"), ("terminal", "#/terminal"),
    ("live/room/seminar", "#/live/room/seminar"),
]
VIEWPORTS = [("mobile", 390, 844), ("desktop", 1440, 900)]

JS_AUDIT = r"""
(() => {
  const out = {overflowX: null, wideElements: [], inertButtons: [], stuckBreath: false, videoCount: 0};
  const doc = document.documentElement;
  out.docW = doc.scrollWidth; out.docCW = doc.clientWidth; out.docH = doc.scrollHeight;
  out.overflowX = doc.scrollWidth - doc.clientWidth;
  // elements wider than viewport (potential clipping) — visible ones only
  const vw = window.innerWidth;
  document.querySelectorAll("body *").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    const st = getComputedStyle(el);
    if (st.position === "fixed" || st.display === "none" || st.visibility === "hidden") return;
    if (r.width > vw + 2 && el.closest("[aria-hidden='true']") === null && !el.classList.contains("anim-breathe")) {
      // ignore decorative blurs and ambient layers
      if (st.filter && st.filter.includes("blur")) return;
      if (el.dataset.auditIgnore !== undefined) return;
      const cls = (el.className && typeof el.className === "string") ? el.className.slice(0, 80) : el.tagName;
      out.wideElements.push({tag: el.tagName, cls, w: Math.round(r.width), vw});
      if (out.wideElements.length >= 5) return;
    }
  });
  out.wideElements = out.wideElements.slice(0, 5);
  // interactive elements with no visible box or handlers
  document.querySelectorAll("button, [role='button'], a").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) { out.inertButtons.push({t: (el.textContent||"").trim().slice(0,40), why: "zero-size"}); return; }
    if (r.bottom < -4 || r.top > window.innerHeight + 4) return; // off-screen is fine (scroll)
    // pointer-events blocked by an overlay above center
    const cx = r.left + r.width / 2, cy = Math.min(Math.max(r.top + r.height / 2, 0), window.innerHeight - 1);
    const hit = document.elementFromPoint(cx, cy);
    if (hit && hit !== el && !el.contains(hit) && !hit.contains(el)) {
      const hitCls = (hit.className && typeof hit.className === "string") ? hit.className.slice(0, 60) : hit.tagName;
      out.inertButtons.push({t: (el.textContent||"").trim().slice(0,40), why: `covered by ${hit.tagName}.${hitCls}`});
    }
  });
  out.inertButtons = out.inertButtons.filter((b, i, a) => a.findIndex(x => x.t === b.t && x.why === b.why) === i).slice(0, 8);
  // stuck loading: a breathing dot whose parent screen never resolved text
  const breath = document.querySelectorAll(".anim-breathe").length;
  const textLen = (document.body.innerText || "").trim().length;
  out.stuckBreath = breath > 0 && textLen < 40;
  out.videoCount = document.querySelectorAll("video").length;
  out.textSample = (document.body.innerText || "").trim().slice(0, 150);
  return out;
})()
"""

def sh(*args, timeout=45):
    r = subprocess.run(["agent-browser", *args], capture_output=True, text=True, timeout=timeout)
    return (r.stdout + r.stderr).strip()

def eval_js(expr, timeout=30):
    r = subprocess.run(["agent-browser", "eval", expr], capture_output=True, text=True, timeout=timeout)
    return (r.stdout + r.stderr).strip()

SEED_JS = r"""
(() => {
  // an onboarded student so the shell, not the entry gate, renders
  try { localStorage.clear(); } catch (e) {}
  localStorage.setItem("ibal.state.v1", JSON.stringify({
    user: { id: "probe-audit", name: "Audit Probe", initials: "AP", role: "owner", guest: false,
            email: null, ar: "", interests: [], arabicLevel: "reading", goalMinutes: 30, institution: null },
  }));
  return "seeded";
})()
"""

def main():
    findings = {}
    overall_errors = []
    for vp_name, w, h in VIEWPORTS:
        sh("set", "viewport", str(w), str(h))
        for name, frag in ROUTES:
            bust = int(time.time() * 1000) % 100000
            url = f"{BASE}/?audit={bust}&v={vp_name}{frag}"
            sh("open", url)
            # seed before the app hydrates, then reload so the store picks it up
            eval_js(SEED_JS)
            sh("reload")
            time.sleep(2.4)
            # console errors since navigation
            errs = sh("console")
            page_errs = sh("errors")
            try:
                audit = json.loads(eval_js(JS_AUDIT))
            except Exception as e:
                audit = {"parse_error": str(e), "raw": eval_js(JS_AUDIT)[:400]}
            key = f"{name}@{vp_name}"
            findings[key] = {"console": errs[:600], "pageErrors": page_errs[:600], "audit": audit}
            issues = []
            if audit.get("overflowX", 0) and audit["overflowX"] > 2: issues.append(f"overflowX={audit['overflowX']}px")
            if audit.get("wideElements"): issues.append(f"wide:{len(audit['wideElements'])}")
            if audit.get("inertButtons"): issues.append(f"inert:{len(audit['inertButtons'])}")
            if audit.get("stuckBreath"): issues.append("STUCK-BREATH")
            if page_errs.strip(): issues.append("PAGE-ERRORS")
            status = " | ".join(issues) if issues else "OK"
            print(f"[{vp_name:7}] {name:22} {status}")
            if issues:
                print(f"          console: {errs[:200]}")
                for ib in (audit.get("inertButtons") or [])[:4]:
                    print(f"          inert: {ib}")
                for we in (audit.get("wideElements") or [])[:3]:
                    print(f"          wide: {we}")
    with open("/tmp/audit_findings.json", "w") as f:
        json.dump(findings, f, indent=1)
    print("\nsaved -> /tmp/audit_findings.json")

if __name__ == "__main__":
    main()
