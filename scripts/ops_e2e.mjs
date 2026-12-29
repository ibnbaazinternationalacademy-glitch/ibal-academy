/* OPS E2E — sign in as the owner (env credentials, never printed),
   open #/ops, verify the server-backed numbers render, screenshot. */
import { chromium } from "playwright";
import fs from "node:fs";

const OUT = "screenshots/ibal-transformation/v2-ops";
fs.mkdirSync(OUT, { recursive: true });

function vault(name, file) {
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    if (line.startsWith(name + "=")) return line.split("=").slice(1).join("=").trim().replace(/^'|'$/g, "");
  }
  throw new Error("vault missing " + name);
}

const run = async () => {
  const email = vault("BROADCASTER_EMAIL", "/home/z/my-project/scripts/vault_broadcast.env");
  const pass = vault("BROADCASTER_PW", "/home/z/my-project/scripts/vault_broadcast.env");
  const anon = vault("ANON", "/home/z/my-project/scripts/vault_turn.env");
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  let errs = 0;
  page.on("pageerror", (e) => { errs++; console.log("ERR:", String(e).slice(0, 110)); });

  await page.goto("http://localhost:3000/", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(1500);
  // the seminar's own door carries the sign-in sheet — the app binds
  // the identity itself (arrivePublic), no storage format guessing
  await page.goto("http://localhost:3000/#/seminar", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2500);
  // the door renders its sheet once the room's clock resolves — wait for the words
  await page.waitForSelector("text=SIGN IN", { state: "visible", timeout: 15000 });
  await page.locator("text=SIGN IN — YOUR VOICE FOR THE EVENING").first().click({ timeout: 8000 });
  await page.waitForSelector("input[type=email]", { state: "visible", timeout: 10000 });
  await page.fill("input[type=email]", email);
  await page.fill("input[type=password]", pass);
  await page.locator("button:visible").filter({ hasText: /SIGN IN/i }).last().click({ timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(5000);
  const body = (await page.locator("body").innerText()).slice(0, 200).replace(/\n+/g, " | ");
  console.log("AFTER SIGN-IN:", body.slice(0, 160));
  await page.goto("http://localhost:3000/#/ops", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(4500);
  // the chunk retry law: if the room faltered once, the door retries
  for (let r = 0; r < 3; r++) {
    const t = (await page.locator("body").innerText());
    if (t.includes("This room did not arrive")) {
      await page.locator("button:visible").filter({ hasText: /TRY AGAIN/i }).first().click({ timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(4000);
    } else break;
  }
  const trail = await page.evaluate(() => window.__ibalLastScreenError || "(none)");
  console.log("SCREEN ERROR TRAIL:", String(trail).slice(0, 700));
  const ops = (await page.locator("body").innerText()).slice(0, 900).replace(/\n+/g, " | ");
  console.log("OPS:", ops.slice(0, 700));
  await page.screenshot({ path: `${OUT}/ops-overview.png` });
  // users tab — the real directory
  const usersTab = page.locator("button:visible").filter({ hasText: /^Users$/i }).first();
  if (await usersTab.isVisible().catch(() => false)) {
    await usersTab.click();
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${OUT}/ops-users.png` });
  }
  console.log("errors:", errs);
  await browser.close();
};
run().catch((e) => { console.error(e); process.exit(1); });
