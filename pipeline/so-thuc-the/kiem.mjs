#!/usr/bin/env node
// kiem.mjs — lệnh kiểm sổ thực thể (hàng BT2 «sổ thực thể»). Chỉ đọc.
//   node pipeline/so-thuc-the/kiem.mjs [--so <tệp>] [--chi-tinh]
// Đường chạy chuẩn (DB trống dựng từ migration, như CI):
//   bash db/db-thu.sh oneinvest_suite_so_thuc_the --chay-trong node pipeline/so-thuc-the/kiem.mjs
// Mã thoát: 0 sạch · 1 có lệch · 2 không đọc được sổ hay không kiểm được DB (không bao giờ xanh khi DB vắng, trừ --chi-tinh).
// Rào DB: đọc DATABASE_URL, không rơi về PG* hay localhost; chỉ nhận DB `oneinvest_suite_*`, hay mọi tên khi CI=true.
// DB chung `oneinvest`, bản chép máy thu `oneinvest_may_thu*` và mọi tên khác bị từ chối.
import pg from 'pg';
import { LOI, LoiSo, SO_THAT, dbDuocPhep, demChiToiBang, demQuanHe, docSo, kiemDb, kiemTinh } from './lib.mjs';

const TIEN_TO = 'so-thuc-the:';
const thamSo = process.argv.slice(2);
const chiTinh = thamSo.includes('--chi-tinh');
const iSo = thamSo.indexOf('--so');
const tepSo = iSo >= 0 ? thamSo[iSo + 1] : SO_THAT;
const la = thamSo.filter((t, i) => t !== '--chi-tinh' && t !== '--so' && !(iSo >= 0 && i === iSo + 1));
if (la.length || (iSo >= 0 && !tepSo)) {
  console.error(`${TIEN_TO} tham số lạ: ${la.join(' ') || '--so thiếu tệp'} — dùng [--so <tệp>] [--chi-tinh]`);
  process.exit(2);
}

let so;
try {
  so = docSo(tepSo);
} catch (e) {
  if (!(e instanceof LoiSo)) throw e;
  console.error(`${TIEN_TO} không đọc được sổ: ${e.message}`);
  process.exit(2);
}

const lech = kiemTinh(so);
const ids = so.map((m) => m.id);
console.log(`${TIEN_TO} thực thể: ${ids.join(', ')}`);
const tongKet = (n, them) =>
  `${TIEN_TO} ${so.length} thực thể có định nghĩa máy đọc · ${demQuanHe(so)} quan hệ (${demChiToiBang(so)} chỉ kiểm tới bảng) · ${n} lệch${them}`;
const inLech = (ds) => { for (const l of ds) console.error(`${TIEN_TO} ${l}`); };

if (chiTinh) {
  inLech(lech);
  console.log(tongKet(lech.length, ' · chưa kiểm DB'));
  process.exit(lech.length ? 1 : 0);
}

function khongKiemDuoc(lyDo) {
  inLech(lech);
  console.error(`${TIEN_TO} ${lyDo} — không kiểm được DB`);
  process.exit(2);
}

if (!process.env.DATABASE_URL) khongKiemDuoc('thiếu DATABASE_URL');
const client = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 10_000 });
try {
  await client.connect();
} catch (e) {
  khongKiemDuoc(`nối DB lỗi: ${e.code ?? e.message}`);
}
let lechDb;
try {
  const ten = (await client.query('SELECT current_database() AS ten')).rows[0].ten;
  if (!dbDuocPhep(ten, process.env.CI)) {
    await client.end();
    khongKiemDuoc(`từ chối DB ${ten}: chỉ kiểm trên DB thử oneinvest_suite_* dựng từ migration (hay trong CI)`);
  }
  await client.query('BEGIN READ ONLY');
  lechDb = await kiemDb(so, client);
  await client.query('ROLLBACK');
} catch (e) {
  khongKiemDuoc(`đọc lược đồ lỗi: ${e.message}`);
} finally {
  await client.end().catch(() => {});
}

const tatCa = [...lech, ...lechDb];
inLech(tatCa);
const thieuLoi = LOI.filter((id) => !ids.includes(id)).length;
console.log(tongKet(tatCa.length, thieuLoi ? ` · thiếu ${thieuLoi} thực thể lõi` : ''));
process.exit(tatCa.length ? 1 : 0);
