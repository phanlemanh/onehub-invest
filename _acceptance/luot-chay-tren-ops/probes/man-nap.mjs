#!/usr/bin/env node
// man-nap.mjs — nạp sổ mẫu cho man.sh bằng bên ghi thật của pipeline (napJob). Chỉ nhận DB của cụm dùng một lần. Bảy ngày lượt của năm lịch;
// một lượt nạp S03 hôm qua hỏng ở bước 2, một lượt cùng lịch dừng giữa chừng hôm kia, lượt mới nhất của lịch đêm đang chạy,
// một lượt đồng bộ ngắn bốn bước.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

import { MUC_THAT } from "../../../pipeline/scripts/so-luot-chay-tep-boc.mjs";
import { napJob } from "../../../pipeline/so-luot-chay/nap.mjs";

const pg = createRequire(new URL("../../../app/package.json", import.meta.url))("pg");
const url = process.env.DATABASE_URL ?? "";
if (!/@127\.0\.0\.1:\d+\/oneinvest_suite_lco_man$/.test(url) || url.includes(":5433/")) { console.error("man-nap: chỉ chạy trên cụm dùng một lần"); process.exit(2); }
const GIO = 3_600_000, NGAY = 24 * GIO, NAY = Date.now();
const tam = mkdtempSync(path.join(tmpdir(), "lco-man-"));
const db = new pg.Client({ connectionString: url });
await db.connect();
try {
  const nap = async (ten, luot) => {
    const m = MUC_THAT.find((x) => x.ten === ten);
    const dong = luot.sort((a, b) => a.luc - b.luc).map(({ luc, buoc = m.steps, hong = -1, giay = 25 }) => buoc.map((b, i) =>
      `JOB STEP [${m.job}] bước ${b} mã ${i === hong ? 1 : 0} giây ${giay} nhanh 0 luc ${new Date(Math.floor(luc / 1000) * 1000 + (i + 1) * giay * 1000).toISOString().replace(/\.\d{3}Z$/, "Z")}\n`).join("")).join("");
    const log = path.join(tam, `${ten}.log`);
    writeFileSync(log, dong);
    const { them } = await napJob(db, m.khai, { log });
    console.log(`man-nap: ${m.source ?? "hệ thống"} ${luot.length} lượt, ${them} dòng`);
  };
  const deu = (n, cach, lui = 3 * GIO) => Array.from({ length: n }, (_, i) => ({ luc: NAY - lui - i * cach }));
  const steps = MUC_THAT.find((x) => x.ten === "s03-nap-15phut").steps;
  const nhanh = deu(39, 4 * GIO);
  nhanh[6] = { ...nhanh[6], hong: 1 };
  nhanh[12] = { ...nhanh[12], buoc: steps.slice(0, 1) };
  await nap("s03-nap-15phut", nhanh);
  const dem = MUC_THAT.find((x) => x.ten === "s03-nap-dem").steps;
  await nap("s03-nap-dem", [...deu(4, NGAY, NGAY), { luc: NAY - 60_000, buoc: dem.slice(0, 2) }]);
  await nap("s06-ngay", deu(7, NGAY));
  await nap("nap-s05", deu(7, NGAY, 5 * GIO));
  const dongBo = deu(40, 4 * GIO, 3 * GIO + 600_000);
  dongBo[2] = { ...dongBo[2], buoc: MUC_THAT.find((x) => x.ten === "cloud-sync").steps.slice(0, 4) };
  await nap("cloud-sync", dongBo);
} finally {
  await db.end();
  rmSync(tam, { recursive: true, force: true });
}
