#!/usr/bin/env node
// do-db.mjs — PB7 AC-7 (eval E7): trên bản chép DB của máy (db/db-thu.sh), gọi CHÍNH route /v1/listings của hai bản cùng mã —
// có lọc (bản hôm nay) và bỏ lọc (bản hôm nay thay câu lọc nguồn bằng TRUE) — rồi đếm tin theo nguồn. HT106 thay bản nền ở điểm
// rẽ nhánh: main đã có câu lọc từ PB7 nên nền không còn là bản chưa lọc.
//  Nguồn được phép = nguồn có `api` ở `listings` trong source_rights của pipeline/mappings.yaml; nguồn khác, kể cả ngoài sổ hay
//  trống, là không được phép. Nguồn của một khoá lấy từ bảng tin; khoá không có trong bảng tin (thuê ngắn hạn) thì theo
//  originatingSystemName; không xếp được → thoát 1. SQL chỉ đếm bảng, cấy một dòng, tra nguồn của khoá route trả.
//  Lượt 1 (dữ liệu thật, ba khu nhiều tin nhất, mọi kind, phân trang hết): có lọc trả 0 tin không được phép; số tin được phép ở hai
//         bản bằng nhau và lớn hơn 0. Bảng không có sẵn tin không được phép → in «chỉ dựa vào tin cấy».
//  Lượt 2 (chiều đỏ): cấy một tin S08 thuê dài vào bản chép → có lọc 0, bỏ lọc ≥ 1.
// Mẫu cấy không khớp đúng một chỗ, hay không có bản chép DB → thoát 2; ô không đỏ → thoát 1 «do-db: thước không đỏ ở <ô>».
// Tạo phẩm (hai bản route, tệp chạy) nằm trong một bản chép data-api/ ở thư mục tạm của hệ thống, KHÔNG trong cây nguồn —
// suite và lưới khác (VL-AC-5) quét data-api/src lúc probe chạy song song (sửa thước sau S4 vòng 2, PL36). Cuối lượt soát
// `git status --porcelain data-api` không đổi so đầu lượt, đổi → thoát 1.
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const YAML = createRequire(path.join(ROOT, "pipeline", "package.json"))("yaml");
const PHEP = (YAML.parse(readFileSync(path.join(ROOT, "pipeline", "mappings.yaml"), "utf8")).source_rights ?? [])
  .filter((m) => (m.listings ?? []).includes("api")).map((m) => m.code);
if (!PHEP.length) { console.log("do-db: sổ quyền không cho nguồn nào ra API — không có gì để so"); process.exit(2); }
const trangThai = () => execFileSync("git", ["-C", ROOT, "status", "--porcelain", "--untracked-files=all", "--", "data-api"], { encoding: "utf8", maxBuffer: 64 << 20 });
const truoc = trangThai();
let boLoc = readFileSync(path.join(ROOT, "data-api", "src", "routes", "listings.ts"), "utf8");
for (const [a, b] of [["{ ban: dieuKienNguon(quyen.listings),", '{ ban: "TRUE",'], ["ngan: dieuKienNguon(quyen.listings, `'${NGUON_NGAN_HAN}'`) }", 'ngan: "TRUE" }']]) {
  const n = boLoc.split(a).length - 1;
  if (n !== 1) { console.log(`do-db: không bỏ được câu lọc nguồn (data-api/src/routes/listings.ts có ${n} chỗ khớp «${a}», cần 1)`); process.exit(2); }
  boLoc = boLoc.replace(a, () => b);
}
const TEP_BO = `__pb7-boloc-${process.pid}.ts`;
const tam = mkdtempSync(path.join(os.tmpdir(), "pb7-db-"));
const BC = path.join(tam, "data-api"); // bản chép data-api/: route tương đối (../db/client.js, ../contract/…) chạy y nguyên
const R = path.join(BC, "src", "routes");
let ma = 0;
try {
  for (const p of ["src", "package.json", "tsconfig.json"]) cpSync(path.join(ROOT, "data-api", p), path.join(BC, p), { recursive: true });
  symlinkSync(path.join(ROOT, "data-api", "node_modules"), path.join(BC, "node_modules"));
  writeFileSync(path.join(R, TEP_BO), boLoc);
  const chay = path.join(BC, "do-db-chay.mts"); // trong bản chép data-api/ để nhập được hono
  writeFileSync(chay, `process.env.NODE_ENV = "test"; delete process.env.DATA_API_KEYS; delete process.env.LISTING_KEY_SECRET;
const { Hono } = await import("hono");
const { pool } = await import(${JSON.stringify(path.join(BC, "src/db/client.ts"))});
const mk = async (f) => new Hono().route("/v1/listings", (await import(${JSON.stringify(R)} + "/" + f)).listingsRoute);
const ban = { loc: await mk("listings.ts"), bo: await mk(${JSON.stringify(TEP_BO)}) };
const PHEP = ${JSON.stringify(PHEP)};
const q = (s, p = []) => pool.query(s, p);
async function tin(app, area) {
  const ra = [];
  for (let off = 0; ; off += 200) {
    const r = await app.request("/v1/listings?area=" + encodeURIComponent(area) + "&limit=200&offset=" + off);
    if (r.status !== 200) throw new Error("route " + r.status + " ở " + area);
    const d = (await r.json()).data ?? [];
    ra.push(...d.map((x) => [x.listingKey, x.originatingSystemName ?? null]));
    if (d.length < 200) break;
  }
  return ra;
}
async function dem(area) {
  const ra = {};
  for (const [ten, app] of Object.entries(ban)) {
    const ds = await tin(app, area);
    const { rows } = await q("SELECT offer_id, source FROM sale_offers WHERE offer_id = ANY($1)", [ds.map((x) => x[0])]);
    const bang = new Map(rows.map((r) => [r.offer_id, r.source]));
    const o = { khong: 0, phep: 0, la: 0 };
    for (const [k, ten] of ds) {
      const trongBang = bang.has(k), s = trongBang ? bang.get(k) : ten;
      if (!trongBang && s === null) o.la++;
      else if (PHEP.includes(s)) o.phep++;
      else o.khong++;
    }
    ra[ten] = o;
  }
  return ra;
}
const k = (await q("SELECT count(*)::int n FROM sale_offers WHERE source IS NULL OR source <> ALL($1)", [PHEP])).rows[0].n;
const vung = (await q("SELECT area_id FROM sale_offers WHERE area_id IS NOT NULL GROUP BY 1 ORDER BY count(*) DESC, 1 LIMIT 3")).rows.map((r) => r.area_id);
const l1 = { loc: { khong: 0, phep: 0, la: 0 }, bo: { khong: 0, phep: 0, la: 0 } };
for (const a of vung) { const d = await dem(a); for (const b of ["loc", "bo"]) for (const c of ["khong", "phep", "la"]) l1[b][c] += d[b][c]; }
// Lượt 2: cấy một tin S08 thuê dài hạn vào khu nhiều tin nhất (bản chép DB, bỏ đi sau lượt).
await q(\`INSERT INTO sale_offer_records (offer_id, kind, area_id, price_vnd, area_m2, price_perm2, bedrooms, bathrooms, confidence,
  first_seen, last_seen, n_reposts, source, property_type, latitude, longitude, offer_status)
  VALUES ('pb7-do-db-s08', 'rent_lt', $1, 12000000, 60, 200000, 2, 1, 'high', now(), now(), 1, 'S08', 'apartment', 21.03, 105.85, 'active')\`, [vung[0]]);
const cay = {};
for (const [ten, app] of Object.entries(ban)) cay[ten] = (await tin(app, vung[0])).filter((x) => x[0] === "pb7-do-db-s08").length;
await pool.end();
console.log("KQ " + JSON.stringify({ k, vung, l1, cay }));
`);
  const env = { ...process.env };
  delete env.DATABASE_URL;
  const r = spawnSync("bash", [path.join(ROOT, "db", "db-thu.sh"), "oneinvest_suite_pb7_db", "--chay", "sh", "-c", `cd '${BC}' && npx tsx '${chay}'`],
    { cwd: ROOT, env, encoding: "utf8", maxBuffer: 64 << 20 });
  const dong = (r.stdout ?? "").split("\n").find((l) => l.startsWith("KQ "));
  if (!dong) { console.log(`do-db: không chạy được trên bản chép DB:\n${(r.stderr ?? "").split("\n").filter(Boolean).slice(-12).join("\n")}`); ma = 2; }
  else {
    const { k, vung, l1, cay } = JSON.parse(dong.slice(3));
    console.log(`do-db: nguồn được phép theo sổ ${PHEP.join(", ")}; tin nguồn không được phép trong bảng ${k} dòng`);
    console.log(`do-db: ${vung.length} khu nhiều tin nhất — không được phép: bỏ lọc ${l1.bo.khong}, có lọc ${l1.loc.khong}; được phép: bỏ lọc ${l1.bo.phep} = có lọc ${l1.loc.phep}${l1.bo.khong === 0 ? " — dữ liệu thật ở ba khu không có tin không được phép, chỉ dựa vào tin cấy" : ""}`);
    console.log(`do-db: cấy một tin S08 → bỏ lọc ${cay.bo}, có lọc ${cay.loc}`);
    let sai = 0;
    const o = (dat, loi) => { if (!dat) { console.log(`do-db: ${loi}`); sai++; } };
    o(l1.loc.khong === 0, `bản có lọc còn trả ${l1.loc.khong} tin nguồn không được phép`);
    o(l1.loc.phep === l1.bo.phep, "số tin nguồn được phép ở hai bản khác nhau");
    o(l1.loc.phep > 0, "mẫu không có tin nào của nguồn được phép — không so được");
    o(l1.loc.la + l1.bo.la === 0, `${l1.loc.la + l1.bo.la} khoá không xếp được nguồn`);
    o(cay.loc === 0, "bản có lọc trả tin S08 vừa cấy");
    o(cay.bo >= 1, "thước không đỏ ở bo-loc");
    ma = sai ? 1 : 0;
  }
} finally {
  rmSync(tam, { recursive: true, force: true });
}
const sau = trangThai();
if (sau !== truoc) {
  console.log(`do-db: probe để tạo phẩm trong cây nguồn data-api/:\n${sau}`);
  ma = ma || 1;
} else console.log("do-db: cây nguồn data-api/ không đổi sau probe");
process.exit(ma);
