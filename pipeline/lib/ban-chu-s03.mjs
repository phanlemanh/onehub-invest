// ban-chu-s03.mjs — GT7 `ngan-bai-da-gop`: khoá bản chữ của từng bài S03 cho bảng «Gom tin S03» (khối `gomTin` của 600_data_flow.sql).
// Bản chữ = nhóm bài cùng chữ sau `normText` của bộ đọc — tính bằng CHÍNH hàm JS, không chép sang SQL (đo 01/12: chuẩn hoá SQL lệch
// 265/3.000 bài thật trên DB C.UTF-8). Nạp vào bảng TẠM `flow_s03_ban_chu` của phiên rồi bật `oneinvest.flow_ban_chu`; 600 chạy trên cùng
// phiên đọc bảng ấy (bộ chạy: refresh-data-flow.mjs, khuôn DF6 `flow_s03_branch`). Chỉ đọc bảng thật.
import { createHash } from "node:crypto";
import { normText } from "./norm-text.mjs";

const LO = 5000;

/** Khoá bản chữ của một chữ bài (hàm thuần). */
export const khoaBanChu = (text) => createHash("sha1").update(normText(text)).digest("hex").slice(0, 16);

/** Bài của tin S03 trong 31 ngày tính tới mốc làm tươi (`oneinvest.flow_now`, trống → now()) — bản chụp mới nhất mỗi post_id. */
export const SQL_BAI_GOM = `
  SELECT DISTINCT ON (z.post_id) z.post_id, z.text
  FROM stg_zalo_posts z
  WHERE z.post_id IN (SELECT unnest(post_ids) FROM sale_offers WHERE source = 'S03')
    AND z.posted_at >= coalesce(nullif(current_setting('oneinvest.flow_now', true), '')::timestamptz, now()) - interval '31 days'
  ORDER BY z.post_id, z.captured_at DESC`;

/**
 * Nạp khoá bản chữ vào `flow_s03_ban_chu` và bật cờ; trả số bài đã nạp.
 * @param {import("pg").Client} c
 */
export async function napBanChu(c) {
  const { rows } = await c.query(SQL_BAI_GOM);
  await c.query("CREATE TEMP TABLE IF NOT EXISTS flow_s03_ban_chu (post_id text PRIMARY KEY, khoa text NOT NULL)");
  await c.query("TRUNCATE flow_s03_ban_chu");
  for (let i = 0; i < rows.length; i += LO) {
    const lo = rows.slice(i, i + LO);
    await c.query("INSERT INTO flow_s03_ban_chu (post_id, khoa) SELECT * FROM unnest($1::text[], $2::text[])", [
      lo.map((r) => r.post_id),
      lo.map((r) => khoaBanChu(r.text)),
    ]);
  }
  await c.query("ANALYZE flow_s03_ban_chu");
  // Tên nguồn thật để 600 che trong tên nhóm/người (tầng A). Lược đồ không có sổ nguồn → bảng rỗng, không lỗi.
  await c.query("CREATE TEMP TABLE IF NOT EXISTS flow_ten_an (t text NOT NULL)");
  await c.query("TRUNCATE flow_ten_an");
  const { rows: [{ co }] } = await c.query("SELECT to_regclass('source_registry') IS NOT NULL AS co");
  if (co) await c.query("INSERT INTO flow_ten_an (t) SELECT real_name FROM source_registry WHERE nullif(btrim(real_name), '') IS NOT NULL");
  await c.query("SELECT set_config('oneinvest.flow_ban_chu', 'on', false)");
  return rows.length;
}
