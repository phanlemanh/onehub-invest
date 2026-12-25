// bo-ghi.mjs — BT4 E3 · AC-3: mọi chỗ tạo bản thu trong mã phải thuộc mười hai bộ ghi có test, hoặc danh sách miễn kèm lý do.
// Bộ ghi mới chưa có test thì đỏ và gọi tên tệp. Cũng đếm dòng «bên thu · <bộ ghi>» trong nhật ký test đưa vào qua stdin.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

import { GOC, thoat } from "./chung.mjs";
import { BO_GHI } from "./dot-bien.mjs";

const MIEN = [
  [/^collector\/src\/collectors\/example-noop\.ts$/, "bộ thu mẫu, không gọi nguồn"],
  [/^collector\/src\/collectors\/osm-.*\.ts$/, "ranh giới hành chính, không nằm trong bảng khuôn"],
  [/^collector\/src\/collectors\/s07-danh-muc\.ts$/, "S07 ngừng hẳn, ở danh sách không thu của BT3"],
  [/^collector\/src\/collectors\/.*-mock\.ts$/, "tin giả để thử, bộ nạp không nhận"],
  [/^(pipeline\/(scripts|tests)\/.*\.itest\.mjs|scripts\/[^/]+\/acceptance\.mjs)$/, "phép đo, dựng bản thu giả ra thư mục tạm"],
  [/^pipeline\/scripts\/(backfill-v3-check|gt2-ui-seed|s09-v16-sinh-fixture)\.mjs$/, "công cụ đo và dựng dữ liệu thử, chạy tay"],
  [/^pipeline\/tests\/s10-project-kiem-truc-tiep\.mjs$/, "phép đo S10, dựng bản thu giả"],
  [/^scripts\/link-nguoi-ban-s03\/db-nap\.mjs$/, "phép đo của hồ sơ người bán S03"],
  [/^collector\/src\/core\/scheduler\.ts$/, "nơi gọi bộ ghi chung, không tự dựng bản ghi"],
];
const nguon = (d, loc) => readdirSync(join(GOC, d), { recursive: true }).filter((f) => loc.test(f) && !/node_modules|\.test\.|(^|\/)test\/|(^|\/)dist\//.test(f)).map((f) => join(d, f));
const tep = [...nguon("collector/src", /\.ts$/), ...nguon("collector/openclaw", /\.(ts|mjs|js)$/), ...nguon("pipeline", /\.mjs$/), ...nguon("scripts", /\.mjs$/)];
/** Ba dạng tạo bản thu đang có: đăng ký bộ thu, gọi lớp ghi chung, tự viết tệp mô tả. */
const TAO = [/export const \w+:\s*Collector\b[^=\n]*=/, /new SnapshotWriter\(/, /schemaVersion:\s*\d+,[\s\S]{0,900}?\bfiles\b/];
const taoBan = tep.filter((f) => { const s = readFileSync(join(GOC, f), "utf8"); return TAO.some((r) => r.test(s)); });
const cuaBo = (f) => BO_GHI.find((b) => relative(b.thuMuc, f).split("/").length === 1 && b.duoi.test(relative(b.thuMuc, f)));
const loi = [];
const thay = new Set();
for (const f of taoBan) {
  const b = cuaBo(f), m = MIEN.find(([r]) => r.test(f));
  if (b) thay.add(b.nhan);
  else if (!m) loi.push(`bộ ghi chưa có test: ${f}`);
}
for (const b of BO_GHI) if (!thay.has(b.nhan)) loi.push(`${b.nhan}: không thấy chỗ tạo bản thu trong mã`);

let dat = null;
if (process.argv.includes("--nhat-ky")) {
  const s = readFileSync(0, "utf8");
  dat = BO_GHI.filter((b) => new RegExp(`^\\s*✔ .*bên thu · ${b.nhan}(?![\\p{L}\\d])`, "mu").test(s));
  for (const b of BO_GHI) if (!dat.includes(b)) loi.push(`${b.nhan}: không thấy ca «bên thu · ${b.nhan}» xanh trong nhật ký`);
  const so = (k) => [...s.matchAll(new RegExp(`^ℹ ${k} (\\d+)`, "gm"))].reduce((n, x) => n + Number(x[1]), 0);
  if (so("fail") || so("skipped") || so("cancelled") || so("todo")) loi.push(`fail ${so("fail")}, skipped ${so("skipped")}, cancelled ${so("cancelled")}, todo ${so("todo")}`);
}
console.log(`chỗ tạo bản thu trong mã: ${taoBan.length} tệp, ${thay.size}/${BO_GHI.length} bộ ghi có test, ${taoBan.length - thay.size - loi.filter((l) => l.startsWith("bộ ghi chưa")).length} miễn`);
if (dat && !loi.length) console.log(`bên thu: ${dat.length}/${BO_GHI.length} bộ ghi ĐẠT, tập trường và giá trị vàng khớp mẫu`);
if (loi.length) thoat(1, `ĐỎ:\n${loi.join("\n")}`);
