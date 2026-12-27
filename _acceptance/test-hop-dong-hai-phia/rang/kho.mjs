// kho.mjs — BT4 E10 · AC-7: bảng khuôn của nhánh không báo hỏng bản thu thật nào tới hết 24/12/2026 giờ VN; cùng các bản ấy, bảng lúc
// trước vòng chỉ báo hỏng bản quỹ căn S09 thiếu hai trường. Chỉ đọc, chỉ in số, mã nguồn. Chạy ở máy thu, khi giữ khoá.
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { chiaLuong, GOC, lietKho, napTep, rutContract, soTen, thoat, TRUOC } from "./chung.mjs";

const HET = Date.parse("2026-12-25T00:00:00+07:00");
const TOI_THIEU = 65_000;
const t0 = Date.now();
const bang = await soTen();
const { HOP_DONG, mocCua } = await napTep(join(GOC, "collector/contract/hop-dong.mjs"));
const { cheTen } = await napTep(join(GOC, "collector/contract/kiem.mjs"));
const { ban, moCoi } = lietKho();
const maCua = (ten) => (ten in HOP_DONG.nguon ? ten : bang.get(ten) in HOP_DONG.nguon ? bang.get(ten) : null);
const ds = [];
let sauMoc = 0, khongMoc = 0, moTaHong = 0;
for (const b of ban) {
  const ma = maCua(b.nguon);
  if (!ma) continue;
  let m = null;
  try { m = JSON.parse(readFileSync(join(b.duong, "manifest.json"), "utf8")); } catch { moTaHong++; }
  const moc = mocCua(m ?? {}, b.thuMuc);
  if (!moc) khongMoc++;
  else if (Date.parse(moc) >= HET) { sauMoc++; continue; }
  ds.push({ i: ds.length, duong: b.duong, ma, v: m?.schemaVersion ?? null, ngay: String(moc ?? "").slice(0, 10) });
}
console.log(`kho: ${ban.length} bản thu · trong bảng, mốc tới hết 24/12: ${ds.length} · sau mốc ${sauMoc} · không mốc ${khongMoc} · mô tả hỏng ${moTaHong} · thư mục không có mô tả ${moCoi}`);
if (ds.length < TOI_THIEU) thoat(2, `chỉ ${ds.length} bản, cần từ ${TOI_THIEU}: phép đo không phủ kho`);

const cuDir = rutContract();
const nhom = new Map(), lyDo = new Map(), hong = [], cuHong = [];
let xong = 0;
await chiaLuong(new URL("./kho-luong.mjs", import.meta.url), ds, { bang, moi: join(GOC, "collector/contract/kiem.mjs"), cu: join(cuDir, "kiem.mjs") }, (r) => {
  const b = ds[r.i];
  xong++;
  const k = `${b.ma} v${b.v}`;
  const n = nhom.get(k) ?? { dat: 0, hong: 0, "bo-qua": 0 };
  n[r.moi]++;
  nhom.set(k, n);
  if (r.lyDo) lyDo.set(`${b.ma} v${b.v} ngày ${b.ngay}: ${r.lyDo}`, (lyDo.get(`${b.ma} v${b.v} ngày ${b.ngay}: ${r.lyDo}`) ?? 0) + 1);
  if (r.moi === "hong") hong.push({ ...b, lech: r.lech });
  if (r.cu === "hong") cuHong.push({ ...b, dung: r.cuDungHaiTruong });
}, 5);

for (const [k, n] of [...nhom].sort()) console.log(`  ${k}: đạt ${n.dat} · hỏng ${n.hong} · bỏ qua ${n["bo-qua"]}`);
for (const [k, n] of [...lyDo].sort()) console.log(`  bỏ qua ${n}: ${cheTen(k, bang)}`);
for (const h of hong.slice(0, 10)) console.log(cheTen(`  HỎNG ${h.ma} v${h.v} ngày ${h.ngay}: ${h.lech.join(" | ")}`, bang));
const loi = [];
if (xong !== ds.length) loi.push(`xét ${xong}/${ds.length} bản`);
if (hong.length) loi.push(`bảng của nhánh báo hỏng ${hong.length} bản`);
const quyCan = ds.filter((b) => b.ma === "s09-danh-ba" && b.ngay.startsWith("2026-12-23"));
if (quyCan.length === 0) loi.push("không thấy bản S09 ngày 23/12 để chứng");
const la = cuHong.filter((h) => h.ma !== "s09-danh-ba" || !h.dung);
console.log(`đối chứng, bảng ở ${TRUOC}: ${cuHong.length} bản hỏng, trong đó ${cuHong.length - la.length} là quỹ căn S09 thiếu đúng hai trường duong, status`);
if (cuHong.length === 0) loi.push("bảng cũ không báo hỏng bản nào: đối chứng mất nghĩa");
if (la.length) loi.push(`bảng cũ hỏng ${la.length} bản vì lý do khác: ${[...new Set(la.map((h) => `${h.ma} v${h.v}`))].join(", ")}`);
console.log(`${loi.length ? "ĐỎ" : "XANH"}: ${ds.length} bản thật, ${hong.length} hỏng · ${Math.round((Date.now() - t0) / 1000)} s`);
if (loi.length) thoat(1, loi.join("\n"));
