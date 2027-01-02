#!/usr/bin/env node
// do-hang-ngay.mjs — DO1 (AC-3..AC-7, AC-9): dòng chuyển bậc từng đơn vị + bốn nhóm số đo hằng ngày vào dq_check_results;
//   DA14 (chi-so-muc-gan): thêm dòng do1-muc-gan — phân bố tin theo mức gắn + cảnh báo ô tụt (lib/muc-gan.mjs).
//   DO2 (do-mot-can-nha): sau DO1, cùng giao dịch và khoá 56083, bọc SAVEPOINT do2 — bốn nhóm dòng do2-* (do-mot-can-nha.mjs);
//   lỗi DO2 lùi về savepoint, in đúng một dòng «JOB WARN [do2] …», dòng do1-* và mã thoát không đổi.
//   --thu: chạy không ghi (như thiếu --write).
//   node pipeline/do-hang-ngay.mjs [--write] [--ngay YYYY-MM-DD]
//   node pipeline/do-hang-ngay.mjs --sua-ngay-doi-thang [--write]   (sửa ngày đổi thang đã qua; không --write: in ngày + số dòng)
// Ngày lập mốc (lap-moc, doi-thang) giữ suốt cả ngày qua mọi lượt (do1-giu-dau-doi-thang): nhận theo dấu đã ghi, bảng rỗng,
// thang cũ, rồi ngày áp thang; ngày ấy không có dòng chuyển (Hỏi-1). Ngày áp = ngày VN của lượt DO1 đầu tiên mang thang mới
// (không theo ngày UTC của ảnh chụp). Lệnh sửa từ chối thì thoát 2.
// Không --write: tính trong giao dịch rồi ROLLBACK, in tóm tắt. --write: khoá advisory 56083 trong giao dịch, ghi
// data_level_change (gộp nhiều lần chạy trong ngày thành một dòng mỗi đơn vị), thay data_level_unit, ghi lại các dòng do1-*
// của ngày (giờ VN). Lần đầu (data_level_unit rỗng) chỉ lập mốc. Chạy sau bac-du-lieu.mjs (cùng tập đơn vị data_level_units()
// của 087). Thang 08/11 (thang-bac-moi-b0-b5): data_level_unit còn dòng thang cũ → lập mốc lại, không ghi dòng chuyển ngày đó
// (đổi thang là lần hạ một lần, không phải tụt bậc); mọi dòng do1-chuyen-bac mang thang + ngày áp. Chưa áp 087 → phần chuyển
// bậc bỏ qua có tên (không đụng data_level_unit/change), bốn nhóm số còn lại vẫn chạy.
// Bảng 083 chỉ ở máy thu; số gộp lên cloud qua dq_check_results (đã có trong FILL của sync-cloud.mjs). detail qua chanLo.
import { docSourceNameEntries } from "./lib/source-name-entries.mjs";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";

import {
  boSot, chanLo, chuyenBac, gopOCam, demChuyenBac, giuNhap, giuNhapTheoXuatXu, khoaSilver, ngayVn, phanRa, tinHieu, tuanIso,
} from "./lib/do-hang-ngay.mjs";
import { khoangNgay, LAT_CUON_CHIEU, oBoDocLuat } from "./mau-soat-cuon-chieu.mjs";
import { mucGan } from "./lib/muc-gan.mjs";
import { doMotCanNha } from "./do-mot-can-nha.mjs";

// Cờ area_id: cùng luật với offer_core_complete ĐANG CÓ trong DB (DA14b bac-b1-chi-khu-cap-phuong). DB đã áp 146 (hàm STABLE)
// → khu cấp phường; DB còn thân 056 (IMMUTABLE: chưa áp, hay đã lùi bằng 146-lui.sql) → luật cũ, mọi area_id khác rỗng. Nhờ vậy
// từ lúc main có mã này tới lúc áp 146, và sau khi lùi, DO1 và bậc trong DB không lệch nhau (soát vòng 3, P1 AC-8).
// Đột biến `core-luat-cu` ép luật cũ, `core-luat-moi-co-dinh` ép luật mới bất kể DB — chiều đỏ của thước.
const LUAT_PHUONG_SQL = `(SELECT provolatile FROM pg_proc
    WHERE oid = to_regprocedure('offer_core_complete(text,text,numeric,numeric,text)')) = 's'`;
const CORE_SQL = (o, dotBien) => {
  const cu = `coalesce(${o}.area_id <> '', false)`;
  const moi = `EXISTS (SELECT 1 FROM areas ka WHERE ka.id = ${o}.area_id AND ka.region_type = 'submarket')`;
  const area = dotBien === "core-luat-cu" ? cu : dotBien === "core-luat-moi-co-dinh" ? moi
    : `CASE WHEN coalesce(${LUAT_PHUONG_SQL}, false) THEN ${moi} ELSE ${cu} END`;
  return `jsonb_build_object(
  'kind', coalesce(${o}.kind <> '', false), 'property_type', coalesce(${o}.property_type <> 'unknown', false),
  'price_vnd', coalesce(${o}.price_vnd > 0, false), 'area_m2', coalesce(${o}.area_m2 > 0, false),
  'area_id', ${area},
  'measured', (SELECT bool_and(coalesce(${o}.field_provenance -> k ->> 'measured', '') = 'true')
                 FROM unnest(ARRAY['kind','property_type','price_vnd','area_m2','area_id']) k))`;
};

export const THANG = "thang-0811";

/** DB đã áp 087 chưa (tập đơn vị data_level_units). */
export async function co087(client) {
  const { rows: [r] } = await client.query("SELECT to_regprocedure('data_level_units()') IS NOT NULL AS co");
  return r.co;
}

/** Ngày áp thang hiện hành (hiện ở khối «áp từ …») = ngayApThang; chưa có dòng DO1 nào mang thang thì chính `ngay`. */
export async function tuNgayThang(client, ngay, { dotBien } = {}) {
  return (await ngayApThang(client, { dotBien })) ?? ngay;
}

/** Hỏi-1, Hỏi-2 ở Cổng Phạm vi do1-giu-dau-doi-thang (Mạnh, 10/11 — theo khuyến nghị): dòng chuyển có sẵn của ngày lập mốc
 *  bị xoá («xoa») hay giữ («giu»). HOI1: lượt DO1 trong ngày; HOI2: lệnh --sua-ngay-doi-thang. */
export const HOI1 = "xoa";
export const HOI2 = "xoa";
const NHAN_MOC = new Set(["lap-moc", "doi-thang"]);

/** Ngày áp thang (AC-9): ngày VN nhỏ nhất có dòng do1-chuyen-bac mang thang mới — lượt DO1 đầu tiên thấy thang mới; null khi
 *  chưa có (khác tuNgayThang, không rơi về `ngay`). Không lấy ảnh chụp: 610_data_level.sql ghi snap_date = current_date của DB
 *  (máy thu chạy Etc/UTC), nên ảnh chụp đầu ngày VN mang ngày hôm trước — máy thu: ảnh chụp thang-0811 đầu tiên 09/11, DO1 thấy
 *  thang mới 10/11. Đột biến ngay-ap-theo-anh-chup: cách tính cũ, cho chiều đỏ DD-AC-9. */
export async function ngayApThang(client, { dotBien } = {}) {
  const { rows: [r] } = dotBien === "ngay-ap-theo-anh-chup"
    ? await client.query("SELECT min(snap_date)::text AS d FROM data_level_snapshot WHERE scale = $1", [THANG])
    : await client.query(
      `SELECT min(detail::jsonb ->> 'ngay') AS d FROM dq_check_results
        WHERE check_name = 'do1-chuyen-bac' AND detail::jsonb -> 'thang' ->> 'ma' = $1`, [THANG]);
  return r.d ?? null;
}

/** Lệnh sửa từ chối có chủ đích (AC-8): main thoát 2, khác lỗi thường (thoát 1). */
export class TuChoi extends Error {}

/** Dấu lập mốc đã ghi cho ngày (dòng do1-chuyen-bac skip mới nhất của ngày), null khi không có. */
export async function dauNgay(client, ngay) {
  const { rows: [r] } = await client.query(
    `SELECT status, detail::jsonb ->> 'ly_do' AS ly_do FROM dq_check_results
      WHERE check_name = 'do1-chuyen-bac' AND detail::jsonb ->> 'ngay' = $1 ORDER BY checked_at DESC, id DESC LIMIT 1`, [ngay]);
  return r?.status === "skip" && NHAN_MOC.has(r.ly_do) ? r.ly_do : null;
}

/** Nhãn ngày lập mốc (bảng 1 design §2), luật đầu tiên khớp thắng: dấu đã ghi → bảng đơn vị rỗng → bảng còn thang cũ →
 *  ngày áp thang → không (so như thường). Đột biến cho chiều đỏ: bo-giu-moc bỏ dấu và ngày áp; bo-ngay-ap bỏ ngày áp;
 *  ngay-ap-truoc-rong đưa ngày áp lên trước bảng rỗng. */
export function nhanNgay({ dau, bangRong, coThangCu, ngay, tuNgay, dotBien }) {
  const theoDau = dotBien === "bo-giu-moc" ? null : dau;
  const theoNgayAp = dotBien !== "bo-giu-moc" && dotBien !== "bo-ngay-ap" && tuNgay != null && ngay === tuNgay;
  if (theoDau) return theoDau;
  if (dotBien === "ngay-ap-truoc-rong" && theoNgayAp) return "doi-thang";
  if (bangRong) return "lap-moc";
  if (coThangCu) return "doi-thang";
  if (theoNgayAp) return "doi-thang";
  return null;
}

/** Sửa ngày đổi thang đã qua (AC-8): ghi lại dấu doi-thang của ngày áp, dòng chuyển của đúng ngày ấy theo Hỏi-2. Không đụng
 *  data_level_unit hay ngày khác. Đã có dấu doi-thang ở ngày khác ngày áp → từ chối (TuChoi, thoát 2). Dấu ghi giờ nằm trong
 *  ngày áp (AC-10): least(giờ chạy, cuối ngày áp giờ VN) — ngoài khung xoá của lượt DO1 hôm nay, không nổi lên làm dòng mới
 *  nhất của loadDo1; kèm don_vi như dòng doi-thang của doHangNgay. Đột biến sua-gio-chay: giờ chạy, không don_vi (bản cũ). */
export async function suaNgayDoiThang(client, { write = false, hoi2 = HOI2, dotBien } = {}) {
  if (!(await co087(client))) return { bo_qua: "chua-ap-087" };
  const ngay = await ngayApThang(client, { dotBien });
  if (!ngay) return { bo_qua: "chua-co-thang-moi" };
  const { rows: lech } = await client.query(
    `SELECT DISTINCT detail::jsonb ->> 'ngay' AS d FROM dq_check_results
      WHERE check_name = 'do1-chuyen-bac' AND detail::jsonb ->> 'ly_do' = 'doi-thang' AND detail::jsonb ->> 'ngay' <> $1`, [ngay]);
  if (lech.length) throw new TuChoi(`DD-AC-8 ngày áp ${ngay} lệch ngày có dấu ${lech.map((r) => r.d).sort().join(", ")}`);
  const { rows: [n] } = await client.query("SELECT count(*)::int AS n FROM data_level_change WHERE snap_date = $1", [ngay]);
  if (write) {
    if (hoi2 !== "giu") {
      await client.query(dotBien === "sua-moi-ngay" ? "DELETE FROM data_level_change" : "DELETE FROM data_level_change WHERE snap_date = $1",
        dotBien === "sua-moi-ngay" ? [] : [ngay]);
    }
    await client.query(`DELETE FROM dq_check_results WHERE check_name = 'do1-chuyen-bac' AND detail::jsonb ->> 'ngay' = $1`, [ngay]);
    const gioCu = dotBien === "sua-gio-chay";
    const { rows: [dv] } = await client.query("SELECT count(*)::int AS n FROM data_level_unit");
    const cuoiNgay = new Date(new Date(khoangNgay(ngay)[1]).getTime() - 1).toISOString();
    await client.query(
      `INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail)
       VALUES (CASE WHEN $2::timestamptz IS NULL THEN clock_timestamp() ELSE least(clock_timestamp(), $2::timestamptz) END,
               'do1-chuyen-bac', 'tat-ca', 'skip', $1)`,
      [JSON.stringify({ ngay, ly_do: "doi-thang", ...(gioCu ? {} : { don_vi: dv.n }), thang: { ma: THANG, tu_ngay: ngay }, sua: true }),
        gioCu ? null : cuoiNgay]);
  }
  return { ngay, xoa: hoi2 === "giu" ? 0 : n.n };
}

/** Bậc hiện tại của mọi đơn vị — data_level_units() của 087, cùng tập với 610_data_level.sql. */
export async function donViHienTai(client, { dotBien } = {}) {
  const { rows } = await client.query(`
    SELECT d.unit_key, d.unit, d.data_level, d.ke_thieu, d.area_id, d.source,
           (SELECT jsonb_build_object(
              'kind', bool_or((c->>'kind')::boolean), 'property_type', bool_or((c->>'property_type')::boolean),
              'price_vnd', bool_or((c->>'price_vnd')::boolean), 'area_m2', bool_or((c->>'area_m2')::boolean),
              'area_id', bool_or((c->>'area_id')::boolean), 'measured', coalesce(bool_or((c->>'measured')::boolean), false),
              'tin', CASE WHEN d.unit = 'can' THEN coalesce(jsonb_agg(x.offer_id ORDER BY x.offer_id), '[]'::jsonb)
                          ELSE '[]'::jsonb END,
              'toa_chu', coalesce(bool_or(x.block_raw IS NOT NULL AND x.block_raw <> ''), false))
              FROM (SELECT o.offer_id, o.block_raw, ${CORE_SQL("o", dotBien)} AS c
                      FROM sale_offers o WHERE o.offer_id = ANY (d.offer_ids)) x) AS core,
           w.id AS ward_id, m.id AS market_id
      FROM data_level_units() d
      LEFT JOIN areas w ON w.id = d.area_id AND w.region_type = 'submarket'
      LEFT JOIN areas m ON m.region_type = 'market' AND m.id IN (d.area_id, (SELECT parent_id FROM areas WHERE id = d.area_id))`);
  return new Map(rows.map((r) => [r.unit_key, {
    unit_key: r.unit_key, unit: r.unit, source: r.source, data_level: r.data_level, ke_thieu: r.ke_thieu,
    core: { ...r.core, tin: r.core?.tin ?? [] }, market_id: r.market_id, ward_id: r.ward_id,
    project_key: null, building_key: null,   // dự án, toà của đơn vị có khi bảng nối tin → nút danh bạ có (GC)
  }]));
}

const chuaGan = (u, chieu) => (chieu === "toa" && u.core?.toa_chu ? { chua: "chua-co-danh-ba" } : { chua: "khong-tin-hieu" });
export const KHOA_LAT_DON_VI = {
  thi_truong: (u) => u.market_id ?? { chua: "khong-tin-hieu" },
  phuong: (u) => u.ward_id ?? { chua: "khong-tin-hieu" },
  du_an: (u) => u.project_key ?? chuaGan(u, "du_an"),
  toa: (u) => u.building_key ?? chuaGan(u, "toa"),
};

/** Ghi dòng chuyển của ngày: gộp với dòng đã có cùng (ngày, đơn vị) — giữ from đầu ngày, to mới nhất; về bậc cũ thì xoá. */
async function ghiChuyen(client, ngay, dong) {
  for (const d of dong) {
    const { rows: [cu] } = await client.query(
      `SELECT from_level, ly_do FROM data_level_change WHERE snap_date = $1 AND unit_key = $2`, [ngay, d.unit_key]);
    const from = cu ? cu.from_level : d.from_level;
    if (cu && from === d.to_level) {
      await client.query(`DELETE FROM data_level_change WHERE snap_date = $1 AND unit_key = $2`, [ngay, d.unit_key]);
      continue;
    }
    const huong = from === null ? "moi" : d.to_level === null ? "mat" : d.to_level > from ? "len" : "tut";
    const lyDo = [...new Set([...(cu?.ly_do ?? []), ...d.ly_do])];
    await client.query(
      `INSERT INTO data_level_change (snap_date, unit_key, unit, source, from_level, to_level, huong, ly_do, market_id, ward_id,
                                      project_key, building_key)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       ON CONFLICT (snap_date, unit_key) DO UPDATE SET to_level = EXCLUDED.to_level, huong = EXCLUDED.huong, ly_do = EXCLUDED.ly_do`,
      [ngay, d.unit_key, d.unit, d.source, from, d.to_level, huong, lyDo, d.market_id, d.ward_id, d.project_key, d.building_key]);
  }
}

async function thayDonVi(client, nay, ngay) {
  await client.query("DELETE FROM data_level_unit");
  const ds = [...nay.values()];
  for (let i = 0; i < ds.length; i += 2000) {
    const lo = ds.slice(i, i + 2000);
    await client.query(
      `INSERT INTO data_level_unit (unit_key, unit, source, data_level, ke_thieu, core, market_id, ward_id, project_key, building_key, seen_on, scale)
       SELECT *, '${THANG}' FROM jsonb_to_recordset($1::jsonb) AS x(unit_key text, unit text, source text, data_level text, ke_thieu text,
              core jsonb, market_id text, ward_id text, project_key text, building_key text, seen_on date)`,
      [JSON.stringify(lo.map((u) => ({ ...u, seen_on: ngay })))]);
  }
}

/** Thẻ mẫu soát hai tuần gần nhất kèm nhãn người (nhãn mới nhất mỗi ô, mọi người gắn) và khu vực của tin. */
export async function docThe(client, ngay) {
  const { rows } = await client.query(
    `SELECT i.item_id, i.ref_id, i.stratum AS ngay, i.draft, o.area_id, w.id AS ward_id, m.id AS market_id,
            (SELECT jsonb_object_agg(field, jsonb_build_object('value', value, 'not_stated', not_stated))
               FROM (SELECT DISTINCT ON (field) field, value, not_stated FROM eval_labels l WHERE l.item_id = i.item_id
                      ORDER BY field, labeled_at DESC) x) AS nhan,
            (SELECT jsonb_agg(jsonb_build_object('saved_by', saved_by, 'draft_source', draft_source))
               FROM (SELECT DISTINCT ON (field) field, to_jsonb(l) ->> 'saved_by' AS saved_by, to_jsonb(l) ->> 'draft_source' AS draft_source
                       FROM eval_labels l WHERE l.item_id = i.item_id ORDER BY field, labeled_at DESC) x) AS xuat_xu
       FROM eval_label_items i
       LEFT JOIN LATERAL (SELECT r.area_id FROM sale_offer_records r WHERE r.source = 'S03' AND i.ref_id = ANY (r.post_ids)
                           ORDER BY (r.retired_at IS NULL) DESC LIMIT 1) o ON true
       LEFT JOIN areas w ON w.id = o.area_id AND w.region_type = 'submarket'
       LEFT JOIN areas m ON m.region_type = 'market' AND m.id IN (o.area_id, (SELECT parent_id FROM areas WHERE id = o.area_id))
      WHERE i.lat = $1 AND i.stratum >= to_char($2::date - 13, 'YYYY-MM-DD') AND i.stratum <= $3
      ORDER BY i.item_id`,
    [LAT_CUON_CHIEU, ngay, ngay]);
  return rows.map((r) => ({ ...r, item_id: Number(r.item_id) }));
}

/** Giá trị ô của thẻ: người đã gắn ô (kể cả «Không suy ra được» = null) thì theo người; chưa gắn mới lấy nháp của cách đọc hiện. */
const oThe = (t, f) => (t.nhan && f in t.nhan ? t.nhan[f].value : t.draft?.cach_doc?.[t.draft?.hien]?.o?.[f]) ?? null;
/** Chưa có liên kết danh bạ cho thẻ: bài nêu tên (dự án/toà) → «chưa có trong danh bạ», không nêu → «không nêu chỗ». */
const chuaThe = (t, f) => ({ chua: oThe(t, f) ? "chua-co-danh-ba" : "khong-tin-hieu" });
export const KHOA_LAT_THE = {
  thi_truong: (t) => t.market_id ?? { chua: "khong-tin-hieu" },
  phuong: (t) => t.ward_id ?? { chua: "khong-tin-hieu" },
  du_an: (t) => chuaThe(t, "project"),
  du_an_theo_chu: (t) => {
    const v = oThe(t, "project");
    return v ? `theo-chu-bai:${v}` : { chua: "khong-tin-hieu" };
  },
  toa: (t) => chuaThe(t, "building"),
};

/** Phân rã một tập thẻ theo mọi chiều: số thẻ và (n, giữ) của cách đọc hiện trên ô các thẻ đã soát. */
function latThe(the, ngay) {
  const tNay = tuanIso(ngay);
  const nay = the.filter((t) => tuanIso(t.ngay) === tNay);
  const ra = {};
  for (const [chieu, k] of Object.entries(KHOA_LAT_THE)) ra[chieu] = phanRa(nay, k);
  return ra;
}

/** Câu xoá dòng do1-* của ngày: theo ngày đo trong detail; giờ ghi chỉ dùng cho dòng cũ thiếu `ngay` (lượt bù `--ngay` ghi dòng ngày cũ
 * với giờ hôm nay, không được xoá theo giờ). Đột biến DA14-AC-5: `xoa-moi-ngay:<kiểm>` nối thêm vế, `xoa-theo-gio` là câu trước 03/12. */
export function sqlXoaNgay({ dotBien } = {}) {
  const sql = `DELETE FROM dq_check_results WHERE check_name IN ('do1-chuyen-bac', 'do1-giu-nhap', 'do1-bo-sot', 'do1-tin-hieu', 'do1-muc-gan')
         AND (detail::jsonb ->> 'ngay' = $1 OR (${dotBien === "xoa-theo-gio" ? "" : "detail::jsonb ->> 'ngay' IS NULL AND "}checked_at >= $2 AND checked_at < $3))`;
  return dotBien?.startsWith("xoa-moi-ngay:") ? `${sql.slice(0, -1)} OR check_name = '${dotBien.slice("xoa-moi-ngay:".length)}')` : sql;
}

/** Bốn nhóm số + dòng chuyển bậc của một ngày. Trả dòng dq (chưa ghi) và số đếm. */
export async function doHangNgay(client, { ngay = ngayVn(Date.now()), write = false, dotBien, hoi1 = HOI1, do2DotBien, log = console.log } = {}) {
  const ra = [];
  // ---- Chuyển bậc ----
  let lapMoc = false, chuyen = [];
  if (!(await co087(client))) {
    ra.push({ check_name: "do1-chuyen-bac", entity: "tat-ca", status: "skip", detail: { ly_do: "chua-ap-087" } });
  } else {
  const nay = await donViHienTai(client, { dotBien });
  const thang = { ma: THANG, tu_ngay: await tuNgayThang(client, ngay, { dotBien }) };
  const { rows: truocRows } = await client.query("SELECT * FROM data_level_unit");
  // Ngày lập mốc giữ là ngày lập mốc suốt cả ngày (do1-giu-dau-doi-thang): lượt sau cùng ngày không so bậc, không xoá dấu.
  const nhan = nhanNgay({
    dau: await dauNgay(client, ngay), bangRong: !truocRows.length,
    coThangCu: dotBien !== "bo-doi-thang" && truocRows.some((r) => r.scale !== THANG),   // bo-doi-thang: đột biến cho thước TB-AC-5
    ngay, tuNgay: await ngayApThang(client, { dotBien }), dotBien,
  });
  if (nhan) {
    // Đổi thang 08/11: bậc cũ đếm theo thang khác — so với nó là đọc lần hạ một lần thành tụt bậc. Lập mốc lại. Ngày lập mốc
    // không có dòng chuyển nào (AC-5 thang-bac-moi-b0-b5): Hỏi-1 «xoá» dọn cả dòng có sẵn của ngày, «giữ» chỉ không ghi thêm.
    lapMoc = true;
    if (write && hoi1 !== "giu" && dotBien !== "bo-don-ngay") await client.query("DELETE FROM data_level_change WHERE snap_date = $1", [ngay]);
    ra.push({ check_name: "do1-chuyen-bac", entity: "tat-ca", status: "skip", detail: { ly_do: nhan, don_vi: nay.size, thang } });
  } else {
    const truoc = new Map(truocRows.map((r) => [r.unit_key, r]));
    const tinTruoc = [...truoc.keys()].filter((k) => k.startsWith("tin:")).map((k) => k.slice(4));
    for (const u of truoc.values()) if (u.unit === "can") tinTruoc.push(...(u.core?.tin ?? []));
    const { rows: nghiRows } = await client.query(
      "SELECT offer_id FROM sale_offer_records WHERE retired_at IS NOT NULL AND offer_id = ANY ($1)", [tinTruoc]);
    chuyen = chuyenBac(truoc, nay, { nghi: new Set(nghiRows.map((r) => r.offer_id)), dotBien });
    await ghiChuyen(client, ngay, chuyen);
    const { rows: ngayRows } = await client.query("SELECT * FROM data_level_change WHERE snap_date = $1", [ngay]);
    // data_level_change không mang core: tra đơn vị (lần này, hoặc lần trước với đơn vị đã mất) để biết bài có nêu toà không.
    const donVi = (r) => nay.get(r.unit_key) ?? truoc.get(r.unit_key) ?? r;
    const lat = Object.fromEntries(Object.entries(KHOA_LAT_DON_VI).map(([c, k]) => [c, phanRa(ngayRows, (r) => k(dotBien === "lat-tren-dong" ? r : donVi(r)), () => 1, 30, { dotBien })]));
    ra.push({ check_name: "do1-chuyen-bac", entity: "tat-ca", status: "pass", detail: { ngay, ...demChuyenBac(ngayRows, { dotBien }), lat, thang } });
  }
  await thayDonVi(client, nay, ngay);
  }

  // ---- Mẫu soát: giữ nháp, bỏ sót ----
  const the = await docThe(client, ngay);
  const g = giuNhap(the, ngay, { dotBien });
  const coSoat = the.some((t) => t.nhan);
  ra.push({ check_name: "do1-giu-nhap", entity: "S03", status: coSoat ? "pass" : "skip",
    detail: { ngay, ...g, lat: latThe(the.filter((t) => t.nhan), ngay), ...(coSoat ? {} : { ly_do: "chua-co-the-soat" }) } });
  const b = boSot(the, ngay, { dotBien });
  ra.push({ check_name: "do1-bo-sot", entity: "S03", status: b.length ? "pass" : "skip",
    detail: { ngay, cach_doc: b, lat: latThe(the.filter((t) => t.nhan?.listing_intent?.value === "offer"), ngay) } });

  // ---- Tín hiệu không cần nhãn ----
  const [tu, den] = khoangNgay(ngay);
  const { rows: sl } = await client.query(
    `SELECT post_id, model, prompt_version, json_ok, listing_intent, kind, quote_ok, quote, probabilities
       FROM silver_labels WHERE source_code = 'S03' AND labeled_at >= $1 AND labeled_at < $2`, [tu, den]);
  const { rows: bietRows } = await client.query(
    `SELECT DISTINCT model, prompt_version, min(labeled_at) OVER (PARTITION BY model, prompt_version) AS dau
       FROM silver_labels WHERE source_code = 'S03' AND labeled_at >= $1::timestamptz - interval '14 days' AND labeled_at < $2`, [tu, den]);
  const daBiet = [...new Set(bietRows.map(khoaSilver))];
  const pids = [...new Set(sl.map((r) => r.post_id))];
  const { rows: tinSl } = await client.query(
    `SELECT DISTINCT ON (pid) pid, r.* FROM sale_offer_records r, unnest(r.post_ids) pid
      WHERE r.source = 'S03' AND pid = ANY ($1) ORDER BY pid, (r.retired_at IS NULL) DESC, r.offer_id`, [pids]);
  const th = tinHieu(sl, daBiet, new Map(tinSl.map((r) => [r.pid, oBoDocLuat(r)])), { dotBien });
  // Lát của tín hiệu: khu vực của tin mà bài thành (bài không thành tin → không nêu chỗ).
  const { rows: kv } = await client.query(
    `SELECT a.id, CASE WHEN a.region_type = 'submarket' THEN a.id END AS ward_id,
            CASE WHEN a.region_type = 'market' THEN a.id ELSE a.parent_id END AS market_id
       FROM areas a WHERE a.id = ANY ($1)`, [[...new Set(tinSl.map((r) => r.area_id).filter(Boolean))]]);
  const kvCua = new Map(kv.map((r) => [r.id, r]));
  const viTri = new Map(tinSl.map((r) => [r.pid, kvCua.get(r.area_id) ?? {}]));
  const toaChu = new Set(tinSl.filter((r) => r.block_raw).map((r) => r.pid));
  const duAnChu = new Set(sl.filter((r) => r.probabilities?.o?.project?.v).map((r) => r.post_id));
  const latSl = {
    thi_truong: phanRa(sl, (r) => viTri.get(r.post_id)?.market_id ?? { chua: "khong-tin-hieu" }),
    phuong: phanRa(sl, (r) => viTri.get(r.post_id)?.ward_id ?? { chua: "khong-tin-hieu" }),
    du_an: phanRa(sl, (r) => ({ chua: duAnChu.has(r.post_id) ? "chua-co-danh-ba" : "khong-tin-hieu" })),
    toa: phanRa(sl, (r) => ({ chua: toaChu.has(r.post_id) ? "chua-co-danh-ba" : "khong-tin-hieu" })),
  };
  ra.push({ check_name: "do1-tin-hieu", entity: "S03", status: th.cach_doc.some((x) => x.status === "pass") ? "pass" : "skip", detail: { ngay, ...th, lat: latSl } });
  // Khoá đọc gộp mới chưa có dòng so cặp (AC-10): ghi skip «chưa so cặp» một lần.
  const gopTheoDau = bietRows.filter((r) => String(r.prompt_version).startsWith("dg")).sort((a, b2) => a.dau - b2.dau).map(khoaSilver);
  for (const k of [...new Set(gopTheoDau)].slice(1)) {
    const { rows: [co] } = await client.query(
      "SELECT 1 FROM dq_check_results WHERE check_name = 'do1-so-sanh' AND entity = $1 LIMIT 1", [k]);
    if (!co) ra.push({ check_name: "do1-so-sanh", entity: k, status: "skip", detail: { ngay, ly_do: "chua-so-cap" } });
  }

  // ---- Mức gắn (DA14 chi-so-muc-gan): phân bố tin đang rao theo mức gắn + cảnh báo ô tụt; lịch sử đọc trước bước xoá ----
  ra.push(await mucGan(client, ngay, { dotBien }));

  // ---- Chặn rò (AC-9) rồi ghi ----
  const cam = await chuoiCam(client, the, sl, tinSl);
  if (dotBien?.startsWith("lo:")) for (const r of ra) r.detail = { ...r.detail, x: dotBien.slice(3) };
  // Ô lát theo chữ bài trùng chuỗi cấm (vd tên khu đô thị trùng tên người đăng) gộp vào «khac» trước khi soát.
  if (dotBien !== "bo-gop-o-cam") for (const r of ra) gopOCam(r.detail, cam);
  for (const r of ra) chanLo(dotBien === "lo-trich" ? { ...r.detail, trich: sl.find((x) => x.quote)?.quote } : dotBien === "lo-labeler" ? { ...r.detail, nguoi: cam.find((x) => x.nhan === "LABELER")?.chuoi } : r.detail, cam);
  if (write) {
    // Một dòng mỗi (kiểm, đối tượng, ngày đo): xoá theo ngày đo ghi trong detail (không theo giờ chạy), đóng dấu clock_timestamp()
    // để các lần chạy trong cùng giao dịch vẫn xếp được trước sau.
    if (dotBien !== "khong-xoa") await client.query(sqlXoaNgay({ dotBien }), [ngay, tu, den]);
    for (const r of ra) {
      await client.query(`INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail) VALUES (clock_timestamp(), $1, $2, $3, $4)`,
        [r.check_name, r.entity, r.status, JSON.stringify({ ngay, ...r.detail })]);
    }
  }
  const do2 = await chayDo2(client, ngay, { write, dotBien: do2DotBien, log });
  return { chuyen: chuyen.length, lap_moc: lapMoc, dq: ra, do2, giu_nhap_theo_xuat_xu: giuNhapTheoXuatXu(the, ngay) };
}

/** Cờ ghi của lệnh: --write ghi, --thu luôn thắng (chạy không ghi). */
export const coGhi = (a) => a.includes("--write") && !a.includes("--thu");

/** DO2 trong SAVEPOINT: lỗi (kể cả rò «LO DO2») lùi phần DO2, in một dòng JOB WARN [do2], không ném — DO1 của lượt vẫn ghi. */
export async function chayDo2(client, ngay, { write, dotBien, log = console.log } = {}) {
  let coSp = true;
  try { await client.query("SAVEPOINT do2"); } catch { coSp = false; }
  try {
    const kq = await doMotCanNha(client, ngay, { write, dotBien });
    if (coSp) await client.query("RELEASE SAVEPOINT do2");
    return { ...kq, loi: null };
  } catch (e) {
    if (coSp) await client.query("ROLLBACK TO SAVEPOINT do2").catch(() => {});
    if (dotBien === "do2-chan-do1") throw e;
    log(`JOB WARN [do2] ${String(e.message ?? e).split("\n")[0]}`);
    return { dong: [], loi: String(e.message ?? e) };
  }
}

/** Chuỗi không được có trong detail: tên nguồn thật, người gắn nhãn, chữ bài mẫu, câu trích dài, tên/SĐT người đăng. */
export async function chuoiCam(client, the, sl, tinSl) {
  const cam = [];
  // Tên nguồn thật và định danh nguồn (tầng A, cùng tập token với leak gate của sync-cloud). Rỗng = không soát được → dừng.
  // che-ten-nguon-khong-lay-tu-dau: cùng hàm nạp với sync-cloud — mỗi token mang cờ match_whole cho bộ soát (trungCam).
  // Thiếu bảng → [] → dừng như cũ.
  const reg = await docSourceNameEntries(client);
  if (!reg.length) throw new Error("LO TEN NGUON: source_registry không có tên nào để soát — không ghi");
  for (const e of reg) cam.push({ nhan: "TEN NGUON", chuoi: e.realName, wholeOnly: e.wholeOnly });
  const ids = the.map((t) => t.item_id);
  const { rows: lab } = await client.query("SELECT DISTINCT labeler_id FROM eval_labels WHERE item_id = ANY ($1)", [ids]);
  for (const r of lab) if (r.labeler_id?.length >= 6) cam.push({ nhan: "LABELER", chuoi: r.labeler_id });
  const { rows: bai } = await client.query(
    "SELECT DISTINCT ON (post_id) text, sender_name FROM stg_zalo_posts WHERE post_id = ANY ($1)", [the.map((t) => t.ref_id)]);
  for (const r of bai) {
    if (r.text?.length >= 20) cam.push({ nhan: "CHU BAI", chuoi: r.text.slice(0, 40) });
    if (r.sender_name?.length >= 4) cam.push({ nhan: "NGUOI DANG", chuoi: r.sender_name });
  }
  for (const r of sl) if (r.quote?.length >= 12) cam.push({ nhan: "TRICH", chuoi: r.quote });
  for (const r of tinSl) {
    if (r.seller_phone) cam.push({ nhan: "SDT", chuoi: r.seller_phone });
    if (r.seller_name?.length >= 4) cam.push({ nhan: "NGUOI DANG", chuoi: r.seller_name });
  }
  return cam;
}

/** Giữ nháp tuần này tách theo xuất xứ nhãn (NB2): chỉ in, dòng ghi dq_check_results không đổi. */
export function veTheoXuatXu(theo) {
  return Object.entries(theo).map(([x, g]) => {
    const cach = [...new Set(g.dong.map((d) => d.cach_doc))].map((c) => {
      const ds = g.dong.filter((d) => d.cach_doc === c);
      return `${c} giữ ${ds.reduce((s, d) => s + d.tuan_nay.giu, 0)}/${ds.reduce((s, d) => s + d.tuan_nay.n, 0)} ô`;
    });
    return `  giữ nháp, nhãn ${x}: ${g.ty_le_soat.tuan_nay.soat} thẻ${cach.length ? ` · ${cach.join(" · ")}` : ""}`;
  });
}

async function main() {
  const a = process.argv.slice(2);
  const write = coGhi(a);
  const ngay = a.includes("--ngay") ? a[a.indexOf("--ngay") + 1] : ngayVn(Date.now());
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  await client.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(56083)");
    if (a.includes("--sua-ngay-doi-thang")) {
      const s = await suaNgayDoiThang(client, { write });
      await client.query(write ? "COMMIT" : "ROLLBACK");
      console.log(s.bo_qua ? `do-hang-ngay --sua-ngay-doi-thang: bỏ qua (${s.bo_qua})`
        : `do-hang-ngay --sua-ngay-doi-thang: ngày ${s.ngay} · ${s.xoa} dòng chuyển ${write ? "đã xoá" : "sẽ xoá"}${HOI2 === "giu" ? " (Hỏi-2: giữ)" : ""}; dấu doi-thang ${write ? "đã ghi lại" : "sẽ ghi lại"}${write ? "" : " (không ghi)"}`);
      return;
    }
    const kq = await doHangNgay(client, { ngay, write });
    await client.query(write ? "COMMIT" : "ROLLBACK");
    console.log(`do-hang-ngay ${ngay}: ${kq.lap_moc ? "lập mốc" : `${kq.chuyen} đơn vị đổi bậc`}; ${[...kq.dq, ...(kq.do2?.dong ?? [])].map((r) => `${r.check_name}=${r.status}`).join(" ")}${write ? "" : " (không ghi)"}`);
    for (const d of veTheoXuatXu(kq.giu_nhap_theo_xuat_xu)) console.log(d);
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally { await client.end(); }
}
const isMain = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main().catch((e) => { console.error(e.message ?? e); process.exit(e instanceof TuChoi ? 2 : 1); });
