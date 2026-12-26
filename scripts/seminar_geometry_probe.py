#!/usr/bin/env python3
"""Seminar page geometry probe — every element's box, checked against
the viewport for clipping/overflow/awkward spacing at mobile/tablet/desktop."""
import json, subprocess, time

BASE = "http://localhost:3000"

JS = r"""
(() => {
  const vw = window.innerWidth, vh = window.innerHeight;
  const out = {vw, vh, issues: [], buttons: []};
  // 1. horizontal overflow
  const doc = document.documentElement;
  out.docOverflowX = doc.scrollWidth - doc.clientWidth;
  // 2. every visible element: clipped right edge?
  const els = document.querySelectorAll("main *");
  els.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    const st = getComputedStyle(el);
    if (st.visibility === "hidden" || st.display === "none") return;
    if (r.right > vw + 1 || r.left < -1) {
      const inScroller = el.closest("[style*='overflow'], .overflow-x-auto, [class*='overflow']");
      if (!inScroller || r.right > vw + 40) {
        out.issues.push({tag: el.tagName, cls: String(el.className).slice(0,70), left: Math.round(r.left), right: Math.round(r.right), vw,
          text: (el.textContent||"").trim().slice(0,40)});
      }
    }
    // wrapped single-line mono labels (buttons whose text wraps to 2+ lines)
    if (el.tagName === "BUTTON" && r.height > 70 && r.height < 200) {
      out.issues.push({tag: "TALL-BUTTON", cls: String(el.className).slice(0,70), h: Math.round(r.height),
        text: (el.textContent||"").trim().slice(0,50)});
    }
  });
  // 3. all buttons: their boxes + text, to audit sizing/spacing
  document.querySelectorAll("main button").forEach((b) => {
    const r = b.getBoundingClientRect();
    if (r.width === 0) return;
    out.buttons.push({t: (b.textContent||"").trim().slice(0,44), x: Math.round(r.left), y: Math.round(r.top),
      w: Math.round(r.width), h: Math.round(r.height), wrap: r.height > 62});
  });
  // 4. countdown cells
  const cells = document.querySelectorAll(".grid.grid-cols-4 > div");
  if (cells.length) {
    const r0 = cells[0].getBoundingClientRect();
    out.countdown = {count: cells.length, cellW: Math.round(r0.width), cellH: Math.round(r0.height)};
  }
  // 5. sections list with vertical positions for spacing audit
  out.sections = [...document.querySelectorAll("main section, main h1, main [class*='glass']")].slice(0, 14).map((s) => {
    const r = s.getBoundingClientRect();
    return {t: (s.textContent||"").trim().slice(0,36).replace(/\s+/g," "), y: Math.round(r.top + window.scrollY), h: Math.round(r.height), w: Math.round(r.width)};
  });
  return out;
})()
"""

def sh(*args, timeout=45):
    r = subprocess.run(["agent-browser", *args], capture_output=True, text=True, timeout=timeout)
    return (r.stdout + r.stderr).strip()

for name, w, h in [("mobile-390", 390, 844), ("tablet-768", 768, 1024), ("desktop-1440", 1440, 900)]:
    sh("set", "viewport", str(w), str(h))
    bust = int(time.time() * 1000) % 99999
    sh("open", f"{BASE}/?geo={bust}#/seminar")
    time.sleep(2.6)
    try:
        d = json.loads(sh("eval", JS))
    except Exception as e:
        print(f"[{name}] parse error: {e}"); continue
    print(f"\n===== {name} (vw={d['vw']}) overflowX={d.get('docOverflowX')} =====")
    for i in d.get("issues", [])[:8]:
        print("  ISSUE:", json.dumps(i, ensure_ascii=False))
    print("  countdown:", d.get("countdown"))
    for b in d.get("buttons", []):
        flag = " <-- WRAPS" if b["wrap"] else ""
        print(f"  btn [{b['x']:4},{b['y']:4}] {b['w']:3}x{b['h']:2} {b['t']!r}{flag}")
    for s in d.get("sections", []):
        print(f"  sec y={s['y']:5} {s['w']:4}x{s['h']:4} {s['t']!r}")
