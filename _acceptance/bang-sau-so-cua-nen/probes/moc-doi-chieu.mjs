#!/usr/bin/env node
// moc-doi-chieu.mjs [--moc <tệp>] — AC-2: đối chiếu mốc nền (scripts/ranh-gioi/moc-nen.json) với dự kiến viết ở S1 trước khi có mã
// (probes/moc-du-kien.json). Mỗi mục lệch (giá trị khác, mục thêm, mục bớt) phải có một dòng sổ decisions.jsonl mà decision chứa
// «moc-lech:<số>» và nhắc mục ấy; thiếu thì in «LỆCH không lý do: số N · <mục>», thoát 1.
// Cùng lượt chạy đối chứng đỏ: bản sao mốc thêm một mục bịa ở số 4 → phải ra «LỆCH không lý do: số 4 · …».
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DAY = path.dirname(fileURLToPath(import.meta.url));
const GOC = path.resolve(DAY, "../../..");
const SO = path.join(DAY, "../decisions.jsonl");
const docJ = (p) => JSON.parse(readFileSync(p, "utf8"));

function doiChieu(moc, duKien, so) {
  const lyDo = so.filter((d) => /moc-lech:(\d|sha)/.test(d.decision ?? ""));
  const coLyDo = (n, muc) => lyDo.some((d) => d.decision.includes(`moc-lech:${n}`) && d.decision.includes(muc));
  const lech = [];
  const ds = { 2: moc.chi_tiet.so_2, 3: moc.chi_tiet.so_3, 4: moc.chi_tiet.so_4.map((x) => `${x.tep} → ${x.dich}`), 6: moc.chi_tiet.so_6 };
  for (const [n, thuc] of Object.entries(ds)) {
    const du = duKien[`so_${n}`];
    for (const m of thuc.filter((x) => !du.includes(x))) if (!coLyDo(n, m)) lech.push(`số ${n} · thêm ${m}`);
    for (const m of du.filter((x) => !thuc.includes(x))) if (!coLyDo(n, m)) lech.push(`số ${n} · bớt ${m}`);
  }
  const gt = { 1: duKien.so_1, 5: duKien.so_5 };
  for (const [n, v] of Object.entries(gt)) {
    const thuc = moc.so[n - 1].gia_tri;
    if (thuc !== v && !coLyDo(n, String(thuc))) lech.push(`số ${n} · ${thuc} ≠ dự kiến ${v}`);
  }
  if (moc.sha !== duKien.sha_do && !lyDo.some((d) => d.decision.includes("moc-lech:sha"))) lech.push(`sha · ${moc.sha} ≠ dự kiến ${duKien.sha_do}`);
  return lech;
}

const i = process.argv.indexOf("--moc");
const tepMoc = i > 0 ? process.argv[i + 1] : path.join(GOC, "scripts/ranh-gioi/moc-nen.json");
const moc = docJ(tepMoc);
const duKien = docJ(path.join(DAY, "moc-du-kien.json"));
const so = readFileSync(SO, "utf8").split("\n").filter(Boolean).flatMap((d) => { try { return [JSON.parse(d)]; } catch { return []; } });

const lech = doiChieu(moc, duKien, so);
for (const l of lech) console.log(`LỆCH không lý do: ${l}`);
if (lech.length) process.exit(1);
const soLyDo = so.filter((d) => /moc-lech:/.test(d.decision ?? "")).length;
console.log(`ĐẠT đối chiếu dự kiến: mốc ${moc.sha.slice(0, 9)} khớp moc-du-kien.json (viết ở S1)${soLyDo ? `, ${soLyDo} chỗ lệch có dòng sổ moc-lech` : ""}`);

if (i < 0) {
  // đối chứng đỏ trong cùng lượt
  const d = mkdtempSync(path.join(tmpdir(), "bt1-doi-chieu-"));
  try {
    const ban = structuredClone(moc);
    ban.chi_tiet.so_4.push({ tep: "pipeline/khong-co.mjs", dong: 1, dich: "app/khong-co.ts", canh: "pipeline→app" });
    const lechBan = doiChieu(ban, duKien, so);
    if (lechBan.some((l) => l === "số 4 · thêm pipeline/khong-co.mjs → app/khong-co.ts")) {
      console.log("ĐẠT đối chứng: mục thêm không có dòng sổ thì in «LỆCH không lý do: số 4 · thêm pipeline/khong-co.mjs → app/khong-co.ts»");
    } else {
      console.log(`LỆCH đối chứng: bộ đối chiếu không bắt mục bịa (${JSON.stringify(lechBan)})`);
      process.exit(1);
    }
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
}
