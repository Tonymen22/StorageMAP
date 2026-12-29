import js from "@eslint/js";
import ts from "typescript-eslint";
export default [
  { ignores: ["dist/**", "dist-bench/**", ".npm-cache/**"] },
  js.configs.recommended,
  ...ts.configs.recommended,
];
