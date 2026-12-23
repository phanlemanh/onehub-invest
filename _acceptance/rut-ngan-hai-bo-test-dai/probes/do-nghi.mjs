// HT83 — so hai cách cho nghỉ tin ngoài tập bài (câu gộp trước lượt nạp, hay để bộ nạp tự làm) theo từng cột, từng nguồn, trên đúng tập bài của test-posts.
// Chạy: bash db/db-thu.sh oneinvest_suite_ht83n --chay node <tệp này>. Mọi ghi trong một giao dịch ROLLBACK; chỉ in tên cột và số đếm.
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const N = (f) => import(path.join(ROOT, f));
const { napPhatBieu } = await N("pipeline/lib/nap-045.mjs");
const { runTransformZalo } = await N("pipeline/transform-zalo.mjs");
const { runTransformFb } = await N("pipeline/transform-fb.mjs");
const { luocDoRieng } = await N("pipeline/lib/luoc-do-rieng.mjs");
const { TEST_POST_SQL_T } = await N("pipeline/scripts/test-data-residue.mjs");
const pg = createRequire(path.join(ROOT, "app/package.json"))("pg");
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(process.env.DATABASE_URL ?? "")) { console.error("chỉ chạy trên DB của lượt"); process.exit(2); }
const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
const log = console.log; const im = async (f) => { console.log = () => {}; try { return await f(); } finally { console.log = log; } };
await c.query("BEGIN"); await c.query("SELECT pg_advisory_xact_lock(33033)"); await napPhatBieu(c); await c.query("SAVEPOINT goc");
const BANG = [["sale_offer_records", "offer_id", "source IN ('S03', 'S05')"], ["property_offers", "property_id || '|' || offer_id", "true"], ["property_candidates", "id::text", "true"], ["enrichment_proposals", "id::text", "true"], ["review_queue", "id::text", "true"]];
const LY_DO = `CASE WHEN o.originating_system_key IS NOT NULL AND o.offer_id = 'offer_' || substr(encode(digest(o.source || '|' || o.originating_system_key, 'sha256'), 'hex'), 1, 16) THEN 'het_trong_luot' ELSE 'doi_khoa' END`;
const chup = async () => {
  const o = {};
  for (const [b, k, dk] of BANG) o[b] = new Map((await c.query(`SELECT ${k} k, to_jsonb(t) - 'retired_at' j FROM ${b} t WHERE ${dk}`)).rows.map((r) => [r.k, r.j]));
  return o;
};
const kq = {};
for (const gop of [true, false]) {
  const t0 = performance.now(); let nghi = 0, bai = 0;
  await im(async () => {
    const sc = await luocDoRieng(c, ["stg_zalo_posts"], { tienTo: "ht83" });
    bai = (await c.query(`INSERT INTO ${sc}.stg_zalo_posts SELECT t.* FROM public.stg_zalo_posts t WHERE ${TEST_POST_SQL_T}
      OR (t.post_id, t.snapshot_id) IN (SELECT post_id, snapshot_id FROM public.stg_zalo_posts WHERE agent_id = 'apify-facebook' ORDER BY md5(post_id) LIMIT 2000)
      OR (t.post_id, t.snapshot_id) IN (SELECT post_id, snapshot_id FROM public.stg_zalo_posts WHERE agent_id IS DISTINCT FROM 'apify-facebook' ORDER BY md5(post_id) LIMIT 2000)`)).rowCount;
    await c.query(`ANALYZE ${sc}.stg_zalo_posts`);
    if (gop) nghi = (await c.query(`UPDATE sale_offer_records o SET retired_at = now(), retired_reason = ${LY_DO} WHERE o.source IN ('S03', 'S05') AND o.retired_at IS NULL
      AND NOT EXISTS (SELECT 1 FROM unnest(o.post_ids) u JOIN ${sc}.stg_zalo_posts t ON t.post_id = u)`)).rowCount;
    await runTransformZalo(c); await runTransformFb(c);
  });
  kq[gop] = await chup();
  log(`${gop ? "câu gộp" : "bộ nạp tự làm"}: ${bai} bài, cho nghỉ trước ${nghi} tin, ${((performance.now() - t0) / 1000).toFixed(1)} s`);
  await c.query("ROLLBACK TO SAVEPOINT goc");
}
for (const [b] of BANG) {
  const A = kq.true[b], B = kq.false[b], dem = {}; let dong = 0;
  for (const k of new Set([...A.keys(), ...B.keys()])) {
    const a = A.get(k), z = B.get(k);
    if (!a || !z) { dem[a ? "chỉ có ở câu gộp" : "chỉ có ở bộ nạp"] = (dem[a ? "chỉ có ở câu gộp" : "chỉ có ở bộ nạp"] ?? 0) + 1; dong++; continue; }
    let khac = false;
    for (const cot of Object.keys(a)) if (JSON.stringify(a[cot]) !== JSON.stringify(z[cot])) { const t = `${a.source && b === "sale_offer_records" ? a.source + "." : ""}${cot}`; dem[t] = (dem[t] ?? 0) + 1; khac = true; }
    if (khac) dong++;
  }
  log(`${b}: ${A.size} dòng, khác ${dong}${dong ? " · " + Object.entries(dem).map(([k, n]) => `${k} ${n}`).join(" · ") : ""}`);
}
const dem = {}; for (const [k, j] of kq.false.sale_offer_records) if (j.retired_reason && kq.true.sale_offer_records.get(k)?.retired_reason) dem[`${j.source} ${j.retired_reason}`] = (dem[`${j.source} ${j.retired_reason}`] ?? 0) + 1;
log("lý do nghỉ (bộ nạp tự làm):", JSON.stringify(dem));
await c.query("ROLLBACK"); await c.end();
