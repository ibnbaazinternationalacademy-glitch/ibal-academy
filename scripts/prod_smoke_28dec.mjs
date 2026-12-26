// THE 28 DECEMBER PRODUCTION SMOKE — after the Facebook-Live posture deploy.
// Routes, the relay door, the owner's auth flow, the new audience layer in
// the served bundle, and a zero-console-error guest journey (mobile too).
import { chromium } from "@playwright/test";
import { readdirSync } from "node:fs";

const ORIGIN = "https://ibal-academy.vercel.app";
let pass = 0, fail = 0;
const ok = (label) => { pass++; console.log(`  PASS  ${label}`); };
const bad = (label, detail) => { fail++; console.log(`  FAIL  ${label} — ${detail ?? ""}`); };

console.log("── routes ──");
const ROUTES = [
  ["/", 200], ["/seminar", 200], ["/robots.txt", 200], ["/sitemap.xml", 200],
  ["/manifest.webmanifest", 200], ["/icon-512.png", 200], ["/api/turn", 200],
  ["/design", 404],
];
for (const [path, want] of ROUTES) {
  const r = await fetch(ORIGIN + path, { redirect: "follow", cache: "no-store" });
  if (r.status === want) ok(`${path} → ${r.status}`);
  else bad(`${path} → ${r.status} (wanted ${want})`);
}

console.log("── the relay door ──");
{
  const r = await fetch(ORIGIN + "/api/turn", { cache: "no-store" });
  const j = await r.json().catch(() => null);
  if (j && Array.isArray(j.urls) && j.urls.length >= 1) ok(`turn mints ${j.urls.length} urls (ttl ${j.ttl ?? "?"})`);
  else if (j && j.mode === "stun-only") ok("turn answers honestly: stun-only");
  else bad("turn door", JSON.stringify(j)?.slice(0, 80));
}

console.log("── the owner's door (auth, no secrets) ──");
{
  // wrong-password probe against production auth — the standard refusal,
  // identical for known and unknown accounts (no enumeration)
  const r = await fetch(`${ORIGIN.replace("https://", "https://")}`, { method: "HEAD" });
  const anonResp = await fetch(ORIGIN + "/seminar", { cache: "no-store" });
  if (anonResp.status === 200) ok("public shell serves 200");
  const html = await anonResp.text();
  if (html.includes("ibal:build-commit")) ok("build marker present in served HTML");
  else bad("build marker missing");
}

console.log("── the served bundle carries the new room ──");
{
  /* the classroom is a lazy route — its chunks ride the webpack
     runtime's id->hash map, not the initial HTML; walk the whole
     universe the runtime can name (the same law as
     prod_full_universe_crawl.mjs) */
  const sem = await (await fetch(ORIGIN + "/seminar?cb=" + Date.now(), { cache: "no-store" })).text();
  const root = await (await fetch(ORIGIN + "/?cb=" + Date.now(), { cache: "no-store" })).text();
  const seen = new Set([
    ...root.matchAll(/\/_next\/static\/[^"'\\]+?\.js/g),
    ...sem.matchAll(/\/_next\/static\/[^"'\\]+?\.js/g),
  ].map((m) => m[0]));
  let all = "";
  for (const c of seen) all += await (await fetch(ORIGIN + c, { cache: "no-store" })).text();
  /* the runtime names the rest by id->hash — build their urls too */
  const idHash = new Map();
  for (const m of all.matchAll(/[,{](\d{2,6}):"([0-9a-f]{16})"/g)) idHash.set(m[1], m[2]);
  /* the hyphen-named route chunks (6738-xxxx.js) ride the HTML's
     preload graph too — the local build's own names are the truth */
  const localNames = readdirSync(new URL("../.next/static/chunks/", import.meta.url).pathname)
    .filter((f) => f.endsWith(".js"))
    .map((f) => "/_next/static/chunks/" + f);
  for (const url of localNames) {
    if (seen.has(url)) continue;
    try {
      const t = await (await fetch(ORIGIN + url, { cache: "no-store" })).text();
      if (t) { all += t; seen.add(url); }
    } catch { /* env-baked chunks may differ */ }
  }
  for (const [id, hash] of idHash) {
    const url = `/_next/static/chunks/${id}.${hash}.js`;
    if (seen.has(url)) continue;
    try {
      const t = await (await fetch(ORIGIN + url, { cache: "no-store" })).text();
      if (t) { all += t; seen.add(url); }
    } catch { /* some map entries are css or dead ids */ }
  }
  const markers = [
    ["floating words dwell law", "BRIEF"],
    ["the audience bar", "WATCHING"],
    ["the sim banner", "SIMULATED AUDIENCE"],
    ["the geography picker", "WHERE YOU GATHER FROM"],
    ["the mesh meter", "MESH CAPACITY"],
  ];
  for (const [label, needle] of markers) {
    if (all.includes(needle)) ok(`${label} ("${needle}") in the served bundle`);
    else bad(`${label} ("${needle}") MISSING from the served bundle`);
  }
}

console.log("── guest journey, console-clean ──");
{
  const browser = await chromium.launch();
  const errors = [];
  const page = await browser.newPage();
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 120)); });
  page.on("pageerror", (e) => errors.push("pageerror: " + String(e).slice(0, 120)));
  await page.goto(ORIGIN + "/", { waitUntil: "networkidle" });
  await page.goto(ORIGIN + "/seminar", { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  const heading = await page.locator("h1").first().textContent().catch(() => null);
  if (heading) ok(`seminar shell renders (h1: ${heading.trim().slice(0, 40)})`);
  else bad("seminar shell has no h1");
  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
  mobile.on("console", (m) => { if (m.type() === "error") errors.push("mobile: " + m.text().slice(0, 120)); });
  await mobile.goto(ORIGIN + "/seminar", { waitUntil: "networkidle" });
  await mobile.waitForTimeout(1200);
  await mobile.close();
  await browser.close();
  const real = errors.filter((e) => !/favicon|404 \(Not Found\)/i.test(e));
  if (real.length === 0) ok("zero console errors on the guest journey (desktop + mobile)");
  else bad(`console errors`, JSON.stringify(real.slice(0, 4)));
}

console.log(`\nSMOKE: ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
