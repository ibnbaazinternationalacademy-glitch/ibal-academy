/* THE PUBLIC KEY, RECOVERED FROM THE DEPLOYED BUILD — the anon key is
   publishable by design: it rides in every browser that loads the app,
   and the database's row-level security decides what it may touch.
   The probe harnesses (e2e_academy_probe.mjs, classroom probes) read
   it from /tmp/anonkeys.txt; the sandbox is recycled between sessions
   and that file does not survive. This script re-extracts it from
   the live production bundle (the same public source every visitor
   has) and rewrites the file.

   Usage: node scripts/extract_anon_key.mjs [origin]
   (defaults to https://ibal-academy.vercel.app) */
import { writeFileSync } from "node:fs";

const BASE = process.argv[2] ?? "https://ibal-academy.vercel.app";
const html = await (await fetch(BASE)).text();

const scripts = [...html.matchAll(/\/_next\/static\/[^"']+\.js/g)].map((m) => m[0]);
if (!scripts.length) {
  console.error(`no scripts found at ${BASE} — is the deployment reachable?`);
  process.exit(1);
}

let anonKey = null;
for (const s of new Set(scripts)) {
  const js = await (await fetch(BASE + s)).text();
  const jwt = js.match(/eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/);
  if (jwt) { anonKey = jwt[0]; break; }
}

if (!anonKey) { console.error("no anon key found in the deployed chunks"); process.exit(1); }
writeFileSync("/tmp/anonkeys.txt", anonKey);
console.log(`anon key recovered from ${BASE} → /tmp/anonkeys.txt (public value, by design)`);
