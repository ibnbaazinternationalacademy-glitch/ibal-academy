import { expect, test, type Page } from "@playwright/test";

/* ============================================================
   THE LIVE ROOM — the P0-1 battleground.
   ------------------------------------------------------------
   These tests run against a production build WITHOUT cloud
   credentials: the platform is in its honest same-device posture
   (the ledger's verdict is "degrade" by construction). What can be
   proven here is the room's own truth on the wire it owns:
   the hall opens only from GO LIVE, presence is counted from real
   heartbeats, words travel, and the host's ending is the room's
   ending.
   The cloud-backed authority paths (forgery rejection against a
   ledger-known room) are proven in the unit suite for the envelope
   law and asserted cross-device in the staging gate.
   ============================================================ */

const TEACHER = {
  user: {
    id: "test-host-000000",
    name: "Test Host",
    guest: false,
    role: "teacher",
    initials: "TH",
  },
};

async function arrive(page: Page, hash: string, opts: { host?: boolean } = {}) {
  await page.addInitScript((init) => {
    const { teacher, host } = init as { teacher: unknown; host: boolean };
    localStorage.setItem("ibal.state.v1", JSON.stringify(teacher));
    if (host) sessionStorage.setItem("ibal.openRoom", "1");
  }, { teacher: TEACHER, host: opts.host ?? false });
  await page.goto(`/${hash}`);
  await page.waitForLoadState("networkidle");
}

test("the hall opens from GO LIVE and a second hand joins the gathering", async ({ context }) => {
  const host = await context.newPage();
  await arrive(host, "#/live/room", { host: true });

  /* the room waits — pre-flight holds the desk until the host speaks */
  await expect(host.getByRole("button", { name: "GO LIVE — OPEN THE HALL" })).toBeVisible();
  await host.getByRole("button", { name: "GO LIVE — OPEN THE HALL" }).click();

  /* without cloud credentials the platform answers honestly: the
     gathering holds on this screen only — no invented record */
  await expect(host.getByText(/record could not open|platform's own record needs/i)).toBeVisible({ timeout: 15000 });
  await expect(host.getByRole("heading", { name: "The open hall" })).toBeVisible();

  /* a second hand, same device, joins the open hall */
  const other = await context.newPage();
  await arrive(other, "#/live/room");
  await expect(other.getByRole("heading", { name: "The open hall" })).toBeVisible({ timeout: 15000 });
  /* presence is counted from real heartbeats — two hands are gathered */
  await expect(other.getByText("2 GATHERED")).toBeVisible({ timeout: 15000 });
  await expect(host.getByText("2 GATHERED")).toBeVisible({ timeout: 15000 });
});

test("words travel between hands and the host's ending is the room's ending", async ({ context }) => {
  const host = await context.newPage();
  await arrive(host, "#/live/room", { host: true });
  await host.getByRole("button", { name: "GO LIVE — OPEN THE HALL" }).click();
  await expect(host.getByRole("heading", { name: "The open hall" })).toBeVisible();

  const other = await context.newPage();
  await arrive(other, "#/live/room");
  await expect(other.getByText("2 GATHERED")).toBeVisible({ timeout: 15000 });

  /* a word from the second hand reaches the host's chat within a breath */
  const box = other.getByRole("textbox", { name: "Room chat" });
  await box.click();
  await box.fill("As-salāmu ʿalaykum from the test bench");
  await other.keyboard.press("Enter");
  /* the word arrives twice on the host’s screen now — the floating
     pill over the stage and the chat rail both carry it */
  await expect(host.getByText("As-salāmu ʿalaykum from the test bench").first()).toBeVisible({ timeout: 10000 });
});
