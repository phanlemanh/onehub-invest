/**
 * CG19 S1 — so khoá căn của câu cũ (câu con tương quan theo từng tin) với cách viết lại (gom property_offers theo offer_id rồi
 * nối) trên cùng một DB, cùng một giao dịch chỉ đọc. In số dòng, băm danh sách (offer_id, can_key) theo thứ tự và thời gian.
 * Máy thu có chỉ mục 027 nên câu cũ chạy nhanh ở đây — chỗ duy nhất so trọn được hai câu mà không chạy câu cũ nặng trên cloud.
 * Chạy (gốc worktree): app/node_modules/.bin/tsx --tsconfig app/tsconfig.json _acceptance/deals-cloud-tai-cham/probes/khop-khoa-can.ts
 */
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { dealsNheSql, dealsCaySql } from "../../../app/src/lib/deals";
import { NGUONG_VAO_PCT } from "../../../app/src/lib/deals-chi-tiet";
import { KIND } from "../../../app/src/lib/vocab.generated";

const goc = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");
const CU = /coalesce\(\(SELECT min\(po\.property_id\)::text FROM property_offers po WHERE po\.offer_id = o\.offer_id\), o\.offer_id\) AS can_key/g;
const MOI = "coalesce(pk.pid, o.offer_id) AS can_key";
const NOI = /JOIN sale_offers o ON o\.offer_id = h\.offer_id/g;
const NOI_MOI = "JOIN sale_offers o ON o.offer_id = h.offer_id\n       LEFT JOIN (SELECT offer_id, min(property_id)::text AS pid FROM property_offers GROUP BY offer_id) pk ON pk.offer_id = o.offer_id";

async function main() {
  const { default: pg } = await import(path.join(goc, "app/node_modules/pg/lib/index.js"));
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  await c.connect();
  const ra: Record<string, unknown>[] = [];
  try {
    await c.query("BEGIN READ ONLY");
    await c.query("SET LOCAL statement_timeout = '120s'");
    for (const kind of [KIND.sale, KIND.rent_lt]) {
      for (const [ten, f] of [["nhe", dealsNheSql], ["cay", dealsCaySql]] as const) {
        const cu = f({ cloud: true });
        if (!CU.test(cu)) throw new Error(`câu ${ten} không còn câu con cũ — cập nhật mẫu`);
        CU.lastIndex = 0;
        const moi = cu.replace(CU, MOI).replace(NOI, NOI_MOI);
        const vals = ten === "nhe" ? [kind, NGUONG_VAO_PCT, null, null, null] : [kind, NGUONG_VAO_PCT, null];
        const do1 = async (sql: string) => {
          const t0 = performance.now();
          const { rows } = await c.query(sql, vals);
          const ms = Math.round(performance.now() - t0);
          const cap = rows.map((r) => `${r.offer_id ?? ""}|${r.can_key}|${r.area_id ?? ""}|${r.nut ?? ""}`).sort();
          return { ms, dong: rows.length, bam: createHash("sha256").update(cap.join("\n")).digest("hex").slice(0, 16), can: new Set(rows.map((r) => r.can_key)).size };
        };
        const a = await do1(cu);
        const b = await do1(moi);
        const dong = { kind, cau: ten, cu: a, moi: b, khop: a.bam === b.bam && a.dong === b.dong };
        ra.push(dong);
        console.log(JSON.stringify(dong));
      }
    }
  } finally {
    await c.query("ROLLBACK");
    await c.end();
  }
  writeFileSync(path.join(goc, "_acceptance/deals-cloud-tai-cham/evidence/khop-khoa-can-may-thu.json"), JSON.stringify({ luc: new Date().toISOString(), ra }, null, 1));
  if (ra.some((r) => !r.khop)) process.exit(1);
}
main().then(() => process.exit(0), (e) => { console.error(String(e?.message ?? e).slice(0, 400)); process.exit(2); });
