// chung.mjs — phần dùng chung của các phép đo GT22 trên bản chép DB máy thu. Chỉ chạy trên DB dùng một lần oneinvest_suite_* (db/db-thu.sh --chay).
// Câu đếm ở đây viết riêng, không gọi hàm nào của 085 hay 192, để so với số mà mã thật ra. Chỉ in số đếm và mã, không chữ bài, tên hay số.
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const RANG = path.dirname(fileURLToPath(import.meta.url)), GOC = path.resolve(RANG, "../../.."), BAN_GOC = "b77b045bf";
const pg = createRequire(path.join(GOC, "pipeline/package.json"))("pg");
export const docGoc = (tep) => execFileSync("git", ["show", `${BAN_GOC}:${tep}`], { cwd: GOC, encoding: "utf8", maxBuffer: 64 << 20 });

/** Nối DB của lượt. `doc`: kiem-ap.mjs, được trỏ DB máy thu vì chỉ đọc (bảng tạm trong giao dịch luôn lùi); không thì từ chối mọi DB ngoài oneinvest_suite_*. */
export async function noi({ doc = false } = {}) {
  const url = process.env.DATABASE_URL ?? (doc ? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" : "");
  const ten = url ? new URL(url).pathname : "";
  if (!/^\/oneinvest_suite_/.test(ten) && !(doc && ten === "/oneinvest")) { console.error("GT22: chỉ chạy trên DB oneinvest_suite_* (db/db-thu.sh --chay)"); process.exit(2); }
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  await c.query("SET jit = off");
  return c;
}
export const q = async (c, s, p) => (await c.query(s, p)).rows;
export const mot = async (c, s, p) => Object.values((await q(c, s, p))[0] ?? {})[0];

export const TEP_LUAT = ["db/migrations/085_ngung_rao_khong_thay_lai.sql", "db/migrations/192_ngung_rao_chi_s03.sql"];
/** Áp 085 và 192 trong một giao dịch, như lệnh áp thật. */
export async function apLuat(c) {
  await c.query("BEGIN");
  try { for (const t of TEP_LUAT) await c.query(readFileSync(path.join(GOC, t), "utf8")); await c.query("COMMIT"); } catch (e) { await c.query("ROLLBACK"); throw e; }
}
/** Chạy một lệnh node của pipeline như tác vụ thật; trả stdout, ném khi thoát khác 0. */
export function lenh(tep, args = []) {
  const r = spawnSync(process.execPath, [path.join(GOC, "pipeline", tep), ...args], { cwd: GOC, env: process.env, encoding: "utf8", maxBuffer: 64 << 20 });
  if (r.status !== 0) throw new Error(`${tep} thoát ${r.status}: ${r.stderr.slice(-600)}`);
  return r.stdout;
}
/** Số trên màn, đọc bằng chính mã của app. */
export function soMan() {
  const r = spawnSync(path.join(GOC, "app/node_modules/.bin/tsx"), ["--tsconfig", path.join(GOC, "app/tsconfig.json"), path.join(RANG, "so-man.mts")],
    { cwd: path.join(GOC, "app"), env: process.env, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`so-man.mts thoát ${r.status}: ${r.stderr.slice(-600)}`);
  return JSON.parse(r.stdout.trim().split("\n").pop());
}

/** Dựng bảng tạm gt22_rieng(offer_id): tin S03 phải ngừng rao, tính lại từ tin, bài và phát biểu. `n` ngày, `gio` ngưỡng kênh đứt. */
export async function demRieng(c, { n = 21, gio = 6 } = {}) {
  await c.query("DROP TABLE IF EXISTS pg_temp.gt22_rieng, pg_temp.gt22_ho, pg_temp.gt22_moc");
  // Kênh đứt: bài liền trước theo thứ tự giờ, lấy bằng đánh số dòng.
  await c.query(`CREATE TEMP TABLE gt22_ho AS WITH b AS (
      SELECT posted_at AS g, row_number() OVER (ORDER BY posted_at) AS i FROM stg_zalo_posts
       WHERE posted_at IS NOT NULL AND agent_id IS DISTINCT FROM 'apify-facebook' AND coalesce(agent_id, '') !~* '^(e2e|test|mock)'
         AND coalesce(snapshot_id, '') !~* '^[^_]*(_[^_]+)*__([^_]|_[^_])*(mock|test|e2e)' AND coalesce(snapshot_id, '') !~ '^[^_]*(_[^_]+)*__example(__|$)')
    SELECT a.g AS dau, s.g AS cuoi FROM b a JOIN b s ON s.i = a.i + 1 WHERE extract(epoch FROM s.g - a.g) >= $1 * 3600`.replace("$1", String(Number(gio))));
  await c.query(`CREATE TEMP TABLE gt22_moc AS WITH nhom AS (SELECT group_name, max(posted_at) AS m FROM stg_zalo_posts GROUP BY 1)
    SELECT r.offer_id, r.last_seen AS lan, max(n.m) AS moc FROM sale_offer_records r CROSS JOIN LATERAL unnest(r.post_ids) AS pid
      JOIN stg_zalo_posts p ON p.post_id = pid JOIN nhom n ON n.group_name = p.group_name
     WHERE r.source = 'S03' AND r.retired_at IS NULL GROUP BY 1, 2`);
  await c.query(`CREATE TEMP TABLE gt22_rieng AS
    WITH im AS (SELECT m.offer_id, m.lan, extract(epoch FROM m.moc - m.lan) - coalesce((SELECT sum(extract(epoch FROM CASE WHEN h.cuoi < m.moc THEN h.cuoi ELSE m.moc END
                  - CASE WHEN h.dau > m.lan THEN h.dau ELSE m.lan END)) FROM gt22_ho h WHERE h.cuoi > m.lan AND h.dau < m.moc), 0) AS giay FROM gt22_moc m)
    SELECT i.offer_id FROM im i JOIN sale_offer_records r USING (offer_id)
     WHERE i.giay > ${Number(n)} * 86400
       -- Bằng chứng khác mới hơn lúc tin đủ ${Number(n)} ngày im thì thắng phân xử; đã cọc, đã bán thì luật không đụng.
       AND NOT EXISTS (SELECT 1 FROM field_assertions fa
             WHERE fa.subject_key IN (SELECT 'S03:' || k FROM unnest(r.post_ids || r.originating_system_key) k) AND fa.field = 'offer_status' AND fa.retracted_at IS NULL
               AND coalesce(fa.rule_id, '') NOT LIKE 'khong-thay-lai:%' AND coalesce(fa.evidence ->> 'offer_id', r.offer_id) = r.offer_id
               AND (fa.value IN ('active_under_contract', 'closed') OR (fa.value <> 'withdrawn' AND fa.observed_at > i.lan + interval '${Number(n)} days')))`);
  await c.query("ANALYZE gt22_rieng");
  return mot(c, "SELECT count(*)::int FROM gt22_rieng");
}
export const maRieng = async (c) => (await q(c, "SELECT offer_id FROM gt22_rieng ORDER BY 1")).map((r) => r.offer_id);
export const ngungRao = async (c) => q(c, `SELECT source, count(*)::int AS n FROM sale_offer_records WHERE retired_at IS NULL AND offer_status = 'withdrawn' GROUP BY 1 ORDER BY 1`);

const RIENG = (bo) => (bo ? "AND NOT EXISTS (SELECT 1 FROM gt22_rieng g WHERE g.offer_id = o.offer_id)" : "");
/** Số trên màn đếm bằng câu riêng từ bảng hạng và bảng tin; `bo`: bỏ tin trong gt22_rieng. */
export async function manRieng(c, { bo }) {
  const ra = {};
  for (const kind of ["sale", "rent_lt"]) {
    const ops = (await q(c, `WITH x AS (SELECT offer_id, duoi_trung_vi_pct AS d, same_home_group AS g FROM offer_price_rank WHERE kind = $1 AND nhan IS NOT NULL
        UNION ALL SELECT offer_id, duoi_trung_vi_pct, NULL FROM offer_inferred_price_range WHERE kind = $1 AND nhan = 'gia-tot-suy-ra')
      SELECT count(DISTINCT coalesce((SELECT min(po.property_id)::text FROM property_offers po WHERE po.offer_id = o.offer_id), CASE WHEN o.source = 'S03' THEN x.g END, o.offer_id))::int AS can,
             count(DISTINCT o.offer_id) FILTER (WHERE o.source = 'S03')::int AS tin_s03
        FROM x JOIN sale_offers o USING (offer_id) WHERE x.d BETWEEN 5 AND 50 AND o.last_seen >= now() - interval '45 days' ${RIENG(bo)}`, [kind]))[0];
    const inv = (await q(c, `SELECT count(*)::int AS tin, count(*) FILTER (WHERE o.source = 'S03')::int AS tin_s03 FROM sale_offers o
       WHERE o.kind = $1 AND o.source IN ('S03', 'S05', 'S06') AND o.property_type <> 'unknown' AND o.price_vnd > 0 AND EXISTS (SELECT 1 FROM areas a WHERE a.id = o.area_id)
         AND (o.area_m2 > 0 OR EXISTS (SELECT 1 FROM offer_area_band b WHERE b.offer_id = o.offer_id))
         AND CASE WHEN o.kind = 'sale' THEN o.price_vnd >= 500000000 ELSE o.price_vnd >= 500000 AND o.price_vnd < 500000000 END
         AND o.last_seen >= now() - interval '30 days' ${RIENG(bo)}`, [kind]))[0];
    ra[kind] = { ops: ops.can, opsTinS03: ops.tin_s03, invest: inv.tin, investTinS03: inv.tin_s03 };
  }
  return ra;
}
export const gioChup = async (c) => (await q(c, `SELECT to_char(max(posted_at) AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI DD/MM/YYYY') AS g FROM stg_zalo_posts`))[0].g;

/** Kết phép đo: in từng dòng đỏ, thoát 1 khi có. */
export function ket(ten, loi) { for (const l of loi) console.log(`ĐỎ: ${l}`); console.log(loi.length ? `ĐỎ: ${ten}` : `XANH: ${ten}`); process.exitCode = loi.length ? 1 : 0; }
