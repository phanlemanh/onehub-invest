#!/usr/bin/env node
// ap-danh-ba-cloud-db.mjs — DN4 danh bạ lên cloud: bước đầu của lệnh eval chạy trên DB của riêng lượt (db/db-thu.sh --chay): áp 172 nếu
// cần rồi các migration view chiếu của hàng (lib/ap-danh-ba-cloud.mjs). In một dòng; DB không phải oneinvest_suite_* thì thoát 2.
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { apDanhBaCloud, MIG_DANH_BA_CLOUD } from "../lib/ap-danh-ba-cloud.mjs";

async function main() {
  const url = process.env.DATABASE_URL ?? "";
  if (!url) {
    console.error("ap-danh-ba-cloud-db: thiếu DATABASE_URL (chạy qua db/db-thu.sh oneinvest_suite_* --chay)");
    process.exit(2);
  }
  try {
    const db = await apDanhBaCloud(url);
    console.log(`ap-danh-ba-cloud-db: ${db} — 172 (nếu cần) + ${MIG_DANH_BA_CLOUD.join(", ")}`);
  } catch (e) {
    console.error(`ap-danh-ba-cloud-db: ${e?.message ?? e}`);
    process.exit(/oneinvest_suite_/.test(String(e?.message)) ? 2 : 1);
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
