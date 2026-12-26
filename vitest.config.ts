import { defineConfig } from "vitest/config";
import path from "node:path";

/* the unit leg of the release gate — the cryptographic and logic
   cores, run on Node's own WebCrypto (the same ECDSA P-256 engine
   the browser uses) */

export default defineConfig({
  test: {
    include: ["tests/unit/**/*.test.ts"],
    environment: "node",
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./"),
    },
  },
});
