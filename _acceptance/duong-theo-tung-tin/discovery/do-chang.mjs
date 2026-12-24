// PL22: từng chặng từ lúc bài S03 vào máy tới lúc tin hiện trên cổng và API, và mô phỏng các phương án trên cùng các tin.
// Chạy qua do.sh (bản chép riêng trên M5). CHỈ ĐỌC. Phép dựng mốc lấy từ do-hien-2312.mjs của TT2. Chỉ in số đếm và phút.
// luot-sync-2512.txt: giờ bắt đầu, giờ xong từng lượt đồng bộ cloud, rút từ nhật ký máy thu lúc 03:28 25/12.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const pg = createRequire(new URL("../../../pipeline/package.json", import.meta.url))("pg");
const P = 60e3, VN = 7 * 3600e3, TU = "2026-12-18T00:00:00+07:00", DEN = "2026-12-25T00:00:00+07:00";
const ngay = (t) => new Date(+t + VN).toISOString().slice(0, 10), gio = (t) => new Date(+t + VN).getUTCHours();
const q = (a, p) => { const s = a.filter((x) => x != null && !Number.isNaN(x)).sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.ceil(s.length * p) - 1)].toFixed(1) : "-"; };
const pp = (a) => `${q(a, .5)} / ${q(a, .9)} / ${q(a, .95)}`;
const sync = readFileSync(new URL("./luot-sync-2512.txt", import.meta.url), "utf8").trim().split("\n").map((l) => l.split(" ").map((x) => Date.parse(x))).sort((a, b) => a[0] - b[0]);
const len = (t) => sync.find((s) => s[0] >= t)?.[1] ?? null;
const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
await c.query("BEGIN READ ONLY");
const HIEN = `coalesce(kind IN ('sale','rent_lt') AND property_type IS NOT NULL AND property_type <> 'unknown' AND price_vnd > 0
  AND (area_m2 > 0 OR EXISTS (SELECT 1 FROM offer_area_band b WHERE b.offer_id = o.offer_id)) AND area_id IS NOT NULL
  AND (kind <> 'sale' OR price_vnd >= 500000000) AND (kind <> 'rent_lt' OR (price_vnd >= 500000 AND price_vnd < 500000000)), false)`;
const { rows: tin } = await c.query(`
  WITH o AS MATERIALIZED (SELECT o.*, ${HIEN} AS hien_duoc FROM sale_offers o WHERE source = 'S03' AND first_seen >= $1::timestamptz - interval '1 day')
  SELECT o.offer_id, o.post_ids, o.hien_duoc, o.kind, o.property_type, o.price_vnd, o.area_id, coalesce(o.area_m2, 0) <= 0 AS thieu_m2,
         (o.offer_id IN (SELECT offer_id FROM s03_image_offer_ids)) AS chi_anh, p.m0, p.m1
    FROM o CROSS JOIN LATERAL (SELECT min(z.posted_at) m0, (array_agg(z.captured_at ORDER BY z.posted_at NULLS LAST, z.captured_at))[1] m1 FROM stg_zalo_posts z WHERE z.post_id = ANY(o.post_ids)) p
   WHERE p.m0 >= $1 AND p.m0 < $2`, [TU, DEN]);
const bai = [...new Set(tin.flatMap((t) => t.post_ids))];
const { rows: pb } = await c.query(`SELECT substr(subject_key, 5) AS post, field, coalesce(rule_id, method) AS luat, min(created_at) AS luc FROM field_assertions WHERE subject_key = ANY($1) GROUP BY 1, 2, 3`, [bai.map((x) => "S03:" + x)]);
const { rows: [ph] } = await c.query(`SELECT count(DISTINCT post_id)::int bai, count(DISTINCT snapshot_id)::int lo FROM stg_zalo_posts WHERE posted_at >= $1 AND posted_at < $2 AND agent_id IS DISTINCT FROM 'apify-facebook'`, [TU, DEN]);
const { rows: gioBai } = await c.query(`SELECT extract(hour FROM posted_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::int h, count(DISTINCT post_id)::int n FROM stg_zalo_posts WHERE posted_at >= $1 AND posted_at < $2 AND agent_id IS DISTINCT FROM 'apify-facebook' GROUP BY 1 ORDER BY 1`, [TU, DEN]);
const { rows: dangLai } = await c.query(`SELECT count(*)::int n, count(*) FILTER (WHERE cu)::int cu FROM (SELECT p.post_id, bool_or(o.first_seen < p.m - interval '1 minute') cu FROM (SELECT post_id, min(posted_at) m FROM stg_zalo_posts WHERE posted_at >= $1 AND posted_at < $2 AND agent_id IS DISTINCT FROM 'apify-facebook' GROUP BY 1) p JOIN sale_offers o ON o.source = 'S03' AND o.post_ids @> ARRAY[p.post_id] GROUP BY 1) x`, [TU, DEN]).catch((e) => ({ rows: [{ n: e.message, cu: 0 }] }));
await c.query("ROLLBACK"); await c.end();
const pbCua = Map.groupBy(pb, (r) => r.post);
const som = (ds) => (ds.length ? Math.min(...ds.map((r) => +r.luc)) : null);
for (const t of tin) {
  const ds = t.post_ids.flatMap((x) => pbCua.get(x) ?? []); t.m0 = +t.m0; t.m1 = Math.max(+t.m0, +t.m1); t.ngay = ngay(t.m0);
  t.tao = som(ds); const pt = som(ds.filter((r) => r.field === "property_type")), kv = som(ds.filter((r) => r.field === "area_id"));
  t.dai = t.thieu_m2 ? som(ds.filter((r) => r.field === "living_area" && /^dtsr-/.test(r.luat ?? ""))) : 0;
  t.du = t.tao == null || t.dai == null ? null : Math.max(t.tao, pt ?? 0, kv ?? 0, t.dai); t.hien = t.du == null ? null : len(t.du);
}
console.log(`cửa sổ 18–24/12 giờ VN · bài vào máy ${ph.bai} trong ${ph.lo} lô · bài nằm trong tin sống ${dangLai[0].n}, trong đó bài đăng lại của tin đã có ${dangLai[0].cu}`);
console.log(`bài theo giờ VN (cả 7 ngày): ${gioBai.map((r) => `${r.h}h ${r.n}`).join(" · ")}`);
const chu = tin.filter((t) => !t.chi_anh), hd = chu.filter((t) => t.hien_duoc && t.du != null);
console.log(`tin S03 mới, đang sống: ${tin.length} · chỉ có ảnh ${tin.length - chu.length} · tin chữ hiện được ${hd.length} (có m² ${hd.filter((t) => !t.thieu_m2).length}, chỉ có dải ${hd.filter((t) => t.thieu_m2).length}) · chưa đủ trường ${chu.length - chu.filter((t) => t.hien_duoc).length}`);
const kh = chu.filter((t) => !t.hien_duoc), thieu = (f) => kh.filter(f).length;
console.log(`  chưa đủ vì (một tin có thể thiếu nhiều ô): loại hình ${thieu((t) => !t.property_type || t.property_type === "unknown")} · giá ${thieu((t) => !(t.price_vnd > 0))} · diện tích ${thieu((t) => t.thieu_m2)} · phường ${thieu((t) => !t.area_id)}`);
const x = hd.filter((t) => t.hien != null);
console.log(`\n[1] THẬT, phút, p50 / p90 / p95`);
const dong = (ten, ds) => console.log(`${ten} n ${ds.length} | cả đường ${pp(ds.map((t) => (t.hien - t.m0) / P))} | gom ${pp(ds.map((t) => (t.m1 - t.m0) / P))} | nạp, dựng tin ${pp(ds.map((t) => (t.tao - t.m1) / P))} | bổ sung trường ${pp(ds.map((t) => (t.du - t.tao) / P))} | lên cloud ${pp(ds.map((t) => (t.hien - t.du) / P))}`);
for (const [d, ds] of [...Map.groupBy(x, (t) => t.ngay)].sort()) dong(d, ds);
const ngayGio = (t) => gio(t.m0) >= 7 && gio(t.m0) < 22, ngay3 = x.filter((t) => t.ngay >= "2026-12-22");
dong("7 ngày", x); dong("22–24/12", ngay3); dong("  có m²", ngay3.filter((t) => !t.thieu_m2)); dong("  chỉ có dải", ngay3.filter((t) => t.thieu_m2)); dong("  vào 07–22h", ngay3.filter(ngayGio)); dong("  vào 22–07h", ngay3.filter((t) => !ngayGio(t)));
console.log(`tin hiện được mà lượt đồng bộ chưa tới: ${hd.length - x.length}`);
console.log(`bổ sung trường quá 5 phút, 22–24/12: ${ngay3.filter((t) => t.du - t.tao > 5 * P).length} trên ${ngay3.length}`);
console.log(`\n[2] MÔ PHỎNG trên tin 22–24/12 (n ${ngay3.length}), phút, p50 / p90 / p95; tin phải chờ bổ sung trường quá 5 phút giữ nguyên quãng chờ thật`);
const len2 = (t, nhip, giay) => { const b = Math.ceil(giay * 1000 / (nhip * P)) * nhip * P; return Math.ceil(t / b) * b + giay * 1000; };
// lượt nạp hẹn mỗi `nhip` phút, chạy `giay` giây tới lúc tin đủ trường; `dem` = chạy cả 22–07h, không thì tin ngoài giờ giữ mốc thật
const nap = (t, nhip, giay, dem) => { const bs = t.du - t.tao > 5 * P ? t.du - t.tao : 0; return !dem && !ngayGio({ m0: t.m1 }) ? t.du : len2(t.m1, nhip, giay) + bs; };
const PA = [
  ["HT85, hẹn 15′, 60 s", (t) => len2(t.du, 15, 60)], ["HT85, hẹn 15′, 130 s", (t) => len2(t.du, 15, 130)], ["HT85, hẹn 2′, 60 s", (t) => len2(t.du, 2, 60)], ["HT85, hẹn 2′, 130 s", (t) => len2(t.du, 2, 130)],
  ["nạp như nay, đồng bộ nối ngay sau dựng tin 60 s", (t) => t.du + 60e3 + 360e3],
];
for (const dem of [false, true]) for (const n of [15, 5, 3, 2, 1]) PA.push([`làn nhanh ${n}′, nạp 60 s + đẩy 30 s${dem ? ", cả đêm" : ""}`, (t) => (nap(t, n, 60, dem) === t.du && !dem ? len2(t.du, 15, 60) : nap(t, n, 60, dem) + 30e3)]);
for (const [n, a, b] of [[2, 30, 15], [2, 100, 60], [5, 120, 60]]) PA.push([`làn nhanh ${n}′, nạp ${a} s + đẩy ${b} s, cả đêm`, (t) => nap(t, n, a, true) + b * 1000]);
for (const n of [15, 5, 2]) PA.push([`làn nhanh ${n}′ nạp 60 s cả đêm, lên cloud bằng HT85 hẹn 15′ 60 s`, (t) => len2(nap(t, n, 60, true), 15, 60)]);
for (const [ten, f] of PA) { const s = (ds) => pp(ds.map((t) => (f(t) - t.m0) / P)); console.log(`${ten}: ${s(ngay3)} | có m² ${s(ngay3.filter((t) => !t.thieu_m2))} | vào 07–22h ${s(ngay3.filter(ngayGio))}`); }
