// doc-ban-chep.mjs — đọc ô đường của tin đang hiện từ BẢN CHÉP DB máy thu trên M5 (`oneinvest_may_thu`). Chỉ đọc.
// Từ chối chạy ở máy không khai vai máy phát triển: hồ sơ này không được chạm :5433 của máy thu.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const DB = "oneinvest_may_thu";
const vai = () => {
  try { return /^(?:export\s+)?VAI=["']?([a-z-]+)/m.exec(fs.readFileSync(process.env.HAI_MAY_ENV ?? path.join(os.homedir(), ".config/onehub/hai-may.env"), "utf8"))?.[1] ?? null; }
  catch { return null; }
};

export function hoi(sql) {
  if (vai() !== "may-phat-trien") { console.error("dừng: phép đo này chỉ chạy trên M5 (vai máy không phải may-phat-trien)"); process.exit(3); }
  const r = spawnSync("docker", ["exec", "-i", "-e", "PGPASSWORD=oneinvest", "-e", "PGOPTIONS=-c default_transaction_read_only=on -c statement_timeout=300000",
    "one-invest-db", "psql", "-U", "oneinvest", "-h", "localhost", "-q", "-At", "-v", "ON_ERROR_STOP=1", "-d", DB],
    { input: sql, encoding: "utf8", maxBuffer: 1 << 30 });
  if (r.status !== 0) { console.error("psql hỏng:", (r.stderr || String(r.error)).slice(0, 600)); process.exit(4); }
  return r.stdout.split("\n").filter(Boolean);
}

/** Mỗi tin bán, thuê dài hạn không thuộc nguồn ẩn. `moc` = lần thấy tin sau cùng của bản chép, thay cho now(). `hien` = VISIBLE của
 *  app/src/lib/offers-public.ts (ngưỡng ở offers-filters.ts); API trả mọi dòng của câu này. */
export const docTin = () => hoi(`
  WITH moc AS (SELECT max(last_seen) AS m FROM sale_offers)
  SELECT json_build_object('id', o.offer_id, 's', o.source, 'k', o.kind, 'loai', o.property_type, 'd', o.street_raw, 'm', o.last_seen,
    'hien', coalesce(o.property_type IS NOT NULL AND o.property_type <> 'unknown' AND o.price_vnd > 0
      AND (o.area_m2 > 0 OR EXISTS (SELECT 1 FROM offer_area_band b WHERE b.offer_id = o.offer_id)) AND o.area_id IS NOT NULL
      AND (o.kind <> 'sale' OR o.price_vnd >= 500000000)
      AND (o.kind <> 'rent_lt' OR (o.price_vnd >= 500000 AND o.price_vnd < 500000000))
      AND o.last_seen >= moc.m - interval '30 days', false))
  FROM sale_offers o, moc WHERE o.kind IN ('sale', 'rent_lt') AND o.source NOT IN ('S02', 'S08');`).map((l) => JSON.parse(l));

export const mocDb = () => hoi("SELECT max(last_seen)::text FROM sale_offers;")[0];
