#!/usr/bin/env node
// HT10 — đo khô trên DB máy thu: TRỌN một lượt (dựng sổ trong bộ nhớ), rồi TĂNG DẦN tới đủ ba lượt sạch. CHỈ chạy khi giữ khoá s4.
// Phiên DB chỉ đọc (Postgres từ chối ghi; không chứng được thì thoát 2). --kho: không gọi cloud, không ghi bảng sổ. In số đếm, giây.
// Trần: trọn 1.200 s, mỗi lượt tăng dần 300 s, cả lệnh 35′ (quá → thoát 3). cloud-sync thật chạy chồng thì lượt ghi «KHÔNG dùng làm số».
import { execFileSync } from "node:child_process";
import os from "node:os";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
process.env.DATABASE_URL = "postgres://oneinvest:oneinvest@localhost:5433/oneinvest?options=-c%20default_transaction_read_only%3Don";
const pg = createRequire(path.join(ROOT, "pipeline/package.json"))("pg");
const SC = await import(path.join(ROOT, "pipeline/sync-cloud.mjs"));

const ket = (ma, loi) => { console.log(`DUNG (${ma}): ${loi}`); process.exit(ma); };
const tranLenh = setTimeout(() => ket(3, "quá 35 phút cả lệnh"), 35 * 60_000);
const cloudSync = () => {
  try { return execFileSync("pgrep", ["-f", "^node [^ ]*/sync-cloud\\.mjs"], { encoding: "utf8" }).trim().split("\n").map(Number).filter((p) => p !== process.pid).length; }
  catch (e) { if (e.status === 1) return 0; ket(2, `không hỏi được tiến trình: ${e.message}`); }
};
const tai = () => os.loadavg().map((x) => x.toFixed(1)).join("/");

const c = new pg.Client({ connectionString: process.env.DATABASE_URL, types: SC.localTypes });
await c.connect();
if ((await c.query("SHOW default_transaction_read_only")).rows[0].default_transaction_read_only !== "on") ket(2, "phiên không chỉ đọc");
const { rows: thieu } = await c.query("SELECT t FROM unnest($1::text[]) t WHERE to_regclass('public.' || t) IS NULL", [SC.FILL]);
if (thieu.length) ket(2, `DB thiếu bảng FILL: ${thieu.map((r) => r.t).join(", ")}`);
console.log(`phiên chỉ đọc: on · sha ${execFileSync("git", ["-C", ROOT, "rev-parse", "HEAD"], { encoding: "utf8" }).trim()} · ${os.hostname().split(".")[0]} · ${new Date().toISOString()}`);

async function luot(ten, tranS, so, kieu) {
  let chong = cloudSync() > 0;
  const canh = setInterval(() => { if (cloudSync() > 0) chong = true; }, 3000);
  const gio = setTimeout(() => ket(3, `${ten} quá trần ${tranS} s`), tranS * 1000);
  const t0 = Date.now();
  const taiDau = tai();
  try {
    const r = await SC.syncOnce({ local: c, exec: SC.execKho, log: () => {}, kho: true, kieu, so, tranGiay: tranS });   // trần 100 s của lượt thật không cắt phép đo
    const s = (Date.now() - t0) / 1000;
    if (cloudSync() > 0) chong = true;
    const tm = Object.entries(r.timings).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(" · ");
    const cong = (o) => Object.values(o).reduce((x, y) => x + y, 0);
    console.log(`${ten} (${r.kieu}): ${s.toFixed(1)} s · ${tm} · gửi ${cong(r.soGui)} · xoá ${cong(r.soXoa)} · tải ${taiDau} → ${tai()} · ${chong ? "cloud-sync CHẠY CHỒNG — KHÔNG dùng làm số" : "không chồng cloud-sync"}`);
    return { r, s, chong };
  } finally { clearInterval(canh); clearTimeout(gio); }
}
try {
  const tron = await luot("trọn", 1200, { trangThai: "rong", bang: new Map() }, "tron");
  let moc = tron.r;
  const sach = [];
  for (let i = 1; sach.length < 3 && i <= 6; i++) {
    const x = await luot(`tăng dần ${i}`, 300, { trangThai: "tot", tuDien: moc.tuDien, tronNgay: null, bang: new Map([...moc.bangSo].map(([t, b]) => [t, b.moi])) }, "tang-dan");
    moc = x.r;
    if (!x.chong) sach.push(x.s);
  }
  sach.sort((a, b) => a - b);
  console.log(sach.length === 3 ? `tăng dần, ba lượt sạch: ${sach.map((x) => x.toFixed(1)).join(" · ")} s (trung vị ${sach[1].toFixed(1)})` : `CHƯA ĐỦ SỐ: ${sach.length}/3 lượt sạch`);
  process.exitCode = sach.length === 3 ? 0 : 1;
} catch (e) { ket(1, `${e.phase ?? "?"}: ${e.message}`); }
finally { clearTimeout(tranLenh); await c.end().catch(() => {}); }
