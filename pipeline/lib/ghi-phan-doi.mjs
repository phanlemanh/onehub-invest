// ghi-phan-doi.mjs — PL22 duong-theo-tung-tin: bộ ghi canonical chỉ ghi cái đổi, cắm vào `ghiTin` của runTransformZalo.
// docs/superpowers/plans/2026-12-26-duong-theo-tung-tin.md Việc 1 · _acceptance/duong-theo-tung-tin (AC-1, AC-2).
//
// Kết quả phải bằng writeOffers trên cùng đầu vào; khác nhau chỉ ở số dòng chạm. Bốn phần, mỗi phần chọn DƯ cũng vô hại vì câu ghi
// vẫn là câu của bộ ghi trọn:
//   tin        chỉ upsert tin vắng, đang nghỉ, hay khác một cột (so theo kiểu cột ở phía DB)
//   phát biểu  chỉ gửi các nhóm (chủ thể, trường, phương pháp) mà bản sống khác lượt này
//   tin nghỉ   chỉ đối soát khi DB có tin sống ngoài lượt
//   phân xử    tin vừa ghi ∪ tin có phát biểu sinh hay rút từ mốc trước ∪ mọi tin khi mất mốc hay đầu vào chung đổi
// Người gọi giữ transaction. Mốc nằm ở cloud_sync_ledger_meta (153, chỉ máy thu), ghi cùng giao dịch với tin.

import { resolveOffers, writeAssertions } from "./assert.mjs";
import { RULE_QUA_NGUOI } from "./nap-079.mjs";
import { NAM_COT, kiemSanSang, upsertTin } from "./write-offers.mjs";

/** Biên lùi của mốc: giao dịch mở trước mốc mà đóng sau mốc vẫn được thấy ở lượt kế. Giao dịch ghi phát biểu
 *  mở lâu hơn thế thì tin của nó chờ lượt 00:00. */
export const BIEN_MOC = "2 hours";
const khoaMoc = (source) => `${source.toLowerCase()}_phan_xu`;

// Hàm quyết kết quả phân xử: đổi định nghĩa hàm nào thì mọi tin phải phân xử lại.
const HAM_PHAN_XU = ["resolve_offer_fields", "resolve_offer_area_du_an", "resolve_offer_area_trai_tinh", "assertion_method_rank",
  "offer_subject_keys", "assertion_value_key"];

// Cột mà bước sau bộ ghi sửa lại: so với giá trị gốc, không thì tin ấy «đổi» ở mọi lượt.
const SUY_SO = `(r.field_provenance -> 'seller_phone' ->> 'rule_id' IS NOT DISTINCT FROM '${RULE_QUA_NGUOI}')`;
const GIA_TRI_GOC = {
  // Phường kế thừa từ dự án (102), khu vực trái tỉnh (143): `goc` chỉ còn đúng khi cột vẫn mang giá trị của nhãn — cùng điều kiện hai hàm ấy.
  area_id: `CASE WHEN r.field_provenance -> 'area_id' ->> 'nguon' IN ('du-an', 'du-an-trai-tinh')
                  AND r.field_provenance -> 'area_id' ->> 'v' IS NOT DISTINCT FROM r.area_id
                 THEN r.field_provenance -> 'area_id' ->> 'goc' ELSE r.area_id END`,
  // Số suy qua người đăng: số riêng của tin là trống.
  seller_phone: `CASE WHEN ${SUY_SO} THEN NULL ELSE r.seller_phone END`,
  seller_phone_hash: `CASE WHEN ${SUY_SO} THEN NULL ELSE r.seller_phone_hash END`,
};

const COT_HOP_LE = /^[a-z_][a-z0-9_]*$/;

/**
 * Mã các tin phải ghi: vắng, đang nghỉ, hay khác một cột mà bộ ghi trọn sẽ ghi.
 * @returns {Promise<Set<string>>}
 */
export async function tinCanGhi(client, source, offers) {
  const theoCot = new Map(); // tập cột → tin (bộ ghi trọn nhận tin có tập cột khác nhau)
  for (const o of offers) {
    if (typeof o.offer_id !== "string") throw new Error("ghi-phan-doi: thiếu offer_id");
    const cot = Object.keys(o).filter((c) => !NAM_COT.has(c) && c !== "offer_id" && c !== "source").sort();
    for (const c of cot) if (!COT_HOP_LE.test(c)) throw new Error(`ghi-phan-doi: tên cột lạ «${c}»`);
    const k = cot.join(",");
    (theoCot.get(k) ?? theoCot.set(k, { cot, tin: [] }).get(k)).tin.push(o);
  }
  const ra = new Set();
  for (const { cot, tin } of theoCot.values()) {
    const khac = cot.map((c) => `v.${c} IS DISTINCT FROM ${GIA_TRI_GOC[c] ?? `r.${c}`}`);
    const { rows } = await client.query(
      `SELECT v.offer_id FROM jsonb_populate_recordset(NULL::sale_offer_records, $1::jsonb) v
         LEFT JOIN sale_offer_records r ON r.offer_id = v.offer_id
        WHERE r.offer_id IS NULL OR r.retired_at IS NOT NULL OR r.retired_reason IS NOT NULL OR r.superseded_by IS NOT NULL
           ${khac.map((k) => `OR ${k}`).join("\n           ")}`,
      [JSON.stringify(tin.map((o) => Object.fromEntries([["offer_id", o.offer_id], ...cot.map((c) => [c, o[c] ?? null])])))],
    );
    for (const r of rows) ra.add(r.offer_id);
  }
  return ra;
}

const SEP = "\u0001";
const nhomCua = (d) => `${d.subject_key}${SEP}${d.field}${SEP}${d.method}`;
// Dòng của bước gắn toà, gắn căn: SQL_RUT_THAY chừa chúng nên chúng không làm nhóm thành «khác».
const cuaBuocGan = (rule) => /^ghep-(toa|can)-/.test(rule ?? "");

/**
 * Các dòng phải đưa cho writeAssertions: trọn mọi nhóm mà bản sống khác lượt này. Thuần.
 * So chữ giá trị chứ không dựng lại khoá giá trị của SQL: khác chữ mà cùng khoá thì gửi thừa, câu SQL tự bỏ qua.
 * @param {object[]} dong phát biểu của lượt
 * @param {{subject_key, field, method, rule_id, value}[]} song phát biểu sống cùng trường, phương pháp
 */
export function locPhatBieu(dong, song) {
  const cu = new Map(); // nhóm → { co: Set(luật + giá trị), giaTri: Set(giá trị mà bộ ghi có quyền rút) }
  for (const s of song) {
    const k = nhomCua(s);
    const n = cu.get(k) ?? cu.set(k, { co: new Set(), giaTri: new Set() }).get(k);
    n.co.add(`${s.rule_id ?? ""}${SEP}${s.value}`);
    if (!cuaBuocGan(s.rule_id)) n.giaTri.add(String(s.value));
  }
  const moi = new Map(); // nhóm → dòng của lượt
  for (const d of dong) (moi.get(nhomCua(d)) ?? moi.set(nhomCua(d), []).get(nhomCua(d))).push(d);
  const ra = [];
  for (const [k, ds] of moi) {
    const n = cu.get(k);
    const giaTri = new Set(ds.map((d) => String(d.value)));
    const giu = n && ds.every((d) => n.co.has(`${d.rule_id ?? ""}${SEP}${d.value}`)) && [...n.giaTri].every((v) => giaTri.has(v));
    if (!giu) ra.push(...ds);
  }
  return ra;
}

async function phatBieuSong(client, source, dong) {
  if (!dong.length) return [];
  const { rows } = await client.query(
    `SELECT subject_key, field, method, rule_id, value FROM field_assertions
      WHERE retracted_at IS NULL AND subject_key LIKE $1 AND field = ANY($2::text[]) AND method = ANY($3::text[])`,
    [`${source}:%`, [...new Set(dong.map((d) => d.field))], [...new Set(dong.map((d) => d.method))]]);
  return rows;
}

/** Dấu của mọi đầu vào chung mà bước phân xử đọc ngoài tin và phát biểu: danh bạ khu vực, danh bạ dự án, chữ của các hàm. */
async function vanTay(client) {
  const { rows: [r] } = await client.query(
    `SELECT md5(concat_ws('|',
       (SELECT md5(string_agg(concat_ws(',', id, region_type, parent_id), ';' ORDER BY id)) FROM areas),
       (SELECT md5(string_agg(concat_ws(',', id, node_type, parent_id, area_ids::text), ';' ORDER BY id)) FROM asset_nodes),
       (SELECT md5(string_agg(pg_get_functiondef(p.oid), ';' ORDER BY p.proname, p.oid)) FROM pg_proc p
         WHERE p.proname = ANY($1::text[]) AND p.pronamespace = 'public'::regnamespace))) AS v`, [HAM_PHAN_XU]);
  return r.v;
}

/** Mốc của lượt trước, hoặc null (chưa có, hỏng, hay DB chưa áp 153). */
async function docMoc(client, source) {
  const { rows: [co] } = await client.query("SELECT to_regclass('cloud_sync_ledger_meta') IS NOT NULL AS co");
  if (!co.co) return { co: false, moc: null };
  const { rows: [r] } = await client.query("SELECT v FROM cloud_sync_ledger_meta WHERE k = $1", [khoaMoc(source)]);
  try {
    const m = JSON.parse(r?.v ?? "null");
    return { co: true, moc: m && typeof m.moc === "string" && !Number.isNaN(Date.parse(m.moc)) && typeof m.van_tay === "string" ? m : null };
  } catch {
    return { co: true, moc: null };
  }
}

/** Tin của lượt có bài mang phát biểu sinh hay rút từ `moc` trừ biên. */
async function tinCoPhatBieuMoi(client, source, ids, moc) {
  const { rows } = await client.query(
    `WITH c AS (SELECT DISTINCT subject_key FROM field_assertions
                 WHERE subject_key LIKE $1 AND (created_at >= $3::timestamptz - $4::interval OR retracted_at >= $3::timestamptz - $4::interval))
     SELECT DISTINCT r.offer_id FROM sale_offer_records r
       CROSS JOIN LATERAL unnest(offer_subject_keys(r.source, r.originating_system_key, r.post_ids)) AS k(s)
       JOIN c ON c.subject_key = k.s
      WHERE r.offer_id = ANY($2::text[])`, [`${source}:%`, ids, moc, BIEN_MOC]);
  return rows.map((r) => r.offer_id);
}

/**
 * Thay writeOffers ở lượt nhanh: cùng chữ ký, cùng kết quả trong DB, chỉ chạm dòng đổi.
 * @returns {Promise<{upserted: number, reconcile: object, assertions: {inserted: number, retracted: number},
 *   resolve: {offers: number, offers_changed: number}, ghi: {tin: number, phat_bieu: number, phan_xu: number, phan_xu_het: string|null}}>}
 */
export async function ghiTinPhanDoi(client, source, offers, { actor = `transform:${source}`, assertions = [] } = {}) {
  if (!Array.isArray(offers) || offers.length === 0) throw new Error("ghi-phan-doi: lượt nạp rỗng — không đối soát");
  await kiemSanSang(client);
  const ids = offers.map((o) => o.offer_id);

  const can = await tinCanGhi(client, source, offers);
  await upsertTin(client, source, offers.filter((o) => can.has(o.offer_id)));

  const dong = locPhatBieu(assertions, await phatBieuSong(client, source, assertions));
  const ghi = await writeAssertions(client, dong, { replaceOwn: true });

  const { rows: [vang] } = await client.query(
    `SELECT EXISTS (SELECT 1 FROM sale_offer_records WHERE source = $1 AND retired_at IS NULL AND offer_id <> ALL($2::text[])) AS co`, [source, ids]);
  let reconcile = { source, stale: 0 };
  if (vang.co) {
    reconcile = (await client.query(`SELECT reconcile_stale_offers($1, $2::text[], $3) AS s`, [source, ids, actor])).rows[0].s;
  }

  const { co, moc } = await docMoc(client, source);
  const dau = await vanTay(client);
  const het = !moc ? "chưa có mốc" : moc.van_tay !== dau ? "danh bạ hay hàm phân xử đổi" : null;
  const chon = het ? ids : [...new Set([...can, ...(await tinCoPhatBieuMoi(client, source, ids, moc.moc))])];
  const resolve = chon.length ? await resolveOffers(client, chon) : { offers: 0, offers_changed: 0 };
  if (co) {
    await client.query(
      `INSERT INTO cloud_sync_ledger_meta (k, v) VALUES ($1, jsonb_build_object('moc', now(), 'van_tay', $2::text)::text)
       ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v`, [khoaMoc(source), dau]);
  }
  return { upserted: can.size, reconcile, assertions: ghi, resolve,
    ghi: { tin: can.size, phat_bieu: ghi.inserted + ghi.retracted, phan_xu: chon.length, phan_xu_het: het } };
}

/**
 * Dấu từng tin sống của nguồn, gồm phát biểu sống của các bài của nó, để đối soát đêm so hai bộ ghi. Bỏ nhật ký xuất xứ (chứa mã dòng);
 * số suy qua người đăng tính là trống, vì bộ ghi trọn trả cột về số riêng và bước gán lại chạy sau nó.
 * @returns {Promise<Map<string, string>>}
 */
export async function dauVanTin(client, source) {
  const { rows } = await client.query(
    `WITH k AS (SELECT r.offer_id, s FROM sale_offer_records r
                  CROSS JOIN LATERAL unnest(offer_subject_keys(r.source, r.originating_system_key, r.post_ids)) AS t(s)
                 WHERE r.source = $1 AND r.retired_at IS NULL),
          p AS (SELECT k.offer_id, md5(string_agg(concat_ws(',', fa.subject_key, fa.field, fa.method, fa.rule_id, fa.value_key), ';'
                       ORDER BY fa.subject_key, fa.field, fa.method, fa.rule_id, fa.value_key)) AS h
                  FROM k JOIN field_assertions fa ON fa.subject_key = k.s AND fa.retracted_at IS NULL GROUP BY k.offer_id)
     SELECT r.offer_id, md5((to_jsonb(r) - 'field_provenance' || jsonb_build_object('seller_phone', ${GIA_TRI_GOC.seller_phone},
              'seller_phone_hash', ${GIA_TRI_GOC.seller_phone_hash}))::text || coalesce(p.h, '')) AS d
       FROM sale_offer_records r LEFT JOIN p USING (offer_id) WHERE r.source = $1 AND r.retired_at IS NULL`, [source]);
  return new Map(rows.map((r) => [r.offer_id, r.d]));
}
