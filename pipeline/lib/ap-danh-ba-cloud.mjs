// ap-danh-ba-cloud.mjs — DN4 danh bạ lên cloud + DN8 sửa đồng bộ danh bạ: đưa một DB của riêng lượt (bản chép DB máy thu hay DB dựng
// từ migration) lên đúng lược đồ của hàng trước khi đo: 172 nếu còn khuôn UPI cũ (ap172NeuCu, bốn rào của nó), rồi 173, 174 (view
// chiếu của DN4) CHỈ khi 175 chưa có — sau 175 bốn đối tượng chiếu là BẢNG nên CREATE OR REPLACE VIEW của 173/174 sẽ lỗi — rồi 175
// (bảng chiếu tính sẵn, hàm lam_tuoi_ban_chieu). Có khoá thử thì làm tươi bản chiếu khi dấu khoá của lần làm tươi trước khác khoá ấy.
// Chỉ nhận DB tên oneinvest_suite_* (đọc current_database()). Không in khoá hay mã.
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { ap172NeuCu } from "./ap-172-neu-cu.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const pg = createRequire(join(ROOT, "app/package.json"))("pg");

/** Migration của hàng DN4 + DN8, theo thứ tự áp. Hai tệp đầu chỉ áp khi 175 chưa có (xem apDanhBaCloud). */
export const MIG_DANH_BA_CLOUD = ["173_danh_ba_len_cloud.sql", "174_ma_du_an_truc_len_cloud.sql", "175_ban_chieu_tinh_san.sql"];
export const sqlMig = (ten) => readFileSync(join(ROOT, "db/migrations", ten), "utf8");

/** Dấu khoá: cùng phép với hmac('dn8-khoa-kiem', khoá, 'sha256') trong lam_tuoi_ban_chieu() (175). Không lộ khoá. */
export const dauKhoa = (khoa) => createHmac("sha256", khoa).update("dn8-khoa-kiem").digest("hex");

/**
 * Làm tươi bản chiếu bằng khoá `khoa` khi lần làm tươi trước dùng khoá khác (hoặc chưa làm tươi lần nào). Đặt GUC khoá cho
 * phiên `client` (set_config, cấp phiên). Trả true khi đã làm tươi.
 */
export async function lamTuoiNeuLechKhoa(client, khoa) {
  await client.query("SELECT set_config('onehub.danh_ba_khoa', $1, false)", [khoa]);
  const { rows } = await client.query("SELECT khoa_kiem FROM danh_ba_chieu_phien");
  if (rows[0]?.khoa_kiem === dauKhoa(khoa)) return false;
  await client.query("SELECT lam_tuoi_ban_chieu()");
  return true;
}

/** Bảng chiếu tĩnh (175) → view tính cùng luật. Cả bốn có cột building_key (mã nút dự án: building_key NULL, khoá `node:<id>`). */
export const CHIEU_TINH = [
  ["registry_building_names", "v_chieu_building_names"],
  ["registry_units", "v_chieu_units"],
  ["registry_code_hashes", "v_chieu_code_hashes"],
  ["registry_building_listing_counts", "v_chieu_listing_counts"],
];

/**
 * Làm tươi bản chiếu CHỈ cho dòng của các toà `toa` và đối tượng `doiTuong` (khoá `node:<id>`…) — dùng cho test cấy dữ liệu trên DB
 * lượt chép DB máy thu, nơi lam_tuoi_ban_chieu() trọn mất ~10 phút. Xoá rồi chèn lại từ view tính, nên chạy lại được; dòng của toà
 * khác không đụng. GUC khoá phải có trên phiên `client`. DB chưa áp 175 (bốn tên còn là view) → không làm gì, trả false.
 */
export async function lamTuoiTheoToa(client, toa, doiTuong = []) {
  const { rows: [{ co }] } = await client.query("SELECT to_regclass('public.v_chieu_units') IS NOT NULL AS co");
  if (!co) return false;
  for (const [bang, view] of CHIEU_TINH) {
    const dk = bang === "registry_code_hashes" ? "building_key = ANY($1) OR object_key = ANY($2)" : "building_key = ANY($1)";
    const tham = bang === "registry_code_hashes" ? [toa, doiTuong] : [toa];
    await client.query(`DELETE FROM public.${bang} WHERE ${dk}`, tham);
    await client.query(`INSERT INTO public.${bang} SELECT * FROM public.${view} WHERE ${dk} ON CONFLICT DO NOTHING`, tham);
  }
  return true;
}

/** Áp 172 (nếu cần), 173 + 174 (nếu 175 chưa có), 175 lên DB `url`; có `khoa` thì làm tươi khi lệch khoá. Trả tên DB. */
export async function apDanhBaCloud(url, { khoa } = {}) {
  await ap172NeuCu(url);
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    const { rows: [{ db, co175 }] } = await c.query(
      "SELECT current_database() AS db, to_regclass('public.danh_ba_chieu_phien') IS NOT NULL AS co175");
    if (!/^oneinvest_suite_[a-z0-9_]+$/.test(db)) throw new Error(`apDanhBaCloud: chỉ áp lên DB của riêng lượt oneinvest_suite_*, nhận ${db}`);
    for (const ten of MIG_DANH_BA_CLOUD) {
      if (co175 && !ten.startsWith("175_")) continue;
      await c.query(sqlMig(ten));
    }
    if (khoa) await lamTuoiNeuLechKhoa(c, khoa);
    return db;
  } finally {
    await c.end();
  }
}
