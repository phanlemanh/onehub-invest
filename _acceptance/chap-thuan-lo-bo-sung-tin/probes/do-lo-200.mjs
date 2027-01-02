// do-lo-200.mjs — NB5: đo trên bản chép DB máy thu, trong DB riêng của lượt (M5): hàm điều kiện vào lô, mở màn, mở lô, chấp thuận và rút một lô 200 dòng.
//   cd app && bash ../db/db-thu.sh oneinvest_suite_nb5do --chay node --import tsx ../_acceptance/chap-thuan-lo-bo-sung-tin/probes/do-lo-200.mjs
// Lần đọc hai lần là giả (chưa có kết quả thật): mọi đề xuất chờ của ô số được coi là khớp. Chỉ in số đếm và thời gian. Kế hoạch chậm in khi DO_CHAM=1.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
const APP = path.resolve(import.meta.dirname, "../../../app");
const pg = createRequire(path.join(APP, "package.json"))("pg");
const URL_DB = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(URL_DB)) { console.error("chỉ chạy trong DB của lượt (oneinvest_suite_*)"); process.exit(2); }
const M = await import(path.join(APP, "src/lib/ops/review-batches.ts"));
const c = new pg.Client({ connectionString: URL_DB });
await c.connect();
const ke = [];
c.on("notice", (n) => ke.push(String(n.message)));
const giay = async (ten, viec) => {
  const t = process.hrtime.bigint(), kq = await viec();
  console.log(`${ten}: ${(Number(process.hrtime.bigint() - t) / 1e9).toFixed(2)} s`);
  if (process.env.DO_CHAM) for (const x of ke.splice(0)) for (const l of x.split("\n").filter((s) => /duration:|actual time|Timing/.test(s)).slice(0, 60)) console.log("   " + l.slice(0, 180));
  return kq;
};
const ng = { id: "nb5-do", actor: "user:nb5-do" };
const gd = async (viec) => { await c.query("BEGIN"); try { const k = await viec(); await c.query("COMMIT"); return k; } catch (e) { await c.query("ROLLBACK"); throw e; } };
for (const m of ["195_lo_bo_sung_tin.sql", "198_rut_lo_du_can_va_tin_chung.sql"]) await c.query(readFileSync(path.join(APP, "../db/migrations", m), "utf8"));
const { rows: dem } = await c.query("SELECT ep.field, count(*)::int AS n FROM enrichment_proposals ep JOIN sale_offers o USING (offer_id) WHERE ep.status = 'queued' GROUP BY 1 ORDER BY 1");
console.log("đề xuất chờ:", dem.map((d) => `${d.field} ${d.n}`).join(" · "));
await c.query(`INSERT INTO enrichment_shadow_reads (run_id, proposal_id, offer_id, field, proposed_value, outcome, value_1, value_2, quote, basis, model_1, model_2, prompt_version, text_sha256, read_at)
  SELECT 'do', ep.id, ep.offer_id, ep.field, ep.value, 'khop', ep.value, ep.value, ep.value || ' x', 'Bài ghi ' || ep.value || ' x.', 'm1', 'm2', 'do-v1', encode(sha256(convert_to(b.text, 'UTF8')), 'hex'), now()
    FROM enrichment_proposals ep JOIN sale_offers o USING (offer_id)
    CROSS JOIN LATERAL (SELECT s.text FROM stg_zalo_posts s WHERE s.post_id = ANY (o.post_ids) ORDER BY s.captured_at DESC NULLS LAST, s.post_id LIMIT 1) b
   WHERE ep.status = 'queued' AND ep.field IN ('bedrooms', 'bathrooms')`);
if (process.env.DO_CHAM) await c.query("LOAD 'auto_explain'; SET auto_explain.log_min_duration = 1500; SET auto_explain.log_nested_statements = on; SET auto_explain.log_analyze = on; SET auto_explain.log_parameter_max_length = 0; SET client_min_messages = log");
for (const lan of ["chưa có thống kê bảng mới", "đã ANALYZE"]) {
  console.log(`-- ${lan}`);
  for (const f of ["bathrooms", "bedrooms", "property_type", "street_raw", "block_raw"]) {
    const k = await giay(`điều kiện ${f}`, () => c.query("SELECT coalesce(reason, 'đủ') AS r, count(*)::int AS n FROM enrichment_batch_eligibility($1) GROUP BY 1 ORDER BY 2 DESC", [f]));
    console.log("   " + k.rows.map((r) => `${r.r} ${r.n}`).join(" · "));
  }
  await giay("mở màn (danhSachLo)", () => M.danhSachLo(c));
  await c.query("ANALYZE enrichment_shadow_reads");
}
// Lô phòng ngủ thật sự mở được trên bản chép: nguồn thẻ cài là các đề xuất trùng giá trị tin đang có.
try {
  const { batchId } = await giay("mở lô phòng ngủ", () => gd(() => M.moLo(c, ng, "bedrooms", "do-v1")));
  const ct = await giay("tải lô", () => M.chiTietLo(c, batchId));
  console.log(`   ${ct.total} đề xuất, ${ct.size} dòng trên màn`);
} catch (e) { console.log("   không mở được:", e.reason ?? e.message); }
// Lô 200 dòng số WC, dựng thẳng bằng SQL vì ô ấy chưa có số đo mở: 75 dòng đã soát, còn lại ngoài mẫu.
await c.query(`INSERT INTO enrichment_batches (batch_id, field, prompt_version, sample_size, seeded_count, opened_by, models, verdict, wrong_count, seeded_caught, closed_by, closed_at)
  VALUES ('wc-do-200', 'bathrooms', 'do-v1', 75, 7, 'nb5-do', '{m1,m2}', 'pass', 0, 7, 'nb5-do', now())`);
const { rowCount } = await c.query(`INSERT INTO enrichment_batch_rows (batch_id, proposal_id, offer_id, post_ids, value, shown_value, round, n)
  SELECT 'wc-do-200', proposal_id, offer_id, post_ids, value, value, CASE WHEN i <= 75 THEN 1 END, CASE WHEN i <= 75 THEN i END
    FROM (SELECT e.*, row_number() OVER (ORDER BY proposal_id)::int AS i FROM enrichment_batch_eligibility('bathrooms') e WHERE reason IS NULL) x WHERE i <= 200`);
console.log("lô số WC:", rowCount, "dòng");
const bam = async () => (await c.query(`SELECT (SELECT md5(string_agg(md5(to_jsonb(x)::text), '' ORDER BY offer_id)) FROM sale_offer_records x WHERE offer_id IN (SELECT offer_id FROM enrichment_batch_rows)) AS tin,
  (SELECT md5(string_agg(md5(to_jsonb(x)::text), '' ORDER BY id)) FROM enrichment_proposals x) AS dx, (SELECT md5(string_agg(md5(to_jsonb(x)::text), '' ORDER BY id)) FROM review_queue x) AS the`)).rows[0];
const truoc = await bam();
const d = (await giay("CHẤP THUẬN", () => gd(() => c.query("SELECT approve_enrichment_batch('wc-do-200', 'nb5-do') AS k")))).rows[0].k;
console.log(`   người ${d.written_fact} · máy ${d.written_observed} · bỏ ${d.skipped.length} · đóng thẻ ${d.cards_closed}`);
const r = (await giay("RÚT", () => gd(() => c.query("SELECT withdraw_enrichment_batch('wc-do-200', 'nb5-do', 'other', 'đo') AS k")))).rows[0].k;
const sau = await bam();
console.log(`   trả ${r.restored} · giữ ${r.kept.length} · về như trước: tin ${truoc.tin === sau.tin} · đề xuất ${truoc.dx === sau.dx} · thẻ ${truoc.the === sau.the}`);
await c.end();
