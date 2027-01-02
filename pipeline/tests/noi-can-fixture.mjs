// noi-can-fixture.mjs — DO5 noi-can-vao-thang-bac: tám ô gắn căn của offer-unit-gom-fixture.mjs có đủ trường lõi, thêm hai tin cùng căn, một tin
// gắn căn thiếu diện tích, một tin gắn căn có loại nhà máy ghi tạm. Mọi việc gắn là phát biểu thật của bộ gắn, không thay hàm hay view nào.
// Dùng trên DB trống dựng từ migration, trong giao dịch của bên gọi.
import { readFileSync } from "node:fs";

import { napFixture } from "./offer-unit-gom-fixture.mjs";

export const PHUONG = "vn-do5-p", TINH = "vn-do5";
const LOI = ["kind", "property_type", "price_vnd", "area_m2", "area_id"];
export const DA_DO = Object.fromEntries(LOI.map((k) => [k, { measured: "true" }]));
/** Kết quả viết trước: [tên đơn vị, bậc, các tin]. Căn lấy tên của tin; `hai` là căn có hai tin. */
export const DON_VI = [
  ["can", "can-ma-phat-bieu", "B3", ["can-ma-phat-bieu"]],
  ["can", "can-tra-tang", "B4", ["can-tra-tang"]],
  ["can", "hai", "B5", ["hai-a", "hai-b"]],
  ["tin_le", "toa", "B1", ["toa"]],
  ["tin_le", "truc", "B2", ["truc"]],
  ["tin_le", "nhieu-can", "B1", ["nhieu-can"]],
  ["tin_le", "xung-dot-toa-khac", "B1", ["xung-dot-toa-khac"]],
  ["tin_le", "hai-truc", "B1", ["hai-truc"]],
  ["tin_le", "tang-lech", "B1", ["tang-lech"]],
  ["tin_le", "thieu-dien-tich", "B0", ["thieu-dien-tich"]],
  ["tin_le", "ghi-tam", "B1", ["ghi-tam"]],
];

const doc = (p) => readFileSync(new URL(`../../db/migrations/${p}`, import.meta.url), "utf8");
export const sql194 = () => doc("194_noi_can_vao_thang_bac.sql");
/** Tệp lùi; `trongGiaoDich`: bỏ BEGIN, COMMIT và SET LOCAL để chạy trong giao dịch của bên gọi. */
export const sqlLui = ({ trongGiaoDich = false } = {}) => {
  const s = doc("lui/lui-194.sql");
  if (!trongGiaoDich) return s;
  const bo = s.replace(/^BEGIN;\n/m, "").replace(/^COMMIT;\n/m, "").replace(/^SET LOCAL lock_timeout.*\n/m, "");
  if (/^(BEGIN|COMMIT|SET)\b/m.test(bo.replace(/\$lui\$[\s\S]*?\$lui\$/g, ""))) throw new Error("noi-can-fixture: không bóc được khung giao dịch của lui-194");
  return bo;
};

export async function ghiPhatBieu(c, bai, field, value, rule_id, evidence = {}) {
  await c.query(`INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at)
    VALUES ('Property', $1, $2, $3, 'inferred', 'e1_rule', 'do5@1', $4, $5, now())`, [`S03:${bai}`, field, value, rule_id, evidence]);
}

/** Trả { o: {tên → offer_id}, can: {tên đơn vị căn → unit_key}, bai: {tên → post_id} }. */
export async function dungNoiCan(c) {
  const q = async (sql, p = []) => (await c.query(sql, p)).rows;
  const { o, can } = await napFixture(c);
  await q(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, NULL, 'market', 'DO5 thử', 'VN'), ($2, $1, 'submarket', 'DO5 phường', 'VN')`, [TINH, PHUONG]);
  const [{ stack_key: s1, building_key: toa }] = await q("SELECT stack_key, building_key FROM units WHERE unit_key = $1", [can["can-tra-tang"]]);
  const [{ upi }] = await q("SELECT upi FROM buildings WHERE building_key = $1", [toa]);
  const [u7a, u7b] = (await q("SELECT unit_key FROM units WHERE stack_key = $1 AND floor = '7' ORDER BY unit_key", [s1])).map((r) => r.unit_key);
  const u8 = u7a.replace(/.$/, "8");
  await q(`INSERT INTO units (unit_key, building_key, stack_key, floor, sub_id, catalog_tier) VALUES ($1, $2, $3, '8', $3 || ':8', 'xac_minh')`, [u8, toa, s1]);
  for (const [ten, tang, unit] of [["hai-a", 7, u7a], ["hai-b", 7, u7a], ["thieu-dien-tich", 7, u7b], ["ghi-tam", 8, u8]]) {
    const id = `oug-${ten}`, bai = `${id}-1`;
    await q(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, post_ids, source) VALUES ($1, 'sale', now(), now(), $2, 'S03')`, [id, [bai]]);
    await ghiPhatBieu(c, bai, "universal_property_id", upi, "ghep-toa-cot");
    await ghiPhatBieu(c, bai, "universal_property_sub_id", `${s1}:${tang}`, "ghep-can-ma", { unit });
    o[ten] = id;
  }
  const bai = Object.fromEntries(Object.keys(o).map((k) => [k, `oug-${k}-1`]));
  // Năm trường lõi; một tin thiếu diện tích. «truc» thuộc một dự án → B2.
  await q(`UPDATE sale_offer_records SET property_type = 'apartment', price_vnd = 3000000000, area_m2 = CASE WHEN offer_id = $2 THEN NULL ELSE 70 END, area_id = $3, offer_status = 'active'
            WHERE offer_id = ANY ($1)`, [Object.values(o), o["thieu-dien-tich"], PHUONG]);
  await q("UPDATE sale_offer_records SET field_provenance = $2 WHERE offer_id = ANY ($1)", [[o["can-tra-tang"], o["hai-a"], o["hai-b"]], DA_DO]);
  const [{ id: nut }] = await q("SELECT id::text FROM asset_nodes WHERE slug = 'oug-thu'");
  await ghiPhatBieu(c, bai.truc, "project_node_id", nut, "do5");
  // Trigger 059 ghi lịch sử lúc đặt giá: để đúng một mốc giá mỗi tin, căn một tin không lên B5 nhờ dữ liệu dựng.
  await q("DELETE FROM history_transactional WHERE resource_record_key = ANY ($1)", [Object.values(o)]);
  await q(`INSERT INTO ghi_tam_lo (ma, field, nguon_luot, doc_lap, ghi_boi, nac, han_do_bu) VALUES ('do5:property_type', 'property_type', 'do5', true, 'do5', 1, current_date + 14)`);
  await q(`INSERT INTO enrichment_proposals (run_id, offer_id, field, value, value_key, source, route, status, lo_id, ghi_tam)
           VALUES ('do5', $1, 'property_type', 'apartment', 'apartment', 'e1_rule', 'corroborated', 'applied', 'do5:property_type', true)`, [o["ghi-tam"]]);
  return { o, bai, can: { "can-ma-phat-bieu": can["can-ma-phat-bieu"], "can-tra-tang": can["can-tra-tang"], hai: u7a } };
}

/** Mọi đơn vị viết trước, khoá như data_level_units(): Map khoá → [unit, bậc, các offer_id đã xếp]. */
export const donViMong = ({ o, can }) => new Map(DON_VI.map(([unit, ten, bac, tin]) =>
  [unit === "can" ? `can:${can[ten]}` : `tin:${o[ten]}`, [unit, bac, tin.map((t) => o[t]).sort()]]));

/** So tập tin sống ba nguồn với offer_ids trải ra của data_level_units(): { tin, vang: [offer_id], lap: [offer_id], thua: [offer_id] }. */
export async function soMotDonVi(c) {
  const { rows: [r] } = await c.query(`
    WITH dv AS MATERIALIZED (SELECT offer_ids FROM data_level_units()),
         tr AS MATERIALIZED (SELECT x AS offer_id, count(*) AS n FROM dv CROSS JOIN LATERAL unnest(dv.offer_ids) AS x GROUP BY 1),
         song AS MATERIALIZED (SELECT offer_id FROM sale_offer_records WHERE source IN ('S03', 'S05', 'S06') AND retired_at IS NULL)
    SELECT (SELECT count(*)::int FROM song) AS tin,
           (SELECT coalesce(array_agg(offer_id ORDER BY offer_id), '{}') FROM song WHERE offer_id NOT IN (SELECT offer_id FROM tr)) AS vang,
           (SELECT coalesce(array_agg(offer_id ORDER BY offer_id), '{}') FROM tr WHERE n > 1) AS lap,
           (SELECT coalesce(array_agg(offer_id ORDER BY offer_id), '{}') FROM tr WHERE offer_id NOT IN (SELECT offer_id FROM song)) AS thua`);
  return r;
}

/** Bản thử sai: phía tin tự hỏi offer_unit thay vì bám danh sách tin của căn. */
export async function napPhiaTinTuHoi(c) {
  const { rows: [{ d }] } = await c.query("SELECT pg_get_functiondef('data_level_units()'::regprocedure) AS d");
  const tu = "AND NOT EXISTS (SELECT 1 FROM trong_can tc WHERE tc.offer_id = o.offer_id)";
  if (d.split(tu).length !== 2) throw new Error("bản thử: không thấy đúng một đoạn loại tin trong căn");
  await c.query(d.replace(tu, `AND (NOT offer_core_complete(o.kind, o.property_type, o.price_vnd, o.area_m2, o.area_id)
          OR o.offer_id NOT IN (SELECT ou.offer_id FROM offer_unit ou WHERE ou.muc = 'can'))`));
}
