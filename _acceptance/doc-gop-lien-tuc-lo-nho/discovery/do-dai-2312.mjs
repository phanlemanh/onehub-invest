// TT2 — tin S03 chỉ hiện nhờ dải diện tích: dải tới lúc nào, nhờ nhãn đọc gộp hay luật khác. CHỈ ĐỌC, in số đếm.
//   bash db/db-thu.sh oneinvest_suite_tt2h --chay node _acceptance/doc-gop-lien-tuc-lo-nho/discovery/do-dai-2312.mjs
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
const pg = createRequire(new URL("../../../pipeline/package.json", import.meta.url))("pg");
const ra = [], in1 = (x) => { ra.push(x); console.log(x); };
const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
await c.query("BEGIN READ ONLY"); await c.query("SET LOCAL statement_timeout = '100s'");
const { rows: dau } = await c.query("SELECT subject_key k, min(created_at) luc FROM field_assertions WHERE field='living_area' AND rule_id LIKE 'dtsr-%' AND subject_key LIKE 'S03:%' GROUP BY 1");
const gioVN = (t) => new Date(+t + 7 * 3600e3).toISOString().slice(5, 13).replace("T", " ") + "h";
in1("[a] bài nhận dải lần đầu theo giờ VN, từ 14/12 (chỉ in giờ có ≥ 150 bài)");
for (const [g, n] of [...Map.groupBy(dau.filter((r) => +r.luc >= Date.parse("2026-12-14T00:00:00+07:00")), (r) => gioVN(r.luc))].map(([g, x]) => [g, x.length]).filter((x) => x[1] >= 150).sort()) in1(g + ": " + n);
in1("[b] sổ lượt ghi dải (ops_audit) 21–22/12: lượt đổi ô chặn, hoặc số tin có dải đổi từ 100 trở lên");
const { rows: so } = await c.query("SELECT at, detail FROM ops_audit WHERE actor='machine:dien-tich-suy-ra' AND at >= '2026-12-20T17:00:00Z' AND at < '2026-12-22T17:00:00Z' ORDER BY at");
const chuChan = (d) => (d?.chan ?? []).map((x) => x.o + " " + x.trung + "/" + x.n + " " + (x.ly_do ?? "")).sort().join("; ") || "không ô nào";
const oChan = (d) => (d?.chan ?? []).map((x) => x.o).sort().join(",");
let truoc = null, con = null, dem = 0;
for (const r of so) { const ch = oChan(r.detail), n = Number(r.detail?.remaining ?? NaN); if (truoc === null || ch !== truoc || Math.abs(n - con) >= 100) { if (dem++ < 16) in1(gioVN(r.at) + " tin có dải " + (con ?? "-") + " → " + n + " · chặn: " + chuChan(r.detail)); } truoc = ch; con = n; }
in1("số lượt trong sổ: " + so.length + " · khoá detail: " + Object.keys(so[0]?.detail ?? {}).join(","));
const { rows: tin } = await c.query("SELECT o.offer_id, o.post_ids FROM sale_offers o JOIN offer_area_band b USING (offer_id) WHERE o.source='S03' AND o.kind IN ('sale','rent_lt') AND o.first_seen >= '2026-12-16T00:00:00+07:00' AND o.price_vnd > 0 AND o.area_id IS NOT NULL AND o.property_type IS NOT NULL AND o.property_type <> 'unknown' AND (o.kind <> 'sale' OR o.price_vnd >= 500000000) AND (o.kind <> 'rent_lt' OR (o.price_vnd >= 500000 AND o.price_vnd < 500000000)) AND o.offer_id NOT IN (SELECT offer_id FROM s03_image_offer_ids)");
const bai = [...new Set(tin.flatMap((t) => t.post_ids))];
const { rows: pb } = await c.query("SELECT substr(subject_key,5) post, field f, coalesce(rule_id,method) l, evidence->>'nguon_o' n, min(created_at) t FROM field_assertions WHERE subject_key = ANY($1) GROUP BY 1,2,3,4", [bai.map((x) => "S03:" + x)]);
const { rows: nh } = await c.query("SELECT post_id, min(labeled_at) luc FROM silver_labels WHERE source_code='S03' AND prompt_version='dg3-s03-v3' AND json_ok AND post_id = ANY($1) GROUP BY 1", [bai]);
await c.query("ROLLBACK"); await c.end();
const pbCua = Map.groupBy(pb, (r) => r.post), nhCua = new Map(nh.map((r) => [r.post_id, +r.luc])), som = (d) => (d.length ? Math.min(...d) : null);
const rows = tin.map((t) => { const ds = t.post_ids.flatMap((x) => pbCua.get(x) ?? []); return { tao: som(ds.map((r) => +r.t)), dai: som(ds.filter((r) => r.f === "living_area" && /^dtsr-/.test(r.l)).map((r) => +r.t)), nhan: som(t.post_ids.map((x) => nhCua.get(x)).filter(Boolean)), g: ds.filter((r) => ["universal_property_id", "subzone_node_id", "stack_id", "bedrooms_total"].includes(r.f)).map((r) => ({ ...r, t: new Date(r.t).toISOString() })) }; }).filter((t) => t.dai != null);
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
