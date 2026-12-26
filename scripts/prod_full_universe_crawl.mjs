// Full production chunk universe: webpack runtime id->hash map + all HTML-referenced chunks.
const ORIGIN = "https://ibal-academy.vercel.app";
const html = await (await fetch(ORIGIN + "/?cb=" + Date.now(), { cache: "no-store" })).text();
const sem = await (await fetch(ORIGIN + "/seminar?cb=" + Date.now(), { cache: "no-store" })).text();

const seen = new Set([...html.matchAll(/\/_next\/static\/[^"'\\]+?\.js/g)].map(m => m[0]),
  ...sem.matchAll(/\/_next\/static\/[^"'\\]+?\.js/g).map(m => m[0]));
const bodies = [];
for (const c of [...seen]) {
  const t = await (await fetch(ORIGIN + c, { cache: "no-store" })).text();
  bodies.push([c, t]);
}
// Extract webpack id->hash map from every fetched body (runtime pattern: {2548:"02098e56c8d76788",...})
const idHash = new Map();
for (const [, t] of bodies) {
  for (const m of t.matchAll(/[,{](\d{2,6}):"([0-9a-f]{16})"/g)) idHash.set(m[1], m[2]);
}
console.log("webpack map entries:", idHash.size);
// Also numeric chunk filenames with hash directly referenced (e.g. 1163.898708f7...js)
for (const [, t] of bodies)
  for (const m of t.matchAll(/(\d{2,6})\.([0-9a-f]{16})\.js/g)) idHash.set(m[1], m[2]);

// Fetch every mapped chunk.
const fetched = [];
for (const [id, hash] of idHash) {
  const path = `/_next/static/chunks/${id}.${hash}.js`;
  if (seen.has(path)) continue;
  seen.add(path);
  const r = await fetch(ORIGIN + path, { cache: "no-store" });
  if (r.ok) { const t = await r.text(); bodies.push([path, t]); fetched.push(path); }
}
console.log("TOTAL unique chunk URLs tried:", seen.size, "| extra fetched via map:", fetched.length);

const markers = {
  "classroom pre-flight (THE ROOM WAITS -- SEE YOURSELF FIRST)": "THE ROOM WAITS",
  "classroom viewer connect (THE STREAM IS FINDING YOU)": "THE STREAM IS FINDING YOU",
  "classroom sound chip (TAP TO HEAR THE ROOM)": "TAP TO HEAR THE ROOM",
  "classroom pre-flight desk (HOLDS THE DESK)": "HOLDS THE DESK",
  "TURN door (feature_flags)": "feature_flags",
  "academy ledger (issue_course_certificate rpc wire name)": "issue_course_certificate",
  "attendance rpc (record_attendance)": "record_attendance",
  "a11y (menuitemcheckbox)": "menuitemcheckbox",
  "staleness (hall went quiet)": "hall went quiet",
  "camera (ASK THE CAMERA AGAIN)": "ASK THE CAMERA AGAIN",
  "sem door (YOUR VOICE FOR THE EVENING)": "YOUR VOICE FOR THE EVENING",
  "sem door pre-flight kicker (THE DOOR WAITS -- SEE YOURSELF FIRST)": "THE DOOR WAITS",
  "sem door go-live button (GO LIVE -- SEE YOURSELF FIRST)": "GO LIVE \u2014 SEE YOURSELF FIRST",
  "sem pre-flight confirm (GO LIVE -- OPEN THE HALL)": "GO LIVE \u2014 OPEN THE HALL",
  "sem after-hours chip (THE REPLAY RESTS WITH THE HOST)": "THE REPLAY RESTS WITH THE HOST",
  "sem grammar (THE HALL AWAITS ITS HOST)": "THE HALL AWAITS ITS HOST",
  "sem honest copy fallback (Copy it by hand)": "Copy it by hand",
};
for (const [name, marker] of Object.entries(markers)) {
  const where = [];
  if (html.includes(marker)) where.push("html:/");
  if (sem.includes(marker)) where.push("html:/seminar");
  for (const [c, t] of bodies) if (t.includes(marker)) where.push(c);
  console.log("MARKER", JSON.stringify(name), where.length ? where[0] + (where.length > 1 ? ` (+${where.length - 1} more)` : "") : "NOT FOUND");
}
const bytes = bodies.reduce((a, [, t]) => a + t.length, 0);
console.log("BYTES_FETCHED", bytes, "| CHUNKS", bodies.length);
