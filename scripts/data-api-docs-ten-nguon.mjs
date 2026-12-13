#!/usr/bin/env node
/**
 * data-api-docs-ten-nguon.mjs — hồ sơ tai-lieu-data-api-bon-trang-vao-viec (PB29) AC-8, eval E10; PB30 AC-9, eval E11.
 *
 * Quét chữ mọi trang /docs của thanh điều hướng TRANG_DOCS (PB30; dựng từ app data-api thật, DB chết — trang không chạm DB) tìm tên nguồn thật lấy từ
 * `source_registry` của DATABASE_URL. Tên nguồn thật là tầng A: script KHÔNG BAO GIỜ in tên, chỉ in số đếm và đường trang.
 * Chạy ở máy có bản chép DB máy thu (M5): `node scripts/data-api-docs-ten-nguon.mjs` (cần data-api/node_modules).
 * Nguồn sổ: có DATABASE_URL thì đọc qua pg; không có thì đọc qua `docker exec` vào container DB (khuôn của các executor đọc
 * bản chép trên M5 — cổng 5433 ở M5 không ổn định). Container `PB29_DB_CONTAINER` (mặc định one-invest-db), DB `PB29_DB_TEN`
 * (mặc định oneinvest_may_thu = bản chép máy thu trên M5); tài khoản lấy từ biến môi trường của chính container, kho không
 * giữ chuỗi kết nối hay mật khẩu nào.
 *
 * Thoát: 0 «ĐẠT tên nguồn: 0/<k> tên» (k > 0) · 1 không đạt (gặp tên, hoặc sổ nguồn rỗng — k = 0 là đối chứng dương hỏng)
 * · 2 hạ tầng (không dựng được trang, không đọc được sổ).
 */
import { sourceRegistrySeeds } from "./lib/tier-a-source-names.mjs";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const hong = (m) => { console.error(`data-api-docs-ten-nguon: ${m}`); process.exit(2); };
const COT = ["real_name", "domain", "domains", "url", "base_url", "source_ids"];
const CAU_SO = `SELECT coalesce(json_agg(to_jsonb(s)), '[]'::json)::text AS j FROM source_registry s`;

// 1. Dựng các trang qua app thật, ở DB chết để chắc trang không đọc DB nào. Tiến trình con ghi kết quả ra TỆP trong thư mục tạm
// của lượt, không ra stdout: ghi pipe trên macOS là bất đồng bộ, `process.exit` ngay sau `write` cắt mất phần vượt bộ đệm pipe
// (≈64 KB) — chín trang + /openapi.json là ~72 KB, vòng 1 PB30 đỏ đúng vì thế. Ghi tệp đồng bộ rồi mới thoát.
/** Chạy `ma` (mô-đun ES, có tsx) trong tiến trình con; con ghi JSON vào tệp `process.env.RA_TEP`; trả object hoặc gọi `hong`. */
function chayConGhiTep(ma, cwd, envCon) {
  // Dọn thư mục tạm TRƯỚC khi báo lỗi: `hong` gọi process.exit, khối finally sẽ không chạy (vòng 2, mục ngoài hợp đồng).
  const thuMuc = mkdtempSync(path.join(tmpdir(), "docs-ten-nguon-"));
  const tep = path.join(thuMuc, "ra.json");
  let ra, loiCon = null;
  const r = spawnSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e", ma], {
    cwd, env: { ...envCon, RA_TEP: tep }, encoding: "utf8", maxBuffer: 32 * 1024 * 1024,
  });
  if (r.status !== 0) loiCon = `không dựng được trang (${r.status}): ${(r.stderr || "").split("\n").slice(-3).join(" ")}`;
  else if (!existsSync(tep)) loiCon = "đầu ra dựng trang thiếu tệp";
  else try { ra = JSON.parse(readFileSync(tep, "utf8")); } catch { loiCon = "đầu ra dựng trang không đọc được"; }
  rmSync(thuMuc, { recursive: true, force: true });
  if (loiCon) hong(loiCon);
  return ra;
}
const DUNG = `
import { writeFileSync } from "node:fs";
const { default: app } = await import("./src/app.ts");
// PB30 (Hỏi-4): danh sách trang đọc từ thanh điều hướng TRANG_DOCS, không ghi tay — trang mới vào điều hướng là vào bộ quét.
const { TRANG_DOCS } = await import("./src/docs/khung.ts");
const ra = {};
for (const d of [...TRANG_DOCS.map((t) => t.duong), "/openapi.json"]) {
  const r = await app.request("http://localhost:3001" + d);
  if (r.status !== 200) { console.error("trang " + d + " " + r.status); process.exit(3); }
  ra[d] = await r.text();
}
writeFileSync(process.env.RA_TEP, JSON.stringify(ra));
process.exit(0);
`;
const env = { ...process.env, NODE_ENV: "test", DATA_API_AUTH: "off", DATABASE_URL: "postgres://127.0.0.1:1/pb29" };
delete env.DATA_API_KEYS;

if (process.argv.includes("--tu-kiem-tep-cut")) {
  chayConGhiTep(`import { writeFileSync } from "node:fs"; writeFileSync(process.env.RA_TEP, JSON.stringify({ x: "ạ".repeat(1000) }).slice(0, 500)); process.exit(0);`, path.join(ROOT, "data-api"), env);
  process.exit(0);
}
// Tự kiểm đường đọc (PB30 vòng 2), cùng hàm với lượt thật: đầu ra 200 KB (gấp ba bộ đệm pipe) phải đọc trọn từng byte; chiều đỏ —
// con ghi tệp cụt thì đường đọc phải báo «không đọc được», không lặng lẽ quét nửa trang.
{
  const LON = 200 * 1024;
  const t = chayConGhiTep(`import { writeFileSync } from "node:fs"; writeFileSync(process.env.RA_TEP, JSON.stringify({ x: "ạ".repeat(${LON}) })); process.exit(0);`, path.join(ROOT, "data-api"), env);
  if (t?.x?.length !== LON) hong(`tự kiểm đầu ra lớn hỏng: nhận ${t?.x?.length ?? 0}/${LON} ký tự`);
  console.log(`tự kiểm đầu ra lớn: ${Buffer.byteLength(JSON.stringify(t))} byte đọc trọn`);
  const cut = spawnSync(process.execPath, [fileURLToPath(import.meta.url), "--tu-kiem-tep-cut"], { encoding: "utf8", env });
  if (cut.status !== 2 || !cut.stderr.includes("đầu ra dựng trang không đọc được")) hong(`chiều đỏ tệp cụt không đỏ (thoát ${cut.status})`);
  console.log("chiều đỏ: tệp cụt bị bắt");
}

const trang = chayConGhiTep(DUNG, path.join(ROOT, "data-api"), env);
console.log(`quét ${Object.keys(trang).length - 1} trang + /openapi.json`);

// 2. Đọc sổ nguồn — cả dòng thành JSON, giữ cột tên thật và tên miền nếu có. Không in giá trị nào.
async function docSoPg() {
  // mượn pg của app/ (gốc kho không có node_modules)
  const pg = createRequire(path.join(ROOT, "app", "package.json"))("pg");
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  try {
    await client.connect();
    return JSON.parse((await client.query(CAU_SO)).rows[0].j);
  } catch (e) {
    hong(`không đọc được source_registry (${e?.code ?? "?"})`);
  } finally {
    await client.end().catch(() => {});
  }
}
function docSoDocker() {
  const container = process.env.PB29_DB_CONTAINER || "one-invest-db";
  const db = process.env.PB29_DB_TEN || "oneinvest_may_thu";
  const q = spawnSync("docker", [
    "exec", container, "sh", "-c",
    'PGPASSWORD="$POSTGRES_PASS" psql -U "$POSTGRES_USER" -h localhost -d "$1" -tAX -v ON_ERROR_STOP=1 -c "$2"',
    "sh", db, CAU_SO,
  ], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  // stderr của psql có thể nêu tên bảng/cột, không nêu giá trị — vẫn chỉ in mã để chắc.
  if (q.status !== 0) hong(`không đọc được source_registry ở ${db} qua docker exec ${container} (mã ${q.status ?? q.error?.code ?? "?"})`);
  try { return JSON.parse(q.stdout.trim()); } catch { hong(`đầu ra psql không phải JSON ở ${db}`); }
}
const dong = process.env.DATABASE_URL ? await docSoPg() : docSoDocker();
if (!Array.isArray(dong)) hong("sổ nguồn đọc ra không phải mảng");
if (dong.length > 0 && !Object.hasOwn(dong[0], "real_name")) hong("source_registry không có cột real_name");
let ten = [];
for (const row of dong) {
  for (const c of COT) {
    const v = row[c];
    for (const x of Array.isArray(v) ? v : [v]) if (typeof x === "string" && x.trim().length >= 3) ten.push(x.trim().toLowerCase());
  }
}
// Cộng tên từ hạt giống source_registry trong db/migrations (cùng nguồn của PB5) — sổ trên DB lệch hạt giống vẫn được phủ.
const hatGiong = sourceRegistrySeeds(ROOT);
for (const h of hatGiong) if (typeof h.realName === "string" && h.realName.trim().length >= 3) ten.push(h.realName.trim().toLowerCase());
ten = [...new Set(ten)];
// Tên của S03: dùng cho hai dạng từ cấm của AC-8 (mã tài khoản <tên>, <tên>_id / <tên>Id) — không viết tên trong tệp.
const tenS03 = (dong.find((r) => r?.code === "S03")?.real_name ?? hatGiong.find((h) => h.code === "S03")?.realName ?? "").trim();
if (tenS03.length < 3) hong("không rút được tên S03 từ sổ nguồn hay hạt giống");
if (ten.length === 0) { console.log("KHÔNG ĐẠT tên nguồn: sổ nguồn rỗng"); process.exit(1); }

// 3. Quét — chỉ in số đếm và đường. /openapi.json là chữ trang Tra cứu hiện ra (bộ dựng đọc nó phía trình duyệt).
const dem = (html) => { const s = html.toLowerCase(); let n = 0; for (const t of ten) n += s.split(t).length - 1; return n; };
let tong = 0;
for (const [duong, html] of Object.entries(trang)) {
  const n = dem(html);
  if (n > 0) { console.log(`KHÔNG ĐẠT tên nguồn: ${n} lần ở ${duong}`); tong += n; }
}
// Chiều đỏ cùng fixture: cài một tên của sổ vào thân /openapi.json thì bộ quét phải đếm thêm (không in tên).
const spec = trang["/openapi.json"];
if (dem(spec + " " + ten[0]) <= dem(spec)) { console.log("KHÔNG ĐẠT tên nguồn: bộ quét không bắt tên đã cài vào /openapi.json"); process.exit(1); }
console.log("chiều đỏ: tên cài vào /openapi.json bị bắt");
// Chiều đỏ cho ba dạng mang tên S03 chuyển từ E9 sang đây (PB5): cài từng dạng vào thân /openapi.json thì số đếm phải tăng.
const dangS03 = [`mã tài khoản ${tenS03}`, `${tenS03.toLowerCase()}_id`, `${tenS03.toLowerCase()}Id`];
const batS03 = dangS03.filter((x) => dem(spec + " " + x) > dem(spec)).length;
if (batS03 !== dangS03.length) { console.log(`KHÔNG ĐẠT tên nguồn: bộ quét bắt ${batS03}/${dangS03.length} dạng mang tên S03`); process.exit(1); }
console.log(`chiều đỏ S03: ${batS03}/${dangS03.length} dạng bị bắt`);
if (tong > 0) process.exit(1);
console.log(`ĐẠT tên nguồn: 0/${ten.length} tên`);
