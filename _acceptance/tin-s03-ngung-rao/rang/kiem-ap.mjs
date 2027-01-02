// kiem-ap.mjs — lệnh kiểm trước và sau khi áp GT22 lên DB máy thu (ap-may-thu.md). Không ghi DB: đếm trong giao dịch luôn lùi.
//   node kiem-ap.mjs chup <tệp>   ngay trước khi áp: tính tập tin phải ngừng rao bằng câu viết riêng, ghi kèm trạng thái và người bán hiện tại
//   node kiem-ap.mjs so <tệp>     sau khi áp và chạy hai bước: so với tệp ấy, lệch là đỏ, thoát 1
import { readFileSync, writeFileSync } from "node:fs";
import { demRieng, gioChup, lenh, maRieng, noi, q } from "./chung.mjs";

const [viec, tep] = process.argv.slice(2);
if (!["chup", "so"].includes(viec) || !tep) { console.error("dùng: node kiem-ap.mjs chup|so <tệp>"); process.exit(2); }
const c = await noi({ doc: true });
const trongLui = async (fn) => { await c.query("BEGIN"); try { return await fn(); } finally { await c.query("ROLLBACK"); } };
const anh = async () => ({
  trangThai: await q(c, "SELECT source, offer_status AS s, count(*)::int AS n FROM sale_offer_records GROUP BY 1, 2 ORDER BY 1, 2"),
  nguoiBan: (await q(c, `SELECT count(*)::int AS dong, md5(string_agg(md5(concat_ws('|', offer_id, retired_at, retired_reason, seller_name, seller_phone, seller_ref)), '' ORDER BY offer_id)) AS bam FROM sale_offer_records`))[0],
});
if (viec === "chup") {
  const a = { ...(await anh()), ngungRao: await trongLui(async () => { await demRieng(c); return maRieng(c); }), tinToi: await gioChup(c) };
  writeFileSync(tep, JSON.stringify(a));
  console.log(`đã chụp: tin tới ${a.tinToi}, ${a.ngungRao.length} tin S03 phải ngừng rao sau khi áp`);
  await c.end();
} else {
  const t = JSON.parse(readFileSync(tep, "utf8")), s = await anh(), loi = [];
  const [n] = await q(c, "SELECT to_regproc('s03_quang_dut') IS NOT NULL AS h192, to_regproc('ghi_khong_thay_lai') IS NOT NULL AS h085");
  if (!n.h085 || !n.h192) loi.push("085 hay 192 chưa vào DB");
  const nr = (await q(c, "SELECT offer_id FROM sale_offer_records WHERE retired_at IS NULL AND offer_status = 'withdrawn' ORDER BY 1")).map((r) => r.offer_id);
  const A = new Set(t.ngungRao), B = new Set(nr), thieu = t.ngungRao.filter((x) => !B.has(x)).length, thua = nr.filter((x) => !A.has(x)).length;
  if (!nr.length) loi.push("0 tin ngừng rao");
  if (thieu || thua) loi.push(`tập tin ngừng rao lệch số chụp: thiếu ${thieu}, thừa ${thua}`);
  const khac = (a) => JSON.stringify(a.trangThai.filter((r) => r.source !== "S03"));
  if (khac(t) !== khac(s)) loi.push("trạng thái của nguồn ngoài S03 đổi");
  if (JSON.stringify(t.nguoiBan) !== JSON.stringify(s.nguoiBan)) loi.push("số dòng tin, cột nghỉ hay người bán đổi");
  const [h] = await q(c, `SELECT count(*) FILTER (WHERE h.ly_do = 'ngung-rao' AND h.hang_pct IS NULL AND h.nhan IS NULL)::int AS dung, count(*) FILTER (WHERE r.offer_status <> 'withdrawn' AND h.ly_do = 'ngung-rao')::int AS oan,
      (SELECT count(*)::int FROM offer_price_rank_toa t JOIN sale_offer_records x USING (offer_id) WHERE x.offer_status = 'withdrawn') AS toa,
      (SELECT count(*)::int FROM offer_inferred_price_range t JOIN sale_offer_records x USING (offer_id) WHERE x.offer_status = 'withdrawn') AS khoang
    FROM sale_offer_records r JOIN offer_price_rank h USING (offer_id)`);
  if (h.dung !== nr.length || h.oan || h.toa || h.khoang) loi.push(`bảng hạng chưa theo: ${h.dung}/${nr.length} tin ngừng rao có lý do, ${h.oan} tin đang rao mang lý do ấy, ${h.toa} dòng hạng toà, ${h.khoang} dòng khoảng giá`);
  await c.end();
  if (!/ 0 phát biểu luật mới · 0 rút$/m.test(lenh("trang-thai-chao.mjs", ["--thu"]))) loi.push("chạy thử lại bước trạng thái còn đổi phát biểu");
  console.log(`${nr.length} tin S03 ngừng rao · 0 tin nguồn khác đổi trạng thái · ${h.dung} tin có lý do ở bảng hạng`.replace(/^(.*)$/, loi.length ? "$1 (có chỗ lệch)" : "$1"));
  console.log(loi.length ? `LỆCH: ${loi.join("; ")}` : "khớp: áp đúng như số đo ngay trước khi áp");
  process.exitCode = loi.length ? 1 : 0;
}
