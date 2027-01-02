// dung.mjs — gói bản mẫu NB5 thành một tệp HTML tự đứng: thành phần thật của app + token globals.css, dữ liệu giả.
// Chạy từ gốc kho: node _acceptance/chap-thuan-lo-bo-sung-tin/ban-mau/dung.mjs   (không DB, không mạng)
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const day = dirname(fileURLToPath(import.meta.url));
const app = resolve(day, "../../../app");
const req = createRequire(resolve(app, "package.json"));
const esbuild = req("esbuild");
const { compile } = req("@tailwindcss/node");
const { Scanner } = req("@tailwindcss/oxide");

const goi = await esbuild.build({
  entryPoints: [resolve(day, "bang-lo.tsx")], bundle: true, write: false, minify: true, format: "iife", jsx: "automatic",
  target: "es2022", nodePaths: [resolve(app, "node_modules")], alias: { "@": resolve(app, "src") },
  define: { "process.env.NODE_ENV": '"production"', "process.env": "{}" }, logLevel: "error",
});
const js = goi.outputFiles[0].text;
const css0 = readFileSync(resolve(app, "src/app/globals.css"), "utf8");
const c = await compile(css0, { base: resolve(app, "src/app"), onDependency() {} });
const ung = new Scanner({ sources: [
  { base: resolve(app, "src/components"), pattern: "**/*.tsx", negated: false }, { base: day, pattern: "*.tsx", negated: false },
] }).scan();
const css = c.build(ung);
const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Bản mẫu NB5 duyệt bổ sung tin theo lô</title><style>${css}</style><style>:root{--font-sans:ui-sans-serif,system-ui,sans-serif}body{font-family:var(--font-sans)}</style></head>
<body class="bg-background text-foreground antialiased"><div id="goc"></div><script>${js.replaceAll("</script", "<\\/script")}</script></body></html>`;
writeFileSync(resolve(day, "ban-mau.html"), html);
console.log(`ban-mau.html ${(html.length / 1024).toFixed(0)} KB`);
