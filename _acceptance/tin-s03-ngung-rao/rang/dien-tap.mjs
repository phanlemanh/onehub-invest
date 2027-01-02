// dien-tap.mjs — GT22 AC-10 (E10): số tin ngừng rao và số trên màn trước, sau khi áp, mỗi số đo hai đường: bằng mã thật và bằng câu đếm viết riêng (chung.mjs).
// So thêm với số ghi trong ap-may-thu.md. Chạy kèm --in để in khối số dán vào hồ sơ áp, không so với hồ sơ.
import { readFileSync } from "node:fs";
import path from "node:path";
import { apLuat, demRieng, gioChup, ket, lenh, manRieng, maRieng, ngungRao, noi, q, soMan } from "./chung.mjs";

const IN = process.argv.includes("--in"), c = await noi(), loi = [];
const LOAI = { sale: "bán", rent_lt: "thuê" };
const chup = await gioChup(c);
lenh("trang-thai-chao.mjs"); lenh("xep-hang-gia.mjs");
const toa = async () => (await q(c, "SELECT count(*)::int AS toa, coalesce(sum(active_listing_count), 0)::int AS tin FROM v_chieu_listing_counts"))[0];
const song = (await q(c, "SELECT count(*)::int AS n FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL"))[0].n;
const do1 = async (bo) => ({ ma: soMan(), rieng: await manRieng(c, { bo }), toa: await toa(), ngung: Object.fromEntries((await ngungRao(c)).map((r) => [r.source, r.n])) });
const rieng = await demRieng(c);
const truoc = await do1(false);
await apLuat(c);
lenh("trang-thai-chao.mjs"); lenh("xep-hang-gia.mjs");
const sau = await do1(true);

const that = (await q(c, "SELECT offer_id FROM sale_offer_records WHERE retired_at IS NULL AND offer_status = 'withdrawn' ORDER BY 1")).map((r) => r.offer_id);
if (!that.length) loi.push("GT22-AC-10 không có gì để đo: 0 tin ngừng rao");
const lech = (a, b) => { const s = new Set(b); return a.filter((x) => !s.has(x)); };
const ma = await maRieng(c);
console.log(`GT22-AC-10 tin ngừng rao: mã thật ${that.length}, đếm riêng ${rieng}`);
if (that.join() !== ma.join()) loi.push(`GT22-AC-10 tập tin ngừng rao khác câu đếm riêng: thừa ${lech(that, ma).length}, thiếu ${lech(ma, that).length}`);
if (Object.keys(truoc.ngung).length) loi.push(`GT22-AC-10 trước khi áp đã có tin ngừng rao: ${JSON.stringify(truoc.ngung)}`);
if (Object.keys(sau.ngung).join() !== "S03") loi.push(`GT22-AC-10 nguồn ngoài S03 có tin ngừng rao: ${JSON.stringify(sau.ngung)}`);
for (const [ten, x] of [["trước", truoc], ["sau", sau]]) for (const k of Object.keys(LOAI)) for (const o of ["ops", "invest"]) {
  if (x.ma[k][o] !== x.rieng[k][o]) loi.push(`GT22-AC-10 ${ten} khi áp, ${o} ${LOAI[k]}: màn ${x.ma[k][o]}, đếm riêng ${x.rieng[k][o]}`);
}
// Chiều đỏ: câu đếm riêng lấy 22 ngày thì phải lệch.
await demRieng(c, { n: 22 });
if (that.join() === (await maRieng(c)).join()) loi.push("GT22-AC-10 chiều đỏ: đếm 22 ngày mà vẫn khớp");

const s = (a, b) => `${a} | ${b}`;
const dong = [
  `| Tin S03 đang rao | ${s(song, song - that.length)} |`, `| Tin S03 ngừng rao | ${s(0, that.length)} |`,
  ...Object.entries(LOAI).flatMap(([k, t]) => [
    `| Căn giá tốt ở Ops, ${t}: dòng trên màn | ${s(truoc.ma[k].ops, sau.ma[k].ops)} |`, `| Căn giá tốt ở Ops, ${t}: tin S03 | ${s(truoc.rieng[k].opsTinS03, sau.rieng[k].opsTinS03)} |`,
    `| Danh sách tin Invest, ${t} | ${s(truoc.ma[k].invest, sau.ma[k].invest)} |`, `| Danh sách tin Invest, ${t}: phần S03 | ${s(truoc.rieng[k].investTinS03, sau.rieng[k].investTinS03)} |`,
    `| «Chỉ căn giá tốt» ở Invest, ${t} | ${s(truoc.ma[k].investGiaTot, sau.ma[k].investGiaTot)} |`]),
  `| Số tin theo toà ở API tra căn | ${s(truoc.toa.tin, sau.toa.tin)} |`, `| Số toà có tin | ${s(truoc.toa.toa, sau.toa.toa)} |`,
];
console.log(`Bản chép có tin tới ${chup}.\n\n| Số | Trước | Sau |\n|---|---|---|\n${dong.join("\n")}`);
if (!IN) {
  // Số trên màn trôi theo giờ chạy (45 và 30 ngày tính tới lúc đo), nên hồ sơ phải có đủ dòng kèm giờ chụp; giá trị so ở lượt đo ghi vào hồ sơ.
  const md = readFileSync(path.join(import.meta.dirname, "../ap-may-thu.md"), "utf8");
  if (!/Bản chép có tin tới \d\d:\d\d \d\d\/\d\d\/\d{4}/.test(md)) loi.push("GT22-AC-10 ap-may-thu.md thiếu giờ chụp của bản chép");
  for (const d of dong) { const ten = d.split("|")[1].trim(); if (!new RegExp(`\\| ${ten.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\| \\d+ \\| \\d+ \\|`).test(md)) loi.push(`GT22-AC-10 ap-may-thu.md thiếu số «${ten}»`); }
}
await c.end();
ket("GT22-AC-10 số chạy thử khớp câu đếm riêng", loi);
