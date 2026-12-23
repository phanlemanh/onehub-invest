// TT2 — tin S03 chỉ hiện nhờ dải diện tích: dải tới lúc nào, nhờ nhãn đọc gộp hay luật khác. CHỈ ĐỌC, in số đếm.
//   bash db/db-thu.sh oneinvest_suite_tt2h --chay node _acceptance/doc-gop-lien-tuc-lo-nho/discovery/do-dai-2312.mjs
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
const pg = createRequire(new URL("../../../pipeline/package.json", import.meta.url))("pg");
const ra = [], in1 = (x) => { ra.push(x); console.log(x); };
const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
await c.query("BEGIN READ ONLY"); await c.query("SET LOCAL statement_timeout = '100s'");
in1("[a] số tin nhận dải lần đầu theo giờ VN (chỉ in giờ có ≥ 15 phát biểu)");
for (const r of (await c.query(`SELECT to_char(date_trunc('hour', luc AT TIME ZONE 'Asia/Ho_Chi_Minh'),'MM-DD HH24"h"') g, count(*) n FROM (SELECT subject_key, min(created_at) luc FROM field_assertions WHERE field='living_area' AND rule_id LIKE 'dtsr-%' GROUP BY 1) x WHERE luc >= '2026-12-14' GROUP BY 1 HAVING count(*) >= 15 ORDER BY 1`)).rows) in1(`${r.g}: ${r.n}`);
in1("[b] sổ lượt ghi dải, lượt đổi nhiều");
for (const r of (await c.query(`SELECT to_char(at AT TIME ZONE 'Asia/Ho_Chi_Minh','MM-DD HH24:MI') g, action, detail->>'chen' chen, detail->>'rut' rut, detail->>'luat' luat, (detail->'chan')::text chan FROM ops_audit WHERE actor='machine:dien-tich-suy-ra' AND at >= '2026-12-14' AND coalesce((detail->>'chen')::int,0) >= 40 ORDER BY at`).catch((e) => ({ rows: [{ g: "lỗi", action: e.message }] }))).rows) in1(`${r.g} ${r.action} chèn ${r.chen} rút ${r.rut} luật ${r.luat} chặn ${String(r.chan).slice(0, 160)}`);
await c.query("ROLLBACK"); await c.query("BEGIN READ ONLY"); await c.query("SET LOCAL statement_timeout = '100s'");
const { rows } = await c.query(`WITH t AS (SELECT o.offer_id, o.post_ids, o.first_seen, b.rule_id FROM sale_offers o JOIN offer_area_band b USING (offer_id) WHERE o.source='S03' AND o.kind IN ('sale','rent_lt') AND o.first_seen >= '2026-12-16T00:00:00+07:00' AND o.price_vnd > 0 AND o.area_id IS NOT NULL AND o.property_type IS NOT NULL AND o.property_type <> 'unknown'
    AND (o.kind <> 'sale' OR o.price_vnd >= 500000000) AND (o.kind <> 'rent_lt' OR (o.price_vnd >= 500000 AND o.price_vnd < 500000000)) AND o.offer_id NOT IN (SELECT offer_id FROM s03_image_offer_ids)),
  f AS (SELECT t.offer_id, f.field, coalesce(f.rule_id, f.method) luat, f.evidence->>'nguon_o' nguon_o, f.created_at luc FROM t CROSS JOIN LATERAL unnest(t.post_ids) p(x) JOIN field_assertions f ON f.subject_key = 'S03:' || p.x)
  SELECT t.offer_id, t.rule_id, (SELECT min(luc) FROM f WHERE f.offer_id=t.offer_id) tao, (SELECT min(luc) FROM f WHERE f.offer_id=t.offer_id AND field='living_area' AND luat LIKE 'dtsr-%') dai,
    (SELECT min(labeled_at) FROM silver_labels s WHERE s.source_code='S03' AND s.prompt_version='dg3-s03-v3' AND s.json_ok AND s.post_id = ANY(t.post_ids)) nhan,
    (SELECT json_agg(json_build_object('f',field,'l',luat,'n',nguon_o,'t',luc)) FROM f WHERE f.offer_id=t.offer_id AND field IN ('universal_property_id','subzone_node_id','stack_id','bedrooms_total')) g FROM t`);
await c.query("ROLLBACK"); await c.end();
const P = 60e3, NHAN = (r) => ["du-an-ten-bai", "ghep-toa-chu-model", "ghep-toa-model", "e2_llm"].includes(r.l) || r.n === "chu_bai";
const q = (a, p) => { const s = a.filter((x) => x != null && Number.isFinite(x)).sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.ceil(s.length * p) - 1)].toFixed(0) : "-"; }, pp = (a) => `p50 ${q(a, .5)} · p90 ${q(a, .9)}`;
const nhom = (t) => { const g = (t.g ?? []).filter((r) => r.f !== "bedrooms_total" && Date.parse(r.t) <= +t.dai + P); return !g.length ? "không rõ" : g.some((r) => !NHAN(r)) ? "toà/phân khu từ luật không cần nhãn" : "toà/phân khu chỉ nhờ nhãn"; };
const pnNhan = (t) => { const g = (t.g ?? []).filter((r) => r.f === "bedrooms_total" && Date.parse(r.t) <= +t.dai + P); return g.length > 0 && g.every(NHAN); };
const MOC = Date.parse("2026-12-21T17:00:00+07:00");
for (const [ten, ds] of [["thành tin 16/12 → 21/12 17h", rows.filter((t) => +t.tao < MOC)], ["thành tin từ 21/12 17h (nhịp thường)", rows.filter((t) => +t.tao >= MOC)]]) {
  in1(`\n[c] ${ten}: ${ds.length} tin chỉ có dải`);
  for (const [k, g] of Map.groupBy(ds, nhom)) in1(`${k}: ${g.length} · thành tin → có dải ${pp(g.map((t) => (t.dai - t.tao) / P))} · có dải trước nhãn ${g.filter((t) => t.nhan && t.dai < t.nhan).length}, sau nhãn ${g.filter((t) => t.nhan && t.dai >= t.nhan).length}, chưa nhãn ${g.filter((t) => !t.nhan).length} · nhãn → có dải ${pp(g.filter((t) => t.nhan && t.dai >= t.nhan).map((t) => (t.dai - t.nhan) / P))} · số phòng ngủ chỉ từ nhãn ${g.filter(pnNhan).length}`);
}
writeFileSync(new URL("./do-dai-2312.txt", import.meta.url), ra.join("\n") + "\n");
