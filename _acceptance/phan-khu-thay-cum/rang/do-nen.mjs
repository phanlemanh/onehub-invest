// do-nen.mjs — đo nền DA83 trên bản chép DB máy thu ở M5. Chỉ đọc (BEGIN READ ONLY, mỗi câu tối đa 60 giây). Chỉ chạy trên máy phát triển.
// Ra evidence/do-nen.json: danh sách nút phân khu, toà theo nút, tin theo nút, số phân khu của hồ sơ dự án. Không đọc chữ bài, tên hay số người bán.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
const vai = existsSync(`${homedir()}/.config/onehub/hai-may.env`) ? readFileSync(`${homedir()}/.config/onehub/hai-may.env`, "utf8") : "";
if (!/^(export )?VAI=["']?may-phat-trien/m.test(vai)) { console.error("do-nen: không phải máy phát triển, dừng"); process.exit(3); }
const pg = createRequire(new URL("../../../pipeline/", import.meta.url))("pg");
const DB = "oneinvest_may_thu";
const CAU = {
  dau: `SELECT current_database() AS db, now() AS luc, (SELECT max(last_seen) FROM sale_offers) AS tin_moi_nhat, (SELECT count(*)::int FROM asset_nodes) AS nut`,
  loai: `SELECT n.node_type, n.meta ? 's09_cum' AS cum, coalesce((n.meta->>'nghi')::boolean,false) AS nghi, coalesce(p.node_type,'-') AS cha, count(*)::int AS n
           FROM asset_nodes n LEFT JOIN asset_nodes p ON p.id=n.parent_id GROUP BY 1,2,3,4 ORDER BY 1,2,3,4`,
  nut: `WITH RECURSIVE len AS (SELECT id AS goc, id, parent_id, node_type, 0 AS sau FROM asset_nodes WHERE node_type <> 'project'
              UNION ALL SELECT l.goc, n.id, n.parent_id, n.node_type, l.sau+1 FROM len l JOIN asset_nodes n ON n.id=l.parent_id WHERE l.node_type <> 'project' AND l.sau < 10),
          da AS (SELECT DISTINCT ON (goc) goc, id AS du_an FROM len WHERE node_type='project' ORDER BY goc, sau),
          can AS (SELECT building_key, count(*)::int AS n FROM units WHERE status='active' GROUP BY 1),
          t AS (SELECT rb.region_node_id AS nut, count(*)::int AS toa, coalesce(sum(can.n),0)::int AS can, (array_agg(rb.building_name ORDER BY rb.building_name))[1:4] AS vi_du
                  FROM registry_buildings rb LEFT JOIN can USING (building_key) GROUP BY 1)
        SELECT n.id::int, n.node_type, n.name, n.slug, n.aliases, n.parent_id::int, c.name AS cha, c.node_type AS loai_cha, d.name AS du_an, d.id::int AS du_an_id, d.slug AS du_an_slug,
               n.meta->>'s09_cum' AS cum, coalesce((n.meta->>'nghi')::boolean,false) AS nghi, n.catalog_tier, n.dd_field,
               (SELECT array_agg(k ORDER BY k) FROM jsonb_object_keys(n.meta) k) AS khoa_meta, coalesce(t.toa,0) AS toa, coalesce(t.can,0) AS can, t.vi_du,
               (p.project_node_id IS NOT NULL) AS du_an_co_trang
          FROM asset_nodes n LEFT JOIN asset_nodes c ON c.id=n.parent_id LEFT JOIN da ON da.goc=n.id LEFT JOIN asset_nodes d ON d.id=da.du_an
          LEFT JOIN t ON t.nut=n.id LEFT JOIN project_public_profiles p ON p.project_node_id=d.id
         WHERE n.node_type <> 'project' ORDER BY d.id, n.node_type, n.name`,
  ho_so: `SELECT project_node_id::int AS id, slug, name, subzone_count FROM project_public_profiles WHERE subzone_count > 0 ORDER BY 1`,
  so_ho_so: `SELECT count(*)::int AS du_an_co_trang FROM project_public_profiles`,
  tin: `WITH ob AS MATERIALIZED (SELECT offer_id, muc, building_key, subzone_node_id FROM offer_building WHERE status='gan'),
             v AS MATERIALIZED (SELECT building_key, region_node_id FROM v_toa_nut_vung),
             g AS MATERIALIZED (SELECT coalesce(ob.subzone_node_id, v.region_node_id) AS nut, ob.muc, ob.offer_id FROM ob LEFT JOIN v USING (building_key))
        SELECT g.muc, n.id::int AS nut, n.name, count(*)::int AS tin FROM g JOIN asset_nodes n ON n.id=g.nut WHERE n.node_type <> 'project' GROUP BY 1,2,3 ORDER BY 4 DESC`,
  bang: `SELECT to_regclass('danh_ba_so_du_an')::text AS so_du_an, to_regclass('registry_projects')::text AS view_so`,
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
