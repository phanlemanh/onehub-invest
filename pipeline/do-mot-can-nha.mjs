// do-mot-can-nha.mjs — DO2 đo Một Căn Nhà (hồ sơ do-mot-can-nha): bốn nhóm số mỗi ngày vào dq_check_results —
//   do2-gan-dung (căn · trục · toà, từ mẫu soát cặp tin–căn lát do2-tin-can), do2-tach-nham, do2-gop-nham (từ cặp nghi và thẻ
//   cặp gom:do2-…), do2-tre-ngung-rao (mỗi mã nguồn). Mọi nhóm có lát thị trường, phường/xã, dự án, toà (+ trục) và ô chua-gan.
// Bên gọi duy nhất: do-hang-ngay.mjs (cùng giao dịch, khoá 56083, bọc SAVEPOINT — lỗi DO2 chỉ in JOB WARN [do2]).
// Luật 7: chỉ ghi số đo, thẻ soát, thẻ cặp; không đổi khoá gộp, không nối căn, không ghi tin hay danh bạ.
// Luật 10: số tính ở đây, app chỉ đọc. Thiết kế: docs/superpowers/specs/2026-12-20-do-mot-can-nha-design.md.
import { createHash } from "node:crypto";

import { chanLo, gopOCam, phanRa, tuanIso, tuanTruoc, wilson } from "./lib/do-hang-ngay.mjs";
import { chuanTang, chuanTen, chuanTruc } from "./lib/ghep-tin-truc-can.mjs";
import { cheGiaTri } from "./lib/che-ten-nguon-gia-tri.mjs";
import { docSourceNameEntries } from "./lib/source-name-entries.mjs";

export const LAT_DO2 = "do2-tin-can";
/** Mẫu soát mỗi ngày: căn ≤ 2, trục ≤ 3, toà phần còn lại, tổng 8. */
export const TRAN_MAU = Object.freeze({ can: 2, truc: 3, tong: 8 });
/** Hỏi-1 ở Cổng Phạm vi (Mạnh 21/12, theo khuyến nghị): cặp nghi tách lệch diện tích ≤ 1 m², giá ≤ 3 %. */
export const NGUONG_TACH = Object.freeze({ m2: 1, gia: 0.03 });
/** Thẻ cặp mới mỗi ngày: nghi tách ≤ 2, nghi gộp ≤ 2. */
export const TRAN_THE = Object.freeze({ tach: 2, gop: 2 });
/** Tồn đọng ngừng rao: tin sống không thấy lại quá 21 ngày. */
export const NGUONG_TON_DONG_NGAY = 21;
export const NGUON_TRE = Object.freeze(["S03", "S05", "S06"]);
export const MUC_DO2 = Object.freeze(["can", "truc", "toa"]);
const CHIEU = ["thi_truong", "phuong", "du_an", "toa"];

const md5 = (s) => createHash("md5").update(s).digest("hex");
const luiNgay = (ngay, d) => new Date(Date.parse(`${ngay}T00:00:00Z`) - d * 86400e3).toISOString().slice(0, 10);
/** Thứ Hai (giờ VN) của tuần chứa `ngay`. */
const dauTuan = (ngay) => luiNgay(ngay, (new Date(`${ngay}T00:00:00Z`).getUTCDay() + 6) % 7);

/** Một tỉ lệ k/n kèm Wilson 95 %; n = 0 → null (không bao giờ ô tỉ lệ 0 khi chưa soát). */
export function oTiLe(k, n) {
  if (!n) return null;
  const w = wilson(k, n);
  return { k, n, ti_le: k / n, thap: w.thap, cao: w.cao };
}
/** Tuần này so tuần trước: chênh và «có ý nghĩa» khi hai khoảng Wilson không chồng nhau. */
export function soTuan(nay, truoc) {
  const chenh = nay && truoc ? nay.ti_le - truoc.ti_le : null;
  const coYNghia = Boolean(nay && truoc && (nay.thap > truoc.cao || nay.cao < truoc.thap));
  return { nay, truoc, chenh, co_y_nghia: coYNghia };
}

/** Phân rã theo một chiều qua phanRa của DO1; khoá null → ô `chua-gan` (luôn có mặt, không rơi vào khac). */
export function latChieu(rows, khoa, dem = () => 1, { dotBien } = {}) {
  const { o, tong } = phanRa(rows, (r) => khoa(r) ?? { chua: "khong-tin-hieu" }, dem);
  const ra = { ...o };
  ra["chua-gan"] = ra["khong-tin-hieu"] ?? 0;
  delete ra["khong-tin-hieu"];
  delete ra["chua-co-danh-ba"];
  if (dotBien === "bo-chua-gan") delete ra["chua-gan"];
  return { o: ra, tong };
}
/** Bốn chiều (+ trục khi `coTruc`) cho một tập tin đã có vị trí. */
export function latDo2(rows, { coTruc = false, dem, dotBien } = {}) {
  const khoa = { thi_truong: (r) => r.market_id, phuong: (r) => r.ward_id, du_an: (r) => r.project_node_id, toa: (r) => r.building_key };
  if (coTruc) khoa.truc = (r) => r.stack_key;
  const lat = Object.fromEntries(Object.entries(khoa).map(([c, f]) => [c, latChieu(rows, f, dem, { dotBien })]));
  if (dotBien === "roi-o-lat") {
    const o = lat.toa.o, k = Object.keys(o).find((x) => x !== "chua-gan" && x !== "khac") ?? "chua-gan";
    delete o[k];
  }
  return lat;
}
/** Tự soát lát: tổng ô mỗi chiều bằng tổng chung; trả tên phép soát lệch hay null. */
export function soatLat(lat, tong) {
  for (const v of Object.values(lat ?? {})) {
    const s = Object.values(v.o).reduce((a, b) => a + b, 0);
    if (s !== tong) return "lat-lech";
  }
  return null;
}

/** Nơi gắn của tin ĐÃ NGHỈ: ba view gắn chỉ nhận tin sống, và bước ghép rút phát biểu của tin nghỉ ở đêm kế — nên đọc phát biểu
 *  còn hiệu lực TẠI LÚC NGHỈ (created_at ≤ retired_at < retracted_at). Một giá trị duy nhất mới nhận; toà chữ bài trước toà quy ước. */
const SQL_VI_TRI_NGHI = `
  WITH RECURSIVE goc AS (
    SELECT id AS node_id, id AS cur_id, node_type, parent_id, 0 AS sau FROM asset_nodes
    UNION ALL
    SELECT g.node_id, n.id, n.node_type, n.parent_id, g.sau + 1 FROM goc g JOIN asset_nodes n ON n.id = g.parent_id
     WHERE g.node_type <> 'project' AND g.sau < 16),
  du_an_goc AS (SELECT node_id, cur_id AS root_id FROM goc WHERE node_type = 'project'),
  tin AS (SELECT offer_id, source, post_ids, property_type, originating_system_key, retired_at FROM sale_offer_records
           WHERE offer_id = ANY ($1) AND retired_at IS NOT NULL),
  pb AS (SELECT t.offer_id, f.field, f.value, f.rule_id
           FROM tin t CROSS JOIN LATERAL unnest(t.post_ids) AS p(post_id)
           JOIN field_assertions f ON f.subject_key = t.source || ':' || p.post_id
            AND f.field IN ('project_node_id', 'universal_property_id', 'universal_property_sub_id')
            AND f.created_at <= t.retired_at AND (f.retracted_at IS NULL OR f.retracted_at > t.retired_at)
          WHERE t.source IN ('S03', 'S05')),
  du_an AS (
    SELECT pb.offer_id, d.root_id FROM pb JOIN du_an_goc d ON d.node_id = CASE WHEN pb.value ~ '^[0-9]+$' THEN pb.value::bigint END
     WHERE pb.field = 'project_node_id'
    UNION
    SELECT t.offer_id, d.root_id FROM tin t
      JOIN stg_chotot_ads c ON c.list_id::text = t.originating_system_key
      JOIN registry_aliases a ON a.source = 'S06' AND a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.object_key LIKE 'node:%'
       AND a.value = 'du_an/' || (c.payload ->> 'projectid')
      JOIN du_an_goc d ON d.node_id = substring(a.object_key FROM 6)::bigint
     WHERE t.source = 'S06' AND t.property_type = 'apartment'),
  toa AS (
    SELECT DISTINCT pb.offer_id, b.building_key, pb.rule_id <> 'quy-uoc-nhom-toa' AS chu_bai
      FROM pb JOIN buildings b ON b.upi = pb.value AND b.status = 'active'
     WHERE pb.field = 'universal_property_id'),
  toa_chon AS (
    SELECT offer_id, min(building_key) AS building_key FROM toa x
     WHERE chu_bai OR NOT EXISTS (SELECT 1 FROM toa y WHERE y.offer_id = x.offer_id AND y.chu_bai)
     GROUP BY offer_id HAVING count(DISTINCT building_key) = 1),
  truc AS (
    SELECT offer_id, min(split_part(value, ':', 1)) AS stack_key FROM pb WHERE field = 'universal_property_sub_id'
     GROUP BY offer_id HAVING count(DISTINCT split_part(value, ':', 1)) = 1)
  SELECT t.offer_id, (SELECT min(root_id)::text FROM du_an d WHERE d.offer_id = t.offer_id HAVING count(DISTINCT root_id) = 1) AS project_node_id,
         k.building_key, CASE WHEN k.building_key IS NOT NULL THEN s.stack_key END AS stack_key
    FROM tin t LEFT JOIN toa_chon k USING (offer_id) LEFT JOIN truc s USING (offer_id)`;

/** Vị trí lát của tin (thị trường, phường, dự án, toà, trục). Tin sống: view offer_registry_link; tin đã nghỉ: nơi gắn lúc nghỉ. */
export async function viTriTin(client, ids, { dotBien } = {}) {
  if (!ids.length) return new Map();
  const { rows } = await client.query(
    `SELECT r.offer_id, r.retired_at IS NOT NULL AS nghi, w.id AS ward_id, m.id AS market_id, l.project_node_id::text AS project_node_id,
            l.building_key, l.stack_key
       FROM sale_offer_records r
       LEFT JOIN areas w ON w.id = r.area_id AND w.region_type = 'submarket'
       LEFT JOIN areas m ON m.id = w.parent_id AND m.region_type = 'market'
       LEFT JOIN offer_registry_link l ON l.offer_id = r.offer_id
      WHERE r.offer_id = ANY ($1)`, [ids]);
  const ra = new Map(rows.map((r) => [r.offer_id, r]));
  const nghi = rows.filter((r) => r.nghi).map((r) => r.offer_id);
  if (nghi.length && dotBien !== "nghi-mat-vi-tri") {
    for (const r of (await client.query(SQL_VI_TRI_NGHI, [nghi])).rows) Object.assign(ra.get(r.offer_id), r);
  }
  return ra;
}

// ---------------- Mẫu soát cặp tin–căn (AC-1) ----------------

/** Tin S03 sống gắn mức căn, trục, toà, kèm tên toà, mã trục, tầng máy gắn và bài đầu. */
export async function ungVienMau(client) {
  const { rows } = await client.query(
    `SELECT l.offer_id, l.muc, rb.building_name AS toa, l.stack_key,
            (SELECT split_part(a.value, '/', array_length(string_to_array(a.value, '/'), 1)) FROM registry_aliases a
              WHERE a.object_key = l.stack_key AND a.kind = 'ma_nguon' AND a.retired_at IS NULL ORDER BY a.id LIMIT 1) AS truc,
            l.unit_floor_location AS tang, r.post_ids[1] AS ref_id
       FROM offer_registry_link l
       JOIN sale_offers r ON r.offer_id = l.offer_id
       LEFT JOIN registry_buildings rb ON rb.building_key = l.building_key
      WHERE r.source = 'S03' AND l.muc IN ('can', 'truc', 'toa') AND cardinality(r.post_ids) > 0`);
  return rows;
}

/** Nháp khuôn DO1 cho lát do2-tin-can: giá trị là tên toà, mã trục, tầng máy gắn; ô không gắn là null. */
export function dungNhapDo2(t, { dotBien } = {}) {
  const o = { building: t.toa ?? null, stack: t.muc === "toa" ? null : (t.truc ?? null), floor: t.muc === "can" ? (t.tang ?? null) : null };
  const d = { hien: "gan-can", cach_doc: { "gan-can": { trang_thai: "co", o } }, offer_id: t.offer_id, muc: t.muc };
  if (dotBien === "nhap-thieu-hien") delete d.hien;
  return d;
}

/** Chọn mẫu ngày D: mỗi mức theo md5(offer_id || D), căn ≤ 2, trục ≤ 3, toà phần còn lại tới 8. */
export function chonMauDo2(ungVien, ngay, daCo = new Set(), { dotBien } = {}) {
  const xep = ungVien.filter((t) => dotBien === "lap-the" || !daCo.has(t.offer_id))
    .map((t) => ({ ...t, h: md5(t.offer_id + ngay) })).sort((a, b) => a.h.localeCompare(b.h));
  const theoMuc = (m) => xep.filter((t) => t.muc === m);
  const tran = dotBien === "bo-tran-muc" ? { can: TRAN_MAU.tong, truc: TRAN_MAU.tong } : TRAN_MAU;
  const can = theoMuc("can").slice(0, tran.can), truc = theoMuc("truc").slice(0, tran.truc);
  const toa = theoMuc("toa").slice(0, Math.max(0, TRAN_MAU.tong - can.length - truc.length));
  return [...can, ...truc, ...toa].slice(0, TRAN_MAU.tong);
}

/** Rút và (khi write) ghi thẻ soát ngày D. Chạy lại cùng ngày không thêm thẻ. */
export async function rutMau(client, ngay, { write = false, dotBien } = {}) {
  const { rows: co } = await client.query("SELECT draft ->> 'offer_id' AS offer_id, stratum FROM eval_label_items WHERE lat = $1", [LAT_DO2]);
  // Ngày đã có thẻ thì không rút thêm (chạy lại cùng ngày giữ nguyên mẫu).
  if (write && dotBien !== "lap-the" && co.some((r) => r.stratum === ngay)) return { them: 0, chon: [], the: [] };
  const daCo = new Set(co.map((r) => r.offer_id));
  const chon = chonMauDo2(await ungVienMau(client), ngay, daCo, { dotBien });
  const the = [];
  if (!write) return { them: 0, chon, the };
  for (const t of chon) {
    const ma = dotBien === "lap-the" ? `${t.offer_id}:${ngay}` : t.offer_id;
    const res = await client.query(
      `INSERT INTO eval_label_items (lat, source_code, ref_id, text_hash, split, double_label, seed, stratum, draft)
       VALUES ($1, 'S03', $2, $3, 'dev', false, $4, $5, $6) ON CONFLICT DO NOTHING RETURNING item_id`,
      [LAT_DO2, dotBien === "lap-the" ? `${t.ref_id}:${ngay}` : t.ref_id, md5(`do2:${ma}`), `do2-${ngay}`, ngay, dungNhapDo2(t, { dotBien })]);
    if (res.rowCount) the.push({ item_id: Number(res.rows[0].item_id), offer_id: t.offer_id, muc: t.muc });
  }
  return { them: the.length, chon, the };
}

// ---------------- Gắn đúng theo mức (AC-3) ----------------

const trong = (v) => v === null || v === undefined || String(v).trim() === "";
/** Luật đúng theo mức: toà khớp chuanTen; trục = toà (nếu người ghi) và trục khớp chuanTruc — người để trống trục mà máy gắn trục
 *  là sai; căn = trục và tầng khớp. */
export function dungTheoMuc(nhap, nguoi, muc, { dotBien } = {}) {
  const ten = dotBien === "toa-khong-chuan" ? (s) => String(s) : chuanTen;
  const toaDung = !trong(nhap.building) && !trong(nguoi.building) && ten(nhap.building) === ten(nguoi.building);
  if (muc === "toa") return toaDung;
  const toaOk = trong(nguoi.building) || toaDung;
  const trucDung = trong(nguoi.stack)
    ? dotBien === "trong-la-dung"
    : !trong(nhap.stack) && chuanTruc(String(nhap.stack)) !== null && chuanTruc(String(nhap.stack)) === chuanTruc(String(nguoi.stack));
  if (muc === "truc") return toaOk && trucDung;
  // Tầng không đọc được ở một trong hai bên (chuanTang trả null) là không khớp, không phải «null bằng null».
  const tang = trong(nhap.floor) || trong(nguoi.floor) ? null : chuanTang(String(nhap.floor));
  const tangDung = dotBien === "tang-null-la-dung" ? chuanTang(String(nhap.floor)) === chuanTang(String(nguoi.floor))
    : tang !== null && tang === chuanTang(String(nguoi.floor));
  return toaOk && trucDung && tangDung;
}

/** Thẻ soát đã có nhãn người, kèm nhãn mới nhất mỗi ô. */
export async function docTheSoat(client) {
  const { rows } = await client.query(
    `SELECT i.item_id, i.stratum, i.draft,
            jsonb_object_agg(x.field, x.value) AS nhan
       FROM eval_label_items i
       JOIN LATERAL (SELECT DISTINCT ON (field) field, CASE WHEN not_stated THEN NULL ELSE value END AS value
                       FROM eval_labels WHERE item_id = i.item_id AND field IN ('building', 'stack', 'floor')
                      ORDER BY field, labeled_at DESC, id DESC) x ON true
      WHERE i.lat = $1
      GROUP BY i.item_id, i.stratum, i.draft`, [LAT_DO2]);
  return rows.map((r) => ({ ...r, muc: r.draft?.muc, offer_id: r.draft?.offer_id, nhap: r.draft?.cach_doc?.["gan-can"]?.o ?? {} }));
}

/** Ba dòng do2-gan-dung của ngày D (mỗi mức), tuần này + tuần trước. */
export async function ganDung(client, ngay, { dotBien } = {}) {
  const tuan = tuanIso(ngay), truoc = tuanTruoc(tuan, ngay);
  const the = (await docTheSoat(client)).filter((t) => t.stratum && t.stratum <= ngay)
    .map((t) => ({ ...t, tuan: tuanIso(String(t.stratum).slice(0, 10)), dung: dungTheoMuc(t.nhap, t.nhan ?? {}, t.muc, { dotBien }) }));
  const viTri = await viTriTin(client, [...new Set(the.map((t) => t.offer_id))]);
  return MUC_DO2.map((muc) => {
    const cua = (tu) => the.filter((t) => t.muc === muc && t.tuan === tu);
    const nay = cua(tuan), tr = cua(truoc);
    const s = soTuan(oTiLe(nay.filter((t) => t.dung).length, nay.length), oTiLe(tr.filter((t) => t.dung).length, tr.length));
    const rows = nay.map((t) => ({ ...(viTri.get(t.offer_id) ?? {}), dung: t.dung }));
    const coTruc = muc !== "toa";
    const detail = { tuan, tuan_truoc: truoc, ...s, lat: latDo2(rows, { coTruc, dotBien }),
      lat_dung: latDo2(rows, { coTruc, dem: (r) => (r.dung ? 1 : 0) }) };
    if (!nay.length) {
      if (dotBien === "chua-soat-ghi-0") return { check_name: "do2-gan-dung", entity: muc, status: "pass", detail: { ...detail, nay: { k: 0, n: 0, ti_le: 0 } } };
      return { check_name: "do2-gan-dung", entity: muc, status: "skip", detail: { ...detail, ly_do: "chua-soat" }, tong: 0 };
    }
    return { check_name: "do2-gan-dung", entity: muc, status: "pass", detail, tong: nay.length };
  });
}

// ---------------- Tách nhầm, gộp nhầm (AC-4, AC-5) ----------------

const TACH = "[\\s.,\\-/()•·]{0,3}";
const SDT_RE = new RegExp(`(?<!\\d)(?:\\+84(?:${TACH}\\d){8,10}|84${TACH}[35789](?:${TACH}\\d){8}|0(?:${TACH}\\d){8,10})(?!\\d)`, "g");
const SDT_THIEU_0 = /(?<![\d.,])[35789]\d{8}(?!\d)/g;
const URL_RE = /(?:https?:\/\/|www\.)\S+/gi;
const NHOM_NGHIN = /^\d{3}(?:[.,]\d{3})+/;
const NGAY_RE = /(?<![\d./-])(\d{1,2})([/.-])(\d{1,2})\2(20\d{2}|\d{2})(?!\d|[/.-]\d)/g;
const GIA_SAU_84 = /^84 \d{1,3}(?:[.,]\d{3})*[.,]000$/;
const DAU_SDT = new RegExp(`^[\\s.,\\-/()•·]{0,4}(?:\\+84|84${TACH}[35789]|0${TACH}\\d|[35789]\\d{8}(?!\\d))`);
const cheDoan = (chu) =>
  chu.replace(SDT_RE, (m, i, t) => ((/\d[.,]$/.test(t.slice(0, i)) && NHOM_NGHIN.test(m)) || GIA_SAU_84.test(m) ? m : "[SĐT]"))
    .replace(SDT_THIEU_0, (m) => (m.endsWith("000") ? m : "[SĐT]"));
function laNgay(m, sau) {
  if (+m[1] < 1 || +m[1] > 31 || +m[3] < 1 || +m[3] > 12) return false;
  return m[4].length === 4 || !/^[\s.,\-/()•·]{0,3}\d/.test(sau) || DAU_SDT.test(sau);
}
/** Che SĐT, URL (chép luật cheSdt của agent/src/enrich/gom-mu-s03/thuan.ts) rồi che tên nguồn thật (cheGiaTri). */
export function cheChuThe(chu, entries = []) {
  const t = String(chu ?? "").replace(URL_RE, "[URL]");
  let ra = "", tu = 0;
  for (const m of t.matchAll(NGAY_RE)) {
    const den = m.index + m[0].length;
    if (!laNgay(m, t.slice(den))) continue;
    ra += cheDoan(t.slice(tu, m.index)) + m[0];
    tu = den;
  }
  const s = ra + cheDoan(t.slice(tu));
  return entries.length ? cheGiaTri(s, entries).giaTri : s;
}

/** Cặp nghi tách: cùng toà, cùng loại tin, cùng phòng ngủ, lệch m² và giá trong NGUONG_TACH, không cùng khoá căn. */
export async function capNghiTach(client, { dotBien } = {}) {
  const ng = dotBien === "nghi-tach-long" ? { m2: 2, gia: NGUONG_TACH.gia } : NGUONG_TACH;
  const khacCan = dotBien === "cung-can-la-tach" ? "true" : "(a.unit_key IS NULL OR b.unit_key IS NULL OR a.unit_key <> b.unit_key)";
  const { rows } = await client.query(
    `WITH t AS (SELECT o.offer_id, l.building_key, l.unit_key, o.kind, o.area_m2, o.bedrooms, o.price_vnd p, o.seller_phone_hash h
                  FROM offer_registry_link l JOIN sale_offers o USING (offer_id)
                 WHERE l.building_key IS NOT NULL AND o.area_m2 > 0 AND o.price_vnd > 0)
     SELECT a.offer_id AS a, b.offer_id AS b, a.building_key,
            CASE WHEN a.h IS NULL OR b.h IS NULL THEN 'chua-ro' WHEN a.h = b.h THEN 'cung' ELSE 'khac' END AS nguoi
       FROM t a JOIN t b ON a.building_key = b.building_key AND a.offer_id < b.offer_id AND a.kind = b.kind
        AND abs(a.area_m2 - b.area_m2) <= $1::numeric AND a.bedrooms IS NOT DISTINCT FROM b.bedrooms
        AND abs(a.p - b.p) <= $2::numeric * greatest(a.p, b.p) AND ${khacCan}${dotBien === "khac-nguoi" ? " AND a.h IS DISTINCT FROM b.h" : ""}
      ORDER BY a.offer_id, b.offer_id`, [ng.m2, ng.gia]);
  if (dotBien === "phan-nguoi-lech") for (const r of rows) if (r.nguoi === "chua-ro") r.nguoi = "khac";
  return rows;
}
/** Cặp tin cùng khoá căn (thẻ nghi gộp) và số căn có ≥ 2 tin. */
export async function capCungCan(client) {
  const { rows } = await client.query(
    `SELECT a.offer_id AS a, b.offer_id AS b, a.unit_key
       FROM offer_registry_link a JOIN offer_registry_link b ON a.unit_key = b.unit_key AND a.offer_id < b.offer_id
      WHERE a.unit_key IS NOT NULL ORDER BY a.offer_id, b.offer_id`);
  return rows;
}

/** Bản chữ của một tin cho thẻ cặp: bài đầu đã che, số lần đăng, lần đầu, lần cuối. */
async function banChu(client, ids, entries) {
  const { rows } = await client.query(
    `SELECT r.offer_id, r.n_reposts, r.first_seen, r.last_seen, p.text
       FROM sale_offer_records r LEFT JOIN LATERAL (SELECT text FROM stg_zalo_posts WHERE post_id = r.post_ids[1] LIMIT 1) p ON true
      WHERE r.offer_id = ANY ($1)`, [ids]);
  return new Map(rows.map((r) => [r.offer_id, { chu: r.text ? cheChuThe(r.text, entries) : "", so_lan: Number(r.n_reposts ?? 1),
    dau: new Date(r.first_seen).toISOString(), cuoi: new Date(r.last_seen).toISOString(), offer_id: r.offer_id }]));
}

/** Rút thẻ cặp ngày D: nghi tách ≤ 2, nghi gộp ≤ 2, mã gom:do2-<tuần>:<A>|<B>; thẻ đã có (mọi trạng thái) không dựng lại. */
export async function dungTheCap(client, ngay, { write = false, dotBien, entries = [] } = {}) {
  const tuan = tuanIso(ngay);
  const tienTo = dotBien === "tien-to-gt4" ? `gom:${tuan}:` : `gom:do2-${tuan}:`;
  const { rows: co } = await client.query(
    `SELECT item_id, evidence ->> 'ngay' AS ngay FROM review_queue WHERE item_type = 'data_quality' AND item_id LIKE 'gom:do2-%'`);
  const daCo = new Set(co.map((r) => r.item_id.replace(/^gom:do2-[^:]+:/, "")));
  // Ngày đã dựng thẻ cặp thì không dựng thêm (chạy lại cùng ngày).
  if (write && dotBien !== "bo-tran-the" && co.some((r) => r.ngay === ngay)) return { them: 0, the: [] };
  const chon = (cap, n) => cap.filter((c) => !daCo.has(`${c.a}|${c.b}`))
    .sort((x, y) => md5(x.a + x.b + ngay).localeCompare(md5(y.a + y.b + ngay))).slice(0, dotBien === "bo-tran-the" ? 99 : n);
  const tach = chon(await capNghiTach(client), TRAN_THE.tach).map((c) => ({ ...c, phia: "do2-nghi-tach" }));
  const gop = chon(await capCungCan(client), TRAN_THE.gop).map((c) => ({ ...c, phia: "do2-nghi-gop" }));
  if (!write) return { them: 0, the: [...tach, ...gop] };
  const ban = await banChu(client, [...tach, ...gop].flatMap((c) => [c.a, c.b]), entries);
  let them = 0;
  for (const c of [...tach, ...gop]) {
    const a = ban.get(c.a), b = ban.get(c.b);
    const ev = { tuan, ngay, phia: c.phia, ...(c.nguoi ? { nguoi: c.nguoi } : {}), a, b };
    if (dotBien === "bo-che") {
      const { rows: [g] } = await client.query(
        `SELECT (SELECT text FROM stg_zalo_posts WHERE post_id = r.post_ids[1] LIMIT 1) AS t FROM sale_offer_records r WHERE offer_id = $1`, [c.a]);
      if (ev.a) ev.a = { ...ev.a, chu: g?.t ?? "" };
    }
    const res = await client.query(
      `INSERT INTO review_queue (item_type, item_id, title, evidence)
       SELECT 'data_quality', $1, $2, $3 WHERE NOT EXISTS (SELECT 1 FROM review_queue WHERE item_type = 'data_quality' AND item_id = $1)`,
      [`${tienTo}${c.a}|${c.b}`, c.phia === "do2-nghi-tach" ? "Cùng căn? (nghi tách)" : "Cùng căn? (nghi gộp)", JSON.stringify(ev)]);
    them += res.rowCount;
  }
  return { them, the: [...tach, ...gop] };
}

/** Thẻ cặp đã duyệt của một tuần theo phía (approved = «Cùng căn», rejected = «Khác căn»; «Không biết» không đếm). */
async function theDaDuyet(client, tuan) {
  if (!tuan) return [];
  const { rows } = await client.query(
    `SELECT evidence ->> 'phia' AS phia, evidence ->> 'nguoi' AS nguoi, status FROM review_queue
      WHERE item_type = 'data_quality' AND item_id LIKE $1 AND status IN ('approved', 'rejected')`, [`gom:do2-${tuan}:%`]);
  return rows;
}
const kn = (the, phia, k, loc = () => true) => {
  const x = the.filter((t) => t.phia === phia && loc(t));
  return oTiLe(x.filter((t) => t.status === k).length, x.length);
};

/** Dòng do2-tach-nham và do2-gop-nham ngày D. */
export async function tachGop(client, ngay, { dotBien } = {}) {
  const tuan = tuanIso(ngay), truoc = tuanTruoc(tuan, ngay);
  const cap = await capNghiTach(client, { dotBien });
  const cung = await capCungCan(client);
  const theNay = await theDaDuyet(client, tuan), theTruoc = await theDaDuyet(client, truoc);
  const viTri = await viTriTin(client, [...new Set([...cap.map((c) => c.a), ...cung.map((c) => c.a)])]);
  const dem = (n) => cap.filter((c) => c.nguoi === n).length;
  const tachNay = kn(theNay, "do2-nghi-tach", "approved"), tachTruoc = kn(theTruoc, "do2-nghi-tach", "approved");
  const rowsTach = cap.map((c) => viTri.get(c.a) ?? {});
  const tach = { tuan, tuan_truoc: truoc, cap_nghi_tach: cap.length, cung_nguoi: dem("cung"), khac_nguoi: dem("khac"),
    chua_ro_nguoi: dem("chua-ro"), nguong: NGUONG_TACH, ...soTuan(tachNay, tachTruoc),
    theo_nguoi: { cung: kn(theNay, "do2-nghi-tach", "approved", (t) => t.nguoi === "cung"),
      khac: kn(theNay, "do2-nghi-tach", "approved", (t) => t.nguoi !== "cung") },
    lat: latDo2(rowsTach, { dotBien }) };
  if (!tachNay) tach.ly_do = "chua-soat";
  const canN = new Map();
  for (const c of cung) { canN.set(c.unit_key, (canN.get(c.unit_key) ?? new Set()).add(c.a).add(c.b)); }
  const gopNay = kn(theNay, "do2-nghi-gop", "rejected"), gopTruoc = kn(theTruoc, "do2-nghi-gop", "rejected");
  // GT4 chạy đầu tuần và ghi số của tuần VỪA QUA → lấy dòng mới nhất của tuần này hay tuần trước, kèm tuần của chính nó; cũ hơn là thiếu.
  const { rows: [g4] } = await client.query(
    `SELECT detail::jsonb AS d FROM dq_check_results WHERE check_name = 'gt4-gom-mu' AND entity = 'gop-nham'
        AND detail::jsonb ->> 'tuan' = ANY ($1) ORDER BY detail::jsonb ->> 'tuan' DESC, checked_at DESC LIMIT 1`,
    [dotBien === "gt4-chi-tuan-nay" ? [tuan] : [tuan, truoc]]);
  const gop = { tuan, tuan_truoc: truoc, can_nhieu_tin: canN.size, cap_cung_can: cung.length, ...soTuan(gopNay, gopTruoc),
    gt4: g4 ? { k: g4.d.k ?? null, n: g4.d.n ?? null, ti_le: g4.d.ti_le ?? null, tuan: g4.d.tuan,
      nguon: `gt4-gom-mu:gop-nham:${g4.d.tuan}` } : null,
    lat: latDo2(cung.map((c) => viTri.get(c.a) ?? {}), { dotBien }) };
  if (!g4) gop.ly_do_gt4 = "chua-co-dong-gt4";
  if (!gopNay) gop.ly_do = "chua-soat";
  return [
    { check_name: "do2-tach-nham", entity: "tat-ca", status: tachNay ? "pass" : "skip", detail: tach, tong: cap.length, cap },
    { check_name: "do2-gop-nham", entity: "tat-ca", status: gopNay ? "pass" : "skip", detail: gop, tong: cung.length },
  ];
}

// ---------------- Độ trễ ngừng rao (AC-6) ----------------

const phanVi = (xs, p) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b), i = (s.length - 1) * p, lo = Math.floor(i);
  return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (i - lo);
};
/** Lần thấy cuối của tin `r`, cùng nghĩa với luật ngừng rao (085): S06 lấy lần thu cuối, vì last_seen của S06 là giờ đăng tin. */
const LAN_THAY = (dotBien) => (dotBien === "s06-gio-dang" ? "r.last_seen" : `greatest(r.last_seen, (SELECT max(s.captured_at) FROM stg_chotot_ads s
  WHERE r.source = 'S06' AND r.originating_system_key ~ '^[0-9]{1,18}$' AND s.list_id = r.originating_system_key::bigint))`);
/** Tin sống đã được luật V6 ghi ngừng rao (phát biểu còn hiệu lực): lúc ghi nhận là created_at. */
const SQL_V6 = `SELECT evidence ->> 'offer_id' AS offer_id, (evidence ->> 'lan_thay_cuoi')::timestamptz AS lan, min(created_at) AS luc
    FROM field_assertions WHERE field = 'offer_status' AND value = 'withdrawn' AND rule_id LIKE 'khong-thay-lai:%' AND retracted_at IS NULL
   GROUP BY 1, 2`;

/** Tin ghi nhận rời chào trong [tu, den): tin nghỉ (không tính đổi khoá, có tin kế) và tin luật V6 ghi ngừng rao. */
async function tinRoiChao(client, tu, den, { dotBien } = {}) {
  const { rows } = await client.query(
    `SELECT r.offer_id, r.source, extract(epoch FROM r.retired_at - ${LAN_THAY(dotBien)}) / 86400 AS ngay_tre FROM sale_offer_records r
      WHERE r.source = ANY ($1) AND r.retired_at IS NOT NULL AND r.superseded_by IS NULL AND r.retired_reason IS DISTINCT FROM 'doi_khoa'
        AND (r.retired_at + interval '7 hours')::date >= $2::date AND (r.retired_at + interval '7 hours')::date < $3::date`, [NGUON_TRE, tu, den]);
  if (dotBien === "bo-luat-v6") return rows;
  const { rows: v6 } = await client.query(
    `WITH v AS (${SQL_V6}) SELECT r.offer_id, r.source, extract(epoch FROM v.luc - v.lan) / 86400 AS ngay_tre
       FROM v JOIN sale_offers r ON r.offer_id = v.offer_id
      WHERE r.source = ANY ($1) AND (v.luc + interval '7 hours')::date >= $2::date AND (v.luc + interval '7 hours')::date < $3::date`,
    [NGUON_TRE, tu, den]);
  return [...rows, ...v6];
}

/** Một dòng do2-tre-ngung-rao mỗi nguồn: tin ghi nhận rời chào trong tuần (ngày từ lần thấy cuối; kèm n, p50, p90 tuần trước) và
 *  tồn đọng (tin sống quá 21 ngày không thấy lại mà chưa được ghi ngừng rao). */
export async function treNgungRao(client, ngay, { dotBien } = {}) {
  const tu = dauTuan(ngay), den = luiNgay(tu, -7);
  const { rows: [h] } = await client.query("SELECT to_regproc('ghi_khong_thay_lai') IS NOT NULL AS co");
  const nguong = dotBien === "ton-dong-sai-nguong" ? 7 : NGUONG_TON_DONG_NGAY;
  const roi = await tinRoiChao(client, tu, den, { dotBien }), roiTruoc = await tinRoiChao(client, luiNgay(tu, 7), tu, { dotBien });
  const { rows: ton } = await client.query(
    `WITH v AS (${SQL_V6}), x AS (SELECT r.offer_id, r.source, (${LAN_THAY(dotBien)} + interval '7 hours')::date AS thay FROM sale_offers r WHERE r.source = ANY ($1))
     SELECT offer_id, source, $2::date - thay AS tuoi FROM x WHERE thay < $2::date - $3::int
        ${dotBien === "bo-luat-v6" ? "" : "AND NOT EXISTS (SELECT 1 FROM v WHERE v.offer_id = x.offer_id)"}`, [NGUON_TRE, ngay, nguong]);
  const viTri = await viTriTin(client, [...new Set([...roi, ...ton].map((r) => r.offer_id))], { dotBien });
  return NGUON_TRE.map((src) => {
    const r = roi.filter((x) => x.source === src), t = ton.filter((x) => x.source === src);
    const treTruoc = roiTruoc.filter((x) => x.source === src).map((x) => Number(x.ngay_tre));
    const ngayTre = r.map((x) => Number(x.ngay_tre)), tuoi = t.map((x) => Number(x.tuoi));
    const rong0 = dotBien === "p50-0-khi-rong" ? 0 : null;
    const detail = {
      tuan: tuanIso(ngay), luat_v6: h.co ? "co" : "chua-ap", nguong_ngay: NGUONG_TON_DONG_NGAY,
      roi_chao: { n: r.length, p50: phanVi(ngayTre, 0.5) ?? rong0, p90: phanVi(ngayTre, 0.9) ?? rong0,
        lat: latDo2(r.map((x) => viTri.get(x.offer_id) ?? {}), { dotBien }) },
      roi_chao_truoc: { n: treTruoc.length, p50: phanVi(treTruoc, 0.5), p90: phanVi(treTruoc, 0.9) },
      ton_dong: { n: t.length, p50: phanVi(tuoi, 0.5), p90: phanVi(tuoi, 0.9),
        lat: latDo2(t.map((x) => viTri.get(x.offer_id) ?? {}), { dotBien }) },
    };
    return { check_name: "do2-tre-ngung-rao", entity: src, status: "pass", detail, tong: null };
  });
}

// ---------------- Gộp, soát, chặn rò, ghi (AC-7, AC-9, AC-10) ----------------

/** Chuỗi cấm của DO2: tên nguồn thật, SĐT, băm SĐT, tên người đăng của tin trong mẫu và cặp, người gắn nhãn lát. */
export async function chuoiCamDo2(client, offerIds, entries) {
  const cam = entries.map((e) => ({ nhan: "TEN NGUON", chuoi: e.realName, wholeOnly: e.wholeOnly }));
  const { rows } = await client.query(
    "SELECT seller_phone, seller_phone_hash, seller_name FROM sale_offer_records WHERE offer_id = ANY ($1)", [offerIds]);
  for (const r of rows) {
    if (r.seller_phone) cam.push({ nhan: "SDT", chuoi: r.seller_phone });
    if (r.seller_phone_hash) cam.push({ nhan: "SDT", chuoi: r.seller_phone_hash });
    if (r.seller_name?.length >= 4) cam.push({ nhan: "NGUOI DANG", chuoi: r.seller_name });
  }
  const { rows: lab } = await client.query(
    "SELECT DISTINCT l.labeler_id FROM eval_labels l JOIN eval_label_items i USING (item_id) WHERE i.lat = $1", [LAT_DO2]);
  for (const r of lab) if (r.labeler_id?.length >= 6) cam.push({ nhan: "LABELER", chuoi: r.labeler_id });
  return cam;
}

/** Soát tổng lát từng nhóm số; lệch → dòng chuyển `fail` kèm tên phép soát. */
function soatDong(r) {
  const cap = (lat, tong) => (lat && tong !== null && tong !== undefined ? soatLat(lat, tong) : null);
  const d = r.detail;
  const loi = r.check_name === "do2-tre-ngung-rao"
    ? cap(d.roi_chao.lat, d.roi_chao.n) ?? cap(d.ton_dong.lat, d.ton_dong.n)
    : cap(d.lat, r.tong);
  if (r.check_name === "do2-tre-ngung-rao" && !loi && !("chua-gan" in d.ton_dong.lat.toa.o)) return { ...r, status: "fail", detail: { ...d, ten_soat: "chua-gan-mat" } };
  return loi ? { ...r, status: "fail", detail: { ...d, ten_soat: loi } } : r;
}

/** Cả DO2 của ngày D. write: rút mẫu, dựng thẻ cặp, thay dòng do2-* của ngày. Rò → ném «LO DO2: …» (bên gọi lùi savepoint). */
export async function doMotCanNha(client, ngay, { write = false, dotBien } = {}) {
  if (dotBien === "nem-loi" || dotBien === "do2-chan-do1") throw new Error(`DO2 thử lỗi (đột biến ${dotBien})`);
  const entries = await docSourceNameEntries(client);
  if (!entries.length) throw new Error("LO DO2: source_registry không có tên nào để soát — không ghi");
  const mau = await rutMau(client, ngay, { write, dotBien });
  const theCap = await dungTheCap(client, ngay, { write, dotBien, entries });
  const ra = [...(await ganDung(client, ngay, { dotBien })), ...(await tachGop(client, ngay, { dotBien })),
    ...(await treNgungRao(client, ngay, { dotBien }))].map(soatDong);
  const ids = new Set([...mau.chon.map((t) => t.offer_id), ...theCap.the.flatMap((c) => [c.a, c.b])]);
  for (const r of ra) if (r.cap) for (const c of r.cap.slice(0, 200)) { ids.add(c.a); ids.add(c.b); }
  const cam = await chuoiCamDo2(client, [...ids], entries);
  if (dotBien?.startsWith("bam-vao-lat")) {
    const { rows: [h] } = await client.query("SELECT seller_phone_hash FROM sale_offer_records WHERE seller_phone_hash IS NOT NULL LIMIT 1");
    if (h) { ra[0].detail.lat.toa.o[h.seller_phone_hash] = 0; cam.push({ nhan: "SDT", chuoi: h.seller_phone_hash }); }
  }
  for (const r of ra) {
    gopOCam(r.detail, cam);
    if (!dotBien?.endsWith("bo-chan")) {
      try { chanLo(r.detail, cam); } catch (e) { throw new Error(`LO DO2: ${e.message} (${r.check_name})`); }
    }
  }
  if (write) {
    await client.query(`DELETE FROM dq_check_results WHERE check_name LIKE 'do2-%' AND detail::jsonb ->> 'ngay' = $1`, [ngay]);
    for (const r of ra) {
      await client.query(`INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail) VALUES (clock_timestamp(), $1, $2, $3, $4)`,
        [r.check_name, r.entity, r.status, JSON.stringify({ ngay, ...r.detail })]);
    }
  }
  return { dong: ra.map(({ check_name, entity, status, detail }) => ({ check_name, entity, status, detail })),
    mau: mau.them, the_cap: theCap.them, cap: ra.find((r) => r.cap)?.cap ?? [] };
}
