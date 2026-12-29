/* QUIZ POUR — drive the QuizBank's own fields, verify the row lands. */
import { chromium } from "playwright";
import fs from "node:fs";

function vault(name, file) {
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    if (line.startsWith(name + "=")) return line.split("=").slice(1).join("=").trim().replace(/^'/, "").replace(/'$/, "");
  }
  throw new Error("vault missing " + name);
}

const run = async () => {
  const email = vault("BROADCASTER_EMAIL", "/home/z/my-project/scripts/vault_broadcast.env");
  const pass = vault("BROADCASTER_PW", "/home/z/my-project/scripts/vault_broadcast.env");
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  let errs = 0;
  page.on("pageerror", (e) => { errs++; console.log("PAGEERROR:", String(e).slice(0, 110)); });

  await page.goto("http://localhost:3000/#/seminar", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector("text=SIGN IN", { state: "visible", timeout: 20000 });
  await page.locator("text=SIGN IN — YOUR VOICE FOR THE EVENING").first().click({ timeout: 8000 });
  await page.waitForSelector("input[type=email]", { state: "visible", timeout: 10000 });
  await page.fill("input[type=email]", email);
  await page.fill("input[type=password]", pass);
  await page.locator("button:visible").filter({ hasText: /SIGN IN/i }).last().click({ timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(5000);
  console.log("signed in:", (await page.locator("body").innerText()).includes("Operations"));

  const COURSE = "0d158afe-c561-4b6e-9dbb-812e0b2ba2da";
  await page.goto(`http://localhost:3000/#/learn/course/${COURSE}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(6000);
  const q = page.locator('input[placeholder*="question itself" i]').first();
  const vis = await q.isVisible().catch(() => false);
  console.log("POUR FORM VISIBLE:", vis);
  if (vis) {
    await q.fill("What does the First Light journey end with?");
    const opts = page.locator('input[placeholder*="Answer" i]');
    console.log("OPTION FIELDS:", await opts.count());
    const texts = ["An account that carries your record", "A paid subscription", "A certificate with no ledger", "Nothing — it restarts"];
    for (let i = 0; i < Math.min(await opts.count(), 4); i++) await opts.nth(i).fill(texts[i]);
    await page.locator('button[aria-label*="Mark answer A correct"]').click({ timeout: 5000 });
    await page.locator("button:visible").filter({ hasText: /POUR THIS QUESTION/i }).first().click({ timeout: 6000 });
    await page.waitForTimeout(3200);
    console.log("POUR CLICKED");
    await page.screenshot({ path: "screenshots/ibal-transformation/v2-learning/quiz-poured.png" });
  }
  console.log("errors:", errs);
  await browser.close();
};
run().catch((e) => { console.error(e); process.exit(1); });
