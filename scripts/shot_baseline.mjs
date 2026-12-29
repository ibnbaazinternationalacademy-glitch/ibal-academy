/* BASELINE SCREENSHOTS — the current state before transformation.
   Desktop 1440x900 + mobile 390x844 against the local dev server. */
import { chromium } from "playwright";
import fs from "node:fs";

const BASE = "http://localhost:3000";
const OUT = "screenshots/ibal-transformation/baseline";
fs.mkdirSync(OUT, { recursive: true });

const routes = [
  ["home", "#/home"],
  ["learn", "#/learn"],
  ["quran", "#/quran"],
  ["social", "#/social"],
  ["live", "#/live"],
  ["groups", "#/groups"],
  ["messages", "#/messages"],
  ["noor", "#/noor"],
  ["classroom", "#/classroom"],
  ["library", "#/library"],
];

const run = async () => {
  const browser = await chromium.launch();
  for (const [w, h, tag] of [[1440, 900, "desktop"], [390, 844, "mobile"]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    // first visit: the entry flow (onboarding gate)
    await page.goto(BASE + "/", { waitUntil: "networkidle", timeout: 60000 });
    await page.waitForFunction(() => !document.querySelector(".anim-breathe"), { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(3000);
    await page.screenshot({ path: `${OUT}/entry-${tag}.png` });
    // walk the entry flow as guest if the door is present
    const enter = page.getByText(/ENTER|BEGIN|OPEN/i).first();
    if (await enter.isVisible().catch(() => false)) {
      await enter.click({ timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(2000);
    }
    for (const [name, hash] of routes) {
      try {
        await page.goto(`${BASE}/${hash}`, { waitUntil: "domcontentloaded" });
        // the boot veil (the breathing dot) must hand over to real UI first
        await page.waitForFunction(
          () => !document.querySelector(".anim-breathe"),
          { timeout: 15000 }
        ).catch(() => {});
        await page.waitForTimeout(2500);
        await page.screenshot({ path: `${OUT}/${name}-${tag}.png` });
        console.log(`${name}-${tag}: ok`);
      } catch (e) {
        console.log(`${name}-${tag}: FAIL ${String(e).slice(0, 80)}`);
      }
    }
    console.log(`errors[${tag}]:`, errors.length);
    await ctx.close();
  }
  await browser.close();
};
run().catch((e) => { console.error(e); process.exit(1); });
