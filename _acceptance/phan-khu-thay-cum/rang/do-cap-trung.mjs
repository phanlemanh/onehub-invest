// do-cap-trung.mjs — hai nút cùng khoá tên có phải một nhóm toà không, và các nút lạ là gì. Chỉ đọc, bản chép ở M5.
// In số đếm, tên toà, dạng mã căn (chữ số thay bằng 9); không in mã căn, tin, người bán. Ra evidence/do-cap-trung.json.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
if (!/^(export )?VAI=["']?may-phat-trien/m.test(readFileSync(`${homedir()}/.config/onehub/hai-may.env`, "utf8"))) { console.error("do-cap-trung: không phải máy phát triển, dừng"); process.exit(3); }
const pg = createRequire(new URL("../../../pipeline/", import.meta.url))("pg");
const NUT = [389, 48, 411, 406, 409, 412, 421, 419, 398, 42, 390, 399, 393, 396, 428, 432, 425];
const CAU = {
  cot: [`SELECT table_name, array_agg(column_name::text ORDER BY ordinal_position) AS cot FROM information_schema.columns WHERE table_schema='public' AND table_name IN ('units','buildings','registry_units','v_toa_nut_vung') GROUP BY 1`, []],
  toa: [`WITH v AS MATERIALIZED (SELECT building_key, region_node_id, nguon FROM v_toa_nut_vung WHERE region_node_id = ANY($1)),
              u AS MATERIALIZED (SELECT u.building_key, u.unit_key FROM units u JOIN v USING (building_key) WHERE u.status='active'),
              m AS (SELECT u.building_key, regexp_replace(a.value, '[0-9]', '9', 'g') AS dang, count(*)::int AS n FROM u JOIN registry_aliases a ON a.object_key=u.unit_key AND a.kind='ten' AND a.retired_at IS NULL GROUP BY 1,2)
         SELECT v.region_node_id::int AS nut, v.nguon, b.status, (SELECT array_agg(DISTINCT a.value) FROM registry_aliases a WHERE a.object_key=v.building_key AND a.kind='ten' AND a.retired_at IS NULL) AS ten_toa,
                (SELECT count(*)::int FROM u WHERE u.building_key=v.building_key) AS can,
                (SELECT jsonb_object_agg(dang, n) FROM (SELECT dang, n FROM m WHERE m.building_key=v.building_key ORDER BY n DESC LIMIT 6) q) AS dang_ma
           FROM v JOIN buildings b USING (building_key) ORDER BY 1, 4`, [NUT]],
  loai: [`WITH v AS MATERIALIZED (SELECT building_key, region_node_id FROM v_toa_nut_vung WHERE region_node_id = ANY($1) AND region_node_id <> ALL('{42,48}'))
         SELECT v.region_node_id::int AS nut, coalesce(to_jsonb(r)->>'property_sub_type', to_jsonb(r)->>'property_type', '-') AS loai, count(*)::int AS can FROM v JOIN registry_units r USING (building_key) GROUP BY 1,2 ORDER BY 1,3 DESC`, [NUT]],
  tin_cong_khai: [`WITH ob AS MATERIALIZED (SELECT offer_id, subzone_node_id FROM offer_building WHERE status='gan' AND muc='vung')
         SELECT n.id::int AS nut, n.name, o.source, count(*)::int AS tin, count(*) FILTER (WHERE o.last_seen > now() - interval '45 days')::int AS moi_45_ngay
           FROM ob JOIN asset_nodes n ON n.id = ob.subzone_node_id JOIN sale_offers o USING (offer_id)
          WHERE o.kind IN ('sale','rent_lt') AND o.property_type IS NOT NULL AND o.property_type <> 'unknown' AND o.price_vnd > 0 AND o.area_id IS NOT NULL AND o.source NOT IN ('S02','S08') GROUP BY 1,2,3 ORDER BY 1`, []],
};
const ra = {};
await Promise.all(Object.entries(CAU).map(async ([ten, [sql, ts]]) => {
  const c = new pg.Client({ connectionString: "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_may_thu" });
  await c.connect();
  try { await c.query("BEGIN READ ONLY"); await c.query("SET LOCAL statement_timeout='60s'"); ra[ten] = (await c.query(sql, ts)).rows; }
  catch (e) { ra[ten] = { loi: e.message }; process.exitCode = 1; }
  finally { await c.query("ROLLBACK").catch(() => {}); await c.end(); }
}));
mkdirSync(new URL("../evidence/", import.meta.url), { recursive: true });
writeFileSync(new URL("../evidence/do-cap-trung.json", import.meta.url), JSON.stringify(ra, null, 1) + "\n");
for (const [k, v] of Object.entries(ra)) console.log(k, Array.isArray(v) ? `${v.length} dòng` : v.loi);
