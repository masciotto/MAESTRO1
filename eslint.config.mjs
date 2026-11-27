import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // prototipo precedente e archivi:
    "legacy/**",
    "backup/**",
    "storage/**",
    "node_modules/**",
    // vendor minificato servito al browser:
    "public/maplibre-gl-worker.mjs",
  ]),
]);

export default eslintConfig;
