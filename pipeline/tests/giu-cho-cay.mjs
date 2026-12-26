// giu-cho-cay.mjs — bộ cấy chung của hồ sơ bo-phong-ngu-giu-cho (DA84) cho ba phép đo đầu-cuối: đồng bộ (tests/…-dong-bo.itest.mjs), app
// (app/tests/thuoc-tinh-can-giu-cho.test.tsx), API (_acceptance/bo-phong-ngu-giu-cho/probes/api.mts). Chỉ chạy trên DB thử. Mọi mã là chữ bịa.
import { spawnSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const GOC = join(import.meta.dirname, "../..");
const khoa = (loai, n) => `${loai}_${String(8490000 + n).padStart(26, "0")}`;
export const TOA = { cao: khoa("bld", 1), thap: khoa("bld", 2) };
export const CAN = { thap: khoa("unt", 1), shop: khoa("unt", 2), ho: khoa("unt", 3) };

function chanDb(url) {
  const ten = new URL(url).pathname.slice(1);
  if (!/^oneinvest_(suite|dbv)_/.test(ten)) throw new Error(`giu-cho-cay: chỉ chạy trên DB thử, có «${ten}»`);
}

/** Một dự án, một khối cao tầng, một khu thấp tầng, ba căn: nhà thấp tầng và gian hàng ghi 1 phòng ngủ giữ chỗ, căn hộ 2 phòng ngủ. Trả khoá nút dự án. */
export async function cayBaCan(c) {
  const mot = async (s, p) => (await c.query(s, p)).rows[0];
  const { id } = await mot(`INSERT INTO asset_nodes (node_type, name, slug, aliases, area_ids, dd_field, meta, catalog_tier)
    VALUES ('project', 'Khu Mẫu Giữ Chỗ', 'khu-mau-giu-cho', '{}', '{}', 'SubdivisionName', '{}', 'xac_minh') RETURNING id::int AS id`);
  for (const [k, b] of Object.entries(TOA)) {
    await c.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, 'urn:vnre:upi:1:VN:VN-HN:' || $1, 'VN-HN', 'xac_minh')`, [b, id]);
    await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'ten', $2, 'S16'), ($1, 'ma_nguon', $3, 'S16')`, [b, k === "cao" ? "Toà Mẫu" : "Dãy Mẫu", `gia-mau/${k}`]);
  }
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, collected_at, manifest) VALUES ('gia__giu_cho', 'vn', 'S16', '2026-11-18T01:00:00Z', '{}')`);
  for (const [i, [k, toa, cao, kieu, pn, wc, tt]] of [["thap", "thap", "LOW_RISE", "GARDEN", 1, 0, 240], ["shop", "cao", "HIGH_RISE", "SHOP", 1, 0, 60], ["ho", "cao", "HIGH_RISE", "TWO_BEDROOMS", 2, 1, 70]].entries()) {
    await c.query(`INSERT INTO units (unit_key, building_key, floor, sub_id, catalog_tier) VALUES ($1, $2, '1', $1, 'xac_minh')`, [CAN[k], TOA[toa]]);
    await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'ma_nguon', $2, 'S16')`, [CAN[k], `gia-mau/ZQ-${i}`]);
    await c.query(`INSERT INTO stg_s16_can_chi_tiet (snapshot_id, du_an, toa, ma_can, dong, height_type, house_style, property_type, bedroom, bathroom, direction, balcony_direction, area_using, area_building)
      VALUES ('gia__giu_cho', 'gia-mau', 'T', $1, $2, $3, $4, $5, $6, $7, '', '', $8, 0)`, [`ZQ-${i}`, i, cao, kieu, k === "ho" ? "APARTMENT" : "UNDEF", pn, wc, tt]);
  }
  return id;
}

/** Chạy thật `thuoc-tinh-can-s16.mjs --ghi` ở môi trường tối thiểu. `truocVong`: bản sao có luật giữ chỗ bị gỡ, tức lệnh đã ghi các số đang có. */
export function ghiS16(url, { truocVong = false } = {}) {
  chanDb(url);
  const dau = `.da84-cay-${process.pid}`, lib = join(GOC, "pipeline/lib"), lenh = join(GOC, "pipeline/scripts");
  const tam = [join(lib, `${dau}.mjs`), join(lenh, `${dau}.mjs`)];
  const LUAT = 'if (field === F.bedrooms && !(cao === "HIGH_RISE" && kieuNeuSoPhong(r)))';
  try {
    if (truocVong) {
      const src = readFileSync(join(lib, "thuoc-tinh-can-s16.mjs"), "utf8");
      if (!src.includes(LUAT)) throw new Error("giu-cho-cay: luật giữ chỗ không còn ở chỗ cũ trong lõi");
      writeFileSync(tam[0], src.replace(LUAT, "if (false)"));
      writeFileSync(tam[1], readFileSync(join(lenh, "thuoc-tinh-can-s16.mjs"), "utf8").replace("../lib/thuoc-tinh-can-s16.mjs", `../lib/${dau}.mjs`));
    }
    const r = spawnSync(process.execPath, [truocVong ? tam[1] : join(lenh, "thuoc-tinh-can-s16.mjs"), "--ghi", "--json"],
      { encoding: "utf8", env: { PATH: process.env.PATH, HOME: "/khong-co", DATABASE_URL: url }, maxBuffer: 1 << 26 });
    if (r.status !== 0) throw new Error(`giu-cho-cay: lệnh S16 thoát ${r.status}: ${r.stderr}`);
    return JSON.parse(r.stdout.trim().split("\n").pop());
  } finally { for (const t of tam) rmSync(t, { force: true }); }
}
