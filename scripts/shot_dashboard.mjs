/* DASHBOARD SHOTS — walk the entry flow as guest, then photograph home. */
import { chromium } from "playwright";

const OUT = "screenshots/ibal-transformation/v2-dashboard";
const run = async () => {
  const browser = await chromium.launch();
  const errs = [];
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errs.push(String(e).slice(0, 150)));
  await page.goto("http://localhost:3000/", { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(3500);
  // walk the First Light to the door — find the entry CTA (ENTER / BEGIN / continue as guest)
  for (let i = 0; i < 20; i++) {
    const body = (await page.locator("body").innerText()).slice(0, 600);
    if (body.includes("Explore as a guest")) {
      await page.locator("button:visible").filter({ hasText: /Explore as a guest/i }).first().click({ timeout: 4000 }).catch(() => {});
      await page.waitForTimeout(1500);
      continue;
    }
    if (body.includes("Dashboard") || body.includes("ROOMS OF THE HOUSE") || body.includes("GOOD")) break;
    const btn = page.locator("button:visible").filter({ hasText: /^(ENTER|BEGIN|CONTINUE|MEET NOOR|OPEN|THE LIGHT|NEXT|I AM READY|KEEP WALKING)/i }).first();
    if (await btn.isVisible().catch(() => false)) await btn.click({ timeout: 4000 }).catch(() => {});
    else await page.locator("button:visible").last().click({ timeout: 4000 }).catch(() => {});
    await page.waitForTimeout(900);
  }
  await page.waitForTimeout(2000);
  // walk straight home by address — the onboarding completion is kept on this device
  await page.goto("http://localhost:3000/#/home", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2500);
  const body = (await page.locator("body").innerText()).slice(0, 400).replace(/\n+/g, " | ");
  console.log("LANDING TEXT:", body);
  await page.screenshot({ path: `${OUT}/home-desktop.png`, fullPage: false });
  await page.screenshot({ path: `${OUT}/home-desktop-full.png`, fullPage: true });
  // mobile
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mpage = await mctx.newPage();
  mpage.on("pageerror", (e) => errs.push("M:" + String(e).slice(0, 150)));
  await mpage.goto("http://localhost:3000/", { waitUntil: "networkidle", timeout: 60000 });
  await mpage.waitForTimeout(3000);
  for (let i = 0; i < 20; i++) {
    const body = (await mpage.locator("body").innerText()).slice(0, 600);
    if (body.includes("Explore as a guest")) {
      await mpage.locator("button:visible").filter({ hasText: /Explore as a guest/i }).first().click({ timeout: 4000 }).catch(() => {});
      await mpage.waitForTimeout(1500);
      continue;
    }
    if (body.includes("Dashboard") || body.includes("ROOMS OF THE HOUSE") || body.includes("GOOD")) break;
    const btn = mpage.locator("button:visible").filter({ hasText: /^(ENTER|BEGIN|CONTINUE|MEET NOOR|OPEN|THE LIGHT|NEXT|I AM READY|KEEP WALKING)/i }).first();
    if (await btn.isVisible().catch(() => false)) await btn.click({ timeout: 4000 }).catch(() => {});
    else await mpage.locator("button:visible").last().click({ timeout: 4000 }).catch(() => {});
    await mpage.waitForTimeout(900);
  }
  await mpage.waitForTimeout(2000);
  await mpage.goto("http://localhost:3000/#/home", { waitUntil: "domcontentloaded" });
  await mpage.waitForTimeout(2500);
  await mpage.screenshot({ path: `${OUT}/home-mobile.png` });
  await mpage.screenshot({ path: `${OUT}/home-mobile-full.png`, fullPage: true });
  console.log("ERRORS:", errs.length, errs.slice(0, 4));
  await browser.close();
};
run().catch((e) => { console.error(e); process.exit(1); });
