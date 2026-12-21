// dung-thu.mjs — dựng DB thử SỐ BỊA cho ba ca nhìn E3, E11, E16 của hồ sơ do-mot-can-nha (không tin thật nào).
// DB đích (mặc định oneinvest_p4_do2) phải dạng oneinvest_<…> khác oneinvest, dựng mới từ migration (scripts/ci-db-init.mjs).
// Bảng nguồn của DO2 nằm ở lược đồ do2_thu (rang/fixture.mjs: ba view gắn thay bằng bảng, view thật dựng lại), và search_path
// MẶC ĐỊNH của DB đặt do2_thu, public — dev server, hàm lưu nhãn, route duyệt và do-hang-ngay đều đi qua cùng bảng ấy.
// Rồi chạy pipeline/do-hang-ngay.mjs --write thật: khối /ops/quality đọc đúng dòng pipeline ghi, không dòng do2-* dựng tay.
// Chạy (khi giữ s4 hoặc khe phụ — có DDL trên cụm :5433):
//   node _acceptance/do-mot-can-nha/rang/dung-thu.mjs [--db oneinvest_p4_do2] [--ngay YYYY-MM-DD] [--xoa]
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { datLai, dungLuocDo, LUOC_DO, tin } from "./fixture.mjs";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const pg = createRequire(path.join(GOC, "pipeline/package.json"))("pg");
const arg = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const TEN = arg("--db", "oneinvest_p4_do2");
const NGAY = arg("--ngay", new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10));
if (!/^oneinvest_[a-z0-9_]+$/.test(TEN) || TEN === "oneinvest") { console.error(`dung-thu: DB «${TEN}» không phải DB thử — dừng`); process.exit(2); }
// Máy chủ: theo DATABASE_URL khi có (cụm dùng một lần của chay-trong), mặc định :5433.
const MAY = process.env.DATABASE_URL ? process.env.DATABASE_URL.replace(/\/[^/?]*(\?.*)?$/, "") : "postgres://oneinvest:oneinvest@localhost:5433";
const luiNgay = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) - n * 86400e3).toISOString().slice(0, 10);

const quanTri = new pg.Client({ connectionString: `${MAY}/postgres` });
await quanTri.connect();
await quanTri.query(`DROP DATABASE IF EXISTS ${TEN} WITH (FORCE)`);
if (process.argv.includes("--xoa")) { await quanTri.end(); console.log(`dung-thu: đã xoá ${TEN}`); process.exit(0); }
await quanTri.query(`CREATE DATABASE ${TEN}`);
await quanTri.end();
const URL = `${MAY}/${TEN}`;
execFileSync("node", [path.join(GOC, "scripts/ci-db-init.mjs")], { env: { ...process.env, DATABASE_URL: URL }, stdio: ["ignore", "ignore", "inherit"] });

const c = new pg.Client({ connectionString: URL });
await c.connect();
try {
  datLai();
  await c.query("BEGIN");
  await dungLuocDo(c, { coPublic: true });
  // Toà, trục, căn có thẻ soát mỗi mức; một cặp ví dụ nghi tách cùng người; hai căn nhiều tin; tin S06 tồn đọng; tin S03 rời chào.
  const vd = { muc: "toa", toa: "OP1", h: "h_cung_vi_du", dt: 64.6, pn: 2, gia: 3570000000, area: "vn-thu-p1", chu: "Bán căn 2PN OP1 64,6 m² giá 3,57 tỷ LH 0912 345 678" };
  await tin(c, { ...vd, id: "offer_3cbed8a9ffbec502" });
  await tin(c, { ...vd, id: "offer_33cd107365c787fc", chu: "Cần bán gấp căn OP1 2 ngủ 64.6m2 3.57 tỷ, gọi 0912.345.678" });
  for (let i = 0; i < 6; i++) await tin(c, { muc: "toa", toa: `S2.0${i + 1}`, dt: 40 + i * 7, area: i % 2 ? "vn-thu-p1" : "vn-thu-p2", duAn: i < 3 ? 7 : undefined });
  for (let i = 0; i < 5; i++) await tin(c, { muc: "truc", toa: "R1", truc: `0${i + 1}A`, dt: 70 + i * 3, area: "vn-thu-p2" });
  for (let i = 0; i < 3; i++) await tin(c, { muc: "can", toa: "R1", truc: "02A", tang: `${8 + i}`, dt: 90 + i * 5, area: "vn-thu-p1" });
  for (let j = 0; j < 2; j++) await tin(c, { muc: "can", toa: "R2", truc: "05", tang: "12", can: "unt_r2_05_12", dt: 81 + j * 9 });
  for (let j = 0; j < 3; j++) await tin(c, { muc: "can", toa: "R2", truc: "07", tang: "3", can: "unt_r2_07_3", dt: 55 + j * 6 });
  for (const tuoi of [25, 33, 48]) await tin(c, { nguon: "S06", thay: `${luiNgay(NGAY, tuoi)}T05:00:00Z`, area: null });
  for (const tre of [3, 9]) await tin(c, { nghi: `${luiNgay(NGAY, 1)}T03:00:00Z`, thay: `${luiNgay(NGAY, 1 + tre)}T03:00:00Z` });
  await tin(c, {});
  await c.query("COMMIT");
  await c.query(`ALTER DATABASE ${TEN} SET search_path = ${LUOC_DO}, public`);
} finally {
  await c.end();
}
const ra = execFileSync("node", [path.join(GOC, "pipeline/do-hang-ngay.mjs"), "--write", "--ngay", NGAY], { env: { ...process.env, DATABASE_URL: URL } }).toString();
console.log(ra.trim().replace(/\d{9,}/g, "#"));
console.log(`dung-thu: ${TEN} sẵn sàng (ngày ${NGAY}) — DATABASE_URL=${URL}`);
