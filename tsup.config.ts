import { defineConfig } from "tsup";

export default defineConfig({
  entry: { "form-engine": "src/lib/form-engine/index.ts" },
  format: ["esm", "iife"],
  outDir: "dist",
  dts: false,
  clean: true,
  sourcemap: true,
  splitting: false,
  minify: false,
  target: "es2020",
  globalName: "FormEngine",
});
