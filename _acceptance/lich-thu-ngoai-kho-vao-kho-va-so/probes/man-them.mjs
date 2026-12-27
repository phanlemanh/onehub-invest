// man-them.mjs — ZC37-AC-4 (E9): nạp lượt mẫu của ba lịch mới bằng bộ nạp thật vào sổ của bản chạy. Gọi qua man-them.sh.
// S06 thu số có một lượt bị chặn (mã 2); S09 có một lượt thu xong mà không nạp; S10 có một lượt xong.
import { createRequire } from "node:module";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { MUC } from "../../../pipeline/so-luot-chay/job-theo-lich.mjs";
import { napJob } from "../../../pipeline/so-luot-chay/nap.mjs";

const pg = createRequire(new URL("../../../app/package.json", import.meta.url))("pg");
const url = process.env.DATABASE_URL ?? "";
if (!/@127\.0\.0\.1:\d+\/oneinvest_suite_lco_man$/.test(url) || url.includes(":5433/")) { console.error("man-them: chỉ chạy trên cụm dùng một lần"); process.exit(2); }
const GIO = 3_600_000, NGAY = 24 * GIO, NAY = Date.now();
const deu = (n, cach, lui) => Array.from({ length: n }, (_, i) => ({ luc: NAY - lui - i * cach }));
const thuSo = deu(12, 8 * GIO, 2 * GIO);
thuSo[1] = { ...thuSo[1], hong: "thu", ma: 2 };
const CANH = { "thu-so-s06": thuSo, "s09-danh-ba": deu(1, NGAY, 3 * NGAY).map((l) => ({ ...l, buoc: ["thu"] })), "s10-bang-hang": deu(1, NGAY, 5 * NGAY) };

const db = new pg.Client({ connectionString: url });
await db.connect();
const tam = mkdtempSync(path.join(os.tmpdir(), "zc37-man-"));
try {
  for (const [lich, luot] of Object.entries(CANH)) {
    const khai = MUC.find((m) => m.schedule === lich);
    const dong = [...luot].sort((a, b) => a.luc - b.luc).flatMap(({ luc, buoc = khai.steps, hong, ma = 1 }) => buoc.map((b, i) =>
      `JOB STEP [${khai.job}] bước ${b} mã ${b === hong ? ma : 0} giây 20 nhanh 0 luc ${new Date(Math.floor(luc / 1000) * 1000 + (i + 1) * 20_000).toISOString().replace(/\.\d{3}Z$/, "Z")}\n`));
    const log = path.join(tam, `${lich}.log`);
    writeFileSync(log, dong.join(""));
    const { them } = await napJob(db, khai, { log });
    if (them !== dong.length) throw new Error(`man-them: ${lich} nạp ${them}, đợi ${dong.length} dòng`);
    console.log(`man-them: ${lich} ${luot.length} lượt, ${them} dòng`);
  }
} finally {
  await db.end();
  rmSync(tam, { recursive: true, force: true });
}
