#!/usr/bin/env node
// do-gan-tin-cloud.mjs — VT1 gan-tin-len-cloud: đếm tin theo mức gắn danh bạ, MỘT hàm đếm dùng chung cho máy thu và cloud (E1, E8, E9).
// Tập đếm chung: tin sống của sale_offers (đúng tập sync-cloud chép, bảng con của tin sống), trừ tin S03 đọc từ ảnh khi DB có view
// s03_image_offer_ids (GT9). Hai kiểu đếm: cộng dồn «có ít nhất mức X» (theo cột có giá trị) và loại trừ theo `muc` (mức sâu nhất).
//   --chi-may-thu --doi-chieu   máy thu, REPEATABLE READ READ ONLY: offer_registry_link so với đếm thẳng ba view gắn gốc; lệch → thoát 1
//       [--chua-ap]             148 chưa áp: đếm bằng thân view trong tệp migration (vẫn chỉ đọc)
//       [--thu-pha]             chiều đỏ: đếm trên bản đột biến của view (thả status='gan' ở phần toà), phải ra lệch có tên
//   --kho-doi-chieu             lượt khô sync-cloud trên máy thu (không gọi cloud), so số dòng payload hai bảng với hàm đếm chung
//   --hai-phia                  (Task 4, chỉ ở lượt áp sau lời Mạnh) máy thu và cloud cùng hàm đếm, cloud chỉ SELECT trong BEGIN READ ONLY
// Chỉ in số đếm, không in giá trị ô.
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { PROPERTY_TYPE } from "../lib/vocab.generated.mjs";

export const MUC = ["du_an", "phan_khu", "toa", "truc", "can"];
// Cộng dồn theo cột: tin «có ít nhất mức X» là tin có cột của mức X (toà có UPI, trục có stack_key…), không suy theo thứ bậc.
const COT_MUC = { du_an: "project_node_id", phan_khu: "subzone_node_id", toa: "universal_property_id", truc: "stack_key", can: "unit_key" };
const q = (id) => `"${String(id).replace(/"/g, '""')}"`;

/** Tập đếm chung — tin sống, trừ tin đọc từ ảnh khi có view của GT9. */
export const tapSql = ({ coAnh }) =>
  `SELECT offer_id FROM sale_offers${coAnh ? " WHERE offer_id NOT IN (SELECT offer_id FROM s03_image_offer_ids)" : ""}`;

/** Dò view tin ảnh của GT9 trên chính DB sắp đếm (cùng luật locTinAnh của sync-cloud). */
export async function coTinAnh(query) {
  const [r] = await query(`SELECT to_regclass('s03_image_offer_ids') IS NOT NULL AS ok`);
  return r?.ok === true;
}

/**
 * Đếm theo mức trên quan hệ gắn (mặc định bảng/view `offer_registry_link`) — một câu, chạy được ở máy thu lẫn cloud.
 * @param {(sql: string) => Promise<any[]>} query
 * @param {{ coAnh: boolean, nguon?: string }} o  nguon: tên quan hệ hoặc «(SELECT …)» (lối phá thử)
 */
export async function demTheoMuc(query, { coAnh, nguon = "offer_registry_link", bangToa = "registry_buildings" }) {
  const cong = MUC.map((m) => `count(*) FILTER (WHERE l.${q(COT_MUC[m])} IS NOT NULL)::int AS ${q(`c_${m}`)}`).join(", ");
  const tru = MUC.map((m) => `count(*) FILTER (WHERE l.muc = '${m}')::int AS ${q(`t_${m}`)}`).join(", ");
  const [r] = await query(`WITH tap AS (${tapSql({ coAnh })}), l AS (SELECT l.* FROM ${nguon} l JOIN tap USING (offer_id))
    SELECT ${cong}, ${tru}, count(*) FILTER (WHERE l.xung_dot)::int AS xung_dot, count(*)::int AS dong,
      (SELECT count(*) FROM l LEFT JOIN ${bangToa} b ON b.universal_property_id = l.universal_property_id
        WHERE l.universal_property_id IS NOT NULL AND b.building_key IS NULL)::int AS mo_coi_upi,
      (SELECT count(*) FROM l WHERE (l.project_node_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM asset_nodes n WHERE n.id = l.project_node_id))
                                 OR (l.subzone_node_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM asset_nodes n WHERE n.id = l.subzone_node_id)))::int AS mo_coi_nut
    FROM l`);
  return {
    congDon: Object.fromEntries(MUC.map((m) => [m, r[`c_${m}`]])),
    loaiTru: Object.fromEntries(MUC.map((m) => [m, r[`t_${m}`]])),
    xungDot: r.xung_dot,
    dong: r.dong,
    moCoi: { upi: r.mo_coi_upi, nut: r.mo_coi_nut },
  };
}

/** Đếm thẳng từ ba view gắn gốc (chỉ máy thu) — đối chứng độc lập cho cộng dồn và xung đột. */
export async function demThang(query, { coAnh }) {
  const [r] = await query(`WITH tap AS (${tapSql({ coAnh })}),
      op AS MATERIALIZED (SELECT p.* FROM offer_project p JOIN tap USING (offer_id)),
      ob AS MATERIALIZED (SELECT b.* FROM offer_building b JOIN tap USING (offer_id)),
      ou AS MATERIALIZED (SELECT u.* FROM offer_unit u JOIN tap USING (offer_id))
    SELECT (SELECT count(*) FROM op WHERE status = 'mot_du_an')::int AS du_an,
           (SELECT count(*) FROM ob WHERE status = 'gan' AND muc = 'vung')::int AS phan_khu,
           (SELECT count(*) FROM ob WHERE status = 'gan' AND muc = 'toa')::int AS toa,
           (SELECT count(*) FROM ou WHERE status = 'gan' AND muc IN ('truc', 'can'))::int AS truc,
           (SELECT count(*) FROM ou WHERE status = 'gan' AND muc = 'can')::int AS can,
           (SELECT count(DISTINCT offer_id) FROM (SELECT offer_id FROM op WHERE status = 'xung_dot' UNION ALL
              SELECT offer_id FROM ob WHERE status = 'xung_dot' UNION ALL SELECT offer_id FROM ou WHERE status = 'xung_dot') x)::int AS xung_dot`);
  return { congDon: Object.fromEntries(MUC.map((m) => [m, r[m]])), xungDot: r.xung_dot };
}

/** So hai bộ đếm; trả danh sách lệch (rỗng = khớp). `dungSai` cho phép lệch ≤ n ở mỗi ô (đo hai phía khác giờ). */
export function soLech(a, b, { dungSai = 0, nhan = ["máy thu", "đối chứng"] } = {}) {
  const lech = [];
  for (const m of MUC) if (Math.abs(a.congDon[m] - b.congDon[m]) > dungSai) lech.push(`cộng dồn ${m}: ${nhan[0]} ${a.congDon[m]} ≠ ${nhan[1]} ${b.congDon[m]}`);
  if (Math.abs(a.xungDot - b.xungDot) > dungSai) lech.push(`xung đột: ${nhan[0]} ${a.xungDot} ≠ ${nhan[1]} ${b.xungDot}`);
  return lech;
}

/** Bảng nguồn × loại × mức (loại trừ) để in, chỉ số đếm. */
export async function bangNguon(query, { coAnh, nguon = "offer_registry_link" }) {
  return query(`WITH tap AS (${tapSql({ coAnh })})
    SELECT s.source, CASE WHEN s.property_type = '${PROPERTY_TYPE.apartment}' THEN 'can_ho'
                WHEN s.property_type IN ('${PROPERTY_TYPE.house}', '${PROPERTY_TYPE.land}') THEN 'nha_dat' ELSE 'khac' END AS loai,
           coalesce(l.muc, CASE WHEN l.xung_dot THEN 'chi_xung_dot' END, 'khong_gan') AS muc, count(*)::int AS n
      FROM sale_offers s JOIN tap USING (offer_id) LEFT JOIN ${nguon} l USING (offer_id)
     GROUP BY 1, 2, 3 ORDER BY 1, 2, 3`);
}

/** Thân một view của migration 148 làm truy vấn con «(SELECT …)» — đếm chỉ đọc khi 148 chưa áp (--chua-ap). */
export function viewTuMig(migSql, ten) {
  const m = migSql.match(new RegExp(`CREATE OR REPLACE VIEW ${ten} AS\\s*([\\s\\S]*?);\\s*\\n`));
  if (!m) throw new Error(`không bóc được thân view ${ten} từ migration 148`);
  return `(${m[1]})`;
}

/** Thân view đột biến cho --thu-pha: phần toà nhận cả dòng xung đột của offer_building. */
export function viewDotBien(migSql) {
  const m = migSql.match(/CREATE OR REPLACE VIEW offer_registry_link AS\s*([\s\S]*?);\s*\n/);
  if (!m) throw new Error("không bóc được thân view offer_registry_link từ migration 148");
  const goc = "CASE WHEN ob.status = 'gan' AND ob.muc = 'toa' THEN ob.upi END AS universal_property_id";
  if (!m[1].includes(goc)) throw new Error("migration 148 đổi khuôn — lối phá thử không còn khớp");
  return `(${m[1].replace(goc, "CASE WHEN ob.muc = 'toa' OR ob.status = 'xung_dot' THEN coalesce(ob.upi, 'xung-dot') END AS universal_property_id")})`;
}

const inDem = (out, nhan, d) =>
  out(`${nhan}: cộng dồn ${MUC.map((m) => `${m} ${d.congDon[m]}`).join(" · ")} · xung đột ${d.xungDot}` +
    (d.loaiTru ? ` | loại trừ ${MUC.map((m) => `${m} ${d.loaiTru[m]}`).join(" · ")} · dòng ${d.dong} · mồ côi UPI ${d.moCoi.upi}, nút ${d.moCoi.nut}` : ""));

export async function chayDoiChieu({ client, out = console.log, err = console.error, thuPha = false, chuaAp = false, migSql = null }) {
  const query = async (sql) => (await client.query(sql)).rows;
  await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  try {
    const coAnh = await coTinAnh(query);
    const nguon = thuPha ? viewDotBien(migSql) : chuaAp ? viewTuMig(migSql, "offer_registry_link") : "offer_registry_link";
    const bangToa = chuaAp ? viewTuMig(migSql, "registry_buildings") : "registry_buildings";
    const a = await demTheoMuc(query, { coAnh, nguon, bangToa });
    const b = await demThang(query, { coAnh });
    out(`tập đếm: tin sống${coAnh ? " trừ tin đọc từ ảnh (GT9)" : " (chưa có view tin ảnh GT9)"}`);
    inDem(out, thuPha ? "view đột biến" : "offer_registry_link", a);
    inDem(out, "ba view gắn gốc", b);
    if (!thuPha) for (const r of await bangNguon(query, { coAnh, nguon })) out(`  ${r.source} · ${r.loai} · ${r.muc}: ${r.n}`);
    const lech = soLech(a, b);
    if (a.moCoi.upi || a.moCoi.nut) lech.push(`mồ côi: UPI ${a.moCoi.upi}, nút ${a.moCoi.nut}`);
    if (lech.length) {
      if (a.congDon.toa > b.congDon.toa) err("xung_dot lọt: offer_building");
      for (const l of lech) err(`LỆCH ${l}`);
      return 1;
    }
    out("khớp: offer_registry_link = ba view gắn gốc trên cùng snapshot");
    return 0;
  } finally {
    await client.query("ROLLBACK");
  }
}

/** Năm quan hệ không được có dòng trên cloud (AC-6, AC-9). */
export const BANG_CAM_CLOUD = ["field_assertions", "registry_aliases", "offer_project", "offer_building", "offer_unit"];

/** Bọc một câu SELECT cho Management API: một lời gọi, giao dịch chỉ đọc; kết quả là của câu cuối. */
export const cloudQuery = (exec) => async (sql) => exec(`BEGIN READ ONLY; ${sql}`);

/**
 * --hai-phia: cùng hàm đếm ở máy thu và cloud. Dung sai = chênh số tin sống hai phía (tin mới hay nghỉ giữa hai lần đọc).
 * Cloud không có view tin ảnh (tin ảnh không lên cloud), nên coAnh cloud = false là cùng tập với máy thu coAnh = true.
 */
export async function chayHaiPhia({ client, cloud, out = console.log, err = console.error }) {
  const local = async (sql) => (await client.query(sql)).rows;
  await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  try {
    const coAnh = await coTinAnh(local);
    const may = await demTheoMuc(local, { coAnh });
    const [{ n: tinMay }] = await local(`SELECT count(*)::int AS n FROM (${tapSql({ coAnh })}) t`);
    const cl = await demTheoMuc(cloud, { coAnh: false });
    const [{ n: tinCloud }] = await cloud(`SELECT count(*)::int AS n FROM sale_offers`);
    const cam = [];
    for (const t of BANG_CAM_CLOUD) {
      const [r] = await cloud(`SELECT CASE WHEN to_regclass('public.${t}') IS NULL THEN 0
        ELSE (xpath('/row/n/text()', query_to_xml('SELECT count(*) AS n FROM public.${t}', false, true, '')))[1]::text::int END AS n`);
      if (r.n > 0) cam.push(`${t}=${r.n}`);
    }
    const dungSai = Math.abs(tinMay - tinCloud);
    inDem(out, "máy thu", may);
    inDem(out, "cloud", cl);
    out(`tin sống: máy thu ${tinMay} · cloud ${tinCloud} · dung sai ${dungSai}`);
    const lech = soLech(may, cl, { dungSai, nhan: ["máy thu", "cloud"] });
    if (cl.moCoi.upi || cl.moCoi.nut) lech.push(`mồ côi trên cloud: UPI ${cl.moCoi.upi}, nút ${cl.moCoi.nut}`);
    if (cam.length) lech.push(`bảng cấm có dòng trên cloud: ${cam.join(", ")}`);
    for (const l of lech) err(`LỆCH ${l}`);
    if (!lech.length) out("khớp: cloud = máy thu cùng giờ; năm bảng cấm vắng hay 0 dòng");
    return lech.length ? 1 : 0;
  } finally {
    await client.query("ROLLBACK");
  }
}

/**
 * --kho-doi-chieu (E8): lượt khô sync-cloud (đọc + che + soát, exec chặn mọi lời gọi cloud) chỉ trên hai bảng mới, rồi đếm thẳng
 * bằng hàm đếm chung trong một snapshot chỉ đọc. Lệch số dòng, mồ côi, tên nguồn sót hay pha đọc hai bảng > 30 s → thoát 1.
 * `sync` tiêm được cho test (mặc định import sync-cloud thật).
 */
export const TRAN_DOC_GIAY = 30;
export async function chayKhoDoiChieu({ client, out = console.log, err = console.error, sync = null, sourceEntries } = {}) {
  const sc = sync ?? (await import("../sync-cloud.mjs"));
  const t0 = Date.now();
  const r = await sc.syncOnce({ local: client, exec: sc.execKho, log: out, kho: true, fill: ["registry_buildings", "offer_registry_link"], sourceEntries });
  const giay = (Date.now() - t0) / 1000;
  const query = async (sql) => (await client.query(sql)).rows;
  await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  let d, toa;
  try {
    const coAnh = await coTinAnh(query);
    d = await demTheoMuc(query, { coAnh });
    [{ n: toa }] = await query("SELECT count(*)::int AS n FROM registry_buildings");
  } finally {
    await client.query("ROLLBACK");
  }
  const gui = { link: r.counts.offer_registry_link ?? 0, toa: r.counts.registry_buildings ?? 0 };
  const { demThoDuLieu } = await import("../../scripts/do-ten-nguon-cloud.mjs");
  const { docSourceNameEntries } = await import("../lib/source-name-entries.mjs");
  const tho = Object.values(demThoDuLieu(r.data, sourceEntries ?? (await docSourceNameEntries(client)))).reduce((x, y) => x + y, 0);
  out(`payload offer_registry_link ${gui.link} · đếm thẳng ${d.dong}`);
  out(`payload registry_buildings ${gui.toa} · đếm thẳng ${toa}`);
  out(`mồ côi UPI ${d.moCoi.upi}, nút ${d.moCoi.nut} · tên nguồn thô còn ${tho} · pha đọc+che+soát hai bảng ${giay.toFixed(1)}s (trần ${TRAN_DOC_GIAY}s)`);
  const loi = [];
  if (gui.link !== d.dong) loi.push(`offer_registry_link: payload ${gui.link} ≠ đếm thẳng ${d.dong}`);
  if (gui.toa !== toa) loi.push(`registry_buildings: payload ${gui.toa} ≠ đếm thẳng ${toa}`);
  if (d.moCoi.upi || d.moCoi.nut) loi.push(`mồ côi: UPI ${d.moCoi.upi}, nút ${d.moCoi.nut}`);
  if (tho) loi.push(`tên nguồn còn trong payload: ${tho}`);
  if (giay > TRAN_DOC_GIAY) loi.push(`pha đọc hai bảng ${giay.toFixed(1)}s > ${TRAN_DOC_GIAY}s`);
  for (const l of loi) err(`LỆCH ${l}`);
  if (!loi.length) out("khớp: payload lượt khô = đếm thẳng; 0 mồ côi; 0 tên nguồn");
  return loi.length ? 1 : 0;
}

async function main() {
  const a = process.argv.slice(2);
  if (a.includes("--kho-doi-chieu")) {
    const { localTypes } = await import("../sync-cloud.mjs");
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest", types: localTypes });
    await client.connect();
    try {
      process.exitCode = await chayKhoDoiChieu({ client });
    } finally {
      await client.end();
    }
    return;
  }
  if (a.includes("--hai-phia")) {
    const { mgmtExec } = await import("../sync-cloud.mjs");
    const { readFile } = await import("node:fs/promises");
    const { homedir } = await import("node:os");
    const env = await readFile(`${homedir()}/.oneinvest/cloud.env`, "utf8");
    const token = process.env.SUPABASE_MGMT_TOKEN ?? env.match(/SUPABASE_MGMT_TOKEN=(\S+)/)?.[1];
    if (!token) throw new Error("thiếu SUPABASE_MGMT_TOKEN trong ~/.oneinvest/cloud.env");
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
    await client.connect();
    try {
      process.exitCode = await chayHaiPhia({ client, cloud: cloudQuery(mgmtExec(token)) });
    } finally {
      await client.end();
    }
    return;
  }
  if (a.includes("--chi-may-thu") && a.includes("--doi-chieu")) {
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
    await client.connect();
    try {
      const thuPha = a.includes("--thu-pha");
      const chuaAp = a.includes("--chua-ap");
      const migSql = thuPha || chuaAp ? readFileSync(new URL("../../db/migrations/148_gan_tin_len_cloud.sql", import.meta.url), "utf8") : null;
      process.exitCode = await chayDoiChieu({ client, thuPha, chuaAp, migSql });
    } finally {
      await client.end();
    }
    return;
  }
  console.error("dùng: do-gan-tin-cloud.mjs --chi-may-thu --doi-chieu [--chua-ap] [--thu-pha] | --kho-doi-chieu | --hai-phia");
  process.exitCode = 2;
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) await main();
