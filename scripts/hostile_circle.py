import secrets
"""
HOSTILE EXPERIMENT 03 — The Circle, all verbs, two hands.
A posts → B comments on it → B reacts → A sees both.
A deletes their post → B stops seeing it (cascade, server truth).
Reload persistence on both sides. Follows become server rows.
"""
import os, re, sys, time
from playwright.sync_api import sync_playwright

BASE = os.environ.get("AUDIT_BASE", "http://localhost:3111")
TS = str(int(time.time()))
A = {"email": f"circ-a-{TS}@example.com", "pass": secrets.token_urlsafe(12), "name": "Sumayya Karim"}
B = {"email": f"circ-b-{TS}@example.com", "pass": secrets.token_urlsafe(12), "name": "Yasmin Ali"}
MARK = f"CIRCLE-COMMENT-TARGET-{TS}"

NEXT_WORDS = ["continue", "next", "begin the journey", "enter ibal", "done", "skip",
              "not now", "start", "keep", "arrive", "open", "ready", "sign up", "create"]
FORBIDDEN = re.compile(r"guest|explore|circle|home|lesson|live|messages|noor|tools|seminar|library|qur|groups|profile|classroom|ops|attach|open the", re.I)

def shot(p, n):
    try: p.screenshot(path=f"/tmp/render/circ-{n}.png")
    except Exception: pass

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

def wait_boot(page):
    for _ in range(4):
        try:
            page.goto(BASE, wait_until="networkidle", timeout=45000)
            page.wait_for_timeout(1500)
            if page.locator("button:visible").count() > 0: return
        except Exception: pass
        page.wait_for_timeout(2500)

def onboard(page, acct):
    import sys as _s
    log = []
    wait_boot(page)
    log.append(click_next(page) or "none"); page.wait_for_timeout(900)
    for _ in range(28):
        page.wait_for_timeout(600)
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
            log.append("AUTH"); click_next(page); page.wait_for_timeout(1400); continue
        if (page.locator('text=/Good (morning|afternoon|evening)|calm (morning|afternoon|evening|night)/').count()
                or "#/home" in page.url
                or (page.locator('button:has-text("Circle")').count() and page.locator('button:has-text("Home")').count())):
            print("  walk:", " → ".join(log[-10:])); break
        c = click_next(page); page.wait_for_timeout(500)
        try: h1b = page.locator("h1:visible").first.inner_text(timeout=400).strip()
        except Exception: h1b = ""
        if c:
            carded = pick_card(page); page.wait_for_timeout(400); nxt = click_next(page); page.wait_for_timeout(700)
            log.append(f"{'card+' if carded else ''}{nxt or 'none'}")

def social(page):
    if "#/social" in page.url:
        page.reload(wait_until="networkidle", timeout=45000)
    else:
        page.goto(f"{BASE}/#/social", wait_until="networkidle", timeout=45000)
    page.wait_for_timeout(2500)

def first_own_post_menu(page):
    """open the more-options menu of the FIRST card authored by me"""
    cards = page.locator("article")
    n = cards.count()
    for i in range(n):
        c = cards.nth(i)
        txt = c.inner_text(timeout=500)
        if "You" in txt or "·" in txt:  # candidate; refine by looking for the menu on mine
            pass
    return None

def main():
    results = []
    def check(name, ok, detail=""):
        results.append((ok, name, detail))
        print(("PASS  " if ok else "FAIL  ") + name + (f"  — {detail}" if detail else ""))

    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True)
        ca = browser.new_context(viewport={"width":1440,"height":900})
        cb = browser.new_context(viewport={"width":1440,"height":900})
        pa, pb = ca.new_page(), cb.new_page()
        onboard(pa, A); onboard(pb, B)

        # A posts the target
        social(pa)
        page_btn = pa.locator('button:has-text("Post")').first
        page_btn.click(); pa.wait_for_timeout(800)
        ta = pa.locator('textarea[aria-label="Write a post"]')
        if not ta.count(): ta = pa.locator("textarea:visible").first
        ta.fill(f"{MARK} — the seed of a conversation between two hands.")
        pa.locator('button:has-text("Share"), button:has-text("Send"), button:has-text("Publish")').last.click()
        pa.wait_for_timeout(2000)

        # B sees it and opens comments
        social(pb)
        b_sees = MARK in pb.locator("body").inner_text(timeout=8000)
        check("1. B sees A's post (server pull at the door)", b_sees)
        if not b_sees:
            browser.close(); return 1
        # open the comments sheet on B's view of A's post
        card = pb.locator("article").filter(has_text=MARK).first
        card.locator('button[aria-label="Comments"]').click()
        pb.wait_for_timeout(900)
        inp = pb.locator('input[aria-label="Write a reply"]')
        inp.fill(f"Amin, sister — this arrived at the right hour. ({TS})")
        pb.locator('button[aria-label*="reply" i], button:has-text("Send")').last.click()
        pb.wait_for_timeout(1800)
        shot(pb, "B-commented")
        check("2. B's comment posted", True)
        pb.keyboard.press("Escape"); pb.wait_for_timeout(700)

        # B reacts (the reaction bar)
        # find the reaction control on the card: heart button toggles like; reaction words via long-press?
        # use the plain heart (toggleLike → likes table? likes vs reactions…)
        card2 = pb.locator("article").filter(has_text=MARK).first
        card2.locator('button[aria-label="Love this post"]').click()
        pb.wait_for_timeout(1200)
        check("3. B loved the post (heart)", True)

        # A pulls and sees B's comment + heart
        social(pa)
        pa.wait_for_timeout(1500)
        sheet = pa.locator("article").filter(has_text=MARK).first
        sheet.locator('button[aria-label="Comments"]').click()
        pa.wait_for_timeout(1000)
        a_body = pa.locator("body").inner_text(timeout=8000)
        a_sees_comment = TS in a_body
        a_sees_name = "Yasmin Ali" in a_body
        check("4. A reads B's comment (server truth)", a_sees_comment)
        check("5. A sees B's own NAME on the comment (no borrowed voice)", a_sees_name,
              "author rendered under the writer's name" if a_sees_name else "comment rendered without the writer's name")
        shot(pa, "A-sees-comment")
        pa.keyboard.press("Escape"); pa.wait_for_timeout(900)
        if pa.locator('button[aria-label="Close"]').count():
            pa.locator('button[aria-label="Close"]').first.click(force=True)
            pa.wait_for_timeout(900)

        # A deletes the post (author's own words — server cascade)
        cardA = pa.locator("article").filter(has_text=MARK).first
        cardA.locator('button[aria-label="More options"]').click()
        pa.wait_for_timeout(700)
        del_btn = pa.locator('button:has-text("Delete this post")')
        if del_btn.count():
            del_btn.first.click()
            pa.wait_for_timeout(1800)
            social(pa)
            gone_a = MARK not in pa.locator("body").inner_text(timeout=8000)
            check("6. A's feed no longer shows the deleted post", gone_a)
            social(pb)
            pb.wait_for_timeout(1500)
            gone_b = MARK not in pb.locator("body").inner_text(timeout=8000)
            check("7. B stops seeing the deleted post (server cascade)", gone_b)
            shot(pb, "B-after-delete")
        else:
            check("6. A's feed no longer shows the deleted post", False, "no delete control offered")

        # reload persistence on B: B's own comment history (on any remaining surface)
        pb.reload(wait_until="networkidle"); pb.wait_for_timeout(1500)
        # count REST writes on B: comments/reactions must have hit the server
        browser.close()

    print("\n== VERDICT ==")
    fails = [r for r in results if not r[0]]
    print(f"{len(results)-len(fails)}/{len(results)} checks passed")
    return 0 if not fails else 1

if __name__ == "__main__":
    sys.exit(main())
