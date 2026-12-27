#!/usr/bin/env node
// do-view.mjs — HT108: lượt đo trước khi chốt ngưỡng (AC-3, AC-4). Chỉ chạy trên DB riêng của lượt (db/db-thu.sh --chay, M5), chỉ đọc.
// Thứ tự: từng phần và câu mới đo trước, một mình; câu cũ chạy một lần ở cuối, cùng lúc với ba câu chiếu còn lại. Mỗi số kèm tải 1 phút của máy lúc bắt đầu → lúc xong.
// Quá trần thì in «quá trần» và «chưa so được», không coi là khớp. Câu lỗi thì in lỗi, chạy tiếp các câu sau, cuối lượt thoát 1.
// Trước khi đo, mọi câu qua EXPLAIN: có câu sai cú pháp hay sai cột thì dừng ngay (mã 4) để sửa và đo lại trong cùng khe.
// CHI chọn phần đo lại: a từng phần · b câu mới, câu dự phòng · c lọc ba toà · d bảng phủ ca · e câu cũ và ba câu chiếu; vắng là đủ.
// HAN (giây epoch) là hạn của khe: câu cũ chạy cuối, được trọn phần còn lại. Khoá băm là khoá thử sinh mỗi lượt, không in.
import { randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const pg = createRequire(path.join(GOC, "pipeline/package.json"))("pg");
const URL_DB = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_ht108\w*$/.test(URL_DB.split("?")[0])) { console.error("do-view: chỉ chạy trên DB của riêng lượt oneinvest_suite_ht108*"); process.exit(2); }
const HAN = Number(process.env.HAN ?? 0), T0 = Date.now(), CHI = process.env.CHI || "abcde", tai = () => os.loadavg()[0].toFixed(1);
if (!/^[a-e]+$/.test(CHI)) { console.error("do-view: CHI chỉ gồm a, b, c, d, e"); process.exit(2); }
let loi = 0;

const DEM = `SELECT ob.building_key, count(DISTINCT ob.offer_id)::int AS active_listing_count
    FROM offer_building ob JOIN sale_offers o ON o.offer_id = ob.offer_id
   WHERE ob.muc = 'toa' AND ob.status = 'gan' AND o.offer_status = 'active' GROUP BY ob.building_key`;
const CU = "SELECT building_key, active_listing_count FROM v_chieu_listing_counts";
const MOI = `WITH toa AS MATERIALIZED (SELECT building_key FROM registry_buildings), dem AS MATERIALIZED (${DEM})
  SELECT building_key, active_listing_count FROM dem WHERE building_key IN (SELECT building_key FROM toa)`;
const DU_PHONG = `WITH dem AS MATERIALIZED (${DEM}) SELECT building_key, active_listing_count FROM dem d
  WHERE EXISTS (SELECT 1 FROM buildings b WHERE b.building_key = d.building_key AND b.status = 'active')
    AND NOT EXISTS (SELECT 1 FROM v_toa_l4 l WHERE l.building_key = d.building_key)`;
// Số của bảng phủ ca, chỉ tin S03 (nguồn duy nhất được gắn toà)
const CA = `WITH ob AS MATERIALIZED (SELECT * FROM offer_building), g AS (SELECT ob.*, o.offer_status = 'active' AS rao FROM ob JOIN sale_offers o USING (offer_id)),
    rb AS MATERIALIZED (SELECT building_key FROM registry_buildings), l4 AS MATERIALIZED (SELECT building_key FROM v_toa_l4)
  SELECT count(*) FILTER (WHERE muc = 'toa' AND NOT rao)::int AS tin_nghi_da_gan_toa, count(*) FILTER (WHERE muc = 'vung' AND rao)::int AS tin_rao_muc_phan_khu,
         count(*) FILTER (WHERE status = 'xung_dot' AND rao)::int AS tin_rao_xung_dot_moi_loai, count(*) FILTER (WHERE muc = 'toa' AND rao AND n_posts > 1)::int AS tin_rao_gan_toa_co_nhieu_bai,
         count(*) FILTER (WHERE muc = 'toa' AND rao AND building_key IN (SELECT building_key FROM l4))::int AS tin_rao_o_toa_thap_tang,
         (SELECT count(*)::int FROM l4) AS toa_thap_tang, (SELECT count(*)::int FROM buildings WHERE status <> 'active') AS toa_da_ngung,
         (SELECT count(*)::int FROM rb WHERE building_key NOT IN (SELECT building_key FROM g WHERE rao AND building_key IS NOT NULL)) AS toa_trong_ban_chieu_khong_tin
    FROM g`;
/** Đọc đủ mọi cột của mọi dòng ở phía máy chủ. */
const doc = (nguon) => `SELECT count((t.*)::text)::int AS n FROM (SELECT * FROM ${nguon} OFFSET 0) t`;

const KHOA = randomBytes(24).toString("hex");
const mo = async () => {
  const k = new pg.Client({ connectionString: URL_DB });
  await k.connect();
  await k.query("SELECT set_config('onehub.danh_ba_khoa', $1, false)", [KHOA]);
  await k.query("SET default_transaction_read_only = on");
  return k;
};
const in1 = (chu) => console.log(`do-view [${((Date.now() - T0) / 60000).toFixed(1)}′, tải ${tai()}] ${chu}`);
/** Chạy một câu dưới trần, in một dòng; trả rows, hoặc null khi quá trần. */
async function chay(k, ten, sql, tran, p) {
  await k.query(`SET statement_timeout = '${tran}s'`);
  const t = Date.now(), t0 = tai(), giay = () => `${((Date.now() - t) / 1000).toFixed(1)} giây (tải ${t0} → ${tai()})`;
  try {
    const { rows } = await k.query(sql, p);
    in1(`${ten}: ${giay()}, ${rows.length === 1 && rows[0].n !== undefined ? rows[0].n : rows.length} dòng`);
    return rows;
  } catch (e) {
    if (e.code === "57014") in1(`${ten}: quá trần ${tran} giây (tải ${t0} → ${tai()})`);
    else { loi++; in1(`${ten}: LỖI ${e.code ?? ""} ${e.message}`); }
    return null;
  }
}
/** Kế hoạch ước: các nút nối và tổng chi phí. */
async function uoc(k, ten, sql) {
  const r = await chay(k, `lập kế hoạch ${ten}`, `EXPLAIN (FORMAT JSON) ${sql}`, 60), noi = [];
  if (!r) return;
  const [g] = r[0]["QUERY PLAN"];
  const di = (n) => { if (/Join|Loop/.test(n["Node Type"])) noi.push(`${n["Node Type"]}(${n["Plan Rows"]})`); (n.Plans ?? []).forEach(di); };
  di(g.Plan);
  in1(`kế hoạch ước ${ten}: chi phí ${Math.round(g.Plan["Total Cost"])}; nút nối ngoài cùng trước: ${noi.slice(0, 8).join(" ")}`);
}

const loc = (sql) => `SELECT * FROM (${sql}) v WHERE building_key = ANY($1)`;
const c = await mo();
for (const [ten, sql, p] of [["câu cũ", CU], ["câu mới", MOI], ["câu dự phòng", DU_PHONG], ["bảng phủ ca", CA], ["lọc câu mới", loc(MOI), [[""]]], ["lọc câu cũ", loc(CU), [[""]]],
  ...["offer_building", "registry_buildings", "v_chieu_building_names", "v_chieu_units", "v_chieu_code_hashes"].map((v) => [v, doc(v)])]) await chay(c, `thử câu ${ten}`, `EXPLAIN ${sql}`, 60, p);
if (loi) { in1(`${loi} câu lỗi, dừng trước khi đo`); await c.end(); process.exit(4); }
await uoc(c, "câu cũ", CU);
await uoc(c, "câu mới", MOI);
if (CHI.includes("a")) await chay(c, "phần gắn tin (offer_building)", doc("offer_building"), 180);
if (CHI.includes("a")) await chay(c, "phần danh sách toà (registry_buildings)", doc("registry_buildings"), 180);
const kq = {};
if (/[bce]/.test(CHI)) for (const [ten, sql] of [["câu mới", MOI], ["câu dự phòng", DU_PHONG]]) {
  for (let i = 1; i <= 3; i++) if (!(kq[ten] = await chay(c, `${ten} lần ${i}`, sql, 120))) break;
}
const ba = (kq["câu mới"] ?? kq["câu dự phòng"] ?? []).slice(0, 3).map((r) => r.building_key);
if (CHI.includes("c") && ba.length) {
  await chay(c, "câu mới, lọc ba toà", loc(MOI), 120, [ba]);
  await chay(c, "câu cũ, lọc ba toà", loc(CU), 120, [ba]);
}
const ca = CHI.includes("d") && await chay(c, "bảng phủ ca", CA, 120);
if (ca) in1(`số của bảng phủ ca: ${JSON.stringify(ca[0])}`);

if (CHI.includes("e")) {
  const TRAN_CU = HAN ? Math.max(60, Math.floor(HAN - Date.now() / 1000)) : 1200;
  in1(`từ đây bốn câu chạy cùng lúc, câu cũ có ${TRAN_CU} giây`);
  const [cu] = await Promise.all([["câu cũ, một lần", CU, TRAN_CU], ["tên toà", doc("v_chieu_building_names"), 600], ["căn", doc("v_chieu_units"), 600], ["mã băm", doc("v_chieu_code_hashes"), 600]]
    .map(async ([ten, sql, tran]) => { const k = await mo(); try { return await chay(k, ten, sql, tran); } finally { await k.end(); } }));
  const map = (rows) => new Map(rows.map((x) => [x.building_key, x.active_listing_count]));
  for (const ten of ["câu mới", "câu dự phòng"]) {
    if (!cu || !kq[ten]) { in1(`${ten} so với câu cũ: chưa so được`); continue; }
    const a = map(cu), b = map(kq[ten]);
    in1(`${ten} so với câu cũ: ${[...new Set([...a.keys(), ...b.keys()])].filter((k) => a.get(k) !== b.get(k)).length} toà lệch trên ${a.size} toà, ${cu.reduce((s, x) => s + x.active_listing_count, 0)} tin`);
  }
}
await c.end();
if (loi) { in1(`${loi} câu lỗi`); process.exitCode = 1; }
