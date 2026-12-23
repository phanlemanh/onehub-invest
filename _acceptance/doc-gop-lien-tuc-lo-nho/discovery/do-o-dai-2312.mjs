// Rủi ro ô dải diện tích nằm sát ngưỡng chặn (HT64): bao nhiêu tin đang hiện chỉ nhờ ô, tỉ lệ trúng từng lượt. CHỈ ĐỌC, in số đếm.
//   bash db/db-thu.sh oneinvest_suite_tt2h --chay node _acceptance/doc-gop-lien-tuc-lo-nho/discovery/do-o-dai-2312.mjs
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
const pg = createRequire(new URL("../../../pipeline/package.json", import.meta.url))("pg");
const ra = [], in1 = (x) => { ra.push(x); console.log(x); }, pt = (a, b) => (100 * a / b).toFixed(1) + "%";
const gioVN = (t) => new Date(+t + 7 * 3600e3).toISOString().slice(5, 16).replace("T", " ");
const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
await c.query("BEGIN READ ONLY"); await c.query("SET LOCAL statement_timeout = '50s'");
// cổng chỉ hiện tin thấy trong 30 ngày; «bây giờ» là giờ cuối của bản chép
const HIEN = `o.last_seen >= (SELECT max(created_at) FROM field_assertions WHERE subject_key LIKE 'S03:%') - interval '30 days' AND o.price_vnd > 0 AND o.area_id IS NOT NULL AND o.property_type IS NOT NULL AND o.property_type <> 'unknown' AND o.kind IN ('sale','rent_lt') AND (o.kind <> 'sale' OR o.price_vnd >= 500000000) AND (o.kind <> 'rent_lt' OR (o.price_vnd >= 500000 AND o.price_vnd < 500000000)) AND o.offer_id NOT IN (SELECT offer_id FROM s03_image_offer_ids)`;
in1("bản chép tới: " + (await c.query("SELECT max(created_at) t FROM field_assertions WHERE subject_key LIKE 'S03:%'")).rows.map((r) => gioVN(r.t)));
in1("[1] tin có dải theo ô: có dải / đang hiện trên cổng nhờ dải");
for (const r of (await c.query(`SELECT o.kind || ':' || b.muc AS o, count(*)::int n, count(*) FILTER (WHERE ${HIEN})::int h FROM offer_area_band b JOIN sale_offers o USING (offer_id) GROUP BY 1 ORDER BY 1`)).rows) in1(`${r.o}: ${r.n} / ${r.h}`);
const { rows: [t] } = await c.query(`SELECT count(*) FILTER (WHERE o.source='S03')::int s03, count(*) FILTER (WHERE o.source='S03' AND o.kind='rent_lt')::int thue, count(*) FILTER (WHERE o.kind='rent_lt')::int thue_moi, count(*)::int moi FROM sale_offers o WHERE ${HIEN} AND (o.area_m2 > 0 OR EXISTS (SELECT 1 FROM offer_area_band b WHERE b.offer_id=o.offer_id))`);
in1(`mẫu số, tin hiện được: S03 ${t.s03} (cho thuê ${t.thue}) · mọi nguồn ${t.moi} (cho thuê ${t.thue_moi})`);
const { rows: so } = await c.query("SELECT at, detail FROM ops_audit WHERE actor='machine:dien-tich-suy-ra' AND at >= '2026-12-20T17:00:00Z' ORDER BY at");
await c.query("ROLLBACK"); await c.end();
in1(`\n[2] tỉ lệ trúng từng lượt, ${so.length} lượt từ 21/12 00h`);
const o = new Map(); for (const r of so) for (const b of r.detail?.bang ?? []) { const k = b.kind + ":" + b.muc; if (!o.has(k)) o.set(k, []); o.get(k).push({ at: r.at, n: Number(b.n_thu), t: Number(b.trung), chan: (r.detail.chan ?? []).some((x) => x.o === k), rem: r.detail.remaining }); }
for (const [k, ds] of [...o].sort()) { const cu = ds.at(-1), tl = ds.map((d) => d.t / d.n); in1(`${k}: nay ${cu.t}/${cu.n} = ${pt(cu.t, cu.n)}${cu.chan ? " ĐANG CHẶN" : ""} · thấp nhất ${(100 * Math.min(...tl)).toFixed(1)}% · cao nhất ${(100 * Math.max(...tl)).toFixed(1)}% · số lần đổi chặn/mở ${ds.filter((d, i) => i && d.chan !== ds[i - 1].chan).length} · thêm bao nhiêu tin trượt liên tiếp thì < 80%: ${Math.max(0, Math.floor(cu.t / 0.8 - cu.n) + 1)}`); }
in1("\n[3] ô rent_lt:phan_khu, các lượt mà số đổi");
let tr = ""; for (const d of o.get("rent_lt:phan_khu") ?? []) { const s = `${d.t}/${d.n}`; if (s !== tr) in1(`${gioVN(d.at)} ${s} = ${pt(d.t, d.n)}${d.chan ? " chặn" : " mở"} · tin có dải mọi ô ${d.rem}`); tr = s; }
writeFileSync(new URL("./do-o-dai-2312.txt", import.meta.url), ra.join("\n") + "\n");
