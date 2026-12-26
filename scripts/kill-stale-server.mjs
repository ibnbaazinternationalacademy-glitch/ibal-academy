#!/usr/bin/env node
/* kills whatever holds the port the e2e gate serves on — a stale
   `next start` from a previous run serves a previous build's
   manifests and every chunk answers 400 with HTML. The gate must
   always run against the artifact it just built.

   The old assumption — "if fuser and lsof are both absent, the port
   is free" — proved false on the rehearsal box: lsof can be present
   yet blind to the socket, fuser absent entirely, and an orphaned
   next-server keeps the port. This version never assumes; it walks
   /proc itself, kills what it finds, and then PROVES the port is
   free by connecting to it. If anything still answers, it exits
   non-zero so the gate fails loudly instead of testing yesterday. */
import { execSync } from "node:child_process";
import net from "node:net";
import { readdirSync, readFileSync, readlinkSync } from "node:fs";

const port = Number(process.argv[2] ?? "3100");

/* ---- leg 1: the classic tools, when they exist and can see ------- */
for (const cmd of [`fuser -k ${port}/tcp`, `lsof -t -i:${port} | xargs -r kill -9`]) {
  try {
    execSync(cmd, { stdio: "ignore" });
  } catch {
    /* tool absent or nothing found — the /proc leg decides below */
  }
}

/* ---- leg 2: /proc forensics — no external tool needed ------------- */
/* find the socket inode(s) listening on the port, then find the PIDs
   holding an fd to that inode. Works on any Linux with /proc. */
function procPidsOnPort(p) {
  /* /proc prints the port as %04X — 3100 is "0C1C", not "C1C" */
  const hex = p.toString(16).toUpperCase().padStart(4, "0");
  const inodes = new Set();
  for (const file of ["/proc/net/tcp", "/proc/net/tcp6"]) {
    try {
      const text = readFileSync(file, "utf8");
      for (const line of text.split("\n").slice(1)) {
        const cols = line.trim().split(/\s+/);
        /* cols: local_address rem_address st ... inode */
        if (cols.length < 10) continue;
        if (cols[1]?.endsWith(`:${hex}`) && cols[3] === "0A") inodes.add(cols[9]);
      }
    } catch {
      continue;
    }
  }
  if (!inodes.size) return [];
  const pids = new Set();
  for (const pidDir of readdirSync("/proc").filter((d) => /^\d+$/.test(d))) {
    let fds;
    try {
      fds = readdirSync(`/proc/${pidDir}/fd`);
    } catch {
      continue;
    }
    for (const fd of fds) {
      try {
        const target = readlinkSync(`/proc/${pidDir}/fd/${fd}`);
        const m = target.match(/^socket:\[(\d+)\]$/);
        if (m && inodes.has(m[1])) pids.add(Number(pidDir));
      } catch {
        continue;
      }
    }
  }
  return [...pids];
}

const found = procPidsOnPort(port);
for (const pid of found) {
  if (pid === process.pid) continue;
  try {
    process.kill(pid, "SIGKILL");
    console.log(`release gate: killed pid ${pid} holding :${port}`);
  } catch {
    /* already gone */
  }
}

/* ---- leg 3: belt for a name-matched start command ------------------ */
/* scoped to THIS port's start command — never a blanket next-server
   match, which would kill an unrelated server on another port */
try {
  execSync(`pkill -9 -f "next start -p ${port}"`, { stdio: "ignore" });
} catch {
  /* nothing matched */
}

/* ---- the proof: connect, or the port is free --------------------- */
setTimeout(() => {
  const probe = net.connect({ port, host: "127.0.0.1" });
  probe.on("error", () => {
    console.log(`release gate: :${port} answers nothing — the port is free for the truth`);
    process.exit(0);
  });
  probe.on("connect", () => {
    probe.destroy();
    console.error(
      `release gate: :${port} STILL ANSWERS after every kill attempt — refusing to let the gate reuse it`
    );
    process.exit(1);
  });
}, 300);
