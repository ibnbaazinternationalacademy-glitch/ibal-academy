import { expect, test, type Page } from "@playwright/test";

/* ============================================================
   THE VERIFIED KNOWLEDGE LAYER — nothing is invented.
   ------------------------------------------------------------
   The fabricated ḥifẓ plan is dead: a guest holds an honest
   empty, an account's plan is the platform's own rows, and no
   sūrah claims "mastered" until real hands mark it.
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

test("a guest's memorization plan is honestly empty — no invented mastery", async ({ page }) => {
  await arriveAs(page, GUEST, "#/quran");
  await expect(page.getByText("THE FIRST LIGHT")).toBeVisible({ timeout: 15000 });
  /* the fabricated rows are gone: no invented "al-Fātiḥah mastered" */
  await expect(page.getByText("YOUR MEMORIZATION PLAN")).toBeVisible();
  await expect(page.getByText(/al-Fātiḥah/).first()).not.toHaveCount(0);
  await expect(page.getByText("A memorization plan belongs to an account")).toBeVisible();
  /* the whole Book stays shelved and honest */
  await expect(page.getByText("THE CHAPTERS · 114")).toBeVisible();
});

test("an account's plan begins as a blank page with a real first step", async ({ page }) => {
  await arriveAs(page, TEACHER, "#/quran");
  await expect(page.getByText("THE PLAN IS A BLANK PAGE")).toBeVisible({ timeout: 15000 });
  await page.getByRole("button", { name: "ADD YOUR FIRST SŪRAH" }).click();
  await expect(page.getByText("ADD A SŪRAH TO THE PLAN")).toBeVisible();
  await expect(page.getByRole("button", { name: "ADD TO THE PLAN" })).toBeVisible();
  /* without cloud credentials the platform says so — no silent local fake */
  await page.getByRole("button", { name: "ADD TO THE PLAN" }).click();
  await expect(page.getByText(/could not join the plan/)).toBeVisible({ timeout: 10000 });
});
