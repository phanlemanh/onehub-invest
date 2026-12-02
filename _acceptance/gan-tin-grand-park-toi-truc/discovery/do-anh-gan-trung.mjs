// do-anh-gan-trung.mjs — GCH1 S1: đo ảnh gần trùng (dHash 64 bit). CHỈ ĐỌC: danh sách từ stdin, đọc tệp ảnh, in số đếm.
// Không DB, không mạng, không model, không ghi tệp; không in mã tin hay đường ảnh. Một luồng; chạy dưới `nice -n 19`.
//   nice -n 19 node do-anh-gan-trung.mjs <gốc app có sharp> <gốc thư mục ảnh> [--toi-da-anh N] [--toi-da-phut 60] < danh-sach.json
// Vào: [{ o: số thứ tự tin, h: số thứ tự người đăng|null, bk: số thứ tự toà|null, sha, snap, tep }]; bk khác null = gắn toà bằng chữ bài.
// Dừng (mã 75) khi quá giờ, tải 1 phút > 8, hay có lượt thu chạy. Trước 06:30 giờ VN không chạy (mã 2).
import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { join, resolve, sep } from "node:path";
import os from "node:os";

const [appGoc, anhGoc, ...co] = process.argv.slice(2);
const lay = (k, md) => (co.includes(k) ? Number(co[co.indexOf(k) + 1]) : md);
const TOI_DA_ANH = lay("--toi-da-anh", Infinity), HAN = Date.now() + lay("--toi-da-phut", 60) * 60e3;
const gioVn = new Date(Date.now() + 7 * 3600e3);
const phutVn = gioVn.getUTCHours() * 60 + gioVn.getUTCMinutes();
if (!co.includes("--thu") && phutVn < 390) { console.error("chưa tới 06:30 giờ VN"); process.exit(2); }
const sharp = createRequire(join(appGoc, "package.json"))("sharp");
sharp.concurrency(1);
sharp.cache(false);
const goc = resolve(anhGoc) + sep;
const ds = JSON.parse(readFileSync(0, "utf8"));
const THU = process.env.LUOT_THU_RE; // mẫu pgrep -f của các lượt thu; thiếu thì không chạy ảnh thật
if (!co.includes("--thu") && !THU) { console.error("thiếu LUOT_THU_RE"); process.exit(2); }

let lanKiem = 0;
function ranh() {
  if (Date.now() > HAN) return "quá giờ";
  if (co.includes("--thu") || Date.now() - lanKiem < 5000) return null;
  lanKiem = Date.now();
  if (process.env.KHOA_CAM && existsSync(process.env.KHOA_CAM) && readFileSync(process.env.KHOA_CAM, "utf8").includes(process.env.SLUG_CAM ?? "\0")) return "khoá đang thuộc việc khác";
  if (os.loadavg()[0] > 8) return `tải ${os.loadavg()[0].toFixed(1)}`;
  return spawnSync("pgrep", ["-f", THU]).status === 0 ? "có lượt thu" : null;
}

// Cửa sổ 9×8 xám; hai nửa 32 bit để so nhanh. Ảnh gần như một màu không dùng.
async function dHash(tep) {
  const data = await sharp(tep).rotate().greyscale().resize(9, 8, { fit: "fill" }).raw().toBuffer();
  let cao = 0, thap = 0, sang = 0;
  for (let i = 0; i < 64; i++) {
    const y = i >> 3, x = i & 7, bit = data[y * 9 + x] > data[y * 9 + x + 1] ? 1 : 0;
    sang += bit;
    if (i < 32) cao = (cao << 1) | bit; else thap = (thap << 1) | bit;
  }
  return sang < 6 || sang > 58 ? null : [cao >>> 0, thap >>> 0];
}
const dem = (v) => { v -= (v >>> 1) & 0x55555555; v = (v & 0x33333333) + ((v >>> 2) & 0x33333333); return (((v + (v >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; };
const lech = (a, b) => dem(a[0] ^ b[0]) + dem(a[1] ^ b[1]);

const t0 = Date.now();
const anh = new Map();
const loi = { thieu_tep: 0, hong: 0, phang: 0 };
let dung = null;
for (const r of ds) {
  if (anh.has(r.sha)) continue;
  if (anh.size >= TOI_DA_ANH) { dung = "đủ số ảnh thử"; break; }
  if ((dung = ranh())) break;
  const tep = [resolve(goc, r.snap ?? "", r.tep), resolve(goc, r.tep), resolve(goc, r.tep.split("__")[0], r.tep)].find((x) => x.startsWith(goc) && existsSync(x));
  if (!tep) { loi.thieu_tep++; anh.set(r.sha, null); continue; }
  try { const h = await dHash(tep); if (!h) loi.phang++; anh.set(r.sha, h); } catch { loi.hong++; anh.set(r.sha, null); }
}
const giay = (Date.now() - t0) / 1e3;
console.log(JSON.stringify({ anh_da_xu: anh.size, giay: Number(giay.toFixed(1)), ms_moi_anh: Number((giay * 1e3 / Math.max(1, anh.size)).toFixed(1)), ...loi, dung }));
if (dung) process.exit(dung === "đủ số ảnh thử" ? 0 : 75);

const tin = new Map();
for (const r of ds) (tin.get(r.o) ?? tin.set(r.o, { h: r.h, bk: r.bk, sha: new Set() }).get(r.o)).sha.add(r.sha);
const coAnh = new Map([...tin].filter(([, t]) => [...t.sha].some((s) => anh.get(s))));
console.log(JSON.stringify({ tin: tin.size, tin_co_toa: [...tin.values()].filter((t) => t.bk != null).length, tin_co_anh_dung_duoc: coAnh.size }));

// Cặp ảnh gần nhau (≤ 8), tính một lần. Cùng sha là trùng hệt.
const khoa = [...anh].filter(([, h]) => h), gan = new Map();
const toaCuaSha = new Map();
for (const [o, t] of coAnh) if (t.bk != null) for (const s of t.sha) (toaCuaSha.get(s) ?? toaCuaSha.set(s, []).get(s)).push({ o, bk: t.bk, h: t.h });
const dich = khoa.filter(([s]) => toaCuaSha.has(s));
for (const [s, h] of khoa) gan.set(s, dich.flatMap(([s2, h2]) => { const d = s === s2 ? -1 : lech(h, h2); return d <= 8 ? [[s2, d]] : []; }));

function wilson(k, n) {
  if (!n) return null;
  const z = 1.96, p = k / n, m = 1 + z * z / n, g = (p + z * z / (2 * n)) / m, r = (z / m) * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
  return [Number((100 * (g - r)).toFixed(1)), Number((100 * (g + r)).toFixed(1))];
}
// Đo chặt: tin đã gắn có ảnh trỏ tới bất kỳ toà nào là một lần kiểm; đúng khi mọi toà trỏ tới chính là toà của nó.
for (const nguong of [-1, 0, 2, 4, 6, 8]) {
  const tro = (o, t, khacNguoi) => {
    const ra = new Set();
    for (const s of t.sha) for (const [s2, d] of gan.get(s) ?? []) if (d <= nguong) for (const x of toaCuaSha.get(s2)) if (x.o !== o && !(khacNguoi && x.h != null && x.h === t.h)) ra.add(x.bk);
    return ra;
  };
  const d = { nguong: nguong < 0 ? "trùng hệt" : nguong, them_dung_mot_toa: 0, bo_vi_nhieu_toa: 0, kiem_n: 0, kiem_dung: 0, khac_nguoi_n: 0, khac_nguoi_dung: 0 };
  for (const [o, t] of coAnh) {
    const ra = tro(o, t, false);
    if (t.bk == null) { if (ra.size === 1) d.them_dung_mot_toa++; else if (ra.size > 1) d.bo_vi_nhieu_toa++; continue; }
    if (ra.size) { d.kiem_n++; if (ra.size === 1 && ra.has(t.bk)) d.kiem_dung++; }
    const rk = tro(o, t, true);
    if (rk.size) { d.khac_nguoi_n++; if (rk.size === 1 && rk.has(t.bk)) d.khac_nguoi_dung++; }
  }
  d.dung_pt = d.kiem_n ? Number((100 * d.kiem_dung / d.kiem_n).toFixed(1)) : null;
  d.dung_ktc95 = wilson(d.kiem_dung, d.kiem_n);
  d.khac_nguoi_pt = d.khac_nguoi_n ? Number((100 * d.khac_nguoi_dung / d.khac_nguoi_n).toFixed(1)) : null;
  d.khac_nguoi_ktc95 = wilson(d.khac_nguoi_dung, d.khac_nguoi_n);
  console.log(JSON.stringify(d));
}
