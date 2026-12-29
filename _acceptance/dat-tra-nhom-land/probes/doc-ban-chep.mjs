// doc-ban-chep.mjs — hỏi BẢN CHÉP DB máy thu trên M5 (`oneinvest_may_thu`). Chỉ đọc; từ chối chạy ở máy không khai vai máy phát triển.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const vai = () => {
  try { return /^(?:export\s+)?VAI=["']?([a-z-]+)/m.exec(fs.readFileSync(process.env.HAI_MAY_ENV ?? path.join(os.homedir(), ".config/onehub/hai-may.env"), "utf8"))?.[1] ?? null; }
  catch { return null; }
};

export function hoi(sql) {
  if (vai() !== "may-phat-trien") { console.error("dừng: phép đo này chỉ chạy trên M5 (vai máy không phải may-phat-trien)"); process.exit(3); }
  const r = spawnSync("docker", ["exec", "-i", "-e", "PGPASSWORD=oneinvest", "-e", "PGOPTIONS=-c default_transaction_read_only=on -c statement_timeout=300000",
    "one-invest-db", "psql", "-U", "oneinvest", "-h", "localhost", "-q", "-At", "-v", "ON_ERROR_STOP=1", "-d", "oneinvest_may_thu"],
    { input: sql, encoding: "utf8", maxBuffer: 1 << 30 });
  if (r.status !== 0) { console.error("psql hỏng:", (r.stderr || String(r.error)).slice(0, 600)); process.exit(4); }
  return r.stdout.split("\n").filter(Boolean);
}
