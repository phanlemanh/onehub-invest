#!/usr/bin/env node
// dem-so-du-an.mjs — PB41 data-api-du-an-cho-inventory AC-1 (E5): làm tươi sổ dự án trên bản chép DB máy thu rồi so với số đếm viết
// riêng bằng SQL (không gọi tinhSoDuAn). Chỉ chạy trên DB của riêng lượt oneinvest_suite_*; DB khác thoát 2.
//   bash db/db-thu.sh oneinvest_suite_pb41b --chay node pipeline/scripts/dem-so-du-an.mjs --ap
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
  const l1 = await lamTuoiSoDuAn({ client: c, neuCuGiay: 0 });
  if (l1.ket !== "da-lam-tuoi") throw new Error(`lượt đầu ra «${l1.ket}»`);

  await c.query(`CREATE TEMP TABLE dl_toa AS
    SELECT rb.building_key, COALESCE(d.id, k.parent_id) AS du_an FROM registry_buildings rb
      LEFT JOIN asset_nodes d ON d.id = rb.region_node_id AND d.node_type = 'project'
      LEFT JOIN asset_nodes k ON k.id = rb.region_node_id AND k.node_type = 'subzone'`);
  await c.query(`CREATE TEMP TABLE dl_du_an AS
    SELECT p.id FROM asset_nodes p WHERE p.node_type = 'project' AND p.meta ->> 'nghi' IS DISTINCT FROM 'true'
       AND (EXISTS (SELECT 1 FROM dl_toa t WHERE t.du_an = p.id) OR p.id IN (SELECT project_node_id FROM project_public_profiles))`);
  const s = await mot(`SELECT count(*) FILTER (WHERE status = 'active') AS active, count(*) FILTER (WHERE iso_region IS NULL) AS thieu_tinh,
    sum(unit_count) AS can, sum(building_count) AS toa, COALESCE(sum(cardinality(alternate_names)), 0) AS ten_khac FROM registry_projects`);
  so("số dự án active", s.active, (await mot("SELECT count(*) AS n FROM dl_du_an")).n);
  so("dự án thiếu tỉnh", s.thieu_tinh, 0);
  so("tổng căn", s.can, (await mot(`SELECT count(*) AS n FROM units u WHERE u.status = 'active'
    AND EXISTS (SELECT 1 FROM dl_toa t JOIN dl_du_an d ON d.id = t.du_an WHERE t.building_key = u.building_key)`)).n);
  so("tổng toà", s.toa, (await mot("SELECT count(*) AS n FROM dl_toa t JOIN dl_du_an d ON d.id = t.du_an")).n);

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
