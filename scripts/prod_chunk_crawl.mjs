// Recursive production chunk crawl: HTML -> chunks -> nested chunk refs, then marker grep.
const ORIGIN = "https://ibal-academy.vercel.app";
const html = await (await fetch(ORIGIN + "/?_=" + Date.now(), { cache: "no-store" })).text();

const seen = new Set();
const queue = [...new Set([...html.matchAll(/\/_next\/static\/[^"'\\]+?\.js/g)].map(m => m[0]))];
const bodies = [];
while (queue.length) {
  const c = queue.shift();
  if (seen.has(c)) continue;
  seen.add(c);
  const t = await (await fetch(ORIGIN + c, { cache: "no-store" })).text();
  bodies.push([c, t]);
  for (const m of t.matchAll(/["'(]\/?(?:_next\/)?(static\/(?:chunks|css)\/[^"'\\)]+?\.(?:js|css))/g)) {
    const full = "/_next/" + m[1].replace(/^\/+/, "");
    if (!seen.has(full)) queue.push(full);
  }
}
console.log("TOTAL_JS_CHUNKS", seen.size);
const markers = {
  "a09ff7a TURN door": "feature_flags",
  "47f512f academy ledger": "claimCourseCertificate",
  "50e68c6 attendance rpc": "record_attendance",
  "1b3d813 a11y sprint": "menuitemcheckbox",
  "881d255 staleness": "hall went quiet",
  "f3b1bca era": "YOUR VOICE FOR THE EVENING",
  "8bc004a era": "ASK THE CAMERA AGAIN",
  "2024 shell era": "MASHALLAH SERVERS ONLINE",
};
for (const [name, marker] of Object.entries(markers)) {
  const inline = html.includes(marker);
  const hit = bodies.find(([, t]) => t.includes(marker));
  console.log("MARKER", JSON.stringify(name), inline ? "inline-html" : hit ? hit[0].slice(-48) : "NOT FOUND");
}
// Sanity: total bytes fetched
const bytes = bodies.reduce((a, [, t]) => a + t.length, 0);
console.log("BYTES_FETCHED", bytes);
