#!/usr/bin/env node
// dem-so-du-an.mjs — PB41 data-api-du-an-cho-inventory AC-1 (E5): làm tươi sổ dự án trên bản chép DB máy thu rồi so với số đếm viết
// riêng bằng SQL (không gọi tinhSoDuAn). Chỉ chạy trên DB của riêng lượt oneinvest_suite_*; DB khác thoát 2.
//   bash db/db-thu.sh oneinvest_suite_pb41b --chay node pipeline/scripts/dem-so-du-an.mjs --ap
// PB42 du-an-cho-toa-treo-sau AC-7, AC-8 (E8, E12): toà gán bằng SQL đi từ dự án xuống (chiều ngược với mã của sổ); dựng sổ theo luật hai
// cấp cũ trên cùng bản chép trước, rồi làm tươi bằng luật mới và đòi tập dòng đổi đúng bằng DU_AN_DOI.
// --ap: áp db/migrations/180 trước. Không có cờ mà DB chưa áp thì đỏ «chua-ap» (thoát 1). Chỉ in số đếm, không in tên.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

import { lamTuoiSoDuAn } from "../lam-tuoi-so-du-an.mjs";
import { findSourceNames } from "../lib/mask-source-names.mjs";
import { docSourceNameEntries } from "../lib/source-name-entries.mjs";

const URL_DB = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(URL_DB)) {
  console.error("dem-so-du-an: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*");
  process.exit(2);
}
/** Hai dự án có toà treo sâu, đo trên DB máy thu 22/12 (hợp đồng PB42 AC-8). */
const DU_AN_DOI = [1, 16];
const COT_DUOC_DOI = ["building_count", "modified_at", "unit_count"];
const pg = createRequire(new URL("../../app/package.json", import.meta.url))("pg");
const c = new pg.Client({ connectionString: URL_DB });
const mot = async (sql) => (await c.query(sql)).rows[0];
let sai = 0;
const so = (nhan, co, cho) => {
  const dat = Number(co) === Number(cho);
  if (!dat) sai += 1;
  console.log(`${dat ? "đạt" : "SAI"} ${nhan}: sổ ${co} = độc lập ${cho}`);
};

try {
  await c.connect();
  if (process.argv.includes("--ap")) await c.query(readFileSync(new URL("../../db/migrations/180_so_du_an_cong_khai.sql", import.meta.url), "utf8"));
  // Sổ của luật cũ: luật hai cấp bỏ qua toà treo sâu, nên cho bước làm tươi đọc một view tạm che registry_buildings chỉ còn toà hai cấp.
  await c.query(`CREATE TEMP VIEW registry_buildings AS SELECT rb.* FROM public.registry_buildings rb JOIN public.asset_nodes n ON n.id = rb.region_node_id
    LEFT JOIN public.asset_nodes p ON p.id = n.parent_id WHERE n.node_type = 'project' OR (n.node_type = 'subzone' AND p.node_type = 'project')`);
  const che = await mot("SELECT (SELECT count(*) FROM public.registry_buildings) - (SELECT count(*) FROM registry_buildings) AS n");
  const l0 = await lamTuoiSoDuAn({ client: c, neuCuGiay: 0 });
  if (l0.ket !== "da-lam-tuoi") throw new Error(`lượt dựng sổ luật cũ ra «${l0.ket}»`);
  await c.query("DROP VIEW pg_temp.registry_buildings");
  const chup = async () => new Map((await c.query("SELECT * FROM registry_projects")).rows.map((d) => [Number(d.project_node_id), d]));
  const truoc = await chup();
  const l1 = await lamTuoiSoDuAn({ client: c, neuCuGiay: 0 });
  if (l1.ket !== "da-lam-tuoi") throw new Error(`lượt đầu ra «${l1.ket}»`);
  const doi = [...await chup()].flatMap(([id, d]) => {
    const cot = Object.keys(d).filter((k) => JSON.stringify(d[k]) !== JSON.stringify(truoc.get(id)?.[k])).sort();
    return cot.length ? [{ id, cot }] : [];
  }).sort((a, b) => a.id - b.id);
  const tap = (a) => `{${a.join(", ")}}`;
  const datTap = tap(doi.map((d) => d.id)) === tap(DU_AN_DOI);
  if (!datTap) sai += 1;
  console.log(`${datTap ? "đạt" : "SAI"} dòng đổi = ${tap(DU_AN_DOI)}: có ${tap(doi.map((d) => d.id))} (${che.n} toà treo sâu)`);
  const laCot = doi.filter((d) => tap(d.cot) !== tap(COT_DUOC_DOI));
  if (laCot.length) sai += 1;
  console.log(`${laCot.length ? "SAI" : "đạt"} mỗi dòng đổi chỉ khác ${COT_DUOC_DOI.join(", ")}${laCot.map((d) => ` · dự án ${d.id}: ${d.cot.join(", ")}`).join("")}`);

  await c.query(`CREATE TEMP TABLE dl_toa AS
    WITH RECURSIVE xuong AS (
      SELECT p.id AS nut, p.id AS du_an, 0 AS sau FROM asset_nodes p WHERE p.node_type = 'project'
      UNION ALL
      SELECT con.id, x.du_an, x.sau + 1 FROM xuong x JOIN asset_nodes con ON con.parent_id = x.nut AND con.node_type <> 'project' WHERE x.sau < 10)
    SELECT rb.building_key, x.du_an FROM registry_buildings rb LEFT JOIN xuong x ON x.nut = rb.region_node_id`);
  await c.query(`CREATE TEMP TABLE dl_du_an AS
    SELECT p.id FROM asset_nodes p WHERE p.node_type = 'project' AND p.meta ->> 'nghi' IS DISTINCT FROM 'true'
       AND (EXISTS (SELECT 1 FROM dl_toa t WHERE t.du_an = p.id) OR p.id IN (SELECT project_node_id FROM project_public_profiles))`);
  const s = await mot(`SELECT count(*) FILTER (WHERE status = 'active') AS active, count(*) FILTER (WHERE iso_region IS NULL) AS thieu_tinh,
    sum(unit_count) FILTER (WHERE status = 'active') AS can, sum(building_count) FILTER (WHERE status = 'active') AS toa, COALESCE(sum(cardinality(alternate_names)), 0) AS ten_khac FROM registry_projects`);
  so("số dự án active", s.active, (await mot("SELECT count(*) AS n FROM dl_du_an")).n);
  so("dự án thiếu tỉnh", s.thieu_tinh, 0);
  so("tổng căn", s.can, (await mot(`SELECT count(*) AS n FROM units u WHERE u.status = 'active'
    AND EXISTS (SELECT 1 FROM dl_toa t JOIN dl_du_an d ON d.id = t.du_an WHERE t.building_key = u.building_key)`)).n);
  so("tổng toà", s.toa, (await mot("SELECT count(*) AS n FROM dl_toa t JOIN dl_du_an d ON d.id = t.du_an")).n);
  so("tổng toà = toà danh bạ", s.toa, (await mot("SELECT count(*) AS n FROM registry_buildings")).n);
  so("tổng căn = căn đang dùng của toà danh bạ", s.can,
    (await mot("SELECT count(*) AS n FROM units u JOIN registry_buildings rb USING (building_key) WHERE u.status = 'active'")).n);

  const { rows: chu } = await c.query("SELECT unnest(alternate_names || name) AS t FROM registry_projects");
  const nguon = await docSourceNameEntries(c);
  so("tên mang tên nguồn", chu.filter((r) => findSourceNames(r.t, nguon).length).length, 0);
  so("tên trùng mã nguồn sống", (await mot(`SELECT count(*) AS n FROM (SELECT unnest(alternate_names || name) AS t FROM registry_projects) x
    WHERE EXISTS (SELECT 1 FROM registry_aliases a WHERE a.kind = 'ma_nguon' AND a.retired_at IS NULL
      AND upper(btrim(x.t)) IN (upper(btrim(a.value)), upper(btrim(regexp_replace(btrim(a.value), '^du_an/', '', 'i')))))`)).n, 0);
  const l2 = await lamTuoiSoDuAn({ client: c, neuCuGiay: 0 });
  so("dòng đổi ở lượt hai", l2.soDoi ?? -1, 0);
  console.log(`tên khác được giữ ${s.ten_khac} · lượt làm tươi ${l1.giay} s, ${l2.giay} s`);
} catch (e) {
  console.error(`dem-so-du-an: ${e?.message ?? e}`);
  sai += 1;
} finally {
  await c.end().catch(() => {});
}
process.exitCode = sai ? 1 : 0;
