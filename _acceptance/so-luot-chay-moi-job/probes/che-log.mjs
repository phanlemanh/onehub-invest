#!/usr/bin/env node
// che-log.mjs — BT6 E6: dựng bản chép log của sáu lịch để đem sang máy chấm. Chỉ đọc log gốc; chạy trên máy thu.
//   node che-log.mjs [<thư mục đích>]    mặc định ~/.local/share/onehub/log-bt6, phải chưa có
// Dòng ghim đúng khuôn giữ nguyên từng byte. Mọi dòng khác thành chữ «x» cùng độ dài: log gốc có số điện thoại và số định danh, phép đo không cần
// chúng, còn cỡ tệp và số dòng giữ nguyên nên hai trần thời gian vẫn đo trên khối lượng thật. Tệp lịch dựng mới, chỉ có nhãn và đường log.
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { MUC } from "../../../pipeline/so-luot-chay/job-theo-lich.mjs";
import { docLich, khopTen } from "../../../pipeline/so-luot-chay/lich.mjs";

const KHUON = /^JOB STEP \[[A-Za-z0-9_-]+\] bước [A-Za-z0-9_-]+ mã \d{1,9} giây \d{1,9} nhanh [01](?: luc \d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z)?$/;
const X = 0x78;

/** Che trọn một log; dòng có chữ `JOB STEP [` mà lệch khuôn thì dừng, vì che nó là đổi kết quả đo. */
export function che(goc) {
  const ra = Buffer.alloc(goc.length, X);
  let giu = 0;
  let dau = 0;
  for (let cuoi = goc.indexOf(0x0a); dau < goc.length; cuoi = goc.indexOf(0x0a, dau)) {
    const het = cuoi === -1 ? goc.length : cuoi;
    const dong = goc.subarray(dau, het);
    if (dong.includes("JOB STEP [")) {
      if (!KHUON.test(dong.toString("utf8"))) throw new Error("log có dòng JOB STEP lệch khuôn: không che được");
      dong.copy(ra, dau);
      giu += 1;
    }
    if (cuoi !== -1) ra[cuoi] = 0x0a;
    dau = het + 1;
  }
  return { ra, giu };
}

const dich = path.resolve(process.argv[2] ?? path.join(os.homedir(), ".local/share/onehub/log-bt6"));
if (existsSync(dich)) throw new Error("thư mục đích đã có: dùng thư mục mới, không ghi đè");
const lich = docLich(path.join(os.homedir(), "Library/LaunchAgents"));
const ban = [...new Map(MUC.map((m) => [m.label, m])).values()].map((m) => {
  const l = lich.find((x) => x.label && khopTen(x.label, m.label));
  if (!l?.log) throw new Error(`không thấy lịch ${m.schedule}`);
  return { m, l, ...che(readFileSync(l.log)) };
});
mkdirSync(dich, { recursive: true, mode: 0o700 });
chmodSync(dich, 0o700);
for (const { m, l, ra, giu } of ban) {
  const ten = `${m.schedule}.log`;
  writeFileSync(path.join(dich, ten), ra, { mode: 0o600 });
  writeFileSync(path.join(dich, `${m.schedule}.plist`), `<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0"><dict>\n  <key>Label</key>\n  <string>${l.label}</string>\n  <key>StandardOutPath</key>\n  <string>/ban-chep/${ten}</string>\n</dict></plist>\n`, { mode: 0o600 });
  console.log(`${ten}: ${ra.length} byte · giữ ${giu} dòng JOB STEP · sha256 ${createHash("sha256").update(ra).digest("hex")}`);
}
