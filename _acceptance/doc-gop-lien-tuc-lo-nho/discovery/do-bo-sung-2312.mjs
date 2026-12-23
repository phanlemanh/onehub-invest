// TT2 — đo bổ sung sau phản biện, chỉ đọc tệp trên máy thu, không chạm DB. In số đếm, không in mã tin hay chữ bài.
//   node do-bo-sung-2312.mjs <thư mục snapshots của bộ thu> <nhật ký lượt nạp 15 phút>
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
const [SNAP, LOG] = process.argv.slice(2);
const pt = (a, q) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.ceil(q * s.length) - 1)] : null; };

console.log("# 1. Ảnh có mặt lúc bộ thu đóng gói bài? (bài vào máy 16–22/12, giờ UTC của tên gói)");
const ngay = {};
for (const vung of readdirSync(SNAP)) {
  const goc = path.join(SNAP, vung); if (!statSync(goc).isDirectory()) continue;
  for (const g of readdirSync(goc)) {
    const m = g.match(/agent__(2026-12-(\d\d))T/); if (!m || +m[2] < 16 || +m[2] > 22) continue;
    const dir = path.join(goc, g), o = (ngay[m[1]] ??= { goi: 0, bai: 0, coAnh: 0, anh: 0, loi: 0, vang: 0, muon: 0, baiLoi: 0 });
    const tep = readdirSync(dir).filter((f) => /^items.*\.json\.gz$/.test(f)); if (!tep.length) continue;
    o.goi++;
    for (const f of tep) {
      const dongGoi = statSync(path.join(dir, f)).mtimeMs, raw = JSON.parse(gunzipSync(readFileSync(path.join(dir, f))).toString());
      for (const it of Array.isArray(raw) ? raw : raw.items ?? []) {
        o.bai++; const mf = it.meta?.mediaFiles; if (!mf?.length) continue; o.coAnh++; let hong = false;
        for (const a of mf) { o.anh++; const p = a.file ?? a.path ?? a.localPath;
          if (a.error || !p) { o.loi++; hong = true; continue; }
          const d = path.join(dir, p); if (!existsSync(d)) { o.vang++; hong = true; } else if (statSync(d).mtimeMs > dongGoi + 1000) o.muon++; }
        if (hong) o.baiLoi++;
      }
    }
  }
}
for (const [d, o] of Object.entries(ngay).sort()) console.log(d, JSON.stringify(o));

console.log("# 2. Độ dài lượt nạp nhanh (cộng các bước có dòng thời gian)");
const luot = []; let c = null;
for (const l of readFileSync(LOG, "latin1").split("\n")) {
  const m = l.match(/^JOB STEP \[zalo-import-daily\] b.*?c (\S+) m.* gi.*?y (\d+) nhanh 1 luc (\S+)/); if (!m) continue;
  if (m[1] === "truoc-lan-claude") { c = { luc: m[3], s: 0, x: false }; luot.push(c); }
  if (c) { c.s += +m[2]; if (m[1] === "xep-hang-gia") c.x = true; }
}
const du = luot.filter((l) => l.x), s = du.map((l) => l.s);
console.log(`lượt đủ bước ${du.length} · từ ${du[0]?.luc} tới ${du.at(-1)?.luc}`);
console.log(`hiện nay: p50 ${pt(s, .5)} s · p90 ${pt(s, .9)} s · max ${Math.max(...s)} s · quá 900 s: ${s.filter((x) => x > 900).length}`);
for (const [ten, them] of [["+92 s (p50 mô phỏng)", 92], ["+192 s (p90 mô phỏng)", 192], ["+300 s (chốt cứng)", 300]]) { const t = s.map((x) => x + them); console.log(`${ten}: p50 ${pt(t, .5)} s · p90 ${pt(t, .9)} s · quá 900 s: ${t.filter((x) => x > 900).length}/${t.length}`); }
