import { expect, test } from "@playwright/test";

/* ============================================================
   THE RELAY DOOR — /api/turn.

   Against an env-less production build the door answers the
   honest "none": no invented relay, no fake credentials, and
   the client keeps its STUN base (the room still opens). This
   is the regression test for the rehearsal finding that the
   client read a TURN row the migration deletes: the door must
   exist, refuse honestly when unconfigured, and never crash
   the boot that awaits it.
   ============================================================ */

test("the relay door refuses honestly when no relay is configured", async ({ request }) => {
  const res = await request.get("/api/turn");
  expect(res.status()).toBe(200);
  const body = (await res.json()) as { relay?: string; urls?: string[]; reason?: string };
  /* the door answers; the answer is an honest "no relay" — no invented
     credentials, no fake urls (the /api/translate GET idiom) */
  expect(body.relay).toBe("stun-only");
  expect(body.urls).toEqual([]);
  expect(body.reason).toContain("TURN_URLS");
  expect(res.headers()["cache-control"]).toContain("no-store");
});

test("the relay door's refusal never breaks the room — the app still boots on STUN", async ({ page }) => {
  const guest = { id: "guest-0000000000", name: "Guest", guest: true, role: "student", initials: "GU" };
  await page.addInitScript((u) => {
    localStorage.setItem("ibal.state.v1", JSON.stringify({ user: u }));
  }, guest);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  /* the live room is a long-lived SPA — networkidle is brittle there;
     the honest wait is for the room's own words: the seminar hall's
     quiet state for a guest */
  await page.goto("/#/live/room/seminar", { waitUntil: "domcontentloaded" });
  await expect(page.getByText("THE HALL IS QUIET")).toBeVisible({ timeout: 15000 });
  expect(errors).toEqual([]);
});
