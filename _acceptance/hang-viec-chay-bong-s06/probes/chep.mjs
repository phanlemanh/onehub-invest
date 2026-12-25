#!/usr/bin/env node
// chep.mjs — BT7 E4: chép dữ liệu thật cho phép phát lại lịch sử, chỉ phần bóng đọc: manifest.json của 746 snapshot đầu tiên theo giờ xong, và bốn loại dòng log
// (dòng liệt vùng, dòng thu xong, dòng nạp xong, dòng JOB STEP) của các lượt thu ra chúng. Bản chép là tầng A: chỉ ở máy này, thư mục 700, tệp 600.
//   node chep.mjs --snap <collector/snapshots> --log <log của lệnh hằng ngày> [--toi <thư mục>]     đích đã có thì dừng, không ghi đè
// Bản gốc chỉ được đọc. Đầu ra chỉ có số đếm.
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";

import { CHUOI } from "../../../pipeline/hang-viec/chuoi.mjs";
import { tachDoan } from "../../../pipeline/hang-viec/doi-chieu.mjs";
import { docSnap } from "../../../pipeline/hang-viec/dot.mjs";

const SO = 746;
const { values: v } = parseArgs({ options: { snap: { type: "string" }, log: { type: "string" }, toi: { type: "string", default: path.join(os.homedir(), ".local/share/onehub/log-bt7") } } });
const dung = (cau) => {
  console.error(`chép: ${cau}`);
  process.exit(1);
};
if (!v.snap || !v.log) dung("cần --snap và --log");
if (existsSync(v.toi)) dung("đích đã có, không ghi đè");

const snap = docSnap(v.snap, CHUOI).snap.sort((a, b) => a.finishedAt - b.finishedAt || (a.id < b.id ? -1 : 1)).slice(0, SO);
if (snap.length !== SO) dung(`chỉ có ${snap.length} snapshot`);
const giu = new Set(snap.map((s) => s.id));

// Cắt log trước lượt đầu tiên thu ra một snapshot ngoài phần giữ.
const buf = readFileSync(v.log);
const doan = tachDoan(buf, CHUOI);
const het = doan.findIndex((d) => d.snap.some((id) => !giu.has(id)));
const soLuot = het === -1 ? doan.length : het;
const LOAI_DONG = [/^regions \(source_groups\): /, /→ \S+$/, /^manifest ok: /, /JOB STEP \[/];
const dong = [];
let luot = 0;
for (const d of buf.toString("utf8").split("\n").slice(0, -1)) {
  if (LOAI_DONG[0].test(d)) luot += 1;
  if (luot > soLuot) break;
  if (luot > 0 && LOAI_DONG.some((r) => r.test(d))) dong.push(`${d}\n`);
}

const tam = `${v.toi}.dang-chep`;
rmSync(tam, { recursive: true, force: true });
process.umask(0o077);
for (const s of snap) {
  const d = path.join(tam, "snap", s.vung, s.id);
  mkdirSync(d, { recursive: true, mode: 0o700 });
  writeFileSync(path.join(d, "manifest.json"), readFileSync(path.join(v.snap, s.vung, s.id, "manifest.json")), { mode: 0o600 });
}
writeFileSync(path.join(tam, "lenh-cu.log"), dong.join(""), { mode: 0o600 });
chmodSync(tam, 0o700);
renameSync(tam, v.toi);
console.log(`chép xong: ${snap.length} manifest, ${soLuot} lượt, ${dong.length} dòng log`);
