import { defineConfig } from "@playwright/test";

/* ============================================================
   THE RELEASE GATE — nothing merges until this suite passes
   against a real production build.
   ------------------------------------------------------------
   Two surfaces:
   1. E2E (`tests/e2e/*.spec.ts`) — a production build, real
      browser, real interactions, honest assertions on copy
      (the screens' own laws, quoted verbatim).
   2. UNIT (`tests/unit/*.test.ts`, vitest) — the cryptographic
      and logic cores that a browser cannot assert cheaply:
      the envelope law, the canonical form, the noise gate.
   ============================================================ */

export default defineConfig({
  testDir: "tests",
  timeout: 60_000,
  retries: 0,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:3100",
    headless: true,
    /* the camera and mic answer honestly — a fake device streams a
       real MediaStream, so the rig's live paths are exercised, not
       skipped */
    launchOptions: {
      args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
    },
  },
  projects: [
    { name: "e2e", testMatch: "e2e/**/*.spec.ts" },
  ],
  /* the gate runs against the real production artifact — the build
     must succeed for the browser to even open */
  webServer: {
    command: "npx next start -p 3100",
    port: 3100,
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
