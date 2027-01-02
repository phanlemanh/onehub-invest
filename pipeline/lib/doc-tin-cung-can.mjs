// doc-tin-cung-can.mjs — GT19 gia-tot-khong-lap-can, GT21 gom-tin-thue-cung-can: đọc tin bán hay tin thuê S03 mang nhãn giá tốt cùng chứng cứ định danh để gom (chỉ đọc).
// Luật gom: nhom-cung-can.mjs. Người gọi: ../xep-hang-gia.mjs, ngay sau khi chấm hạng, trong cùng giao dịch.
// Chữ bài chỉ ở trong bộ nhớ của lượt chạy; ra ngoài chỉ có mã tin.
import { docBaiS03, gatSo } from "../transform-zalo.mjs";
import { maMoi } from "./gom-tin-ma.mjs";
import { docTuDienPhanKhu, tapPhanKhu } from "./gom-tin-phan-khu.mjs";
import { chuaChacTang, huongTrongChu, maHang, soCanVietLien } from "./nhom-cung-can.mjs";
import { normText } from "./norm-text.mjs";
import { ASSERTION_FIELD as F, DIRECTION_FACES } from "./vocab.generated.mjs";

/** Hướng của tin đọc từ chữ bài khi nạp (enum direction_faces) → cùng mã với huongTrongChu; bốn hướng thẳng không dùng để loại. */
const { southeast, northeast, southwest, northwest } = DIRECTION_FACES;
const HUONG_COT = { [southeast]: "DN", [northeast]: "DB", [southwest]: "TN", [northwest]: "TB" };

/**
 * Mã và tầng đọc từ một bài. Tin thuê nhận thêm số căn viết liền («S90812» khi bài nhắc toà S9), và không lấy tầng từ mã mà số giữa có thể là số phân khu
 * («S503.08» là căn 08 của toà S5.03 chứ chưa chắc tầng 3). @param {string} text @param {"sale"|"rent_lt"} loaiTin
 */
export function maTrongBai(text, loaiTin) {
  const chu = gatSo(text), { pr } = docBaiS03(text), don = pr.unit ? [String(pr.unit).toUpperCase()] : [];
  const ma = { chu, maHang: maHang(chu), maCan: [...maMoi(chu), ...don], tang: pr.floor ?? null };
  if (loaiTin !== "rent_lt") return ma;
  const mo = [...new Set(ma.maCan)].filter(chuaChacTang);
  // Bỏ hai số cuối của mã chưa chắc rồi đọc lại tầng: tầng ghi ở chỗ khác trong bài vẫn còn.
  if (mo.length && ma.tang !== null) ma.tang = docBaiS03(mo.reduce((s, x) => s.replace(new RegExp(x.replace(/[.]/g, "\\."), "gi"), x.replace(/[._ -]\d{2}[A-Z]?$/, "")), text)).pr.floor ?? null;
  return { ...ma, maCan: [...ma.maCan, ...soCanVietLien(chu)] };
}
const doc1 = (text, tuDien, loaiTin) => {
  const { chu, ...ma } = maTrongBai(text, loaiTin);
  return {
    chuan: normText(chu), ...ma, huong: huongTrongChu(chu),
    phanKhu: tapPhanKhu(text, tuDien),
  };
};

/** Các trường màn Căn giá tốt hiện ra hoặc lọc theo; cột DB chưa có thì coi như trống. Giá, số phòng, m² làm tròn, nơi chấm hạng và người rao thêm ở `khoaHien`. */
const COT_HIEN = [F.block_raw, F.unit_number, F.direction_faces, F.view, F.furnished, "legal_status", "floor_level", "floor", F.floor_raw, "stack", F.bathrooms, "subdivision_raw"];
const khoaHien = (t) => JSON.stringify([t.cap, t.nut, t.nguoi, t.bedrooms, t.area_m2 == null ? null : Math.round(Number(t.area_m2)), t.price_vnd, ...COT_HIEN.map((k) => t.j[k] ?? null)]);

/**
 * Mã băm tệp ảnh của mọi tin S03, có nhãn hay không: vừa là bằng chứng, vừa để đếm ảnh dùng tràn. Một tin mang ảnh của mọi bài của nó.
 * @param {import("pg").Client} c @returns {Promise<Map<string, { pn: number|null, anh: Set<string> }> | null>} null khi DB chưa có cột ảnh (035)
 */
export async function docAnhS03(c) {
  if (!(await c.query("SELECT 1 FROM pg_attribute WHERE attrelid = to_regclass('stg_zalo_posts') AND attname = 'media_files' AND NOT attisdropped")).rowCount) return null;
  const { rows } = await c.query(`SELECT o.offer_id, o.bedrooms, array_agg(DISTINCT e.anh ->> 'sha256') AS anh
      FROM sale_offers o CROSS JOIN LATERAL unnest(o.post_ids) AS p(post_id) JOIN stg_zalo_posts z USING (post_id)
      CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(z.media_files) = 'array' THEN z.media_files ELSE '[]'::jsonb END) AS e(anh)
     WHERE o.source = 'S03' AND e.anh ->> 'sha256' <> '' GROUP BY 1, 2`);
  return new Map(rows.map((r) => [r.offer_id, { pn: r.bedrooms == null ? null : Number(r.bedrooms), anh: new Set(r.anh) }]));
}

/**
 * @param {import("pg").Client} c đang ở giao dịch của bước xếp hạng
 * @param {{ loaiTin?: "sale"|"rent_lt", anh?: Awaited<ReturnType<typeof docAnhS03>> }} [opts]
 * @returns {Promise<import("./nhom-cung-can.mjs").TinGom[]>}
 */
export async function docTinCungCan(c, { loaiTin = "sale", anh = null } = {}) {
  const q = async (cau, p) => (await c.query(cau, p)).rows;
  const tin = await q(`SELECT o.offer_id, o.price_vnd, o.area_m2, o.bedrooms, o.property_type, o.area_id, o.direction_faces, o.post_ids, h.cap, h.nut,
           coalesce(x.j ->> 'seller_phone_hash', nullif(x.j ->> 'seller_ref', '')) AS nguoi, (SELECT jsonb_object_agg(k, x.j -> k) FROM unnest($2::text[]) AS k) AS j
    FROM offer_price_rank h JOIN sale_offers o USING (offer_id) CROSS JOIN LATERAL (SELECT to_jsonb(o) AS j) x
   WHERE h.nhan IS NOT NULL AND o.source = 'S03' AND o.kind = $1`, [loaiTin, COT_HIEN]);
  if (!tin.length) return [];
  const ids = tin.map((t) => t.offer_id);
  // View chứng cứ có thể chưa áp (DB cũ): thiếu view thì coi như không có chứng cứ ấy.
  const theoTin = async (view, cot) => {
    if (!(await q("SELECT to_regclass($1) AS t", [view]))[0].t) return new Map();
    return new Map((await q(`SELECT offer_id, ${cot} FROM ${view} WHERE offer_id = ANY($1)`, [ids])).map((r) => [r.offer_id, r]));
  };
  const chuoi = (x) => (x == null ? null : String(x));
  const duAn = await theoTin("offer_project", "project_node_id");
  // offer_unit chỉ có dòng khi tin đã gắn chắc một toà (offer_building «gan») và mang luôn toà ấy: đọc một view thay vì hai.
  const viTri = await theoTin("offer_unit", "building_key, stack_key");
  const tuDien = await docTuDienPhanKhu(c);
  const bai = new Map((await q(`SELECT DISTINCT ON (post_id) post_id, text, posted_at FROM stg_zalo_posts
    WHERE post_id = ANY($1) ORDER BY post_id, captured_at DESC`, [[...new Set(tin.flatMap((t) => t.post_ids ?? []))]]))
    .map((b) => [b.post_id, { at: b.posted_at == null ? Infinity : +new Date(b.posted_at), id: b.post_id, ...doc1(b.text ?? "", tuDien, loaiTin) }]));
  const so = (x) => (x == null ? null : Number(x));
  return tin.map((t) => {
    const ds = (t.post_ids ?? []).map((p) => bai.get(p)).filter(Boolean).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
    const tap = (k) => new Set(ds.flatMap((b) => b[k]));
    const huong = tap("huong");
    if (HUONG_COT[t.direction_faces]) huong.add(HUONG_COT[t.direction_faces]);
    return {
      offerId: t.offer_id, duAn: chuoi(duAn.get(t.offer_id)?.project_node_id), phuong: t.area_id, loaiNha: t.property_type, pn: so(t.bedrooms), gia: so(t.price_vnd), m2: so(t.area_m2),
      maCan: tap("maCan"), maHang: tap("maHang"), toa: chuoi(viTri.get(t.offer_id)?.building_key), truc: chuoi(viTri.get(t.offer_id)?.stack_key),
      tang: new Set(ds.map((b) => b.tang).filter((x) => x != null)), phanKhu: tap("phanKhu"), huong,
      chu: [...new Set(ds.map((b) => b.chuan).filter(Boolean))],
      loaiTin, nguoi: t.nguoi, hien: khoaHien(t), anh: anh?.get(t.offer_id)?.anh ?? new Set(),
    };
  });
}
