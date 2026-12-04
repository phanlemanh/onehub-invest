// nguyen-van-theo-tin-ghi.mjs — PL37 hien-toa-phan-khu-nguyen-van: ghi sale_offers.building_name_post, subdivision_name_post.
// Chạy cuối lượt nạp S03, sau bước gắn PL20 và PL36, trong giao dịch riêng (transform-zalo.mjs). Chỉ ghi hai cột này: không đụng
// block_raw, field_assertions hay bất kỳ view gắn nào (ghi chú hàng PL37 «Không đổi bộ phân xử và không gắn nút»).
import { PROMPT_VERSION_DOC } from "./ghep-tin-danh-muc-doc.mjs";
import { nguyenVanTheoTin } from "./nguyen-van-theo-tin.mjs";
import { testMarker } from "./test-posts.mjs";

/**
 * Đọc đầu vào: tin S03 căn hộ chưa gắn nút (offer_building khác 'gan'), chữ bài mới nhất và bản đọc gộp mới nhất của mỗi bài.
 * Tin đã gắn nút không đọc — hai cột của nó luôn NULL.
 */
export async function docDauVao(c, { offerIds = null } = {}) {
  const { rows: tin } = await c.query(
    `SELECT o.offer_id, o.post_ids FROM sale_offers o LEFT JOIN offer_building ob USING (offer_id)
      WHERE o.source = 'S03' AND o.property_type = 'apartment' AND ob.status IS DISTINCT FROM 'gan'
        AND ($1::text[] IS NULL OR o.offer_id = ANY ($1))`, [offerIds]);
  const ids = [...new Set(tin.flatMap((t) => t.post_ids ?? []))];
  const bai = new Map();
  if (ids.length) {
    const { rows: posts } = await c.query(
      `SELECT DISTINCT ON (post_id) post_id, snapshot_id, agent_id, text, group_name, posted_at FROM stg_zalo_posts
        WHERE post_id = ANY ($1) ORDER BY post_id, captured_at DESC`, [ids]);
    for (const p of posts) if (!testMarker(p)) bai.set(p.post_id, { chu: p.text ?? "", luc: p.posted_at ? new Date(p.posted_at).toISOString() : "", o: {} });
    const { rows: doc } = await c.query(
      `SELECT DISTINCT ON (post_id) post_id, probabilities -> 'o' AS o FROM silver_labels
        WHERE source_code = 'S03' AND post_id = ANY ($1) AND prompt_version = $2 AND probabilities ->> 'nguon' = 'doc-gop' AND json_ok
        ORDER BY post_id, labeled_at DESC, label_id DESC`, [ids, PROMPT_VERSION_DOC]);
    for (const r of doc) {
      const b = bai.get(r.post_id);
      if (b) b.o = { building: r.o?.building ?? null, subzone: r.o?.subzone ?? null };
    }
  }
  return { tin, bai };
}

/** Kết quả mỗi tin chưa gắn: {offer_id, toa, pk}. */
export function tinhNguyenVan({ tin, bai }) {
  return tin.map((t) => {
    const ds = (t.post_ids ?? []).map((id) => bai.get(id)).filter(Boolean);
    const { toa, phanKhu } = nguyenVanTheoTin(ds);
    return { offer_id: t.offer_id, toa, pk: phanKhu };
  });
}

/**
 * Ghi hai cột: tin chưa gắn nhận giá trị tính được (hoặc NULL); mọi tin khác đang mang giá trị (đã gắn nút, không còn S03 căn hộ)
 * về NULL. Chỉ cập nhật dòng có giá trị khác, nên lượt lặp lại không ghi gì.
 * @returns {Promise<{dien: number, xoa: number}>}
 */
export async function buocNguyenVan(c, { tuGiaoDich = true } = {}) {
  // tuGiaoDich=false: người gọi đã mở giao dịch (test, phép đo ROLLBACK) — bước không BEGIN/COMMIT, lỗi thì để người gọi lùi.
  if (!tuGiaoDich) return ghi(c);
  await c.query("BEGIN");
  try {
    const kq = await ghi(c);
    await c.query("COMMIT");
    return kq;
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  }
}

/** Phần ghi của bước điền, không mở giao dịch. */
async function ghi(c) {
  const ra = tinhNguyenVan(await docDauVao(c));
  const { rowCount: dien } = await c.query(
    `UPDATE sale_offer_records o SET building_name_post = x.toa, subdivision_name_post = x.pk
       FROM jsonb_to_recordset($1::jsonb) AS x(offer_id text, toa text, pk text)
      WHERE o.offer_id = x.offer_id
        AND (o.building_name_post IS DISTINCT FROM x.toa OR o.subdivision_name_post IS DISTINCT FROM x.pk)`,
    [JSON.stringify(ra)]);
  const { rowCount: xoa } = await c.query(
    `UPDATE sale_offer_records SET building_name_post = NULL, subdivision_name_post = NULL
      WHERE (building_name_post IS NOT NULL OR subdivision_name_post IS NOT NULL) AND NOT (offer_id = ANY ($1))`,
    [ra.map((x) => x.offer_id)]);
  return { dien, xoa };
}
