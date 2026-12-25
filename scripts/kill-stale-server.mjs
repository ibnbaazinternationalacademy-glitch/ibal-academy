#!/usr/bin/env node
/* kills whatever holds the port the e2e gate serves on — a stale
   `next start` from a previous run serves a previous build's
   manifests and every chunk answers 400 with HTML. The gate must
   always run against the artifact it just built. */
import { execSync } from "node:child_process";

const port = process.argv[2] ?? "3100";
for (const cmd of [`fuser -k ${port}/tcp`, `lsof -t -i:${port} | xargs -r kill -9`]) {
  try {
    execSync(cmd, { stdio: "ignore" });
    console.log(`release gate: the old server on :${port} has been asked to rest`);
    break;
  } catch {
    /* this tool is absent or nothing holds the port — either way the port is free for the truth */
  }
}
