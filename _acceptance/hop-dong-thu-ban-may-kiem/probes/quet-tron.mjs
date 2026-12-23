#!/usr/bin/env node
// quet-tron.mjs — kiểm TRỌN kho bản thu bằng bộ kiểm thật, chỉ đọc. kho.mjs gọi nhiều tiến trình: <phần i> <n> <tệp bảng tên> <tệp ra>.
// Thêm một phép so độc lập với bảng: trường payload có ở 100% bản ghi thật mà bảng không khai (giao của tập khoá, tính từ bản ghi).
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { gunzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
const HD = process.env.BT3_HOP_DONG ?? join(dirname(fileURLToPath(import.meta.url)), "../../../collector/contract");
const { HOP_DONG, khuonCua } = await import(join(HD, "hop-dong.mjs"));
const { kiemSnapshot } = await import(join(HD, "kiem.mjs"));
const [i, n, tepBang, tepRa] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4], process.argv[5]];
const { kho, bang } = JSON.parse(readFileSync(tepBang, "utf8")); const bangTen = new Map(bang);
const nhom = {}; const giao = {}; const yen = {}; const hong = []; let stt = 0;
for (const c of readdirSync(kho).sort()) {
  let ds = []; try { ds = readdirSync(join(kho, c)).sort(); } catch { continue; }
  for (const t of ds) {
    const p = t.split("__");
    if (p.length < 3 || p[0] !== c || t.includes(".partial") || stt++ % n !== i) continue;
    const d = join(kho, c, t); if (!existsSync(join(d, "manifest.json"))) continue;
    const r = kiemSnapshot(d, bangTen);
    const m = JSON.parse(readFileSync(join(d, "manifest.json"), "utf8"));
    const khoa = p[1] in HOP_DONG.nguon ? p[1] : bangTen.get(p[1]);
    const coBang = khoa in HOP_DONG.nguon; const ma = coBang ? HOP_DONG.nguon[khoa].ma : null;
    const k = coBang ? `${ma} v${m.schemaVersion}${m.coverage?.loai === "tai-bu-anh-2511" ? " tải bù ảnh" : ""}` : "ngoài bảng";
    const g = (nhom[k] ??= { ban: 0, item: 0, dat: 0, "bo-qua": 0, hong: 0 });
    g.ban++; g.item += m.counts?.items ?? 0; g[r.trangThai]++;
    if (r.trangThai === "hong" && hong.length < 20) hong.push({ k, ngay: p[2].slice(0, 13), lech: r.stdout.split("\n").filter((x) => x.startsWith("LỆCH")).slice(0, 3) });
    if (r.trangThai !== "dat" || (yen[k] ?? 0) >= 5) continue;
    let doi = false; let coItem = false;
    for (const f of m.files) {
      if (!/^items-/.test(f.name)) continue;
      const a = JSON.parse(gunzipSync(readFileSync(join(d, f.name))).toString("utf8"));
      for (const it of Array.isArray(a) ? a : a.items) {
        coItem = true;
        const kh = khuonCua(khoa, { kind: it.kind, version: m.schemaVersion, loai: m.coverage?.loai, meta: it.meta });
        const nhanh = kh.payload.includes("project_info") ? "/chi tiết" : "";
        const gk = `${k}|${/v2-/.test(it.kind ?? "") ? "*" : it.kind ?? "không kind"}${nhanh}`;
        const e = giao[gk]; const co = Object.keys(it.payload);
        if (!e) { giao[gk] = { con: co.filter((x) => !kh.payload.includes(x)), n: 1 }; doi = true; continue; }
        e.n++; if (e.con.length) { const s = e.con.filter((x) => x in it.payload); if (s.length !== e.con.length) { e.con = s; doi = true; } }
      }
    }
    if (coItem) yen[k] = !doi && Object.entries(giao).filter(([g2]) => g2.startsWith(`${k}|`)).every(([, e]) => e.con.length === 0) ? (yen[k] ?? 0) + 1 : 0;
  }
}
writeFileSync(tepRa, JSON.stringify({ nhom, giao, hong }));
