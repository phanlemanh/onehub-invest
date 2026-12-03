// GT10 S1 đo lại sau PL43/PL44/PL46/GT8. Chạy TRÊN BẢN CHÉP (DATABASE_URL trỏ DB dùng riêng); mọi ghi nằm trong BEGIN … ROLLBACK. Chỉ in số.
// Luật mới chỉ điền ô giá đang trống, nên bọc quanh parsePost — không sửa transform. Từng phần bật riêng để đếm riêng.
//   DATABASE_URL=<bản chép> nice -n 19 node _acceptance/doc-gia-che-va-tts/discovery/do-lai-0312.mjs
import pg from "../../../pipeline/node_modules/pg/lib/index.js";
import { parsePost, gatSo, runTransformZalo, docBaiS03 } from "../../../pipeline/transform-zalo.mjs";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

const NGU_CANH = /(?<![\p{L}])(?:cắt|lỗ|lõm|âm|giảm|hạ|chênh|lời|đã\s*vào|đã\s*đóng|đã\s*thanh\s*toán|(?<!(?<![\p{L}])(?:không|ko|k|chưa|bán)\s+)vay|cọc|vốn|trả\s*trước|gốc|tiến\s*độ|bớt|hỗ\s*trợ|chiết\s*khấu|dòng\s*tiền|thu\s*nhập|lãi|tài\s*chính|ngân\s*sách|tc|ttc|tts|htls)(?![\p{L}])[^\d\n]{0,18}$/iu;
const LAI_GIA = /(?<![\p{L}])(?:còn|giá|bán|chỉ)\s*[:：]?\s*$/iu;
const laNguCanh = (so, i) => !LAI_GIA.test(so.slice(Math.max(0, i - 25), i)) && NGU_CANH.test(so.slice(Math.max(0, i - 40), i));
const MA_TRUOC = /(?:căn|tầng|lầu|mã|toà|tòa|block|dt|diện\s*tích)\s*[:.]?\s*$/iu;
const M2_SAU = /^\s*(?:m\b|m2|m²|pn|wc|%|tr|triệu|đ)/iu;

/** Phần A1: số thập phân che, không đơn vị không nhãn: «3.5xx», «2.75x». */
export function cheTran(so) {
  for (const m of so.matchAll(/(?<![\p{L}\d])(?<!\d[.,])(\d{1,2}[.,]\d{1,2})([xX*]{1,3})(?![\p{L}\d*])/gu)) {
    if (laNguCanh(so, m.index) || MA_TRUOC.test(so.slice(Math.max(0, m.index - 14), m.index)) || M2_SAU.test(so.slice(m.index + m[0].length))) continue;
    const v = parseFloat(m[1].replace(",", "."));
    if (v >= 1) return Math.round(v * 1e9);
  }
  return null;
}
/** Phần A2: che trọn phần thập phân, có chữ tỷ: «9.xx tỷ», «7,X tỷ», «5.x tỉ». */
export function cheHet(so) {
  for (const m of so.matchAll(/(?<![\p{L}\d])(?<!\d[.,])(\d{1,2})[.,][xX*]{1,3}\s*t(?:ỷ|ỉ|y)(?![\p{L}])/gu)) if (!laNguCanh(so, m.index)) return parseInt(m[1], 10) * 1e9;
  return null;
}
/** Phần B: «TTS: 9,382 tỷ», chỉ khi có dấu hai chấm liền trước số. */
export function tts(so) {
  const m = so.match(/(?<![\p{L}])tts\s*[:：]\s*(?:chỉ\s*|giá\s*)?(\d{1,2}(?:[.,]\d{1,3})?)\s*t(?:ỷ|ỉ|y)(?![\p{L}])/iu);
  return m ? Math.round(parseFloat(m[1].replace(",", ".")) * 1e9) : null;
}
const PHAN = { a1: cheTran, a2: cheHet, b: tts };
export const docMoi = (phan) => (text, opt) => {
  const pr = parsePost(text, opt);
  if (pr.priceVnd != null || pr.pricePerm2Vnd != null) return pr;
  const so = gatSo(text);
  for (const k of phan) { const v = PHAN[k](so); if (v != null) { pr.priceVnd = v; break; } }
  return pr;
};

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  const { rows: [{ d }] } = await c.query("SELECT current_database() d");
  if (d === "oneinvest") { console.error("chỉ chạy trên bản chép"); process.exit(2); }
  const log = console.log;
  const { rows: bai } = await c.query("SELECT post_id, text, posted_at FROM stg_zalo_posts WHERE posted_at >= (SELECT max(posted_at) FROM stg_zalo_posts) - interval '14 days'").catch(async () => ({ rows: (await c.query("SELECT post_id, text FROM stg_zalo_posts")).rows }));
  const them = {};
  for (const [k, f] of Object.entries(PHAN)) them[k] = bai.filter((p) => { const { pr, chu } = docBaiS03(p.text); return pr.priceVnd == null && pr.pricePerm2Vnd == null && f(gatSo(chu)) != null; }).length;
  log(JSON.stringify({ db: d, bai_14_ngay: bai.length, bai_thieu_gia_duoc_dien: them }));
  const chup = async () => new Map((await c.query("SELECT o.offer_id, o.kind, o.price_vnd::text price, o.area_m2::text dt, o.bedrooms, o.retired_at::text nghi FROM sale_offers o WHERE o.source='S03'")).rows.map((r) => [r.offer_id, r]));
  const chay = async (parse) => { console.log = () => {}; try { await runTransformZalo(c, { parse }); } finally { console.log = log; } return chup(); };
  // Bốn lượt: một lượt chuẩn, rồi mỗi phần một lượt; lùi về điểm lưu sau mỗi phần để các phần không ảnh hưởng nhau.
  await c.query("BEGIN");
  const A2 = await chay(parsePost);
  await c.query("SAVEPOINT chuan");
  for (const phan of [["a1"], ["a2"], ["b"]]) {
    const B = await chay(docMoi(phan));
    await c.query("ROLLBACK TO SAVEPOINT chuan");
    const kq = { phan: phan.join("+"), tin: A2.size, moi: 0, mat: 0, doi_gia: 0, doi_loai: 0, dien_gia: 0 };
    for (const [id, a] of A2) { const b = B.get(id); if (!a.nghi && (!b || b.nghi)) kq.mat++; if (b && a.price !== b.price) a.price == null ? kq.dien_gia++ : kq.doi_gia++; if (b && a.kind !== b.kind) kq.doi_loai++; }
    for (const [id, b] of B) if (!b.nghi && (!A2.has(id) || A2.get(id).nghi)) kq.moi++;
    log(JSON.stringify(kq));
  }
  await c.query("ROLLBACK");
  await c.end();
}
