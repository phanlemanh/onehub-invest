// man-them.mjs — ZC36-AC-6 (E7): nạp lượt mẫu của năm lịch mới bằng bộ nạp thật vào sổ của bản chạy. Gọi qua man-them.sh.
// S02 có một lượt hỏng ở bước thu; S08 có một lượt dừng giữa chừng; ba lịch kia chỉ có lượt xong.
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
const s02 = deu(6, NGAY, 4 * GIO);
s02[1] = { ...s02[1], buoc: ["chon-vung", "thu"], hong: "thu" };
const s08 = deu(1, NGAY, 3 * GIO);
s08[0] = { ...s08[0], buoc: ["thu"] };
const CANH = { "s02-ngay": s02, collector: deu(1, NGAY, 4 * NGAY), smoke: deu(6, NGAY, 3 * GIO), "s08-danh-muc": s08, "thu-duoi-s06": deu(60, 2 * GIO, 3 * GIO) };

const db = new pg.Client({ connectionString: url });
await db.connect();
const tam = mkdtempSync(path.join(os.tmpdir(), "zc36-man-"));
try {
  for (const [lich, luot] of Object.entries(CANH)) {
    const khai = MUC.find((m) => m.schedule === lich);
    const dong = [...luot].sort((a, b) => a.luc - b.luc).flatMap(({ luc, buoc = khai.steps, hong }) => buoc.map((b, i) =>
      `JOB STEP [${khai.job}] bước ${b} mã ${b === hong ? 1 : 0} giây 20 nhanh 0 luc ${new Date(Math.floor(luc / 1000) * 1000 + (i + 1) * 20_000).toISOString().replace(/\.\d{3}Z$/, "Z")}\n`));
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
