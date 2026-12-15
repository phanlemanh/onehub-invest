// xuat-moc.mjs [thư mục bản thu] — xuất giờ bản thu S03 của 30 ngày tới 04/12/2026 00:00 giờ VN thành fixtures/moc-30-ngay.json (hồ sơ
// nhip-song-tach-slo, AC-8). Chỉ đọc. Chỉ ghi số giây: mốc đầu và độ lệch giữa các mốc liền nhau; không tên thư mục, không nội dung.
// Giờ một bản thu = mtime (giây nguyên) của thư mục tên khớp *__zalo-agent__*, cùng cách đọc với scripts/lib/nhip-song.mjs. Không gộp, không lọc.
import { readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const THU_MUC = process.argv[2] || join(import.meta.dirname, "../../../collector/snapshots");
const CUOI = Date.parse("2026-12-04T00:00:00+07:00") / 1000;
const DAU = CUOI - 30 * 86_400;
const moc = [];
const ngan = [THU_MUC];
while (ngan.length > 0) {
  const dir = ngan.pop();
  let muc;
  try { muc = readdirSync(dir, { withFileTypes: true }); } catch { continue; }
  for (const d of muc) {
    if (!d.isDirectory()) continue;
    const p = join(dir, d.name);
    if (d.name.includes("__zalo-agent__")) {
      try { const s = Math.floor(statSync(p).mtimeMs / 1000); if (s >= DAU && s < CUOI) moc.push(s); } catch { /* bỏ */ }
    }
    ngan.push(p);
  }
}
moc.sort((a, b) => a - b);
if (moc.length < 2) { console.error("xuat-moc: không đủ mốc"); process.exit(1); }
const lech = moc.slice(1).map((s, i) => s - moc[i]);
const gioVn = (s) => new Date((s + 7 * 3600) * 1000).getUTCHours();
let ngay = 0;
for (let i = 1; i < moc.length; i++) { const g = gioVn(moc[i]); if (g >= 7 && g < 22) ngay++; }
const khoa = { cua_so: [DAU, CUOI], so_moc: moc.length, moc_dau: moc[0], moc_cuoi: moc.at(-1), so_khoang_ngay: ngay, so_khoang_dem: lech.length - ngay };
writeFileSync(join(import.meta.dirname, "../fixtures/moc-30-ngay.json"), JSON.stringify({ khoa, moc_dau: moc[0], lech }) + "\n");
console.log(JSON.stringify(khoa));
