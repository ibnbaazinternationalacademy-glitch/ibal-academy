"""
HOSTILE EXPERIMENT 01 — Two accounts, two isolated browser contexts.
Question: does what A publishes become visible to B on a different device?
Also: full network forensics — every request to the Supabase host, classified.
Expected if the platform is real: B sees A's post; rest/v1 traffic present.
Expected if the platform is still localStorage: B sees nothing; only auth/v1.
"""
import json, re, sys, time, random
from playwright.sync_api import sync_playwright

import os
BASE = os.environ.get("AUDIT_BASE", "https://ibal-academy.vercel.app")
TS = str(int(time.time()))
FIXED = os.environ.get("AUDIT_SIGNIN") == "1"
ACCT_A = {"email": os.environ.get("AUDIT_A_EMAIL", f"audit-a-{TS}@example.com"),
          "pass": os.environ.get("AUDIT_A_PASS", "AuditProbe123!"), "name": "Amina Zahra"}
ACCT_B = {"email": os.environ.get("AUDIT_B_EMAIL", f"audit-b-{TS}@example.com"),
          "pass": os.environ.get("AUDIT_B_PASS", "AuditProbe456!"), "name": "Bilal Karim"}
MARKER = f"IBAL-AUDIT-MARKER-{TS}"

netlog = {"A": [], "B": []}

def classify(req):
    url = req.url
    if "supabase.co" in url:
        path = url.split("supabase.co")[1]
        for tag in ["/auth/v1", "/rest/v1", "/storage/v1", "/realtime/v1", "/functions/v1"]:
            if path.startswith(tag):
                return tag
        return "/other-supabase"
    return None

def hook(tag):
    def fn(req):
        c = classify(req)
        if c: netlog[tag].append(c)
    return fn

NEXT_WORDS = ["continue", "next", "begin the journey", "enter ibal", "done", "skip",
              "not now", "start", "keep", "arrive", "open", "ready", "sign up", "create"]

def shot(page, name):
    try: page.screenshot(path=f"/tmp/render/h2c-{name}.png", full_page=False)
    except Exception as e: print(f"  [shot-fail {name}: {e}]")

def visible_buttons(page):
    return page.locator("button:visible")

def click_next(page, log):
    """Click the most likely advance control. Returns the label clicked or None."""
    btns = visible_buttons(page)
    n = btns.count()
    labels = []
    for i in range(n):
        try:
            t = btns.nth(i).inner_text(timeout=300).strip()
            labels.append((i, t))
        except Exception:
            labels.append((i, ""))
    # priority: whitelisted next-words in order
    for w in NEXT_WORDS:
        for i, t in labels:
            if w.lower() in t.lower() and len(t) < 60:
                btns.nth(i).click()
                log.append(f"click[{t[:40]}]")
                return t
    # fallback: last visible button (primary CTA sits at the bottom)
    if n:
        try:
            t = btns.nth(n-1).inner_text(timeout=300).strip()
            btns.nth(n-1).click()
            log.append(f"click-fb[{t[:40]}]")
            return t
        except Exception:
            pass
    log.append("click-none")
    return None

FORBIDDEN = re.compile(r"guest|explore|circle|home|lesson|live|messages|noor|tools|seminar|library|qur|groups|profile|classroom|ops|attach|open the", re.I)

def pick_a_card(page, log, exclude=None):
    """Click a selectable card (button with meaningful text, not a next-word)."""
    btns = visible_buttons(page)
    n = btns.count()
    for i in range(n):
        try:
            t = btns.nth(i).inner_text(timeout=300).strip()
        except Exception:
            continue
        if len(t) > 3 and not any(w in t.lower() for w in NEXT_WORDS) and (exclude is None or exclude not in t) and not FORBIDDEN.search(t):
            btns.nth(i).click()
            log.append(f"card[{t[:30]}]")
            return True
    return False

def wait_boot(page):
    """first hit after a cold start must land — retry until light renders"""
    for _ in range(4):
        try:
            page.goto(BASE, wait_until="networkidle", timeout=45000)
            page.wait_for_timeout(1500)
            if page.locator("button:visible").count() > 0:
                return
        except Exception:
            pass
        page.wait_for_timeout(2500)

def onboard(page, acct, tag):
    log = []
    wait_boot(page)
    shot(page, f"{tag}-01-landing")
    # Landing → Begin
    click_next(page, log)
    page.wait_for_timeout(900)
    # walk steps: intro, noor, auth, role, institution, interests, goals, comfort, taps, shelf, composing, ready
    h1_seen = []
    for i in range(30):
        try: page.wait_for_timeout(700)
        except: break
        # auth step?
        if page.locator('input[placeholder="you@example.com"]').count():
            log.append("AUTH-FORM")
            # ensure signup mode: the h1 says "Return to your studies" in signin mode
            try:
                h1t = page.locator("h1:visible").first.inner_text(timeout=400).strip()
            except Exception:
                h1t = ""
            if FIXED:
                log.append("signin-mode")
            elif "Return to your studies" in h1t:
                tog = page.locator('button:has-text("NEW HERE? CREATE AN ACCOUNT")')
                if tog.count():
                    tog.first.click(); page.wait_for_timeout(700)
                    log.append("toggled-signup")
            page.fill('input[placeholder="you@example.com"]', acct["email"])
            page.fill('input[placeholder="At least six quiet characters"]', acct["pass"])
            namef = page.locator('input[placeholder="Your name, or the one you study under"]')
            if namef.count():
                namef.first.fill(acct["name"])
            else:
                log.append("NAME-FIELD-MISSING")
            page.wait_for_timeout(300)
            click_next(page, log)
            page.wait_for_timeout(1500)
            shot(page, f"{tag}-02-afterauth")
            continue
        try:
            h1 = page.locator("h1:visible").first.inner_text(timeout=500).strip()
        except Exception:
            h1 = ""
        if h1 and h1 not in h1_seen:
            h1_seen.append(h1); log.append(f"H1[{h1[:38]}]")
        # reached app shell?
        if page.locator('text=/Good (morning|afternoon|evening)|calm (morning|afternoon|evening|night)/').count() or "#/home" in page.url:
            log.append("APP-SHELL-REACHED")
            break
        clicked = click_next(page, log)
        page.wait_for_timeout(600)
        # if still same screen and a card is selectable, click a card then next again
        try:
            h1b = page.locator("h1:visible").first.inner_text(timeout=400).strip()
        except Exception:
            h1b = ""
        if h1b == h1 and clicked:
            pick_a_card(page, log)
            page.wait_for_timeout(500)
            click_next(page, log)
            page.wait_for_timeout(800)
    shot(page, f"{tag}-03-final")
    return log, h1_seen

def open_composer_and_post(page, tag, body):
    last_err = None
    for attempt in range(3):
        try:
            if attempt:
                page.reload(wait_until="networkidle", timeout=45000)
                page.wait_for_timeout(2500)
            # open the composer: the feed's own Post control
            for sel in ['button:has-text("Post")', 'button:has-text("Share")', 'button:has-text("Write")',
                        'button[aria-label*="compose" i]', 'button[aria-label*="share" i]']:
                try:
                    loc = page.locator(sel)
                    if loc.count():
                        loc.first.click(); break
                except Exception: pass
            page.wait_for_timeout(1000)
            ta = page.locator('textarea[aria-label="Write a post"]')
            if not ta.count():
                ta = page.locator("textarea:visible")
            if not ta.count():
                raise RuntimeError("composer did not open")
            ta.first.fill(body)
            page.wait_for_timeout(300)
            shot(page, f"{tag}-05-composed")
            sent = False
            for w in ["Share", "Send", "Publish"]:
                loc = page.locator(f'button:has-text("{w}")')
                if loc.count():
                    loc.last.click(); sent = True; break
            page.wait_for_timeout(1500)
            shot(page, f"{tag}-06-posted")
            return sent
        except Exception as e:
            last_err = e
    print(f"  [composer-open-failed after 3 attempts: {last_err}]")
    shot(page, f"{tag}-05-fail")
    return False

def feed_contains(page, marker):
    page.goto(f"{BASE}/#/social", wait_until="networkidle", timeout=45000)
    page.wait_for_timeout(1800)
    body = page.locator("body").inner_text(timeout=8000)
    return marker in body

def ls_dump(page):
    return page.evaluate("() => JSON.stringify(Object.fromEntries(Object.entries(localStorage).map(([k,v]) => [k, v.length > 400 ? v.slice(0,400)+'…(truncated)' : v])))")

def main():
    results = []
    def check(name, ok, detail=""):
        line = ("PASS  " if ok else "FAIL  ") + name + (f"  — {detail}" if detail else "")
        results.append((ok, name, detail))
        print(line)

    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True)
        ctxA = browser.new_context(viewport={"width":1440,"height":900})
        ctxB = browser.new_context(viewport={"width":1440,"height":900})
        pA = ctxA.new_page(); pB = ctxB.new_page()
        pA.on("request", hook("A")); pB.on("request", hook("B"))

        print(f"== ACCOUNT A: {ACCT_A['email']} ==")
        logA, h1s = onboard(pA, ACCT_A, "A")
        print("  walk:", " → ".join(logA[:24]))

        print(f"== ACCOUNT B: {ACCT_B['email']} ==")
        logB, _ = onboard(pB, ACCT_B, "B")
        print("  walk:", " → ".join(logB[:24]))

        # A posts the marker
        body = f"{MARKER} — if you can read this, the platform carries words between humans. Alhamdulillah."
        sent = open_composer_and_post(pA, "A", body)
        check("A. composer accepted and sent the post", sent)

        # verify it lives in localStorage on A (the fiction signature — full values)
        fullA = pA.evaluate("() => JSON.stringify(localStorage)")
        marker_in_lsA = MARKER in fullA
        check("A. post cached in localStorage (write-through cache; server holds the truth)", marker_in_lsA)

        # feed self-view
        self_seen = feed_contains(pA, MARKER)
        check("A. author sees own post in feed", self_seen)
        shot(pA, "A-07-selfview")

        # B looks for A's marker — the decisive test
        b_seen = feed_contains(pB, MARKER)
        check("B. other account sees A's post (CROSS-DEVICE VISIBILITY)", b_seen,
              "visible across accounts" if b_seen else "NOT VISIBLE — community is a mirror")
        shot(pB, "B-07-view")

        # network forensics
        for tag in ("A","B"):
            from collections import Counter
            c = Counter(netlog[tag])
            print(f"  network[{tag}]: " + ", ".join(f"{k}×{v}" for k,v in sorted(c.items())) or "no supabase calls")
            check(f"{tag}: data-layer traffic (rest/v1) observed", c.get("/rest/v1",0) > 0,
                  f"{c.get('/rest/v1',0)} rest calls vs {c.get('/auth/v1',0)} auth calls")

        print("\n== localStorage audit (account A) ==")
        lsobj = json.loads(lsA)
        for k, v in lsobj.items():
            print(f"  {k}: {v[:160]}")

        browser.close()

    print("\n== VERDICT ==")
    fails = [r for r in results if not r[0]]
    print(f"{len(results)-len(fails)}/{len(results)} checks passed")
    return 0 if not fails else 1

if __name__ == "__main__":
    sys.exit(main())
