#!/usr/bin/env node
// kiem-ap.mjs — BT33: soát sổ lượt chạy trước và sau khi áp. Chỉ đọc. Chỉ in tên lịch, trạng thái và số đếm, không in tên tác vụ hay tên bước.
//   chup <tệp>  ghi trạng thái từng lượt đang có vào tệp (ngoài kho)
//   so <tệp>    mọi lượt trong ảnh chụp phải còn và giữ trạng thái; lượt đang «open» lúc chụp được đổi, và «open» → «ok» được đếm riêng.
//               Lượt mới nhất của Đồng bộ máy chủ có đúng bốn bước mà mang dấu kết thì nhật ký phải có dòng tệp bọc in lúc bỏ bước đo.
// Thoát 0 đạt, 1 lệch.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

import { docLog } from "../../../pipeline/so-luot-chay/doc.mjs";
import { coDauKet } from "../../../pipeline/so-luot-chay/gom.mjs";
import { MUC } from "../../../pipeline/so-luot-chay/job-theo-lich.mjs";
import { docLich, logCua } from "../../../pipeline/so-luot-chay/lich.mjs";

const { Client } = createRequire(new URL("../../../pipeline/package.json", import.meta.url))("pg");
const [lenh, tep] = process.argv.slice(2);
if (!["chup", "so"].includes(lenh) || !tep) {
  console.error("dùng: kiem-ap.mjs chup|so <tệp>");
  process.exit(2);
}
const KHO = path.resolve(import.meta.dirname, "../../..");
const db = new Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
try {
  await db.query("BEGIN READ ONLY");
  const { rows } = await db.query("SELECT schedule, md5(job || '|' || run_key) AS khoa, status, steps_seen FROM job_runs ORDER BY 1, 2");
  const dem = {};
  for (const r of rows) (dem[r.schedule] ??= {})[r.status] = (dem[r.schedule][r.status] ?? 0) + 1;
  const in1 = (d) => ["ok", "failed", "incomplete", "open"].map((k) => `${k} ${d[k] ?? 0}`).join(" · ");
  for (const [l, d] of Object.entries(dem)) console.log(`${l}: ${in1(d)}`);
  if (lenh === "chup") {
    writeFileSync(tep, JSON.stringify(rows), { mode: 0o600 });
    console.log(`đã chụp ${rows.length} lượt`);
  } else {
    const nay = new Map(rows.map((r) => [`${r.schedule}|${r.khoa}`, r]));
    const lech = [];
    let xongNgay = 0;
    const truoc = JSON.parse(readFileSync(tep, "utf8"));
    for (const t of truoc) {
      const s = nay.get(`${t.schedule}|${t.khoa}`)?.status ?? "mất";
      if (s === t.status) continue;
      if (t.status === "open" && s !== "mất") xongNgay += s === "ok";
      else lech.push(`${t.schedule}: ${t.status} → ${s}`);
    }
    const khai = MUC.find((m) => m.schedule === "cloud-sync");
    const { rows: [c] } = await db.query(`SELECT ends_run, step_no, line_hash, repeat_no FROM job_step_runs WHERE schedule = 'cloud-sync' ORDER BY id DESC LIMIT 1`);
    let thieuDau = 0;
    if (c?.ends_run && c.step_no === khai.shortForms[1].length) {
      const log = logCua(khai, docLich(path.join(os.homedir(), "Library/LaunchAgents")), KHO);
      const d = docLog(readFileSync(log), khai.job).rows.find((r) => r.lineHash === c.line_hash && r.repeatNo === c.repeat_no);
      thieuDau = Number(Boolean(d) && !coDauKet(d, khai.dauKet));
    }
    console.log(`so ${truoc.length} lượt: lệch ${lech.length} · đang chạy thành xong ${xongNgay} · dấu kết không có căn cứ ${thieuDau}`);
    for (const l of lech.slice(0, 20)) console.error(`BT33 lệch trạng thái: ${l}`);
    if (lech.length || thieuDau) process.exitCode = 1;
  }
} finally {
  await db.end();
}
