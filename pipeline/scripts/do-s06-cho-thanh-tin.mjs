// do-s06-cho-thanh-tin.mjs — PL38 AC-10: tin của lượt thu đuôi S06 đã thu quá 15 phút mà chưa thành tin, và thu → thành tin.
// Chỉ đọc DB và nhật ký lượt (transform-chotot.mjs `soLuot`). Chạy: node pipeline/scripts/do-s06-cho-thanh-tin.mjs [--tu <mốc, ISO>]
// Mốc bắt đầu: --tu; không có thì lượt nhỏ đầu tiên trong nhật ký. Mẫu chỉ gồm tin có tên trong một dòng lượt nhỏ của nhật ký.
// Thoát 0 đạt · 1 không đạt · 3 chưa đủ mẫu (chưa có lượt nhỏ, dưới 20 tin, hay lượt đầy đủ trong 1 giờ) · 2 gọi sai.
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { soLuot } from "../transform-chotot.mjs";

export const NEN = 859; // 02/12 22:29Z
export const MAU_IT_NHAT = 20;
export const TRAN_P90_PHUT = 10;
export const PHUT_KET = 15;
export const GIO_CACH = 1;

export const SQL_KET = `
  SELECT count(*)::int AS n FROM stg_chotot_ads s JOIN airbnb_snapshots a USING (snapshot_id)
   WHERE a.manifest -> 'coverage' -> 'notes' ->> 0 LIKE 'thu-duoi %'
     AND s.price > 0 AND s.size_m2 > 0 AND s.ad_type IN ('s', 'u')
     AND s.captured_at < now() - interval '${PHUT_KET} minutes'
     AND NOT EXISTS (SELECT 1 FROM sale_offer_records r WHERE r.source = 'S06' AND r.originating_system_key = s.list_id::text)`;

/** Đọc nhật ký lượt; dòng hỏng thì bỏ. Tệp vắng → rỗng. */
export function docSoLuot(tep = soLuot()) {
  if (!existsSync(tep)) return [];
  return readFileSync(tep, "utf8").split("\n").filter(Boolean).flatMap((l) => {
    try { const d = JSON.parse(l); return Number.isNaN(Date.parse(d.luc)) ? [] : [{ ...d, ms: Date.parse(d.luc) }]; } catch { return []; }
  });
}

/**
 * Đo trên một phiên chỉ đọc.
 * @returns {Promise<{ ket: number, mau: number, p50: number|null, p90: number|null, gioDayDu: number|null, tu: Date|null, lyDo: string|null, ma: 0|1|3 }>}
 */
export async function do_(client, { tu = null, so = docSoLuot(), bayGio = Date.now() } = {}) {
  await client.query("BEGIN READ ONLY");
  try {
    const ket = (await client.query(SQL_KET)).rows[0].n;
    const nho = so.filter((d) => d.loai === "nho");
    const moc = tu ?? (nho.length ? new Date(Math.min(...nho.map((d) => d.ms))) : null);
    const gioThanh = new Map();
    for (const d of nho) if (moc && d.ms >= moc.getTime()) for (const id of d.list_ids ?? []) if (!gioThanh.has(String(id))) gioThanh.set(String(id), d.ms);
    // Mốc mặc định là lượt nhỏ đầu tiên: tin tồn của nó thu trước mốc, nên điều kiện «thu từ mốc» bỏ chúng khỏi mẫu.
    const { rows } = gioThanh.size ? await client.query(`
      SELECT s.list_id::text AS id, s.captured_at FROM stg_chotot_ads s JOIN airbnb_snapshots a USING (snapshot_id)
       WHERE a.manifest -> 'coverage' -> 'notes' ->> 0 LIKE 'thu-duoi %' AND s.captured_at >= $1 AND s.list_id = ANY($2::bigint[])`,
    [moc, [...gioThanh.keys()]]) : { rows: [] };
    const d = rows.map((r) => (gioThanh.get(r.id) - r.captured_at.getTime()) / 60000).sort((a, b) => a - b);
    const day = so.filter((x) => x.loai === "day-du").map((x) => x.ms);
    const gioDayDu = day.length ? (bayGio - Math.max(...day)) / 3_600_000 : null;
    const pc = (p) => (d.length ? d[Math.min(d.length - 1, Math.ceil(p * d.length) - 1)] : null);
    const p90 = pc(0.9);
    const lyDo = !moc || !nho.length ? "nhật ký chưa có lượt nhỏ nào"
      : d.length < MAU_IT_NHAT ? `cần ít nhất ${MAU_IT_NHAT} tin, mới có ${d.length}`
        : gioDayDu !== null && gioDayDu < GIO_CACH ? "lượt đầy đủ chạy trong 1 giờ qua" : null;
    const ma = lyDo ? 3 : ket === 0 && p90 <= TRAN_P90_PHUT ? 0 : 1;
    return { ket, mau: d.length, p50: pc(0.5), p90, gioDayDu, tu: moc, lyDo, ma };
  } finally {
    await client.query("ROLLBACK");
  }
}

async function main() {
  const i = process.argv.indexOf("--tu");
  const tu = i > 0 ? new Date(process.argv[i + 1]) : null;
  if (tu && Number.isNaN(tu.getTime())) { console.error("dùng: do-s06-cho-thanh-tin.mjs [--tu <mốc, ISO>]"); process.exit(2); }
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  await c.connect();
  const k = await do_(c, { tu });
  await c.end();
  const ph = (x) => (x === null ? "không có" : `${x.toFixed(1)}′`);
  console.log(`mốc bắt đầu: ${k.tu ? k.tu.toISOString() : "không có"}`);
  console.log(`tin thu đuôi quá ${PHUT_KET}′ chưa thành tin: ${k.ket} (nền ${NEN})`);
  console.log(`thu → thành tin qua lượt nhỏ: ${k.mau} tin, trung vị ${ph(k.p50)}, p90 ${ph(k.p90)} (trần ${TRAN_P90_PHUT}′)`);
  console.log(`lượt đầy đủ gần nhất trong nhật ký: ${k.gioDayDu === null ? "không thấy" : `${k.gioDayDu.toFixed(1)} giờ trước`}`);
  if (k.lyDo) console.log(`chưa đủ mẫu: ${k.lyDo}`);
  process.exit(k.ma);
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e); process.exit(1); });
