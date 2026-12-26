// Production freshness verifier: every chunk production serves must match a fresh HEAD build.
// Method: crawl / and /seminar (all reachable chunks), compare filename hash set + byte hashes
// against the local .next/static tree built from HEAD. Also grep HEAD-era markers everywhere.
import { createHash } from "node:crypto";
import { readdirSync, statSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ORIGIN = "https://ibal-academy.vercel.app";
const LOCAL = new URL("../.next/static/", import.meta.url).pathname;

// 1. Local inventory: every chunk/css file with its content hash.
const localFiles = new Map();
(function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    const s = statSync(p);
    if (s.isDirectory()) walk(p);
    else localFiles.set("/_next/static/" + p.slice(LOCAL.length), createHash("md5").update(readFileSync(p)).digest("hex"));
  }
})(LOCAL);
console.log("LOCAL_FILES", localFiles.size);

// 2. Crawl production from both public routes.
const htmls = [];
for (const route of ["/", "/seminar"]) {
  const h = await (await fetch(ORIGIN + route + "?_=" + Date.now(), { cache: "no-store" })).text();
  htmls.push([route, h]);
}
const rootHtml = htmls.find(([route]) => route === "/")?.[1] ?? "";
const seen = new Set();
const queue = [];
for (const [, h] of htmls) for (const m of h.matchAll(/\/_next\/static\/[^"'\\]+?\.(?:js|css)/g)) queue.push(m[0]);
const bodies = [];
while (queue.length) {
  const c = queue.shift();
  if (seen.has(c)) continue;
  seen.add(c);
  const r = await fetch(ORIGIN + c, { cache: "no-store" });
  if (!r.ok) { console.log("FETCH_FAIL", c, r.status); continue; }
  const t = await r.text();
  bodies.push([c, t]);
  for (const m of t.matchAll(/["'(]\/?(?:_next\/)?(static\/(?:chunks|css|media)\/[^"'\\)]+?\.(?:js|css))/g)) {
    const full = "/_next/" + m[1].replace(/^\/+/, "");
    if (!seen.has(full)) queue.push(full);
  }
}
console.log("PROD_CHUNKS_FETCHED", seen.size);

// 3. Compare: production chunk content hash vs local file content hash.
//    Honest note: chunks that bake NEXT_PUBLIC_* env values get different
//    content hashes in an env-configured production build than in the
//    env-less local gate build — those land in NOT_IN_LOCAL_BUILD and are
//    EXPECTED; exact-name differences (DIFFER) are the drift signal.
let match = 0, differ = 0, missingLocally = 0;
const diffList = [], missingList = [];
for (const [c, t] of bodies) {
  const h = createHash("md5").update(t).digest("hex");
  const local = localFiles.get(c);
  if (local === undefined) { missingLocally++; missingList.push(c); }
  else if (local === h) match++;
  else { differ++; diffList.push(c); }
}
console.log("MATCH", match, "| DIFFER", differ, "| NOT_IN_LOCAL_BUILD", missingLocally, "(env-baked chunks are expected here)");
if (diffList.length) console.log("DIFFERING:", diffList.slice(0, 20));
if (missingList.length) console.log("NOT_IN_LOCAL:", missingList.slice(0, 20));

// 4. HEAD-era markers across every fetched body + both HTMLs.
const markers = {
  "a09ff7a TURN door": "feature_flags",
  "47f512f academy ledger": "claimCourseCertificate",
  "50e68c6 attendance rpc": "record_attendance",
  "1b3d813 a11y sprint": "menuitemcheckbox",
  "881d255 staleness": "hall went quiet",
  "4dd675c-era shell": "MASHALLAH SERVERS ONLINE",
  "8bc004a camera": "ASK THE CAMERA AGAIN",
  "P0-1 live authority": "THE AUTHORITY GATE",
  "reels v2": "TAP FOR VOICE",
  "hifz honesty": "THE PLAN IS A BLANK PAGE",
  "notes persist": "written to the platform, it waits in the replay",
  "relay door (27 Dec)": "/api/turn",
};
/* 5. the build's own name for itself — the meta marker must name the
   commit the repo shipped, or production is serving yesterday's build */
{
  const m = /<meta name="ibal:build-commit" content="([^"]+)"/.exec(rootHtml);
  console.log("BUILD_COMMIT", m ? m[1] : "NOT FOUND — the build predates the marker (deploy drift)");
}

for (const [name, marker] of Object.entries(markers)) {
  const where = [];
  for (const [route, h] of htmls) if (h.includes(marker)) where.push(route + ":html");
  for (const [c, t] of bodies) if (t.includes(marker)) where.push(c);
  console.log("MARKER", JSON.stringify(name), where.length ? where[0] + (where.length > 1 ? ` (+${where.length - 1})` : "") : "NOT FOUND");
}
