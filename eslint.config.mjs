import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    ".next-static/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    ".agents/**",
    ".taste-skill/**",
    "public/assets/**",
  ]),
]);

export default eslintConfig;
