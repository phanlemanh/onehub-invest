// doc-tin-cung-can.mjs — GT19 gia-tot-khong-lap-can: đọc tin bán S03 mang nhãn giá tốt cùng chứng cứ định danh để gom (chỉ đọc).
// Luật gom: nhom-cung-can.mjs. Người gọi: ../xep-hang-gia.mjs, ngay sau khi chấm hạng, trong cùng giao dịch.
// Chữ bài chỉ ở trong bộ nhớ của lượt chạy; ra ngoài chỉ có mã tin.
import { docBaiS03, gatSo } from "../transform-zalo.mjs";
import { maMoi } from "./gom-tin-ma.mjs";
import { docTuDienPhanKhu, tapPhanKhu } from "./gom-tin-phan-khu.mjs";
import { huongTrongChu, maHang } from "./nhom-cung-can.mjs";
import { normText } from "./norm-text.mjs";
import { DIRECTION_FACES } from "./vocab.generated.mjs";

/** Hướng của tin đọc từ chữ bài khi nạp (enum direction_faces) → cùng mã với huongTrongChu; bốn hướng thẳng không dùng để loại. */
const { southeast, northeast, southwest, northwest } = DIRECTION_FACES;
const HUONG_COT = { [southeast]: "DN", [northeast]: "DB", [southwest]: "TN", [northwest]: "TB" };

const doc1 = (text, tuDien) => {
  const chu = gatSo(text);
  const { pr } = docBaiS03(text);
  return {
    chuan: normText(chu), maCan: [...maMoi(chu), ...(pr.unit ? [String(pr.unit).toUpperCase()] : [])], maHang: maHang(chu), huong: huongTrongChu(chu),
    phanKhu: tapPhanKhu(text, tuDien), tang: pr.floor ?? null,
  };
};

/**
 * @param {import("pg").Client} c đang ở giao dịch của bước xếp hạng
 * @returns {Promise<import("./nhom-cung-can.mjs").TinGom[]>}
 */
export async function docTinCungCan(c) {
  const q = async (cau, p) => (await c.query(cau, p)).rows;
  const tin = await q(`SELECT o.offer_id, o.price_vnd, o.area_m2, o.bedrooms, o.property_type, o.area_id, o.direction_faces, o.post_ids
    FROM offer_price_rank h JOIN sale_offers o USING (offer_id)
   WHERE h.nhan IS NOT NULL AND o.source = 'S03' AND o.kind = 'sale'`);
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
    .map((b) => [b.post_id, { at: b.posted_at == null ? Infinity : +new Date(b.posted_at), id: b.post_id, ...doc1(b.text ?? "", tuDien) }]));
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
    };
  });
}
