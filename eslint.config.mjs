import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "dist/**",
    "node_modules/**",
    "next-env.d.ts",
    // DesainPakeAI source files; the app uses the ports in src/features/sebar.
    "design/**",
    "playwright-report/**",
    "test-results/**",
  ]),
]);
