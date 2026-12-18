// ap-danh-ba-cloud.mjs — DN4 danh bạ lên cloud: đưa một DB của riêng lượt (bản chép DB máy thu hay DB dựng từ migration) lên đúng
// lược đồ của hàng trước khi đo: 172 nếu còn khuôn UPI cũ (ap172NeuCu, bốn rào của nó), rồi các migration view chiếu của DN4 theo thứ
// tự. Kết quả đo không phụ thuộc bản chép cũ hay mới (giám sát phán S4 vòng 1: dn4a, dn4p đỏ vì bản chép M5 chưa áp 172, 173).
// Migration DN4 chỉ gồm CREATE OR REPLACE VIEW nên áp lại được; chỉ nhận DB tên oneinvest_suite_* (đọc current_database()).
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { ap172NeuCu } from "./ap-172-neu-cu.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const pg = createRequire(join(ROOT, "app/package.json"))("pg");

/** Migration của hàng DN4, theo thứ tự áp. */
export const MIG_DANH_BA_CLOUD = ["173_danh_ba_len_cloud.sql", "174_ma_du_an_truc_len_cloud.sql"];
export const sqlMig = (ten) => readFileSync(join(ROOT, "db/migrations", ten), "utf8");

/** Áp 172 (nếu cần) rồi các migration DN4 lên DB `url`. Trả tên DB. */
export async function apDanhBaCloud(url) {
  await ap172NeuCu(url);
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    const { rows: [{ db }] } = await c.query("SELECT current_database() AS db");
    if (!/^oneinvest_suite_[a-z0-9_]+$/.test(db)) throw new Error(`apDanhBaCloud: chỉ áp lên DB của riêng lượt oneinvest_suite_*, nhận ${db}`);
    for (const ten of MIG_DANH_BA_CLOUD) await c.query(sqlMig(ten));
    return db;
  } finally {
    await c.end();
  }
}
