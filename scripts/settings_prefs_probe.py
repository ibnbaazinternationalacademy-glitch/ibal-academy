#!/usr/bin/env python3
"""THE SETTINGS PROBE — every switch performs its real operation.

The profile's settings once held theater: local-state toggles that
reset on every mount and moved nothing. This probe walks the real law:

  - signs in through the seminar's own AuthSheet (HOST_EMAIL/HOST_PASS
    from the environment — never committed);
  - asserts all four once-fake rows are present as real role=switch
    controls (prayer quiet, rest hours, Noor's voice, Arabic numerals);
  - flips all four and reloads — every flip must persist;
  - asserts the laws are written to the device (ibal.state.v1's
    soundPrefs + arabicNumerals).
"""
from playwright.sync_api import sync_playwright
BASE = "http://localhost:3100"
results = []
def check(n, ok, d=""):
    results.append(ok)
    print(("PASS " if ok else "FAIL ") + n + (f" [{d}]" if d else ""))

FLIPS = ["Arabic numerals", "Noor's voice", "Rest hours", "Prayer-time quiet"]

def enter_app(pg):
    # a real account — the profile's rooms are signed-in rooms
    pg.goto(BASE + "/#/seminar", wait_until="domcontentloaded")
    pg.wait_for_timeout(2500)
    cand = pg.get_by_text("SIGN IN — YOUR VOICE FOR THE EVENING")
    for i in range(cand.count()):
        if cand.nth(i).is_visible():
            cand.nth(i).click(timeout=6000); break
    pg.wait_for_selector("input[type=email]", timeout=8000)
    host_email = os.environ.get("HOST_EMAIL", "")
    host_pass = os.environ.get("HOST_PASS", "")
    if not host_email or not host_pass:
        raise SystemExit("The probe needs the host account: HOST_EMAIL=... HOST_PASS=... python3 " + __file__)
    pg.fill("input[type=email]", host_email)
    pg.fill("input[type=password]", host_pass)
    pg.get_by_text("SIGN IN", exact=True).last.click()
    pg.wait_for_timeout(9000)

def switch_map(pg):
    return pg.evaluate("""() => {
      const out = {};
      for (const s of document.querySelectorAll('[role=switch]')) {
        const label = s.getAttribute('aria-label') || (s.textContent || '').trim().slice(0, 60);
        if (!label) continue;
        out[label] = s.getAttribute('aria-checked') === 'true' || s.getAttribute('aria-pressed') === 'true';
      }
      return out;
    }""")

with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    pg = b.new_page(viewport={"width": 1280, "height": 900})
    enter_app(pg)
    pg.goto(BASE + "/#/profile/settings", wait_until="domcontentloaded")
    pg.wait_for_timeout(2800)

    labels = switch_map(pg)
    check("settings: the switches are real role=switch controls", len(labels) >= 8, f"{len(labels)} switches")

    def find_row(frag):
        for k, v in labels.items():
            if frag.lower() in k.lower():
                return k
        return None

    missing = [f for f in FLIPS if not find_row(f)]
    check("settings: all four once-fake rows are present", not missing, f"missing: {missing}")

    before = {f: switch_map(pg).get(find_row(f), None) for f in FLIPS}
    # flip all four
    for f in FLIPS:
        k = find_row(f)
        pg.evaluate("""(label) => {
          const el = [...document.querySelectorAll('[role=switch]')].find(s => s.getAttribute('aria-label') === label);
          if (el) el.click();
        }""", k)
        pg.wait_for_timeout(400)
    pg.wait_for_timeout(1500)
    # persistence: reload
    pg.reload(wait_until="domcontentloaded")
    pg.wait_for_timeout(2800)
    labels = switch_map(pg)
    after = {f: labels.get(find_row(f), None) for f in FLIPS}
    persisted = all(after[f] is not None and before[f] is not None and after[f] != before[f] for f in FLIPS)
    check("settings: all four flips PERSIST across reload", persisted, f"before={before} after={after}")

    # arabic numerals really changes a rendered date: the invite screen's card needs a cert;
    # the simpler live proof — the settings row's own toast format — check localStorage law
    ls = pg.evaluate("() => { const raw = localStorage.getItem('ibal.state.v1'); const s = JSON.parse(raw); return { arabic: s?.arabicNumerals, sp: s?.soundPrefs }; }")
    check("persist: arabicNumerals + soundPrefs laws are written to the device", ls.get("arabic") is True and ls.get("sp", {}).get("prayerQuiet") is False and ls.get("sp", {}).get("restHours") is True, str(ls))

    # noor's voice persisted in Noor's own store
    nv = (ls.get("sp") or {}).get("voice")
    check("persist: Noor's voice is written with the platform's sound laws", nv is True, str(nv))
    b.close()

print("=" * 46)
print(f"SETTINGS PROBE: {sum(results)}/{len(results)}")
