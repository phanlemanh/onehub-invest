#!/usr/bin/env node
/**
 * data-api-docs-ten-nguon.mjs — hồ sơ tai-lieu-data-api-bon-trang-vao-viec (PB29) AC-8, eval E10.
 *
 * Quét chữ bốn trang /docs (dựng từ app data-api thật, DB chết — trang không chạm DB) tìm tên nguồn thật lấy từ
 * `source_registry` của DATABASE_URL. Tên nguồn thật là tầng A: script KHÔNG BAO GIỜ in tên, chỉ in số đếm và đường trang.
 * Chạy ở máy có DB máy thu (M5): `node scripts/data-api-docs-ten-nguon.mjs` (cần DATABASE_URL, data-api/node_modules).
 *
 * Thoát: 0 «ĐẠT tên nguồn: 0/<k> tên» (k > 0) · 1 không đạt (gặp tên, hoặc sổ nguồn rỗng — k = 0 là đối chứng dương hỏng)
 * · 2 hạ tầng (thiếu DATABASE_URL, không dựng được trang, không đọc được sổ).
 */
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const hong = (m) => { console.error(`data-api-docs-ten-nguon: ${m}`); process.exit(2); };
if (!process.env.DATABASE_URL) hong("thiếu DATABASE_URL");

// 1. Dựng bốn trang qua app thật, ở DB chết để chắc trang không đọc DB nào.
const DUNG = `
const { default: app } = await import("./src/app.ts");
const ra = {};
for (const d of ["/docs", "/docs/quickstart", "/docs/authentication", "/docs/reference"]) {
  const r = await app.request("http://localhost:3001" + d);
  if (r.status !== 200) { console.error("trang " + d + " " + r.status); process.exit(3); }
  ra[d] = await r.text();
}
process.stdout.write(JSON.stringify(ra));
process.exit(0);
`;
const env = { ...process.env, NODE_ENV: "test", DATA_API_AUTH: "off", DATABASE_URL: "postgres://pb29:pb29@127.0.0.1:1/pb29" };
delete env.DATA_API_KEYS;
const r = spawnSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e", DUNG], {
  cwd: path.join(ROOT, "data-api"), env, encoding: "utf8", maxBuffer: 32 * 1024 * 1024,
});
if (r.status !== 0) hong(`không dựng được trang (${r.status}): ${(r.stderr || "").split("\n").slice(-3).join(" ")}`);
const trang = JSON.parse(r.stdout);

// 2. Đọc sổ nguồn — cột tên thật và tên miền nếu có (mượn pg của app/, gốc kho không có node_modules).
const pg = createRequire(path.join(ROOT, "app", "package.json"))("pg");
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
let ten = [];
try {
  await client.connect();
  const cot = (
    await client.query(
      `SELECT column_name FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'source_registry'
          AND column_name = ANY($1) AND data_type IN ('text', 'character varying', 'ARRAY')`,
      [["real_name", "domain", "domains", "url", "base_url", "source_ids"]],
    )
  ).rows.map((x) => x.column_name);
  if (!cot.includes("real_name")) hong("source_registry không có cột real_name");
  const { rows } = await client.query(`SELECT ${cot.map((c) => `"${c}"`).join(", ")} FROM source_registry`);
  for (const row of rows) {
    for (const v of Object.values(row)) {
      for (const x of Array.isArray(v) ? v : [v]) if (typeof x === "string" && x.trim().length >= 3) ten.push(x.trim().toLowerCase());
    }
  }
} catch (e) {
  hong(`không đọc được source_registry (${e?.code ?? "?"})`);
} finally {
  await client.end().catch(() => {});
}
ten = [...new Set(ten)];
if (ten.length === 0) { console.log("KHÔNG ĐẠT tên nguồn: sổ nguồn rỗng"); process.exit(1); }

// 3. Quét — chỉ in số đếm và đường.
let tong = 0;
for (const [duong, html] of Object.entries(trang)) {
  const s = html.toLowerCase();
  let n = 0;
  for (const t of ten) n += s.split(t).length - 1;
  if (n > 0) { console.log(`KHÔNG ĐẠT tên nguồn: ${n} lần ở ${duong}`); tong += n; }
}
if (tong > 0) process.exit(1);
console.log(`ĐẠT tên nguồn: 0/${ten.length} tên`);
