// lich-su-gia.mjs — GT6 doi-gia-cung-can: giá hiện hành, diện tích, tín hiệu đổi giá và chuỗi lịch sử giá của một tin S03 (hàm thuần),
// và bộ ghi lịch sử giá theo bài vào history_transactional (migration 176). Spec: docs/superpowers/specs/2026-12-18-doi-gia-cung-can-design.md §2.3.
import { CONFIDENCE } from "./vocab.generated.mjs";
import { sapBai } from "./gom-tin-hai-tang.mjs";

/** Độ tin cậy của tin (chuyển từ transform-zalo để lib không import vòng): tin chỉ cấp thị trường có `phuong` trống nên không lên high. */
export const mucTinCay = ({ hasPrice, hasArea, hasPhuong }) =>
  hasPrice && hasArea && hasPhuong ? CONFIDENCE.high : hasPrice ? CONFIDENCE.medium : CONFIDENCE.low;

/**
 * Trần giá/m² của một tin: quá trần thì để trống, vì gần như chắc là diện tích đọc nhầm (1 m²). Bản chép 20/12: tin S03 có giá/m² cao nhất
 * là 661 triệu/m², không tin nào quá 1 tỷ/m².
 */
export const TRAN_GIA_M2 = 1e9;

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
  const baiGia = doiGia ? moiNhat(sap, (it) => it.priceVnd != null) : items[0];
  const priceVnd = baiGia?.priceVnd ?? null;
  // Giá/m²: số của chính bài lấy giá khi diện tích của tin cũng là của bài ấy (người rao viết thì giữ nguyên chữ người rao); diện tích
  // lấy từ bài khác thì tính lại; tin không có giá đồng thì lấy giá/m² của bài mới nhất có ghi (tắt: bài đầu).
  const cungDt = areaM2 != null && baiGia?.areaM2 === areaM2;
  const giaM2 = priceVnd != null && areaM2 ? ((cungDt ? baiGia.pricePerm2Vnd : null) ?? Math.round(priceVnd / areaM2))
    : (doiGia ? moiNhat(sap, (it) => it.pricePerm2Vnd != null)?.pricePerm2Vnd : items[0]?.pricePerm2Vnd) ?? null;
  const pricePerm2 = giaM2 != null && giaM2 > TRAN_GIA_M2 ? null : giaM2;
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
  // Dòng giá của các tin trong lượt (có khoá bài hay không) và dòng có khoá của các bài trong lượt ở tin khác.
  coSan: `SELECT id::text AS id, resource_record_key AS offer_id, originating_system_history_key AS post_id,
                 previous_value AS previous, new_value AS next, modification_timestamp AS posted_at
            FROM history_transactional
           WHERE field_name = 'ListPrice' AND change_type = 'price_change'
             AND (resource_record_key = ANY($1::text[]) OR originating_system_history_key = ANY($2::text[]))
           ORDER BY id`,
  rut: `DELETE FROM history_transactional WHERE id = ANY($1::bigint[])`,
  sua: `UPDATE history_transactional h
           SET previous_value = x.previous, new_value = x.next, modification_timestamp = x.posted_at, originating_system_history_key = x.post_id
          FROM unnest($1::bigint[], $2::text[], $3::text[], $4::timestamptz[], $5::text[]) AS x(id, previous, next, posted_at, post_id)
         WHERE h.id = x.id`,
  them: `INSERT INTO history_transactional (resource_record_key, field_name, previous_value, new_value, change_type,
                                         modification_timestamp, originating_system_history_key)
         SELECT x.offer_id, 'ListPrice', x.previous, x.next, 'price_change', x.posted_at, x.post_id
           FROM unnest($1::text[], $2::text[], $3::text[], $4::timestamptz[], $5::text[]) AS x(offer_id, previous, next, posted_at, post_id)`,
  xoaTinHieu: `UPDATE sale_offer_records SET original_list_price = NULL, previous_list_price = NULL, price_change_timestamp = NULL
                WHERE source = 'S03'
                  AND (original_list_price IS NOT NULL OR previous_list_price IS NOT NULL OR price_change_timestamp IS NOT NULL)`,
  xoaDongBai: `DELETE FROM history_transactional h USING sale_offer_records r
                WHERE h.originating_system_history_key IS NOT NULL AND h.field_name = 'ListPrice' AND h.change_type = 'price_change'
                  AND r.offer_id = h.resource_record_key AND r.source = 'S03'`,
});

/** DB đã áp migration 176 (đủ bốn cột)? */
export async function co176(client) {
  return (await client.query(SQL_LICH_SU.co176)).rows[0]?.co === true;
}

const luc = (t) => new Date(t).getTime();
const cungNoiDung = (a, b) => String(a.previous) === String(b.previous) && String(a.next) === String(b.next) && luc(a.posted_at) === luc(b.posted_at);

/**
 * So dòng lịch sử đang có với chuỗi dựng lại từ bài. Dòng có khoá bài là dữ liệu dẫn xuất: khớp (tin, bài) mà khác nội dung thì sửa,
 * không còn trong chuỗi thì rút. Dòng không khoá (trigger 059) giữ nguyên, trừ dòng khớp trọn một dòng của chuỗi mà chuỗi chưa có dòng
 * khoá: đó là dòng mất khoá sau khi lùi 176 rồi áp lại, được trả khoá thay vì ghi lần hai.
 * @param {Array<{id: string, offer_id: string, post_id: string|null, previous: string|number, next: string|number, posted_at: string|Date}>} coSan
 * @param {Array<{offer_id: string, post_id: string, previous: number, next: number, posted_at: string}>} dich
 */
export function doiSoatLichSu(coSan, dich) {
  const khoa = (d) => `${d.offer_id}|${d.post_id}`;
  const coKhoa = new Map(coSan.filter((d) => d.post_id != null).map((d) => [khoa(d), d]));
  const matKhoa = coSan.filter((d) => d.post_id == null);
  const them = [], sua = [], giu = new Set();
  for (const d of dich) {
    const c = coKhoa.get(khoa(d));
    if (c) {
      giu.add(c.id);
      if (!cungNoiDung(c, d)) sua.push({ ...d, id: c.id });
      continue;
    }
    const i = matKhoa.findIndex((m) => m.offer_id === d.offer_id && cungNoiDung(m, d));
    if (i >= 0) sua.push({ ...d, id: matKhoa.splice(i, 1)[0].id });
    else them.push(d);
  }
  return { them, sua, rut: [...coKhoa.values()].filter((d) => !giu.has(d.id)).map((d) => d.id) };
}

/**
 * Ghi lịch sử giá theo bài: sau lượt, dòng có khoá bài của mọi tin trong lượt bằng đúng chuỗi dựng từ bài (bài tới muộn, bộ đọc giá đổi,
 * bài chuyển tin đều được đối soát).
 * @param {import("pg").Client} client
 * @param {Array<{offer_id: string, postIds: string[], lichSu: Array<{post_id: string, posted_at: string, previous: number, next: number}>}>} rows
 *   MỌI tin của lượt, kể cả tin không đổi giá (chuỗi rỗng thì dòng cũ bị rút)
 * @returns {Promise<{them: number, sua: number, rut: number}>}
 */
export async function ghiLichSuGia(client, rows) {
  if (!rows.length) return { them: 0, sua: 0, rut: 0 };
  const coSan = (await client.query(SQL_LICH_SU.coSan, [rows.map((r) => r.offer_id), rows.flatMap((r) => r.postIds)])).rows;
  const { them, sua, rut } = doiSoatLichSu(coSan, rows.flatMap((r) => r.lichSu.map((h) => ({ offer_id: r.offer_id, ...h }))));
  const gia = (ds) => [ds.map((d) => String(d.previous)), ds.map((d) => String(d.next)), ds.map((d) => d.posted_at), ds.map((d) => d.post_id)];
  if (rut.length) await client.query(SQL_LICH_SU.rut, [rut]);
  if (sua.length) await client.query(SQL_LICH_SU.sua, [sua.map((d) => d.id), ...gia(sua)]);
  if (them.length) await client.query(SQL_LICH_SU.them, [them.map((d) => d.offer_id), ...gia(them)]);
  return { them: them.length, sua: sua.length, rut: rut.length };
}

/**
 * Lượt GT6 tắt: dọn vết của lượt bật trước (ba cột tín hiệu và dòng lịch sử có khoá bài của S03) để đầu ra về đúng đường GT5. Có vết thì
 * chặn trigger 059 ở lượt này, vì giá đổi do tin tách ra chứ không do người rao; không có vết thì trigger chạy như thường.
 * Vết là dữ liệu dẫn xuất: lượt bật kế tiếp dựng lại từ bài.
 * @param {import("pg").Client} client
 * @returns {Promise<{tinHieu: number, dong: number}>}
 */
export async function donVetDoiGia(client) {
  if (!(await co176(client))) return { tinHieu: 0, dong: 0 };
  const tinHieu = (await client.query(SQL_LICH_SU.xoaTinHieu)).rowCount;
  const dong = (await client.query(SQL_LICH_SU.xoaDongBai)).rowCount;
  if (tinHieu || dong) await client.query(SQL_LICH_SU.tatTrigger);
  return { tinHieu, dong };
}
