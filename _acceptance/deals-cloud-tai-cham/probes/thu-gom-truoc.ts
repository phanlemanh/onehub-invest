/**
 * CG19 S1 — thử MỘT lần cách viết lại khoá căn trên cloud (chỉ đọc): thay câu con tương quan theo từng tin bằng một lượt gom
 * property_offers theo offer_id rồi nối. Mỗi tab một EXPLAIN ANALYZE; ghi thời gian và số dòng để đối chiếu với do-cloud.ts.
 * Chạy: app/node_modules/.bin/tsx --tsconfig app/tsconfig.json _acceptance/deals-cloud-tai-cham/probes/thu-gom-truoc.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { dealsNheSql } from "../../../app/src/lib/deals";
import { NGUONG_VAO_PCT } from "../../../app/src/lib/deals-chi-tiet";
import { KIND } from "../../../app/src/lib/vocab.generated";

const goc = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");
const CU = "coalesce((SELECT min(po.property_id)::text FROM property_offers po WHERE po.offer_id = o.offer_id), o.offer_id) AS can_key";
const MOI = "coalesce(pk.pid, o.offer_id) AS can_key";
const NOI = "JOIN sale_offers o ON o.offer_id = h.offer_id";
const NOI_MOI = `${NOI}\n       LEFT JOIN (SELECT offer_id, min(property_id)::text AS pid FROM property_offers GROUP BY offer_id) pk ON pk.offer_id = o.offer_id`;
const lit = (v: unknown) => (v === null ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);

async function main() {
const { mgmtExec } = await import(path.join(goc, "pipeline/sync-cloud.mjs"));
const token = readFileSync(path.join(homedir(), ".oneinvest/cloud.env"), "utf8").match(/^SUPABASE_MGMT_TOKEN=(.*)$/m)![1].trim().replace(/^["']|["']$/g, "");
const exec = mgmtExec(token, { retries: 1 });
const ra: Record<string, unknown>[] = [];
for (const kind of [KIND.sale, KIND.rent_lt]) {
  const goc1 = dealsNheSql({ cloud: true });
  if (!goc1.includes(CU) || !goc1.includes(NOI)) throw new Error("câu gốc đã đổi — cập nhật chuỗi thay");
  const sql = goc1.replace(CU, MOI).replace(NOI, NOI_MOI).replace(/\$(\d+)/g, (_, n) => lit([kind, NGUONG_VAO_PCT, null, null, null][Number(n) - 1]));
  const t0 = performance.now();
  const r = await exec(`SET LOCAL statement_timeout = '120s'; SET TRANSACTION READ ONLY; EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${sql}`);
  const ke = (r[0]["QUERY PLAN"] as Record<string, unknown>[])[0];
  ra.push({ kind, wall_ms: Math.round(performance.now() - t0), exec_ms: Math.round(Number(ke["Execution Time"])), dong: (ke.Plan as Record<string, unknown>)["Actual Rows"] });
  console.log(JSON.stringify(ra.at(-1)));
}
writeFileSync(path.join(goc, "_acceptance/deals-cloud-tai-cham/evidence/thu-gom-truoc-cloud.json"), JSON.stringify({ luc: new Date().toISOString(), ra }, null, 1));
}
main().then(() => process.exit(0), (e) => { console.error(String(e?.message ?? e).slice(0, 400)); process.exit(1); });
