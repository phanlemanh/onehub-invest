#!/usr/bin/env node
// do-ma-moi.mjs — BT35: đo lại bằng CHÍNH gom.mjs của cây, trên nhật ký thật ở máy thu, mọi mục có dòng. Chỉ đọc tệp, không DB, không ghi gì.
// Hai việc: (1) khai báo hôm nay, mã cũ và mã mới ra cùng mã lượt và cùng ô đã kết; (2) khai giả thêm một bước cuối, lượt xong thôi xong đúng bằng
// tập mà bộ đếm riêng (rang/dem-rieng.py) cho phép. Chạy từ gốc kho: node <tệp này>. Thoát 1 khi lệch.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { docLog } from "../../../pipeline/so-luot-chay/doc.mjs";
import { ganLuot } from "../../../pipeline/so-luot-chay/gom.mjs";
import { MUC } from "../../../pipeline/so-luot-chay/job-theo-lich.mjs";
import { docLich, giaiTen, logCua, tenThat } from "../../../pipeline/so-luot-chay/lich.mjs";

const KHO = path.resolve(import.meta.dirname, "../../..");
const SHA_CU = "9ea91f1cde34ba672dd706a63118e06d6c8e33a9";
const N = "buoc-moi-gia";
const LUC = Date.now();
const tam = mkdtempSync(path.join(os.tmpdir(), "bt35-do-"));
try {
  const tepCu = path.join(tam, "gom.mjs");
  writeFileSync(tepCu, execFileSync("git", ["-C", KHO, "show", `${SHA_CU}:pipeline/so-luot-chay/gom.mjs`]));
  const { ganLuot: ganCu } = await import(pathToFileURL(tepCu));
  const cai = docLich(path.join(os.homedir(), "Library/LaunchAgents"));
  const cac = [];
  for (const m of MUC) {
    const ten = m.ten ?? m.schedule;
    let buf;
    try {
      buf = readFileSync(logCua(m, cai, KHO));
    } catch {
      console.log(`${ten}: nhật ký vắng`);
      continue;
    }
    const { rows } = docLog(buf, tenThat(buf, m.job) ?? m.job);
    if (rows.length === 0) {
      console.log(`${ten}: chưa có dòng nào`);
      continue;
    }
    // Chép ra tệp tạm: nhật ký còn đang được ghi, bộ đếm riêng phải đọc đúng bản này.
    const log = path.join(tam, `${cac.length}.log`);
    writeFileSync(log, buf);
    cac.push({ m: { ...m, ten, log, luc: LUC / 1000 }, rows });
  }
  const tep = path.join(tam, "muc.json");
  writeFileSync(tep, JSON.stringify(cac.map((c) => c.m)));
  const rieng = JSON.parse(execFileSync("python3", ["-I", path.join(import.meta.dirname, "../rang/dem-rieng.py"), tep], { encoding: "utf8" }));
  const trangThai = (dong, can) => new Map([...Map.groupBy(dong, (r) => r.runKey)].map(([k, ds]) => [k,
    ds.some((r) => r.exitCode !== 0) ? "hỏng" : new Set(ds.map((r) => r.stepNo).filter(Boolean)).size >= can || ds.at(-1).endsRun ? "xong" : "dở"]));
  const tong = { muc: 0, luot: 0, xong: 0, lechHomNay: 0, thoiXong: 0, duocPhep: 0, lechTap: 0, doHongDoi: 0 };
  for (const { m, rows } of cac) {
    const thay = [...new Set(rows.map((r) => r.step))];
    const giai = (ds) => ds && giaiTen(ds, thay);
    const nay = { cuoi: null, daCo: new Set(), steps: giai(m.steps), oldSteps: giai(m.oldSteps), shortForms: m.shortForms?.map(giai), dauKet: m.dauKet };
    const gia = { ...nay, steps: [...nay.steps, N], oldSteps: nay.steps, shortForms: nay.shortForms?.map((d) => (d.at(-1) === nay.steps.at(-1) ? [...d, N] : d)) };
    const luc = new Date(LUC);
    const [cu, moi] = [ganCu(rows, nay), ganLuot(rows, { ...nay, luc })];
    const lechHomNay = moi.filter((r, i) => r.runKey !== cu[i].runKey || r.endsRun !== cu[i].endsRun).length;
    const [a, b] = [trangThai(moi, m.steps.length), trangThai(ganLuot(rows, { ...gia, luc }), m.steps.length + 1)];
    const xong = [...a].filter(([, t]) => t === "xong");
    const thoi = xong.filter(([k]) => b.get(k) !== "xong").map(([k]) => k);
    const phep = new Set([...rieng[m.ten].moiNhat, ...rieng[m.ten].hon1Doi]);
    const lechTap = thoi.filter((k) => !phep.has(k)).length + [...phep].filter((k) => !thoi.includes(k)).length + Math.abs(rieng[m.ten].xong - xong.length);
    const doi = [...a].filter(([k, t]) => t !== "xong" && b.get(k) !== t).length;
    console.log(`${m.ten}: ${a.size} lượt, ${xong.length} xong · hôm nay lệch mã cũ ${lechHomNay} · khai giả: thôi xong ${thoi.length} (được trừ: mới nhất ${rieng[m.ten].moiNhat.length}, hơn một đời ${rieng[m.ten].hon1Doi.length}), lệch bộ đếm riêng ${lechTap} · lượt dở hay hỏng đổi ${doi}`);
    for (const [k, v] of Object.entries({ muc: 1, luot: a.size, xong: xong.length, lechHomNay, thoiXong: thoi.length, duocPhep: phep.size, lechTap, doHongDoi: doi })) tong[k] += v;
  }
  console.log(JSON.stringify(tong));
  if (tong.muc === 0 || tong.lechHomNay || tong.lechTap || tong.doHongDoi) process.exitCode = 1;
} finally {
  rmSync(tam, { recursive: true, force: true });
}
