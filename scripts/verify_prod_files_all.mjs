// Fetch EVERY file of the local HEAD build from production. 200 + identical bytes => prod == HEAD.
import { createHash } from "node:crypto";
import { readdirSync, statSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ORIGIN = "https://ibal-academy.vercel.app";
const LOCAL = new URL("../.next/static/", import.meta.url).pathname;

const files = [];
(function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    const s = statSync(p);
    if (s.isDirectory()) walk(p);
    else files.push("/_next/static/" + p.slice(LOCAL.length));
  }
})(LOCAL);

let ok = 0, notFound = 0, differ = 0;
const nf = [], df = [];
for (const f of files) {
  const r = await fetch(ORIGIN + f, { cache: "no-store" });
  if (r.status === 404) { notFound++; nf.push(f); continue; }
  if (!r.ok) { console.log("HTTP", r.status, f); continue; }
  const body = await r.arrayBuffer();
  const remote = createHash("md5").update(Buffer.from(body)).digest("hex");
  const local = createHash("md5").update(readFileSync(join(LOCAL, f.replace("/_next/static/", "")))).digest("hex");
  if (remote === local) ok++; else { differ++; df.push(f); }
}
console.log(`local files: ${files.length}`);
console.log(`identical on prod: ${ok}`);
console.log(`404 on prod: ${notFound}`, nf.slice(0, 10));
console.log(`differing: ${differ}`, df.slice(0, 10));
