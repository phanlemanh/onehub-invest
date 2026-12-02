// assert.mjs — ghi phát biểu (field_assertions, migration 045) và gọi bộ phân xử (PL15).
// Spec: docs/superpowers/specs/2026-10-26-phat-bieu-va-phan-xu-design.md §3.4.
// Người gọi giữ transaction — hàm không tự mở/đóng.

import { ASSERTION_FIELD, ASSERTION_METHOD, ENRICH_FIELD, EVIDENCE_TIER } from "./vocab.generated.mjs";

/** Khoá gốc của chủ thể phát biểu: '<S0x>:<id gốc>' (post_id, list_id). */
export function subjectKey(source, id) {
  if (!source || id === null || id === undefined || id === "") throw new Error("subjectKey: thiếu nguồn hoặc id gốc");
  return `${source}:${id}`;
}

const COT = ["subject_key", "field", "value", "evidence_tier", "method", "method_version", "rule_id", "evidence",
  "observed_at", "changed_by", "run_id"];

/**
 * Câu rút «thay bởi lượt» của `replaceOwn` ($1 chủ thể, $2 trường, $3 phương pháp, $4 giá trị — bốn mảng song song).
 * Gom giá trị mới theo (chủ thể, trường, phương pháp) thành một mảng khoá, rút phát biểu sống cùng bộ mà khoá không nằm
 * trong mảng. Không dùng NOT EXISTS: planner ước bảng tạm từ unnest quá thấp (nối ra 1 dòng thay vì hàng trăm nghìn) và
 * có lúc chọn Nested Loop Anti Join quét lại bảng tạm cho mỗi dòng — bậc hai, mảng 213 nghìn dòng chạy quá 3 phút
 * (đo 20/11, hồ sơ slt-dc-cham-va-giu-khoa-33033). Lọc `<> ALL` trên từng dòng nối thì tuyến tính ở mọi kế hoạch.
 * `<> ALL` đúng nghĩa NOT EXISTS vì `value` NOT NULL nên `value_key` và mọi phần tử của `vks` không NULL.
 * Chừa dòng của bước gắn toà PL20 (rule_id `ghep-toa-*`): bước ấy tự đối chiếu dòng của nó cuối lượt nạp (ghiGan), còn thẻ nhóm
 * ghi `subzone_node_id` cùng phương pháp e1_rule — không chừa thì mỗi lượt nạp rút dòng gắn ở bài thẻ và máy khác phân khu,
 * bước gắn lại chèn lại (đo S4 r1 24/11: 212 dòng mỗi lượt, E7). Bước gắn trục, căn PL36 (`ghep-can-*`, ghi cả `floor_raw` cùng
 * phương pháp e1_rule) cũng tự đối chiếu dòng của nó (ghiGan của ghep-tin-truc-can-ghi), nên cũng được chừa.
 */
export const SQL_RUT_THAY =
  `WITH k AS (SELECT s, f, m, array_agg(DISTINCT assertion_value_key(v)) AS vks
                FROM unnest($1::text[], $2::text[], $3::text[], $4::text[]) AS t(s, f, m, v) GROUP BY s, f, m)
   UPDATE field_assertions fa SET retracted_at = clock_timestamp(), retract_reason = 'thay-boi-luot'
     FROM k
    WHERE fa.retracted_at IS NULL AND fa.subject_key = k.s AND fa.field = k.f AND fa.method = k.m
      AND fa.value_key <> ALL (k.vks)
      AND (fa.rule_id IS NULL OR (fa.rule_id NOT LIKE 'ghep-toa-%' AND fa.rule_id NOT LIKE 'ghep-can-%'))`;

/**
 * Ghi lô phát biểu bằng một câu INSERT … unnest (chạy lại không nhân dòng — chỉ mục sống của 045).
 * `replaceOwn`: trước khi ghi, rút phát biểu sống cùng (chủ thể, trường, phương pháp) mà giá trị khác lượt này
 * (lý do 'thay-boi-luot') — một bộ đọc chạy lại ra giá trị mới thì thay chính nó, không thành bất đồng.
 * @param {import("pg").Client} client
 * @param {Array<{subject_key: string, field: string, value: string|number, evidence_tier: string, method: string,
 *   method_version?: string|null, rule_id?: string|null, evidence?: object, observed_at?: string|Date|null (vắng → lúc gọi),
 *   changed_by?: string|null, run_id?: string|null}>} rows
 * @param {{ replaceOwn?: boolean }} [opts]
 * @returns {Promise<{inserted: number, retracted: number}>}
 */
export async function writeAssertions(client, rows, { replaceOwn = false } = {}) {
  if (!rows.length) return { inserted: 0, retracted: 0 };
  const cols = Object.fromEntries(COT.map((c) => [c, []]));
  const lucDoc = new Date(); // nguồn không cho thời điểm đăng → lúc bộ đọc đọc tin (PL19: observed_at bắt buộc)
  for (const r of rows) {
    if (r.value === null || r.value === undefined || r.value === "") throw new Error(`writeAssertions: giá trị rỗng (${r.subject_key} · ${r.field})`);
    for (const c of COT) {
      const v = r[c];
      cols[c].push(c === "value" ? String(v) : c === "evidence" ? JSON.stringify(v ?? {})
        : c === "observed_at" ? v ?? lucDoc : v ?? null);
    }
  }
  let retracted = 0;
  if (replaceOwn) {
    const res = await client.query(SQL_RUT_THAY, [cols.subject_key, cols.field, cols.method, cols.value]);
    retracted = res.rowCount;
  }
  const res = await client.query(
    `INSERT INTO field_assertions (${COT.join(", ")})
     SELECT * FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::text[], $6::text[], $7::text[],
                          $8::jsonb[], $9::timestamptz[], $10::text[], $11::text[])
     ON CONFLICT DO NOTHING`,
    COT.map((c) => cols[c]),
  );
  return { inserted: res.rowCount, retracted };
}

/**
 * Rút phát biểu sống của một luật đọc ở các chủ thể mà lượt này không còn đọc ra giá trị — `replaceOwn` chỉ thay khi lượt có
 * giá trị mới, nguồn bỏ trống thì phát biểu cũ vẫn sống. Dùng trước khi phân xử.
 * @returns {Promise<number>} số phát biểu đã rút
 */
export async function retractRule(client, subjectKeys, field, ruleId, reason) {
  if (!subjectKeys.length) return 0;
  const res = await client.query(
    `UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = $4
      WHERE retracted_at IS NULL AND subject_key = ANY($1::text[]) AND field = $2 AND rule_id = $3`,
    [subjectKeys, field, ruleId, reason],
  );
  return res.rowCount;
}

/** Cổng «chưa cắt chuyển» (045): ném trước khi bộ ghi đụng dòng nào — cùng thông điệp với hàm SQL. */
export async function kiemCatChuyen(client) {
  const { rows } = await client.query(
    `SELECT EXISTS (SELECT 1 FROM ops_audit WHERE action = 'phat-bieu:cat-chuyen') AS ok`);
  if (!rows[0].ok) throw new Error("phân xử: chưa cắt chuyển — chạy node pipeline/phat-bieu-cat-chuyen.mjs trước (PL15)");
}

/**
 * Phân xử lại năm cột của các tin (null = mọi bản ghi tin).
 * @returns {Promise<{offers: number, offers_changed: number}>}
 */
export async function resolveOffers(client, offerIds) {
  const { rows } = await client.query(`SELECT resolve_offer_fields($1::text[]) AS r`, [offerIds]);
  return rows[0].r;
}

/**
 * Phát biểu phòng ngủ của bộ đọc tin S03/S05: mỗi post trong nhóm một phát biểu quan sát (nhóm gom theo nội dung có
 * cả số phòng, nên mọi post của nhóm cùng giá trị). PL17 thêm rule_id + đoạn khớp.
 * @param {string} source
 * @param {Array<{bedrooms: number|null, posts: Array<{post_id: string, posted_at: string|Date|null}>}>} nhom
 * @param {string} methodVersion vd 'transform-zalo@045'
 */
export function phatBieuPhongNgu(source, nhom, methodVersion) {
  return nhom.flatMap((o) => (o.bedrooms === null || o.bedrooms === undefined ? [] : o.posts.map((p) => ({
    subject_key: subjectKey(source, p.post_id), field: ENRICH_FIELD.bedrooms, value: String(o.bedrooms),
    evidence_tier: EVIDENCE_TIER.observed, method: ASSERTION_METHOD.parser, method_version: methodVersion,
    observed_at: p.posted_at ?? null,
  }))));
}

/**
 * Phát biểu toà và trục của bộ đọc tin S03 (hồ sơ s03-va-doc-tin): mỗi bài có giá trị một phát biểu quan sát, giữ nguyên chữ
 * môi giới. Bài không đọc ra thì không có dòng.
 * @param {string} source
 * @param {Array<{post_id: string, posted_at: string|Date|null, block?: string|null, unit?: string|null}>} bai
 * @param {string} methodVersion
 */
export function phatBieuToaTruc(source, bai, methodVersion) {
  const dong = (p, field, value) => ({
    subject_key: subjectKey(source, p.post_id), field, value, evidence_tier: EVIDENCE_TIER.observed,
    method: ASSERTION_METHOD.parser, method_version: methodVersion, observed_at: p.posted_at ?? null,
  });
  return bai.flatMap((p) => [
    ...(p.block ? [dong(p, ASSERTION_FIELD.block_raw, p.block)] : []),
    ...(p.unit ? [dong(p, ASSERTION_FIELD.unit_number, p.unit)] : []),
  ]);
}

/**
 * Phát biểu loại hình của bộ đọc tin S03 (hồ sơ s03-len-cong): đọc từ chữ là quan sát, suy từ nhóm là suy luận, cùng phương pháp
 * luật. Bài không có loại hình thì không có dòng.
 * @param {string} source
 * @param {Array<{post_id: string, posted_at: string|Date|null, loaiHinh?: string|null, nguonLoaiHinh?: "chu"|"nhom"|null}>} bai
 * @param {string} methodVersion
 */
export function phatBieuLoaiHinh(source, bai, methodVersion) {
  return bai.filter((p) => p.loaiHinh).map((p) => ({
    subject_key: subjectKey(source, p.post_id), field: ENRICH_FIELD.property_type, value: p.loaiHinh,
    evidence_tier: p.nguonLoaiHinh === "chu" ? EVIDENCE_TIER.observed : EVIDENCE_TIER.inferred,
    method: ASSERTION_METHOD.e1_rule, method_version: methodVersion,
    rule_id: p.nguonLoaiHinh === "chu" ? "loai-hinh-chu" : "loai-hinh-nhom", observed_at: p.posted_at ?? null,
  }));
}

/**
 * Rút phát biểu loại hình cùng phiên bản bộ đọc mà lượt này không phát biểu lại (nhóm tụt ngưỡng, đổi đa số trên bài khác).
 * @param {import("pg").Client} client
 * @param {string[]} giu chủ thể lượt này có phát biểu
 * @param {string} methodVersion
 * @returns {Promise<number>} số dòng rút
 */
export async function rutLoaiHinhCu(client, giu, methodVersion) {
  const res = await client.query(
    `UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = 'thay-boi-luot'
      WHERE retracted_at IS NULL AND field = $1 AND method = $2 AND method_version = $3 AND NOT (subject_key = ANY ($4::text[]))`,
    [ENRICH_FIELD.property_type, ASSERTION_METHOD.e1_rule, methodVersion, giu],
  );
  return res.rowCount;
}

/**
 * Phát biểu tầng của bộ đọc tin S03 (hồ sơ tang-tren-tin-s03, DV4): mỗi bài một dòng — số tầng ở `floor_raw` (RESO
 * UnitFloorLocation), dải ở `floor_band` (extension) — kèm đoạn trích nguyên văn ở `evidence.trich`. Bài không có trích thì
 * không có dòng (không phát biểu khi không chỉ ra được chữ đã đọc).
 * @param {string} source
 * @param {Array<{post_id: string, posted_at: string|Date|null, floor?: string|null, floorBand?: string|null, trichTang?: string|null}>} bai
 * @param {string} methodVersion
 */
export function phatBieuTang(source, bai, methodVersion) {
  return bai.filter((p) => p.trichTang && (p.floor || p.floorBand)).map((p) => ({
    subject_key: subjectKey(source, p.post_id), field: p.floor ? ASSERTION_FIELD.floor_raw : ASSERTION_FIELD.floor_band,
    value: p.floor ?? p.floorBand, evidence_tier: EVIDENCE_TIER.observed, method: ASSERTION_METHOD.parser,
    method_version: methodVersion, evidence: { trich: p.trichTang }, observed_at: p.posted_at ?? null,
  }));
}

/**
 * Rút phát biểu tầng cùng phiên bản bộ đọc mà lượt này không phát biểu lại ở đúng trường ấy: bài từ dải sang số (hay ngược
 * lại) đổi TRƯỜNG nên `replaceOwn` không rút; bài thôi ghi tầng cũng vậy. Chỉ xét chủ thể của lượt này (`baiLuot`).
 * @param {import("pg").Client} client
 * @param {string[]} baiLuot chủ thể (subject_key) các bài lượt này đã đọc
 * @param {string[]} giu khoá «chủ thể|trường» lượt này có phát biểu
 * @param {string} methodVersion
 * @returns {Promise<number>} số dòng rút
 */
export async function rutTangCu(client, baiLuot, giu, methodVersion) {
  if (!baiLuot.length) return 0;
  const res = await client.query(
    `UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = 'thay-boi-luot'
      WHERE retracted_at IS NULL AND field IN ($1, $2) AND method = $3 AND method_version = $4
        AND subject_key = ANY ($5::text[]) AND NOT (subject_key || '|' || field = ANY ($6::text[]))`,
    [ASSERTION_FIELD.floor_raw, ASSERTION_FIELD.floor_band, ASSERTION_METHOD.parser, methodVersion, baiLuot, giu],
  );
  return res.rowCount;
}

/** DB đã áp 095 chưa (trục trường phát biểu có `floor_band`). Mã mới chạy trên DB chưa áp thì CHECK chặn, nên hỏi trước. */
/** DB đã áp 156 (CG12): CHECK trường phát biểu có legal_status. Chưa áp thì ba trường mới bị CHECK chặn — bộ ghi bỏ phần ấy. */
export async function co156(client) {
  const { rows } = await client.query(
    `SELECT coalesce(bool_or(pg_get_constraintdef(oid) LIKE '%legal_status%'), false) AS co FROM pg_constraint
      WHERE conname = 'field_assertions_field_chk'`);
  return rows?.[0]?.co === true; // client giả của test trả rỗng → coi như chưa áp
}

/**
 * Phát biểu đặc điểm từ chữ bài (CG12, lib/dac-diem-chu.mjs) của bộ đọc tin S03: mỗi bài mỗi phát biểu quan sát, phương pháp luật.
 * @param {string} source
 * @param {Array<{post_id: string, posted_at: string|Date|null, dacDiem?: Array<{field: string, value: string, rule_id: string, evidence: object}>}>} bai
 * @param {string} methodVersion
 */
export function phatBieuDacDiemChu(source, bai, methodVersion) {
  return bai.flatMap((p) => (p.dacDiem ?? []).map((d) => ({
    subject_key: subjectKey(source, p.post_id), field: d.field, value: d.value, rule_id: d.rule_id, evidence: d.evidence,
    evidence_tier: EVIDENCE_TIER.observed, method: ASSERTION_METHOD.e1_rule, method_version: methodVersion,
    observed_at: p.posted_at ?? null,
  })));
}

export async function co095(client) {
  const { rows } = await client.query(
    `SELECT coalesce(bool_or(pg_get_constraintdef(oid) LIKE '%floor_band%'), false) AS co FROM pg_constraint
      WHERE conname = 'field_assertions_field_chk'`);
  return rows[0].co;
}
