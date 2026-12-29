// man-them.mjs — BT31 E9 (AC-4): nạp lượt mẫu của bốn lịch mới bằng bộ nạp thật vào sổ của bản chạy; man-chup.mjs gọi sau hai tệp nạp mẫu của
// BT6b, ZC36, ZC37. Lượt sao lưu mới nhất hỏng ở bản phụ. Mục nào của sổ còn trống thì thêm một lượt lành, để tab «Chưa đo» chỉ còn lịch chưa khai.
import { createRequire } from "node:module";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { MUC_THAT } from "../../../pipeline/scripts/so-luot-chay-tep-boc.mjs";
import { napJob } from "../../../pipeline/so-luot-chay/nap.mjs";

const pg = createRequire(new URL("../../../app/package.json", import.meta.url))("pg");
const url = process.env.DATABASE_URL ?? "";
if (!/@127\.0\.0\.1:\d+\/oneinvest_suite_lco_man$/.test(url) || url.includes(":5433/")) { console.error("man-them: chỉ chạy trên cụm dùng một lần"); process.exit(2); }
const GIO = 3_600_000, NGAY = 24 * GIO, NAY = Date.now();
const deu = (n, cach, lui) => Array.from({ length: n }, (_, i) => ({ luc: NAY - lui - i * cach }));
const saoLuu = deu(6, NGAY, 2 * GIO);
saoLuu[0] = { ...saoLuu[0], hong: "ban-phu" };
const CANH = { "do-chi-tieu-thu": deu(6, NGAY, 5 * GIO), "sao-luu-ssd": saoLuu, "sao-luu-ssd-kiem": deu(1, NGAY, 3 * NGAY), "sao-luu-ssd-kiem-db": deu(1, NGAY, 3 * NGAY - GIO) };

const db = new pg.Client({ connectionString: url });
await db.connect();
const tam = mkdtempSync(path.join(os.tmpdir(), "bt31-man-"));
try {
  let den = 0;
  for (const [i, m] of MUC_THAT.entries()) {
    const { rows: [{ n }] } = await db.query("SELECT count(*)::int AS n FROM job_step_runs WHERE schedule = $1 AND job = $2", [m.schedule, m.job]);
    if (!CANH[m.ten] && n) continue;
    if (CANH[m.ten] && n) throw new Error(`man-them: mục ${i} đã có dòng trước khi nạp`);
    const luot = CANH[m.ten] ?? deu(1, NGAY, 6 * GIO);
    const dong = [...luot].sort((a, b) => a.luc - b.luc).flatMap(({ luc, hong }) => m.steps.map((b, k) =>
      `JOB STEP [${m.job}] bước ${b} mã ${b === hong ? 1 : 0} giây 20 nhanh 0 luc ${new Date(Math.floor(luc / 1000) * 1000 + (k + 1) * 20_000).toISOString().replace(/\.\d{3}Z$/, "Z")}\n`));
    const log = path.join(tam, `${i}.log`);
    writeFileSync(log, dong.join(""));
    const { them } = await napJob(db, m.khai, { log });
    if (them !== dong.length) throw new Error(`man-them: mục ${i} nạp ${them}, đợi ${dong.length} dòng`);
    if (CANH[m.ten]) console.log(`man-them: ${m.ten} ${luot.length} lượt, ${them} dòng`); else den += 1;
  }
  console.log(`man-them: thêm một lượt lành cho ${den} mục còn trống`);
} finally {
  await db.end();
  rmSync(tam, { recursive: true, force: true });
}
