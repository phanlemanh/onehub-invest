// cloud-dn4.mjs — DN4 danh-ba-len-cloud E11 (AC-10): đếm hai phía sau lượt áp (ap.md bước 4), CHỈ ĐỌC cả hai phía.
// Chạy trong lượt áp sau gộp, từ main, dưới khoá s4, khi đã có lời riêng của Mạnh cho phần cloud (ap.md):
//   DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest node _acceptance/danh-ba-len-cloud/probes/cloud-dn4.mjs --cloud
// Máy thu: probes/dem-danh-ba.sql (câu đếm độc lập, giao dịch READ ONLY). Cloud: Management API (khoá ở ~/.oneinvest/cloud.env, không
// in khoá), chỉ câu SELECT. Thử trên DB lượt: --cloud-pg <url> thay Management API bằng một kết nối pg chỉ đọc (lược đồ «cloud» dựng
// bằng probes/dung-cloud-e8.mjs), không gọi cloud.
// So: mười bảng cloud = đếm độc lập (registry_catalog_counts so tổng n theo nguồn); 0 toà L4 trên cloud (khoá toà L4 tính ở máy thu);
// 0 bảng stg_* có dòng trên cloud; nút dự án và phân khu chưa nghỉ hai phía bằng nhau; căn của một dự án chọn sẵn (dự án nhiều căn nhất
// sau khi trừ L4, chọn ở máy thu) bằng nhau hai phía. In cả hai cột. Không in giá trị dòng nào ngoài mã nút của dự án chọn.
// Phần giao diện (mở /ops/registry cloud bằng ego-browser, đăng nhập ops) là bước tay: dòng cuối in số người đọc phải thấy trên trang.
// Mã 0 khi mọi so khớp; 1 khi lệch; 2 khi thiếu đầu vào hay chưa cho phép gọi cloud.
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const goc = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const pg = createRequire(path.join(goc, "pipeline/package.json"))("pg");
const out = (s) => console.log(s);
const argv = process.argv.slice(2);
const cloudPg = argv.includes("--cloud-pg") ? argv[argv.indexOf("--cloud-pg") + 1] : null;
if (!process.env.DATABASE_URL) {
  console.error("cloud-dn4: thiếu DATABASE_URL (DB máy thu, chỉ đọc)");
  process.exit(2);
}
if (!cloudPg && !argv.includes("--cloud")) {
  console.error("cloud-dn4: chỉ gọi cloud khi có --cloud (lượt áp sau gộp, có lời riêng của Mạnh); thử trên DB lượt bằng --cloud-pg <url>");
  process.exit(2);
}

const BANG = ["buildings", "stacks", "units", "registry_object_aliases", "project_link_rules", "project_links", "s08_project_links",
  "s10_project_links", "toa_nut_vung"];
const NGUON_RCC = ["S08", "S09", "S09-quy-du-an", "S09-quy-can", "S09-quy-co-gia"];
const L4 = `SELECT u.building_key FROM units u
  JOIN buildings b ON b.building_key = u.building_key AND b.status = 'active'
  LEFT JOIN v_unit_thuoc_tinh t ON t.unit_key = u.unit_key
 WHERE u.status = 'active' GROUP BY u.building_key
HAVING count(*) FILTER (WHERE t.property_sub_type = 'house') > 0`;
// Nút dự án và phân khu chưa nghỉ — cùng luật đếm đầu cây của app/src/lib/ops/registry/doc.ts.
const NUT = `SELECT count(*) FILTER (WHERE node_type = 'project' AND COALESCE((meta ->> 'nghi')::boolean, false) = false)::int AS du_an,
  count(*) FILTER (WHERE node_type IN ('subzone', 'building') AND COALESCE((meta ->> 'nghi')::boolean, false) = false)::int AS phan_khu
  FROM asset_nodes`;
const canDuAn = (loc) => `WITH RECURSIVE t AS (
  SELECT id AS node_id, id AS anc FROM asset_nodes
  UNION ALL SELECT t.node_id, n.parent_id FROM t JOIN asset_nodes n ON n.id = t.anc WHERE n.parent_id IS NOT NULL
)
SELECT t.anc AS du_an, count(*)::int AS can FROM units u
  JOIN buildings b ON b.building_key = u.building_key
  JOIN t ON t.node_id = b.region_node_id
  JOIN asset_nodes p ON p.id = t.anc AND p.node_type = 'project'
 WHERE u.status = 'active' ${loc}
 GROUP BY t.anc`;
const vanBan = (xs) => `ARRAY[${xs.map((x) => `'${String(x).replace(/'/g, "''")}'`).join(",")}]::text[]`;

const local = new pg.Client({ connectionString: process.env.DATABASE_URL, options: "-c default_transaction_read_only=on" });
await local.connect();
let cloud;
let dongCloud;
if (cloudPg) {
  cloud = new pg.Client({ connectionString: cloudPg, options: "-c default_transaction_read_only=on" });
  await cloud.connect();
  dongCloud = async (sql) => (await cloud.query(sql)).rows;
} else {
  const { mgmtExec } = await import(path.join(goc, "pipeline/sync-cloud.mjs"));
  const env = await readFile(path.join(homedir(), ".oneinvest/cloud.env"), "utf8");
  const token = process.env.SUPABASE_MGMT_TOKEN ?? env.match(/SUPABASE_MGMT_TOKEN=(\S+)/)?.[1];
  if (!token) {
    console.error("cloud-dn4: thiếu SUPABASE_MGMT_TOKEN trong ~/.oneinvest/cloud.env");
    process.exit(2);
  }
  const exec = mgmtExec(token);
  // Management API trả dòng của câu cuối; mọi câu gửi đi ở đây là một SELECT đơn.
  dongCloud = async (sql) => exec(sql).then((r) => (Array.isArray(r) ? r : []));
}

let ma = 0;
const so = (ten, a, b) => {
  const lech = a === b ? 0 : 1;
  if (lech) ma = 1;
  out(`  ${ten} · ${a ?? "thiếu"} · ${b ?? "thiếu"} · ${lech ? "LỆCH" : "khớp"}`);
};
try {
  const sql = await readFile(path.join(goc, "_acceptance/danh-ba-len-cloud/probes/dem-danh-ba.sql"), "utf8");
  const kq = await local.query(sql);
  const dem = Object.fromEntries(((Array.isArray(kq) ? kq : [kq]).find((r) => r.command === "SELECT")?.rows ?? [])
    .map((r) => [r.bang, Number(r.n)]));
  const l4 = (await local.query(L4)).rows.map((r) => r.building_key);
  const [nutMay] = (await local.query(NUT)).rows;
  const chon = (await local.query(`${canDuAn(`AND u.building_key NOT IN (${L4})`)} ORDER BY can DESC, du_an LIMIT 1`)).rows[0];

  const demCloud = Object.fromEntries((await dongCloud(BANG.map((b) => `SELECT '${b}' AS bang, count(*)::int AS n FROM ${b}`)
    .join(" UNION ALL "))).map((r) => [r.bang, Number(r.n)]));
  const rcc = Object.fromEntries((await dongCloud("SELECT source, sum(n)::int AS n FROM registry_catalog_counts GROUP BY source"))
    .map((r) => [r.source, Number(r.n)]));
  const [{ n: l4Cloud }] = await dongCloud(`SELECT count(*)::int AS n FROM buildings WHERE building_key = ANY(${vanBan(l4)})`);
  const stg = (await dongCloud(`SELECT table_name AS t FROM information_schema.tables
    WHERE table_schema = current_schema() AND table_name LIKE 'stg\\_%' ORDER BY 1`)).map((r) => r.t);
  const stgCoDong = stg.length
    ? (await dongCloud(stg.map((t) => `SELECT '${t}' AS t, EXISTS (SELECT 1 FROM ${t}) AS co`).join(" UNION ALL ")))
      .filter((r) => r.co === true || r.co === "t").map((r) => r.t)
    : [];
  const [nutCloud] = await dongCloud(NUT);
  const canCloud = chon ? (await dongCloud(`${canDuAn(`AND t.anc = ${Number(chon.du_an)}`)}`))[0]?.can ?? 0 : null;

  out("cloud-dn4: bảng · máy thu (đếm độc lập) · cloud · kết");
  for (const b of BANG) so(b, dem[b === "registry_object_aliases" ? "registry_aliases" : b], demCloud[b]);
  for (const n of NGUON_RCC) so(`registry_catalog_counts tổng n ${n}`, dem[`rcc_n_${n}`], rcc[n] ?? 0);
  so("toà L4 trên cloud", 0, Number(l4Cloud));
  out(`  bảng stg_* có dòng trên cloud: ${stgCoDong.length} (trong ${stg.length} bảng stg_*)${stgCoDong.length ? ` — ${stgCoDong.join(", ")}` : ""}`);
  if (stgCoDong.length) ma = 1;
  so("nút dự án chưa nghỉ", nutMay.du_an, Number(nutCloud?.du_an));
  so("nút phân khu chưa nghỉ", nutMay.phan_khu, Number(nutCloud?.phan_khu));
  if (chon) so(`căn của dự án nút ${chon.du_an} (nhiều căn nhất sau khi trừ L4)`, chon.can, Number(canCloud));
  out(`cloud-dn4: bước tay — mở /ops/registry trên cloud (ego-browser, phiên ops): đầu cây phải ghi ${nutCloud?.du_an} dự án, ` +
    `${nutCloud?.phan_khu} phân khu; trang nút ${chon?.du_an ?? "—"} phải đếm ${canCloud ?? "—"} căn`);
  out(`cloud-dn4: ${ma === 0 ? "ĐẠT" : "ĐỎ"}`);
} finally {
  await local.end();
  if (cloud) await cloud.end();
}
process.exit(ma);
