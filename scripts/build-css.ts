import { readFileSync, writeFileSync } from "node:fs";

// form-engine.css 实际使用的 12 个 CSS 自定义属性
// 来源：src/app/globals.css 的 :root 块
const cssVars = `
/* ==============================
   FormEngine 独立样式
   包含 CSS 变量默认值 + 表单引擎样式
   可通过覆盖 :root 变量自定义主题
   ============================== */

:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --card: oklch(1 0 0);
  --primary: oklch(0.205 0 0);
  --secondary: oklch(0.97 0 0);
  --muted: oklch(0.97 0 0);
  --muted-foreground: oklch(0.556 0 0);
  --accent: oklch(0.97 0 0);
  --destructive: oklch(0.577 0.245 27.325);
  --border: oklch(0.922 0 0);
  --input: oklch(0.922 0 0);
  --ring: oklch(0.708 0 0);
}

.dark {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --card: oklch(0.205 0 0);
  --primary: oklch(0.922 0 0);
  --secondary: oklch(0.269 0 0);
  --muted: oklch(0.269 0 0);
  --muted-foreground: oklch(0.708 0 0);
  --accent: oklch(0.269 0 0);
  --destructive: oklch(0.704 0.191 22.216);
  --border: oklch(1 0 0 / 10%);
  --input: oklch(1 0 0 / 15%);
  --ring: oklch(0.556 0 0);
}

`;

const formEngineCSS = readFileSync("src/app/form-engine.css", "utf8");

writeFileSync("dist/form-engine.css", cssVars + formEngineCSS);
console.log("✓ dist/form-engine.css generated");
