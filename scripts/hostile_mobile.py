import secrets
"""
HOSTILE EXPERIMENT 05 — Mobile-class pass (390×844) over the pillars.
Onboarding on a phone-class screen, then the five pillars: overflow,
overlap, and reachability of the primary controls.
"""
import os, re, sys, time
from playwright.sync_api import sync_playwright

BASE = os.environ.get("AUDIT_BASE", "http://localhost:3111")
TS = str(int(time.time()))
ACCT = {"email": f"mobile-{TS}@example.com", "pass": secrets.token_urlsafe(12), "name": "Layla M"}

NEXT_WORDS = ["continue", "next", "begin the journey", "enter ibal", "done", "skip",
              "not now", "start", "keep", "arrive", "open", "ready", "sign up", "create"]
FORBIDDEN = re.compile(r"guest|explore|circle|home|lesson|live|messages|noor|tools|seminar|library|qur|groups|profile|classroom|ops|attach|open the", re.I)

def click_next(page):
    btns = page.locator("button:visible")
    n = btns.count()
    labels = []
    for i in range(n):
        try: labels.append((i, btns.nth(i).inner_text(timeout=300).strip()))
        except Exception: labels.append((i, ""))
    for w in NEXT_WORDS:
        for i, t in labels:
            if w.lower() in t.lower() and len(t) < 60:
                btns.nth(i).click(); return t
    if n:
        try:
            t = btns.nth(n-1).inner_text(timeout=300).strip()
            btns.nth(n-1).click(); return t
        except Exception: pass
    return None

def pick_card(page):
    btns = page.locator("button:visible")
    n = btns.count()
    for i in range(n):
        try: t = btns.nth(i).inner_text(timeout=300).strip()
        except Exception: continue
        if len(t) > 3 and not any(w in t.lower() for w in NEXT_WORDS) and not FORBIDDEN.search(t):
            btns.nth(i).click(); return True
    return False

def onboard(page, acct):
    for _ in range(4):
        try:
            page.goto(BASE, wait_until="networkidle", timeout=45000)
            page.wait_for_timeout(1500)
            if page.locator("button:visible").count() > 0: break
        except Exception: page.wait_for_timeout(2500)
    click_next(page); page.wait_for_timeout(900)
    for _ in range(28):
        page.wait_for_timeout(500)
        if page.locator('input[placeholder="you@example.com"]').count():
            try: h1t = page.locator("h1:visible").first.inner_text(timeout=400).strip()
            except Exception: h1t = ""
            if "Return to your studies" in h1t:
                tog = page.locator('button:has-text("NEW HERE? CREATE AN ACCOUNT")')
                if tog.count(): tog.first.click(); page.wait_for_timeout(700)
            page.fill('input[placeholder="you@example.com"]', acct["email"])
            page.fill('input[placeholder="At least six quiet characters"]', acct["pass"])
            nf = page.locator('input[placeholder="Your name, or the one you study under"]')
            if nf.count(): nf.first.fill(acct["name"])
            click_next(page); page.wait_for_timeout(1400); continue
        if (page.locator('text=/Good (morning|afternoon|evening)|calm (morning|afternoon|evening|night)/').count()
                or "#/home" in page.url
                or (page.locator('button:has-text("Circle")').count() and page.locator('button:has-text("Home")').count())):
            break
        c = click_next(page); page.wait_for_timeout(400)
        if c:
            pick_card(page); page.wait_for_timeout(300); click_next(page); page.wait_for_timeout(600)

def overflow_check(page):
    return page.evaluate("""() => {
        const doc = document.documentElement;
        return { scrollW: doc.scrollWidth, clientW: doc.clientWidth,
                 over: doc.scrollWidth > doc.clientWidth + 1 };
    }""")

PILLARS = ["home", "learn", "quran", "library", "live", "social", "messages", "noor", "tools", "profile"]

def main():
    fails = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True)
        ctx = browser.new_context(viewport={"width":390,"height":844},
                                  user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
                                  has_touch=True, is_mobile=True)
        page = ctx.new_page()
        errors = []
        page.on("console", lambda m: errors.append(f"{m.text[:160]}") if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(f"pageerror: {str(e)[:160]}"))

        onboard(page, ACCT)
        print("== mobile onboarding complete ==")

        results = []
        def check(name, ok, detail=""):
            results.append((ok, name, detail))
            print(("PASS  " if ok else "FAIL  ") + name + (f"  — {detail}" if detail else ""))
            if not ok: fails.append(name)

        for r in PILLARS:
            page.goto(f"{BASE}/#/{r}", wait_until="networkidle", timeout=45000)
            page.wait_for_timeout(1300)
            ov = overflow_check(page)
            tag = f"#/{r}"
            check(f"{tag}: no horizontal overflow", not ov["over"],
                  f"scrollW={ov['scrollW']} clientW={ov['clientW']}" if ov["over"] else "")
            page.screenshot(path=f"/tmp/render/m-{r.replace('/', '_')}.png")

        # reachability: the composer + send control on Circle, on a phone
        page.goto(f"{BASE}/#/social", wait_until="networkidle", timeout=45000)
        page.wait_for_timeout(1500)
        btn = page.locator('button:has-text("Post")').first
        reach = btn.bounding_box()
        check("Circle: Post control present", btn.count() > 0 and reach is not None)
        if reach:
            inside = reach["y"] < 844 and reach["x"] < 390
            check("Circle: Post control inside the phone viewport", inside, str({k: round(v) for k, v in reach.items()}))
        print("\nconsole errors:", len(errors))
        for e in errors[:6]: print("  ", e)
        check("mobile: console clean across pillars", not errors)
        browser.close()

    print(f"\n== VERDICT: {len(results)-len(fails)}/{len(results)} passed ==")
    return 0 if not fails else 1

if __name__ == "__main__":
    sys.exit(main())
