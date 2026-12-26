// do-nen.mjs — đo nền HT87, PL31b trên bản chép DB máy thu ở M5. Chỉ đọc (BEGIN READ ONLY, mỗi câu tối đa 60 giây). Chỉ chạy trên máy phát triển.
// Ra evidence/do-nen.json: số lời gọi, token, tiền theo ngày, việc, model. Không đọc chữ bài, lời dặn hay lời trả của model.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
const vai = existsSync(`${homedir()}/.config/onehub/hai-may.env`) ? readFileSync(`${homedir()}/.config/onehub/hai-may.env`, "utf8") : "";
if (!/^(export )?VAI=["']?may-phat-trien/m.test(vai)) { console.error("do-nen: không phải máy phát triển, dừng"); process.exit(3); }
const pg = createRequire(new URL("../../../pipeline/", import.meta.url))("pg");
const DB = "oneinvest_may_thu";
// Giá USD một triệu token theo agent/config/*.json, khớp theo tên model ở đuôi (mọi đường gọi).
const CO_GIA = `c.*, CASE WHEN model ILIKE '%haiku%' THEN 0.1 WHEN model ILIKE '%glm-5.3-flash%' THEN 0.15 WHEN model ILIKE '%deepseek-v4.1-flash%' THEN 0.3 END AS gv,
  CASE WHEN model ILIKE '%haiku%' THEN 0.5 WHEN model ILIKE '%glm-5.3-flash%' THEN 0.5 WHEN model ILIKE '%deepseek-v4.1-flash%' THEN 1.2 END AS gr`;
const NGAY = `(at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text`;
const G = `g AS MATERIALIZED (SELECT ${CO_GIA} FROM ai_calls c)`;
const USD = `(coalesce(input_tokens,0)*gv + coalesce(output_tokens,0)*gr)/1e6`;
const CAU = {
  dau: `SELECT now() AS luc, (SELECT max(at) FROM ai_calls) AS goi_moi_nhat, (SELECT min(at) FROM ai_calls) AS goi_cu_nhat, (SELECT count(*)::int FROM ai_calls) AS dong`,
  gia: `SELECT model, gia_vao, gia_ra, don_vi FROM ai_model_prices ORDER BY 1`,
  viec_model: `WITH ${G} SELECT viec, model, khach, count(*)::int AS goi, count(*) FILTER (WHERE NOT ok)::int AS loi, count(*) FILTER (WHERE input_tokens IS NULL OR output_tokens IS NULL)::int AS thieu_token,
      round(sum(${USD})::numeric, 4) AS usd, round(max(${USD})::numeric, 5) AS usd_max, round(avg(${USD})::numeric, 6) AS usd_tb, max(input_tokens) AS vao_max, max(output_tokens) AS ra_max,
      min(at)::date::text AS tu, max(at)::date::text AS den, bool_or(p.model IS NOT NULL) AS co_gia FROM g LEFT JOIN ai_model_prices p USING (model) GROUP BY 1,2,3 ORDER BY goi DESC`,
  ngay: `WITH ${G} SELECT ${NGAY} AS ngay, count(*)::int AS goi, count(DISTINCT viec)::int AS viec, round(sum(${USD})::numeric, 3) AS usd,
      round(sum(${USD}) FILTER (WHERE viec='doc-gop-s03')::numeric, 3) AS usd_doc_gop, count(*) FILTER (WHERE input_tokens IS NULL)::int AS thieu_token FROM g GROUP BY 1 ORDER BY 1 DESC LIMIT 60`,
  thang: `WITH ${G} SELECT left(${NGAY}, 7) AS thang, count(*)::int AS goi, round(sum(${USD})::numeric, 2) AS usd FROM g GROUP BY 1 ORDER BY 1`,
  loi_khong_token: `SELECT viec, split_part(loi, ':', 1) AS lop, split_part(loi, ':', 2) AS http, count(*)::int AS n, max(latency_ms) AS ms_max, max(at)::date::text AS den FROM ai_calls WHERE input_tokens IS NULL OR output_tokens IS NULL GROUP BY 1,2,3 ORDER BY 4 DESC LIMIT 40`,
  nhan: `SELECT (labeled_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text AS ngay, split_part(run_id, '-', 1) AS dot, model, count(*)::int AS dong, round(sum(cost_usd)::numeric, 3) AS usd FROM silver_labels WHERE labeled_at > now() - interval '40 days' GROUP BY 1,2,3 ORDER BY 1 DESC LIMIT 80`,
  chong_gio: `WITH m AS (SELECT date_trunc('minute', at) AS phut, count(DISTINCT viec)::int AS viec, count(*)::int AS goi FROM ai_calls WHERE at > now() - interval '30 days' GROUP BY 1) SELECT max(goi) AS goi_moi_phut_max, count(*) FILTER (WHERE viec > 1)::int AS phut_hai_viec, count(*)::int AS phut FROM m`,
  gio: `SELECT extract(hour FROM at AT TIME ZONE 'Asia/Ho_Chi_Minh')::int AS gio, count(*)::int AS goi FROM ai_calls WHERE at > now() - interval '14 days' GROUP BY 1 ORDER BY 1`,
  nhanh_ngay: `EXPLAIN (ANALYZE, FORMAT JSON) SELECT sum(input_tokens) FROM ai_calls WHERE at >= (SELECT max(at) - interval '1 day' FROM ai_calls)`,
  nhanh_thang: `EXPLAIN (ANALYZE, FORMAT JSON) SELECT sum(input_tokens) FROM ai_calls WHERE at >= (SELECT max(at) - interval '31 days' FROM ai_calls)`,
};
const ra = {};
await Promise.all(Object.entries(CAU).map(async ([ten, sql]) => {
  const c = new pg.Client({ connectionString: `postgres://oneinvest:oneinvest@localhost:5433/${DB}` });
  await c.connect();
  const t0 = Date.now();
  try { await c.query("BEGIN READ ONLY"); await c.query("SET LOCAL statement_timeout='60s'"); ra[ten] = (await c.query(sql)).rows; }
  catch (e) { ra[ten] = { loi: e.message }; process.exitCode = 1; }
  finally { await c.query("ROLLBACK").catch(() => {}); await c.end(); }
  console.log(`${ten}: ${Array.isArray(ra[ten]) ? `${ra[ten].length} dòng` : `LỖI ${ra[ten].loi}`} · ${((Date.now() - t0) / 1000).toFixed(1)} giây`);
}));
mkdirSync(new URL("../evidence/", import.meta.url), { recursive: true });
writeFileSync(new URL("../evidence/do-nen.json", import.meta.url), JSON.stringify(ra, null, 1) + "\n");
