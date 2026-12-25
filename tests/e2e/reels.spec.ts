import { expect, test, type Page } from "@playwright/test";

/* ============================================================
   THE SHORTS WALL — the growth engine.
   ------------------------------------------------------------
   Against a production build without cloud credentials:
   the wall is empty and says so (nothing is invented), the
   capture door belongs to accounts and says so, and the
   composer publishes nothing until real bytes are chosen.
   ============================================================ */

const TEACHER = { id: "test-host-000000", name: "Test Host", guest: false, role: "teacher", initials: "TH" };

const GUEST = { id: "guest-0000000000", name: "Guest", guest: true, role: "student", initials: "GU" };

async function arriveAs(page: Page, who: unknown, hash: string) {
  await page.addInitScript((u) => {
    localStorage.setItem("ibal.state.v1", JSON.stringify({ user: u }));
  }, who);
  await page.goto(`/${hash}`);
  await page.waitForLoadState("networkidle");
}

test("the wall keeps its honest quiet when no real moment exists", async ({ page }) => {
  await arriveAs(page, GUEST, "#/social/reels");
  await expect(page.getByText("THE STAGE IS STILL DARK")).toBeVisible({ timeout: 15000 });
  await expect(page.getByText("No teaching moments captured yet")).toBeVisible();
  /* no invented film, no invented timer — the quiet is stated */
  await expect(page.getByText("WATCHED")).toHaveCount(0);
});

test("a guest is told the capture door belongs to accounts", async ({ page }) => {
  await arriveAs(page, GUEST, "#/social/reels");
  await page.getByRole("button", { name: "Capture a teaching moment" }).click();
  await expect(page.getByText("Capturing belongs to accounts — the wall keeps its words honest")).toBeVisible();
  await page.waitForURL(/#\/(invite|home)/, { timeout: 10000 });
});

test("the composer publishes nothing until the bytes are chosen", async ({ page }) => {
  await arriveAs(page, TEACHER, "#/social/reels");
  await page.getByRole("button", { name: "Capture a teaching moment" }).click();
  await expect(page.getByText("Choose or record the film")).toBeVisible();
  /* caption alone does not arm the door — no bytes, no publish */
  const caption = page.getByPlaceholder("One honest sentence about this moment…");
  await caption.fill("A moment worth keeping");
  const publish = page.getByRole("button", { name: "PUBLISH TO THE WALL" });
  await expect(publish).toBeDisabled();
  /* the teaching and the source are part of the form's own law */
  await expect(page.getByText("THE TEACHING")).toBeVisible();
  await expect(page.getByText("THE SOURCE — WHERE IT COMES FROM")).toBeVisible();
});
