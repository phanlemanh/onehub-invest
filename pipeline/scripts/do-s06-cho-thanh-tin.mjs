// do-s06-cho-thanh-tin.mjs — PL38 AC-10: tin của lượt thu đuôi S06 đã thu quá 15 phút mà chưa thành tin, và thu → thành tin.
// Chỉ đọc. Chạy: node pipeline/scripts/do-s06-cho-thanh-tin.mjs --tu <mốc áp, ISO>
// Thoát 0 đạt · 1 không đạt · 3 chưa đủ mẫu (dưới 20 tin, hay có lượt đầy đủ trong 1 giờ) · 2 gọi sai.
// Lượt đầy đủ nhận ra bằng tin lượt thu đủ (không phải thu đuôi) thành tin gần nhất. Giờ thành tin = giờ ghi phát biểu đầu tiên của tin.
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";

export const NEN = 859; // 02/12 22:29Z
export const MAU_IT_NHAT = 20;
export const TRAN_P90_PHUT = 10;
export const PHUT_KET = 15;

export const SQL_KET = `
  SELECT count(*)::int AS n FROM stg_chotot_ads s JOIN airbnb_snapshots a USING (snapshot_id)
   WHERE a.manifest -> 'coverage' -> 'notes' ->> 0 LIKE 'thu-duoi %'
     AND s.price > 0 AND s.size_m2 > 0 AND s.ad_type IN ('s', 'u')
     AND s.captured_at < now() - interval '${PHUT_KET} minutes'
     AND NOT EXISTS (SELECT 1 FROM sale_offer_records r WHERE r.source = 'S06' AND r.originating_system_key = s.list_id::text)`;
const SQL_THANH = `
  SELECT s.captured_at, min(f.created_at) AS thanh
    FROM stg_chotot_ads s JOIN airbnb_snapshots a USING (snapshot_id)
    JOIN field_assertions f ON f.subject_key = 'S06:' || s.list_id::text
   WHERE (a.manifest -> 'coverage' -> 'notes' ->> 0 LIKE 'thu-duoi %') = $2 AND s.captured_at >= $1
   GROUP BY s.list_id, s.captured_at`;

/** Đo trên một phiên. @returns {Promise<{ ket: number, mau: number, p50: number|null, p90: number|null, gioDayDu: number|null, ma: 0|1|3 }>} */
export async function do_(client, { tu }) {
  await client.query("BEGIN READ ONLY");
  try {
    const ket = (await client.query(SQL_KET)).rows[0].n;
    const d = (await client.query(SQL_THANH, [tu, true])).rows.map((r) => (r.thanh - r.captured_at) / 60000).sort((a, b) => a - b);
    const day = (await client.query(`SELECT max(x.thanh) AS m, now() AS gio FROM (${SQL_THANH}) x`, [new Date(Date.now() - 86_400_000), false])).rows[0];
    const gioDayDu = day.m ? (day.gio - day.m) / 3_600_000 : null;
    const pc = (p) => (d.length ? d[Math.min(d.length - 1, Math.ceil(p * d.length) - 1)] : null);
    const p90 = pc(0.9);
    const ma = d.length < MAU_IT_NHAT || (gioDayDu !== null && gioDayDu < 1) ? 3 : ket === 0 && p90 <= TRAN_P90_PHUT ? 0 : 1;
    return { ket, mau: d.length, p50: pc(0.5), p90, gioDayDu, ma };
  } finally {
    await client.query("ROLLBACK");
  }
}

async function main() {
  const i = process.argv.indexOf("--tu");
  const tu = i > 0 ? new Date(process.argv[i + 1]) : null;
  if (!tu || Number.isNaN(tu.getTime())) { console.error("dùng: do-s06-cho-thanh-tin.mjs --tu <mốc áp, ISO>"); process.exit(2); }
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  await c.connect();
  const k = await do_(c, { tu });
  await c.end();
  const ph = (x) => (x === null ? "không có" : `${x.toFixed(1)}′`);
  console.log(`tin thu đuôi quá ${PHUT_KET}′ chưa thành tin: ${k.ket} (nền ${NEN})`);
  console.log(`thu → thành tin từ mốc áp: ${k.mau} tin, trung vị ${ph(k.p50)}, p90 ${ph(k.p90)} (trần ${TRAN_P90_PHUT}′)`);
  console.log(`lượt đầy đủ gần nhất: ${k.gioDayDu === null ? "không thấy trong 24 giờ" : `${k.gioDayDu.toFixed(1)} giờ trước`}`);
  if (k.ma === 3) console.log(`chưa đủ mẫu: cần ít nhất ${MAU_IT_NHAT} tin và cách lượt đầy đủ hơn 1 giờ`);
  process.exit(k.ma);
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e); process.exit(1); });
