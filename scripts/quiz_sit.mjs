/* QUIZ SIT — take the poured quiz through the UI, server grades. */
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
  await page.waitForTimeout(5500);
  console.log("signed in:", (await page.locator("body").innerText()).includes("Operations"));

  // the lesson screen carries the quiz door — open lesson 1 of the course
  const COURSE = "0d158afe-c561-4b6e-9dbb-812e0b2ba2da";
  await page.goto(`http://localhost:3000/#/learn/lesson/${COURSE}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(4500);
  const body1 = (await page.locator("body").innerText());
  console.log("LESSON SCREEN:", body1.includes("TAKE THE QUIZ") ? "quiz door present" : body1.slice(150, 320).replace(/\n+/g, " | "));
  const quizDoor = page.locator("button:visible, a:visible").filter({ hasText: /TAKE THE QUIZ/i }).first();
  if (await quizDoor.isVisible().catch(() => false)) {
    await quizDoor.click({ timeout: 6000 });
    await page.waitForTimeout(4000);
  } else {
    console.log("quiz door not visible — checking for inline quiz");
  }
  await page.screenshot({ path: "screenshots/ibal-transformation/v2-learning/quiz.png" });

  // answer the question
  const optA = page.locator("button:visible").filter({ hasText: /An account that carries your record/i }).first();
  if (await optA.isVisible().catch(() => false)) {
    await optA.click({ timeout: 5000 });
    await page.waitForTimeout(700);
    await page.screenshot({ path: "screenshots/ibal-transformation/v2-learning/quiz-answered.png" });
    await page.locator("button:visible").filter({ hasText: /Finish|Next|GRADES/i }).first().click({ timeout: 6000 });
    await page.waitForTimeout(4500);
    const res = (await page.locator("body").innerText());
    const kept = res.includes("KEPT") || /\d+ OF \d+/.test(res) || res.includes("100%");
    console.log("QUIZ GRADED:", kept ? "the server kept it" : res.slice(140, 300).replace(/\n+/g, " | "));
    await page.screenshot({ path: "screenshots/ibal-transformation/v2-learning/quiz-graded.png" });
  } else {
    console.log("QUIZ OPTIONS NOT RENDERED");
  }
  console.log("errors:", errs);
  await browser.close();
};
run().catch((e) => { console.error(e); process.exit(1); });
