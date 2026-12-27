#!/usr/bin/env node
// dung-db-gia.mjs — hồ sơ thuoc-tinh-can-theo-tung-ma (DA80): DB thử DỮ LIỆU GIẢ cho ảnh chứng E11. Kho công khai, nên ảnh không chụp dữ liệu
// S16 thật. Mọi tên, mã căn, diện tích, giá sinh ở đây. Phát biểu do chính lệnh pipeline/scripts/thuoc-tinh-can-s16.mjs --ghi ghi (bên ghi thật).
// Tạo lại DB oneinvest_dbv_da80_gia mỗi lần chạy. Chạy: node _acceptance/thuoc-tinh-can-theo-tung-ma/probes/dung-db-gia.mjs
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const GOC = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const pg = createRequire(join(GOC, "pipeline/package.json"))("pg");
const { taoDbThu } = await import(join(GOC, "pipeline/scripts/db-thu-dbv.mjs"));

export const TEN_DB = "oneinvest_dbv_da80_gia";
const SNAP = "gia__ttc";
const SNAP_CU = "gia__ttc_cu";
let so = 0;
const khoa = (tien) => `${tien}_${String(++so).padStart(26, "0")}`;

const url = await taoDbThu(TEN_DB);
const c = new pg.Client({ connectionString: url });
await c.connect();

const biDanh = (k, loai, gt, nguon = "S16") =>
  c.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, $2, $3, $4)`, [k, loai, gt, nguon]);

async function duAn(ten, slug) {
  return (await c.query(`INSERT INTO asset_nodes (node_type, name, slug, aliases, area_ids, dd_field, meta)
    VALUES ('project', $1, $2, '{}', '{}', 'SubdivisionName', '{}') RETURNING id::int AS id`, [ten, slug])).rows[0].id;
}
async function toa(nut, ten, duAnNguon) {
  const k = khoa("bld");
  await c.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier)
    VALUES ($1, $2, 'urn:vnre:upi:1:VN:VN-HN:' || $1, 'VN-HN', 'xac_minh')`, [k, nut]);
  await biDanh(k, "ten", ten, duAnNguon ? "S16" : "S09");
  if (duAnNguon) await biDanh(k, "ma_nguon", `${duAnNguon}/${ten}`);
  return k;
}
async function can(toaKey, tang, ma, duAnNguon) {
  const k = khoa("unt");
  await c.query(`INSERT INTO units (unit_key, building_key, floor, sub_id, catalog_tier) VALUES ($1, $2, $3, $1, 'xac_minh')`, [k, toaKey, String(tang)]);
  if (duAnNguon) await biDanh(k, "ma_nguon", `${duAnNguon}/${ma}`);
  return k;
}
let dong = 0;
const nap = (d) => c.query(`INSERT INTO stg_s16_can_chi_tiet (snapshot_id, du_an, toa, ma_can, dong, height_type, property_type, bedroom, bathroom,
    direction, balcony_direction, sale_price, area_using, area_building, house_style) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
  [d.snap ?? SNAP, d.du_an, d.toa, d.ma, dong++, d.cao, d.loai, d.pn, d.wc, d.cua ?? "", d.bc ?? "", d.gia, d.tt, d.xd, d.cao === "HIGH_RISE" && d.pn ? `${d.pn}_BEDROOMS` : null]);

await c.query(`INSERT INTO source_registry (code, real_name, label_vi, status, since) VALUES ('S99', 'NguonGiaLap', 'Nguồn thử', 'active', current_date) ON CONFLICT DO NOTHING`);
await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, collected_at, manifest) VALUES ($1, 'vn', 'S16', '2026-11-18T01:00:00Z', '{}'), ($2, 'vn', 'S16', '2026-11-11T01:00:00Z', '{}')`, [SNAP, SNAP_CU]);

// Beta: một khu thấp tầng đang ở bản chiếu lên cloud. Loại nhà nguồn khai: ba nhà riêng, hai shophouse (chờ chốt), một không khai, hai căn thương mại
const LOAI = ["ROW_HOUSE", "SHOP_HOUSE", "UNDEF", "COMMERCIAL_SERVICE", "DETACHED_VILLA", "SHOP_VILLA", "SEMI_DETACHED_VILLA", "COMMERCIAL_SERVICE"];
const beta = await duAn("Khu Mẫu Beta", "khu-mau-beta");
const kb = await toa(beta, "BL1", "mau-beta");
for (let i = 0; i < 8; i++) {
  const ma = `BL1-${String(i + 1).padStart(2, "0")}`;
  await can(kb, 1, ma, "mau-beta");
  await nap({ du_an: "mau-beta", toa: "BL1", ma, cao: "LOW_RISE", loai: LOAI[i], pn: 3 + (i % 2), wc: 3,
    cua: ["S", "E", "NW", "SE"][i % 4], gia: i % 2 === 0 ? 8_000_000_000 + i * 300_000_000 : 0, tt: 240 + i * 11, xd: 80 + i * 5 });
}
// Năm mã chưa có căn: hai mã ở lần thu mới nhất, ba mã chỉ còn ở lần thu cũ. Trước DA80 ô «Chưa vào danh bạ» chỉ đếm hai.
for (const [i, snap] of [SNAP, SNAP, SNAP_CU, SNAP_CU, SNAP_CU].entries()) {
  await nap({ snap, du_an: "mau-beta", toa: "BL1", ma: `BL1-${31 + i}`, cao: "LOW_RISE", loai: "ROW_HOUSE", pn: 3, wc: 3, cua: "S", gia: 0, tt: 240, xd: 80 });
}
const trongChieu = async () => (await c.query("SELECT count(*)::int AS n FROM registry_buildings WHERE building_key = $1", [kb])).rows[0].n;
if ((await trongChieu()) !== 1) { console.error("dung-db-gia: BL1 không ở bản chiếu nên lệnh sẽ không giữ ô nào"); process.exit(1); }
const ra = execFileSync("node", [join(GOC, "pipeline/scripts/thuoc-tinh-can-s16.mjs"), "--ghi"], { env: { PATH: process.env.PATH, HOME: "/khong-co", DATABASE_URL: url }, encoding: "utf8" });
console.log(ra.trim());
if ((await trongChieu()) !== 1) { console.error("dung-db-gia: BL1 rời bản chiếu sau khi ghi"); process.exit(1); }
// Đếm độc lập, không qua lớp đọc của app: cột Loại hình phải hiện bao nhiêu nhãn mỗi loại
const { rows: [d] } = await c.query(`SELECT count(*) FILTER (WHERE f.value IS NOT NULL)::int AS co, count(*) FILTER (WHERE f.value IS NULL AND s.property_type NOT IN ('', 'UNDEF'))::int AS cho,
    count(*) FILTER (WHERE f.value IS NULL AND s.property_type IN ('', 'UNDEF'))::int AS trong
  FROM units u JOIN registry_aliases a ON a.object_key = u.unit_key AND a.kind = 'ma_nguon' JOIN stg_s16_can_chi_tiet s ON a.value = s.du_an || '/' || s.ma_can
  LEFT JOIN field_assertions f ON f.subject_key = u.unit_key AND f.field = 'property_type' AND f.retracted_at IS NULL`);
console.log(`Khu Mẫu Beta (nút ${beta}), toà BL1: có nhãn ${d.co} · Chưa chốt loại hình ${d.cho} · không khai ${d.trong}`);
if (d.co !== 2 || d.cho !== 5 || d.trong !== 1) { console.error("dung-db-gia: số nhãn không như dựng (2 · 5 · 1)"); process.exit(1); }
const { rows: [m] } = await c.query(`SELECT count(*)::int AS het, count(*) FILTER (WHERE s.snapshot_id = $1)::int AS cu FROM stg_s16_can_chi_tiet s
   WHERE NOT EXISTS (SELECT 1 FROM registry_aliases a WHERE a.kind = 'ma_nguon' AND a.value = s.du_an || '/' || s.ma_can)`, [SNAP_CU]);
console.log(`mã chưa có căn ${m.het}, trong đó chỉ ở lần thu cũ ${m.cu}`);
if (m.het !== 5 || m.cu !== 3) { console.error("dung-db-gia: số mã chưa có căn không như dựng (5 · 3)"); process.exit(1); }
console.log(`DATABASE_URL=${url}`);
await c.end();
