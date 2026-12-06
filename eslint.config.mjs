import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Browser code must use the CSP-safe Zod setup (see lib/schemas/zod.ts)
  {
    files: ["components/**/*.{ts,tsx}", "lib/schemas/**/*.ts"],
    ignores: ["lib/schemas/zod.ts", "**/*.test.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        paths: [{ name: "zod", message: "Import { z } from lib/schemas/zod instead: it disables Zod's eval probe, which the CSP reports." }],
      }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // MongoDB playground scripts (VS Code), not React code.
    "playgrounds/**",
  ]),
]);

export default eslintConfig;
