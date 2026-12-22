// tin-anh-thu.mjs — HT69 chan-tin-anh-len-cloud: gieo tin S03 thử qua BẢNG THẬT của máy thu. «Tin ảnh» = tin S03 mà mọi bài đều có dòng
// `accepted` ở s03_image_post_reads, nên view 119 thật tự nhận ra — không view giả, không cờ. Số liệu bịa.
import { createHash } from "node:crypto";

const md5 = (s) => createHash("md5").update(s).digest("hex");

/** Tin S03 đang chào, không ghi diện tích, có một dải diện tích suy ra (đủ để view 158 cho một dòng offer_area_band). */
async function gieoTin(c, id, { nghi = false, dai = [60, 70] } = {}) {
  await c.query(`INSERT INTO sale_offer_records (offer_id, kind, property_type, price_vnd, source, post_ids, first_seen, last_seen, retired_at)
    VALUES ($1, 'sale', 'apartment', 2000000000, 'S03', ARRAY[$2]::text[], '2026-12-01T00:00:00Z', '2026-12-01T00:00:00Z', $3)`,
    [id, `bai-${id}`, nghi ? "2026-12-02T00:00:00Z" : null]);
  await c.query(`INSERT INTO field_assertions (subject_key, field, value, value_low, evidence_tier, method, rule_id, evidence, observed_at)
    VALUES ($1, 'living_area', $2, $3, 'inferred', 'e1_rule', 'dtsr-toa', '{"muc":"toa","n":9}'::jsonb, '2026-12-01T00:00:00Z')`,
    [`S03:bai-${id}`, String(dai[1]), String(dai[0])]);
}
export const gieoTinThuong = gieoTin;
export async function gieoTinAnh(c, id, o) {
  await gieoTin(c, id, o);
  await c.query(`INSERT INTO s03_image_post_reads (post_id, label_id, label_post_id, model, prompt_version, file_sha256, rule_version, outcome)
    VALUES ($1, 1, $1, 'thu', 'thu', ARRAY['00'], 'thu', 'accepted')`, [`bai-${id}`]);
}
/** Tin nhận thêm một bài chữ (bài không có trong sổ bài ảnh) — hết là tin ảnh. */
export async function themBaiChu(c, id) {
  await c.query(`UPDATE sale_offer_records SET post_ids = post_ids || ARRAY[$2]::text[] WHERE offer_id = $1`, [id, `bai-chu-${id}`]);
}
/** Dòng `media` của tin; `local`: đường tệp trong kho thô. Trả media_key. */
export async function gieoAnh(c, offerId, local, thuTu = 0) {
  const key = `ht69-m-${offerId}-${thuTu}`;
  await c.query(`INSERT INTO media (media_key, resource_record_key, originating_system_name, originating_system_resource_record_key, media_url, media_order, local_file)
    VALUES ($1, $2, 'S03', $2, $3, $4, $5)`, [key, offerId, `https://anh-nguon.example/${offerId}/${thuTu}.jpg`, thuTu, local]);
  return key;
}
/** Dòng `media_public` (và dòng sổ kiểm trỏ về nó khi có `mediaKey`). Trả { media_key, object_key }. */
export async function gieoCongKhai(c, offerId, { objectKey = `${md5(`tep-${offerId}`)}.webp`, mediaKey = null } = {}) {
  const khoa = md5(`khoa-${offerId}`).slice(0, 22);
  await c.query(`INSERT INTO media_public (media_key, originating_system_name, resource_record_key, media_order, object_key, image_width, image_height, created_at)
    VALUES ($1, 'S03', $2, 0, $3, 480, 360, '2026-12-01T00:00:00Z')`, [khoa, offerId, objectKey]);
  if (mediaKey) await c.query(`INSERT INTO media_anh_kiem (media_key, noi_dung_sha256, ket_qua, public_media_key) VALUES ($1, $2, 'cong_khai', $3)`, [mediaKey, md5(objectKey).repeat(2), khoa]);
  return { media_key: khoa, object_key: objectKey };
}
