#!/usr/bin/env node
// chuoi-dat.mjs — C2 ghi chỉ số thu thập mỗi đêm: mỗi nguồn đang thu đã đạt cả bốn chuẩn đầu ra mấy ngày liền. CHỈ ĐỌC. Thước của mốc MSD1.
//   node scripts/chuan-dau-ra/chuoi-dat.mjs [--json] [--now <ISO>]
// Tính lùi từ hôm nay (giờ VN), hay từ hôm qua khi hôm nay chưa đo. Ngày thiếu dòng, hay có ô khác «đạt», là đứt. Mẫu số là số nguồn đang thu trong sổ
// lúc chạy: nguồn tạm dừng không tính. Thoát 0 đếm được · 2 không đọc được DB hay tham số sai. Hồ sơ: _acceptance/chuan-dau-ra-moi-dem/.
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { ngayVn } from "./ban-thu.mjs";
import { NGAY_DICH, chuoiNgay, docDangThu, docDong } from "./dong-ngay.mjs";
import { NHAN, O } from "./xet.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const ngayChu = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const lyDo = (k) => (k.dut === null ? "chưa có dòng nào"
  : `đứt ngày ${ngayChu(k.dut)}: ${k.thieu ? "không có số" : k.oHong.map((x) => `${O[x.o]} ${NHAN[x.verdict] ?? "không có kết luận"}`).join(", ")}`);

function docThamSo() {
  try { return parseArgs({ options: { json: { type: "boolean", default: false }, now: { type: "string" } } }).values; } catch { throw new Error("tham số không hợp lệ, xem đầu tệp lệnh"); }
}

try {
  const v = docThamSo();
  const now = v.now === undefined ? Date.now() : Date.parse(v.now);
  if (Number.isNaN(now)) throw new Error("--now không phải giờ ISO");
  const { Client } = createRequire(path.join(REPO, "app/package.json"))("pg");
  const c = new Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest", connectionTimeoutMillis: 10e3, statement_timeout: 30e3 });
  c.on("error", () => {});
  if (!["localhost", "127.0.0.1", "::1"].includes(c.host)) throw new Error("DATABASE_URL phải trỏ máy này");
  let ma, dong;
  try {
    await c.connect();
    await c.query("BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY");
    ma = await docDangThu(c);
    dong = await docDong(c);
  } finally { await c.end().catch(() => {}); }
  if (!ma.length) throw new Error("sổ nguồn không có nguồn nào đang thu");
  const homNay = ngayVn(now);
  const nguon = ma.map((code) => ({ code, ...chuoiNgay(dong, code, homNay) }));
  const dat = nguon.filter((n) => n.ngay >= NGAY_DICH).length;
  if (v.json) console.log(JSON.stringify({ day: homNay, sources: nguon.map((n) => ({ code: n.code, days: n.ngay, brokenOn: n.dut, missing: n.thieu, cells: n.oHong.map((x) => x.o) })), reached: dat, total: ma.length }, null, 2));
  else {
    for (const n of nguon) console.log(`${n.code}  ${n.ngay} ngày liền · ${lyDo(n)}`);
    console.log(`đạt từ ${NGAY_DICH} ngày liền: ${dat}/${ma.length} nguồn đang thu`);
  }
} catch (e) {
  process.exitCode = 2;
  console.error(`chuoi-dat: ${e.code ? `không đọc được (${e.code})` : e.message}`);
}
