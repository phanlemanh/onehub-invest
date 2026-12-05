#!/usr/bin/env node
// lam-tuoi-gan-tin.mjs — NG1 noi-gan-doc-theo-mot-tin: làm tươi bảng tính sẵn offer_registry_link từ v_offer_registry_link.
// Bước của scripts/cloud-sync.sh, đứng TRƯỚC sync-cloud để lượt đẩy lên cloud chở bản mới nhất (15′, máy thu). Chỉ ghi DB local.
//   (không cờ) → gọi lam_tuoi_offer_registry_link(), in `lam-tuoi-gan-tin: them N · sua N · xoa N · <giây> s`; DB chưa áp migration
//                (hàm vắng) → in một dòng «bỏ qua», thoát 0.
//   --tuoi     → in tuổi bảng (phút) đọc từ chú thích; thoát 1 khi quá TRAN_PHUT hay không đọc được.
// Lỗi kết nối hay SQL → thoát 1 (job_run ghi JOB FAIL, các bước sau vẫn chạy).
import { basename } from "node:path";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";

import { MIG_MOI, lamTuoiNeuCo, tuoiPhut } from "./lib/gan-tin-tinh-san.mjs";

const DB_URL = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
export const TRAN_PHUT = 30;
const SO_MIG = basename(MIG_MOI).split("_")[0];

async function main(argv) {
  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  try {
    if (argv.includes("--tuoi")) {
      const p = await tuoiPhut(c);
      if (p === null) { console.log("lam-tuoi-gan-tin: không đọc được tuổi bảng (chưa áp migration hay chưa làm tươi)"); return 1; }
      console.log(`lam-tuoi-gan-tin: tuổi ${p.toFixed(1)} phút (trần ${TRAN_PHUT})`);
      return p > TRAN_PHUT ? 1 : 0;
    }
    const t0 = performance.now();
    const kq = await lamTuoiNeuCo(c);
    if (kq === null) { console.log(`lam-tuoi-gan-tin: bỏ qua — chưa áp migration ${SO_MIG}`); return 0; }
    const giay = ((performance.now() - t0) / 1000).toFixed(1);
    console.log(`lam-tuoi-gan-tin: them ${kq.them} · sua ${kq.sua} · xoa ${kq.xoa} · ${giay} s`);
    return 0;
  } finally {
    await c.end();
  }
}

const isMain = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main(process.argv.slice(2)).then((rc) => process.exit(rc), (e) => { console.error(`lam-tuoi-gan-tin: ${e.message}`); process.exit(1); });
