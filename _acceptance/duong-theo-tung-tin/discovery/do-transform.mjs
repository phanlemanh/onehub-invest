// PL22: bước dựng tin mất thời gian ở đâu, và một lô bài mới thật sự làm đổi những tin nào. Chạy qua do.sh trên bản chép riêng.
// Cách đo: gỡ mọi bài vào máy từ mốc T0, chạy trọn hai lượt (lượt hai là lượt không có bài mới), rồi thả lại từng khoảng bài
// và chạy trọn; so tin trước và sau, xem tin đổi có cùng người đăng với bài vừa thả không.
import { createRequire } from "node:module";
import os from "node:os";
import { performance } from "node:perf_hooks";
import { runTransformZalo, buocSauNap } from "../../../pipeline/transform-zalo.mjs";
const pg = createRequire(new URL("../../../pipeline/package.json", import.meta.url))("pg");
const u = process.env.DATABASE_URL;
if (!/\/oneinvest_pl22_do$/.test(u ?? "")) { console.error("sai DB"); process.exit(2); }
const T0 = process.env.PL22_T0 ?? "2026-12-24T14:00:00+07:00";
const KHOANG = [["15 phút", "2026-12-24T14:00:00+07:00", "2026-12-24T14:15:00+07:00"], ["2 giờ kế", "2026-12-24T14:15:00+07:00", "2026-12-24T16:15:00+07:00"]];
const c = new pg.Client({ connectionString: u }); await c.connect();
const goc = c.query.bind(c);
let so = null;
c.query = async (...a) => {
  if (!so) return goc(...a);
  const chu = (typeof a[0] === "string" ? a[0] : a[0].text).replace(/\s+/g, " ").trim().slice(0, 110);
  const t = performance.now();
  try { return await goc(...a); } finally { const s = so.get(chu) ?? { n: 0, ms: 0 }; s.n++; s.ms += performance.now() - t; so.set(chu, s); }
};
const log0 = console.log, warn0 = console.warn;
async function phan(ten, f) {
  so = new Map(); const t = performance.now(); let loi = null;
  console.log = () => {}; console.warn = () => {};
  try { await f(); } catch (e) { loi = e; } finally { console.log = log0; console.warn = warn0; }
  const giay = (performance.now() - t) / 1000, cau = [...so].sort((a, b) => b[1].ms - a[1].ms); so = null;
  const sql = cau.reduce((x, [, v]) => x + v.ms, 0) / 1000;
  console.log(`  ${ten}: ${giay.toFixed(1)} s (chờ DB ${sql.toFixed(1)}, tính trong máy ${(giay - sql).toFixed(1)})${loi ? ` · LỖI ${loi.message.slice(0, 200)}` : ""}`);
  for (const [k, v] of cau.slice(0, 7)) if (v.ms > 700) console.log(`     ${(v.ms / 1000).toFixed(1)} s · ${v.n} lần · ${k}`);
  if (loi) throw loi;
}
const luot = async (ten) => {
  console.log(`${ten} · tải máy ${os.loadavg().map((x) => x.toFixed(1)).join(" ")} trên ${os.cpus().length} nhân`);
  await phan("dựng tin", async () => { await c.query("BEGIN"); try { await runTransformZalo(c, { bangDoi: "/tmp/pl22-bang-doi.tsv" }); } catch (e) { await goc("ROLLBACK"); throw e; } await c.query("COMMIT"); });
  await phan("các bước sau (toà, căn, dải diện tích, nguyên văn)", () => buocSauNap(c));
};
const chup = async (b) => {
  await goc(`DROP TABLE IF EXISTS ${b}, ${b}_pb`);
  await goc(`CREATE TABLE ${b} AS SELECT offer_id, post_ids, retired_at IS NULL AS song, to_jsonb(o) - 'retired_at' - 'updated_at' - 'modification_timestamp' AS j FROM sale_offer_records o WHERE source = 'S03'`);
  await goc(`CREATE TABLE ${b}_pb AS SELECT subject_key, md5(string_agg(concat_ws('|', field, value, method, rule_id), ',' ORDER BY field, value, method, rule_id)) h FROM field_assertions WHERE retracted_at IS NULL AND subject_key LIKE 'S03:%' GROUP BY 1`);
};
const g = await goc(`SELECT count(*)::int dong, count(DISTINCT post_id)::int bai, max(captured_at) moi FROM stg_zalo_posts WHERE agent_id IS DISTINCT FROM 'apify-facebook'`);
console.log(`bài S03: ${g.rows[0].bai} bài, ${g.rows[0].dong} dòng, mới nhất ${g.rows[0].moi?.toISOString()}`);
await goc("ANALYZE");
await goc(`CREATE TABLE giu AS SELECT * FROM stg_zalo_posts WHERE captured_at >= $1 AND agent_id IS DISTINCT FROM 'apify-facebook'`.replace("$1", `'${T0}'`));
await goc(`DELETE FROM stg_zalo_posts WHERE captured_at >= '${T0}' AND agent_id IS DISTINCT FROM 'apify-facebook'`);
await luot("lượt 0 (lùi về mốc, không dùng số này)");
if (!process.argv.includes("--bo-luot-1")) await luot("lượt 1, không có bài mới");
let truoc = "a0"; await chup(truoc);
const cot = (await goc("SELECT attname AS column_name FROM pg_attribute WHERE attrelid = 'public.stg_zalo_posts'::regclass AND attnum > 0 AND NOT attisdropped AND attgenerated = '' ORDER BY attnum")).rows.map((r) => `"${r.column_name}"`).join(", ");
for (const [i, [ten, tu, den]] of KHOANG.entries()) {
  const r = await goc(`INSERT INTO stg_zalo_posts (${cot}) SELECT ${cot} FROM giu WHERE captured_at >= '${tu}' AND captured_at < '${den}' RETURNING post_id, sender_id, conversation_id`);
  await luot(`lượt ${i + 2}, thả lại ${ten}: ${new Set(r.rows.map((x) => x.post_id)).size} bài của ${new Set(r.rows.map((x) => x.sender_id)).size} người đăng`);
  const sau = `a${i + 1}`; await chup(sau);
  await goc(`CREATE TEMP TABLE moi AS SELECT DISTINCT post_id, sender_id FROM giu WHERE captured_at >= '${tu}' AND captured_at < '${den}'`);
  await goc(`CREATE TEMP TABLE bao AS SELECT DISTINCT post_id FROM stg_zalo_posts WHERE post_id IN (SELECT post_id FROM moi) OR (sender_id <> '' AND sender_id IN (SELECT sender_id FROM moi))`);
  const doi = (await goc(`WITH d AS (SELECT coalesce(b.offer_id, a.offer_id) id, coalesce(b.post_ids, a.post_ids) bai, a.offer_id IS NULL moi, a.song IS DISTINCT FROM b.song AS doi_song, a.j aj, b.j bj
       FROM ${truoc} a FULL JOIN ${sau} b USING (offer_id) WHERE a.j IS DISTINCT FROM b.j OR a.song IS DISTINCT FROM b.song)
     SELECT id, moi, doi_song, EXISTS (SELECT 1 FROM bao WHERE post_id = ANY (d.bai)) trong_bao, EXISTS (SELECT 1 FROM moi m WHERE m.post_id = ANY (d.bai)) co_bai_moi,
       (SELECT array_agg(k ORDER BY k) FROM jsonb_object_keys(coalesce(aj, bj)) k WHERE aj->k IS DISTINCT FROM bj->k) cot FROM d`)).rows;
  const dem = (f) => doi.filter(f).length;
  console.log(`  tin đổi: ${doi.length} · tin mới ${dem((x) => x.moi)} · mang bài vừa thả ${dem((x) => x.co_bai_moi)} · cùng người đăng ${dem((x) => x.trong_bao)} · NGOÀI người đăng ấy ${dem((x) => !x.trong_bao)}`);
  const ngoai = new Map(); for (const x of doi.filter((y) => !y.trong_bao)) { const k = (x.cot ?? []).join(","); ngoai.set(k, (ngoai.get(k) ?? 0) + 1); }
  for (const [k, n] of [...ngoai].sort((a, b) => b[1] - a[1]).slice(0, 6)) console.log(`     ngoài: ${n} tin đổi cột ${k}`);
  const pb = (await goc(`SELECT count(*)::int n, count(*) FILTER (WHERE substr(coalesce(a.subject_key, b.subject_key), 5) IN (SELECT post_id FROM bao))::int trong FROM ${truoc}_pb a FULL JOIN ${sau}_pb b USING (subject_key) WHERE a.h IS DISTINCT FROM b.h`)).rows[0];
  const bao = (await goc(`SELECT (SELECT count(*) FROM bao)::int bai, (SELECT count(*) FROM ${sau} WHERE song AND EXISTS (SELECT 1 FROM bao WHERE post_id = ANY (post_ids)))::int tin, (SELECT count(*) FROM ${sau} WHERE song)::int song`)).rows[0];
  console.log(`  bài đổi phát biểu: ${pb.n}, trong đó của cùng người đăng ${pb.trong} · vùng cùng người đăng: ${bao.bai} bài, ${bao.tin} tin trên ${bao.song} tin đang sống`);
  await goc("DROP TABLE moi, bao"); truoc = sau;
}
await c.end();
