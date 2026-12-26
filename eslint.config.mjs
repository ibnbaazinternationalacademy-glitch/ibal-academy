import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const dir = dirname(fileURLToPath(import.meta.url));
const compat = new FlatCompat({ baseDirectory: dir });

const config = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      /* the house keeps honest noise low but never silences real signals */
      "no-console": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      /* the product's stage is art-directed media (data URLs, remote
         posters, signed doors) — next/image would add a server config
         surface this release does not need; listed as post-launch debt */
      "@next/next/no-img-element": "off",
    },
  },
  {
    ignores: [
      ".next/**",
      ".next-prod/**",
      "node_modules/**",
      "scripts/**",
      "docs/**",
      "download/**",
      "upload/**",
      "test-results/**",
      "next-env.d.ts",
    ],
  },
];

export default config;
