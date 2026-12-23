// lich-su-gia.mjs — GT6 doi-gia-cung-can: giá hiện hành, diện tích, tín hiệu đổi giá và chuỗi lịch sử giá của một tin S03 (hàm thuần),
// và bộ ghi lịch sử giá theo bài vào history_transactional (migration 176). Spec: docs/superpowers/specs/2026-12-18-doi-gia-cung-can-design.md §2.3.
import { CONFIDENCE } from "./vocab.generated.mjs";
import { sapBai } from "./gom-tin-hai-tang.mjs";

/** Độ tin cậy của tin (chuyển từ transform-zalo để lib không import vòng): tin chỉ cấp thị trường có `phuong` trống nên không lên high. */
export const mucTinCay = ({ hasPrice, hasArea, hasPhuong }) =>
  hasPrice && hasArea && hasPhuong ? CONFIDENCE.high : hasPrice ? CONFIDENCE.medium : CONFIDENCE.low;

const coNgay = (it) => it.post?.posted_at != null;
/** Bài mới nhất thoả `dk`: ưu tiên bài có ngày đăng (bài không ngày không bao giờ là bài mới nhất khi có bài có ngày — RF-3). */
function moiNhat(sap, dk) {
  const co = sap.filter(dk);
  const ngay = co.filter(coNgay);
  return (ngay.length ? ngay : co).at(-1) ?? null;
}

/**
 * Trường giá và diện tích của tin dựng từ các bài của nó.
 * @param {Array<{priceVnd?: number|null, pricePerm2Vnd?: number|null, areaM2?: number|null, post: {post_id: string, posted_at: string|null}}>} items
 *   bài đã đọc của tin, theo thứ tự bước 4 gặp (bài đầu = items[0])
 * @param {{ doiGia: boolean, hasPhuong: boolean }} o `doiGia` = công tắc gom-tin:doi-gia có tác dụng ở lượt này
 * @returns {{ priceVnd: number|null, areaM2: number|null, pricePerm2: number|null, confidence: string, originalListPrice: number|null,
 *   previousListPrice: number|null, priceChangeTimestamp: string|null, lichSu: Array<{post_id: string, posted_at: string, previous: number, next: number}> }}
 */
export function dungGiaTin(items, { doiGia, hasPhuong }) {
  const sap = [...items].sort(sapBai);
  // Diện tích: của bài mới nhất có ghi — chạy theo công tắc hai tầng (người gọi), cả khi GT6 tắt (lỗi GT5 vòng 5, Mạnh 18/12).
  const areaM2 = moiNhat(sap, (it) => it.areaM2 != null)?.areaM2 ?? null;
  // Giá: GT6 bật → bài mới nhất có giá; tắt → bài đầu như GT5.
  const priceVnd = doiGia ? (moiNhat(sap, (it) => it.priceVnd != null)?.priceVnd ?? null) : (items[0]?.priceVnd ?? null);
  const pricePerm2 = priceVnd != null && areaM2 ? Math.round(priceVnd / areaM2)
    : (doiGia ? moiNhat(sap, (it) => it.pricePerm2Vnd != null)?.pricePerm2Vnd : items[0]?.pricePerm2Vnd) ?? null;
  const confidence = mucTinCay({ hasPrice: priceVnd != null || pricePerm2 != null, hasArea: areaM2 != null, hasPhuong });
  const lichSu = [];
  let originalListPrice = null;
  if (doiGia) {
    // Chuỗi: bài có giá đồng VÀ có ngày đăng (cột modification_timestamp NOT NULL), theo posted_at rồi post_id; bài chỉ có giá/m² không
    // cắt chuỗi (RF-2). Mỗi lần giá khác bài trước là một dòng; đăng lại cùng giá không sinh dòng.
    let truoc = null;
    for (const it of sap) {
      if (it.priceVnd == null || !coNgay(it)) continue;
      if (truoc === null) originalListPrice = it.priceVnd;
      else if (it.priceVnd !== truoc) lichSu.push({ post_id: it.post.post_id, posted_at: it.post.posted_at, previous: truoc, next: it.priceVnd });
      truoc = it.priceVnd;
    }
    originalListPrice ??= priceVnd;
  }
  const cuoi = lichSu.at(-1);
  return {
    priceVnd, areaM2, pricePerm2, confidence, originalListPrice,
    previousListPrice: cuoi?.previous ?? null, priceChangeTimestamp: cuoi?.posted_at ?? null, lichSu,
  };
}

/** Câu SQL của bộ ghi (một chỗ để test và probe đọc). */
export const SQL_LICH_SU = Object.freeze({
  co176: `SELECT count(*) = 4 AS co FROM information_schema.columns WHERE table_schema = 'public' AND (
            (table_name = 'sale_offer_records' AND column_name IN ('original_list_price', 'previous_list_price', 'price_change_timestamp'))
         OR (table_name = 'history_transactional' AND column_name = 'originating_system_history_key'))`,
  tatTrigger: `SELECT set_config('onehub.gia_tu_bai', 'bat', true)`,
  them: `INSERT INTO history_transactional (resource_record_key, field_name, previous_value, new_value, change_type,
                                         modification_timestamp, originating_system_history_key)
         SELECT x.offer_id, 'ListPrice', x.previous, x.next, 'price_change', x.posted_at, x.post_id
           FROM unnest($1::text[], $2::text[], $3::text[], $4::timestamptz[], $5::text[]) AS x(offer_id, previous, next, posted_at, post_id)
         ON CONFLICT (resource_record_key, field_name, originating_system_history_key)
           WHERE originating_system_history_key IS NOT NULL DO NOTHING`,
});

/** DB đã áp migration 176 (đủ bốn cột)? */
export async function co176(client) {
  return (await client.query(SQL_LICH_SU.co176)).rows[0].co === true;
}

/**
 * Ghi lịch sử giá theo bài: mỗi lần đổi một dòng `price_change`, khoá bài = post_id; dòng đã có (cùng tin, trường, bài) giữ nguyên.
 * @param {import("pg").Client} client
 * @param {Array<{offer_id: string, lichSu: Array<{post_id: string, posted_at: string, previous: number, next: number}>}>} rows
 * @returns {Promise<{them: number}>}
 */
export async function ghiLichSuGia(client, rows) {
  const d = rows.flatMap((r) => r.lichSu.map((h) => [r.offer_id, String(h.previous), String(h.next), h.posted_at, h.post_id]));
  if (!d.length) return { them: 0 };
  const cot = (i) => d.map((x) => x[i]);
  const r = await client.query(SQL_LICH_SU.them, [cot(0), cot(1), cot(2), cot(3), cot(4)]);
  return { them: r.rowCount };
}
