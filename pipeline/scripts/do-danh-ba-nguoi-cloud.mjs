#!/usr/bin/env node
// do-danh-ba-nguoi-cloud.mjs — NG5 danh-ba-nguoi-len-cloud: lệnh đo sáu bảng Người trên đường sync-cloud (E7, E9).
//
//   DATABASE_URL=<DB thử oneinvest_*> node pipeline/scripts/do-danh-ba-nguoi-cloud.mjs --kho
//       Lượt khô trên bản chép trọn DB máy thu, KHÔNG đường nào tới cloud (exec chặn mọi lời gọi): một lượt trọn chỉ trên sáu bảng Người
//       (đọc + che + soát), so số dòng payload với câu đếm thẳng viết tay (theo bảng; parties theo nguồn × trạng thái; party_aliases
//       theo kind), soát tên nguồn thô và cột, khoá json cấm (luật 6), giây pha đọc ≤ TRAN_DOC_GIAY; ngay sau, một lượt tăng dần trên sổ
//       của lượt trọn (giữ trong bộ nhớ, không ghi bảng sổ) phải gửi 0 dòng; rồi đổi ba dòng trên DB thử (một người sang merged, rút
//       một liên hệ, xoá một vai) → lượt tăng dần kế phải gửi đúng hai dòng và xoá đúng một khoá; khôi phục ba dòng và lượt tăng dần
//       sau đó gửi 0; nạp tệp DDL cloud vào lược đồ tạm cùng DB, chép payload vào, in pg_total_relation_size từng bảng. DB không phải
//       oneinvest_* → thoát 2 (lệnh ghi lên DB thử: ba dòng đổi rồi khôi phục, lược đồ tạm rồi xoá).
//   node pipeline/scripts/do-danh-ba-nguoi-cloud.mjs --hai-phia
//       (E9, chỉ trong lượt áp sau lời riêng của Mạnh) cùng hàm đếm nhóm ở máy thu (REPEATABLE READ READ ONLY) và cloud (mỗi câu là
//       SELECT trong BEGIN READ ONLY); lệch ≤ số người mới ở máy thu sau giờ tạo mới nhất trên cloud cộng chênh hai lần đọc máy thu;
//       leakGate của sync-cloud 0 vi phạm, in số lời gọi và số giây so trần của bước soát (AC-11).
//
// Dòng ở lại máy thu vì không chứng được nguồn ngoài tin S03 đọc từ ảnh (AC-9) được đếm bằng CTE_TIN_ANH, viết riêng, không gọi phần lọc của sync-cloud.
// Chỉ in số đếm, không in giá trị ô. Thoát 0 khớp, 1 lệch hay lỗi, 2 sai đích.
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";

import { MAU_COT_CAM_RE } from "../lib/cot-cam-cloud.mjs";
import { RULE_QUA_NGUOI } from "../lib/nap-079.mjs";
import { ALIAS_KIND } from "../lib/vocab.generated.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

/** Sáu bảng Người (cùng thứ tự BANG_NGUOI của sync-cloud; chép để phần thuần không đọc DB). */
export const BANG = Object.freeze(["parties", "party_aliases", "party_roles", "party_contacts", "party_activity_stats", "party_activity_weeks"]);
export const TRAN_DOC_GIAY = 60;

/** Ba loại bí danh lên cloud, dựng từ hằng sinh (lint từ vựng cấm viết tay danh sách mã). */
const BA_LOAI = [ALIAS_KIND.ten, ALIAS_KIND.tai_khoan_nguon, ALIAS_KIND.sdt].map((k) => `'${k}'`).join(", ");

/**
 * AC-9 viết lại bằng SQL, độc lập với phần JS của sync-cloud (không gọi nguonNguoi, rutDinhDanh). Mặc định ở lại: `giu` = người mà cả chuỗi
 * không chứng được nguồn nào ngoài tin S03 đọc từ ảnh (gồm người không truy được nguồn); dòng nguồn S03 của người còn lại cũng phải có chứng cứ
 * riêng (vai: cặp chủ thể × người hay tin đã ghi vai; số, tên, liên hệ: tin khác hay bài chữ). Sổ bài ảnh vắng (chưa áp 119) → không dòng nào.
 * Mọi phép «không có trong» viết bằng LEFT JOIN … IS NULL, không NOT EXISTS hay truy vấn con theo từng dòng: bản đầu so từng dòng với cả
 * CTE, trên bản chép DB máy thu chạy quá một giờ chưa xong (21/12).
 */
export const CTE_TIN_ANH = `WITH RECURSIVE
 chuoi (party_key, cuoi) AS (SELECT party_key, party_key FROM parties WHERE status <> 'merged' OR merged_into IS NULL
   UNION ALL SELECT p.party_key, ch.cuoi FROM parties p JOIN chuoi ch ON p.merged_into = ch.party_key WHERE p.status = 'merged'),
 tin AS MATERIALIZED (SELECT offer_id, 'S03:' || originating_system_key AS sub, seller_phone, post_ids,
     field_provenance->'seller_phone'->>'rule_id' AS luat_so,
     coalesce(d.anh, false) AS anh
   FROM sale_offer_records LEFT JOIN (SELECT o.offer_id AS ma, count(*) = count(r.post_id) AS anh
     FROM sale_offer_records o CROSS JOIN LATERAL unnest(o.post_ids) b(id)
     LEFT JOIN (SELECT DISTINCT post_id FROM s03_image_post_reads WHERE outcome = 'accepted') r ON r.post_id = b.id
     WHERE o.source = 'S03' GROUP BY 1) d ON d.ma = offer_id WHERE source = 'S03'),
 bai AS MATERIALIZED (SELECT DISTINCT ON (post_id) post_id, btrim(sender_id) AS gui, nullif(btrim(sender_name), '') AS ten FROM stg_zalo_posts
   WHERE agent_id = 'openclaw-hook' AND post_id IN (SELECT unnest(post_ids) FROM tin) ORDER BY post_id, captured_at DESC),
 so AS MATERIALIZED (SELECT offer_id, sub, btrim(seller_phone) AS so, anh FROM tin WHERE nullif(btrim(seller_phone), '') IS NOT NULL AND luat_so IS DISTINCT FROM '${RULE_QUA_NGUOI}'),
 co_gui AS MATERIALIZED (SELECT DISTINCT t.offer_id FROM tin t CROSS JOIN LATERAL unnest(t.post_ids) p(id) JOIN bai b ON b.post_id = p.id WHERE nullif(b.gui, '') IS NOT NULL),
 qua_tk AS MATERIALIZED (SELECT DISTINCT t.offer_id, t.sub, ch.cuoi, b.gui FROM tin t CROSS JOIN LATERAL unnest(t.post_ids) p(id)
   JOIN bai b ON b.post_id = p.id JOIN registry_aliases a ON a.source = 'S03' AND a.kind = 'tai_khoan_nguon' AND a.value = b.gui AND a.retired_at IS NULL
   JOIN chuoi ch ON ch.party_key = a.object_key WHERE NOT t.anh),
 qua_so AS MATERIALIZED (SELECT s.offer_id, s.sub, ch.cuoi FROM so s JOIN registry_aliases a ON a.source = 'S03' AND a.kind = 'sdt' AND a.value = s.so AND a.retired_at IS NULL
   JOIN chuoi ch ON ch.party_key = a.object_key WHERE NOT s.anh),
 vai AS MATERIALIZED (SELECT r.id, r.party_key, ch.cuoi, r.subject_key, r.retracted_at, r.subject_key LIKE 'S03:%' AS s03, t.offer_id IS NOT NULL AS tin_khac
   FROM party_roles r JOIN chuoi ch USING (party_key) LEFT JOIN tin t ON t.offer_id = r.evidence->>'offer_id' AND NOT t.anh),
 ngoai AS MATERIALIZED (SELECT cuoi FROM qua_tk UNION SELECT cuoi FROM qua_so UNION SELECT cuoi FROM vai WHERE retracted_at IS NULL AND (NOT s03 OR tin_khac)
   UNION SELECT ch.cuoi FROM parties p JOIN chuoi ch USING (party_key) WHERE p.source <> 'S03'
   UNION SELECT ch.cuoi FROM registry_aliases a JOIN chuoi ch ON ch.party_key = a.object_key WHERE a.source <> 'S03'),
 giu AS MATERIALIZED (SELECT ch.party_key FROM chuoi ch LEFT JOIN ngoai n USING (cuoi) WHERE n.cuoi IS NULL),
 vai_ngoai AS MATERIALIZED (SELECT sub, cuoi FROM qua_tk UNION SELECT q.sub, q.cuoi FROM qua_so q LEFT JOIN co_gui g USING (offer_id) WHERE g.offer_id IS NULL),
 ten_ngoai AS MATERIALIZED (SELECT DISTINCT cuoi, ten FROM (SELECT DISTINCT ON (q.cuoi, q.offer_id, q.gui) q.cuoi, b.ten
     FROM qua_tk q JOIN tin t USING (offer_id) CROSS JOIN LATERAL unnest(t.post_ids) WITH ORDINALITY p(id, i)
     JOIN bai b ON b.post_id = p.id AND b.gui = q.gui WHERE b.ten IS NOT NULL ORDER BY q.cuoi, q.offer_id, q.gui, p.i) x),
 so_ngoai AS MATERIALIZED (SELECT DISTINCT so FROM so WHERE NOT anh),
 lien_ngoai AS MATERIALIZED (SELECT DISTINCT q.cuoi, s.so FROM qua_tk q JOIN so s USING (offer_id)),
 con_ngoai AS MATERIALIZED (SELECT c.id FROM party_contacts c CROSS JOIN LATERAL jsonb_array_elements_text(coalesce(c.evidence->'offer_ids', '[]')) e(ma)
     JOIN tin t ON t.offer_id = e.ma AND NOT t.anh
   UNION SELECT c.id FROM party_contacts c CROSS JOIN LATERAL jsonb_array_elements_text(coalesce(c.evidence->'post_ids', '[]')) e(ma)
     JOIN stg_zalo_posts z ON z.post_id = e.ma LEFT JOIN s03_image_post_reads r ON r.post_id = e.ma AND r.outcome = 'accepted' WHERE r.post_id IS NULL),
 o_lai AS (
   SELECT 'parties' AS bang, party_key AS khoa FROM giu
   UNION SELECT 'party_activity_stats', s.party_key FROM party_activity_stats s JOIN giu USING (party_key)
   UNION SELECT 'party_activity_weeks', w.party_key || w.week_start FROM party_activity_weeks w JOIN giu USING (party_key)
   UNION SELECT 'party_roles', v.id::text FROM vai v JOIN giu USING (party_key)
   UNION SELECT 'party_roles', v.id::text FROM vai v LEFT JOIN vai_ngoai x ON x.sub = v.subject_key AND x.cuoi = v.cuoi WHERE v.s03 AND NOT v.tin_khac AND x.sub IS NULL
   UNION SELECT 'party_aliases', a.id::text FROM registry_aliases a JOIN giu g ON g.party_key = a.object_key
   UNION SELECT 'party_aliases', a.id::text FROM registry_aliases a JOIN chuoi ch ON ch.party_key = a.object_key LEFT JOIN so_ngoai x ON x.so = a.value
     WHERE a.source = 'S03' AND a.kind = 'sdt' AND x.so IS NULL
   UNION SELECT 'party_aliases', a.id::text FROM registry_aliases a JOIN chuoi ch ON ch.party_key = a.object_key
     LEFT JOIN ten_ngoai x ON x.cuoi = ch.cuoi AND x.ten = a.value WHERE a.source = 'S03' AND a.kind = 'ten' AND x.ten IS NULL
   UNION SELECT 'party_contacts', c.id::text FROM party_contacts c JOIN giu USING (party_key)
   UNION SELECT 'party_contacts', c.id::text FROM party_contacts c JOIN parties p USING (party_key) JOIN chuoi ch USING (party_key)
     LEFT JOIN lien_ngoai x ON x.cuoi = ch.cuoi AND x.so = c.value LEFT JOIN con_ngoai y ON y.id = c.id WHERE p.source = 'S03' AND x.so IS NULL AND y.id IS NULL
 )
 SELECT bang, khoa FROM o_lai`;

/** Mã tin, mã bài của mọi tin S03 đọc từ ảnh (cả tin nghỉ) — không ô nào của payload được mang. */
export const SQL_MA_ANH = `WITH t AS MATERIALIZED (SELECT o.offer_id AS ma, count(*) = count(r.post_id) AS anh, array_agg(b.id) AS bai
     FROM sale_offer_records o CROSS JOIN LATERAL unnest(o.post_ids) b(id)
     LEFT JOIN (SELECT DISTINCT post_id FROM s03_image_post_reads WHERE outcome = 'accepted') r ON r.post_id = b.id
     WHERE o.source = 'S03' GROUP BY 1)
 SELECT ma FROM t WHERE anh UNION SELECT unnest(bai) FROM t WHERE anh`;
/** Số dòng payload mang một mã trong `ma`, theo bảng: dò mọi chuỗi của dòng thô, không dựa vào danh sách cột của sync-cloud. */
export function dongMangMa(data, ma) {
  const ra = {};
  for (const t of BANG) for (const j of data.get(t) ?? []) if ([...j.matchAll(/"((?:[^"\\]|\\.)*)"/g)].some((m) => ma.has(m[1]))) ra[t] = (ra[t] ?? 0) + 1;
  return ra;
}

/** Khoá phải ở lại máy thu theo bảng (AC-9), tính bằng SQL riêng. `query(sql)` trả mảng dòng; chưa áp 119 → không dòng nào. */
export async function oLaiTinAnh(query) {
  const ra = Object.fromEntries(BANG.map((t) => [t, []]));
  if (!(await query("SELECT to_regclass('s03_image_post_reads') IS NOT NULL AS co"))[0].co) return ra;
  for (const r of await query(CTE_TIN_ANH)) ra[r.bang].push(r.khoa);
  return ra;
}
const tapSql = (ds) => (ds.length ? `(${ds.map((x) => `'${String(x).replace(/'/g, "''")}'`).join(",")})` : "(NULL)");
const tru = (cot, ds) => (ds.length ? ` AND ${cot} NOT IN ${tapSql(ds)}` : "");

/** Bí danh Người ở máy thu, viết tay trên bảng khung — KHÔNG đọc view 177, KHÔNG dùng LOCAL_ONLY_ROWS (đếm độc lập). */
const biDanhMayThu = (oLai) => `(SELECT id, kind, source FROM registry_aliases
  WHERE object_key LIKE 'pty\\_%' AND kind IN (${BA_LOAI}) AND NOT (kind = 'tai_khoan_nguon' AND source = 'S03')${tru("id::text", oLai.party_aliases)})`;

/** Câu đếm thẳng mỗi bảng ở máy thu: đúng tập dòng phải lên cloud, đã trừ dòng AC-9 giữ lại. */
export const sqlDemThang = (oLai) => ({
  parties: `SELECT count(*)::int AS n FROM parties WHERE TRUE${tru("party_key", oLai.parties)}`,
  party_aliases: `SELECT count(*)::int AS n FROM ${biDanhMayThu(oLai)} a`,
  party_roles: `SELECT count(*)::int AS n FROM party_roles WHERE TRUE${tru("id::text", oLai.party_roles)}`,
  party_contacts: `SELECT count(*)::int AS n FROM party_contacts WHERE kind = 'sdt'${tru("id::text", oLai.party_contacts)}`,
  party_activity_stats: `SELECT count(*)::int AS n FROM party_activity_stats WHERE TRUE${tru("party_key", oLai.parties)}`,
  party_activity_weeks: `SELECT count(*)::int AS n FROM party_activity_weeks WHERE TRUE${tru("party_key", oLai.parties)}`,
});

/** Ca đổi của E7: số dòng gửi / khoá xoá mong đợi theo bảng (bảng vắng = 0). */
export const DOI_MONG = Object.freeze({ gui: { parties: 1, party_contacts: 1 }, xoa: { party_roles: 1 } });

// ---- Phần thuần ----

/** Đối tượng lồng → khoá phẳng «a.b». */
export function phang(o, tien = "") {
  const ra = {};
  for (const [k, v] of Object.entries(o ?? {})) {
    const kk = tien ? `${tien}.${k}` : k;
    if (v && typeof v === "object") Object.assign(ra, phang(v, kk));
    else ra[kk] = Number(v ?? 0);
  }
  return ra;
}

/** So hai bảng đếm (lồng được): mỗi khoá chênh quá dung sai thành một dòng, theo thứ tự khoá. `dungSai` là một số (chung mọi
 *  khoá) hoặc một bảng khoá phẳng → số (khoá vắng = 0), để mỗi ô chỉ nhận dung sai tính trên đúng đơn vị của nó (AC-8). */
export function soBang(a, b, { dungSai = 0, nhan = null } = {}) {
  const pa = phang(a), pb = phang(b);
  const ds = (k) => (typeof dungSai === "number" ? dungSai : (dungSai[k] ?? 0));
  const ra = [];
  for (const k of [...new Set([...Object.keys(pa), ...Object.keys(pb)])].sort()) {
    const x = pa[k] ?? 0, y = pb[k] ?? 0;
    if (Math.abs(x - y) > ds(k)) ra.push(nhan ? `${k}: ${nhan[0]} ${x} ≠ ${nhan[1]} ${y}` : `${k}: ${x} ≠ ${y}`);
  }
  return ra;
}

/** Đếm dòng payload (chuỗi JSON) theo nhóm. */
export function demTheo(rows, khoa) {
  const ra = {};
  for (const r of rows ?? []) {
    const k = khoa(JSON.parse(r));
    ra[k] = (ra[k] ?? 0) + 1;
  }
  return ra;
}

/** Khoá json cấm (luật 6) ở mọi cấp của mọi ô đối tượng: «cột.khoá.khoá». */
export function khoaJsonCam(rows, tien = "") {
  const thay = new Set();
  const di = (v, duong) => {
    if (!v || typeof v !== "object") return;
    for (const [k, w] of Object.entries(v)) {
      const d = duong ? `${duong}.${k}` : k;
      if (MAU_COT_CAM_RE.test(k)) thay.add(d);
      di(w, d);
    }
  };
  for (const r of rows ?? []) for (const [c, v] of Object.entries(JSON.parse(r))) {
    if (MAU_COT_CAM_RE.test(c)) thay.add(tien ? `${tien}.${c}` : c);
    di(v, tien ? `${tien}.${c}` : c);
  }
  return [...thay].sort();
}

const lay = (o, t) => Number(o?.[t] ?? 0);

/** Ca đổi: lệch so DOI_MONG, mỗi bảng một dòng. */
export function kiemDoi(doi) {
  const ra = [];
  for (const t of BANG) {
    if (lay(doi.gui, t) !== lay(DOI_MONG.gui, t)) ra.push(`${t} gửi ${lay(doi.gui, t)}, mong ${lay(DOI_MONG.gui, t)}`);
    if (lay(doi.xoa, t) !== lay(DOI_MONG.xoa, t)) ra.push(`${t} xoá ${lay(doi.xoa, t)}, mong ${lay(DOI_MONG.xoa, t)}`);
  }
  return ra;
}

/** Quyết định của lượt khô: danh sách lỗi có tên (rỗng = xanh). */
export function kiemKho({ payload, thang, tho, cotCam, giayDoc, tangDan, doi, khoiPhuc, maAnh = {} }) {
  const loi = [];
  for (const t of BANG) if (lay(payload, t) !== lay(thang, t)) loi.push(`${t}: payload ${lay(payload, t)} ≠ đếm thẳng ${lay(thang, t)}`);
  for (const t of BANG) if (lay(maAnh, t)) loi.push(`${t}: ${lay(maAnh, t)} dòng payload còn mã tin ảnh`);
  if (tho) loi.push(`tên nguồn còn trong payload: ${tho}`);
  if (cotCam.length) loi.push(`cột hay khoá cấm: ${cotCam.join(", ")}`);
  if (giayDoc > TRAN_DOC_GIAY) loi.push(`pha đọc các bảng Người ${giayDoc.toFixed(1)}s > ${TRAN_DOC_GIAY}s`);
  const khong = (nhan, r) => {
    for (const t of BANG) {
      if (lay(r.gui, t)) loi.push(`${nhan}: ${t} gửi ${lay(r.gui, t)}`);
      if (lay(r.xoa, t)) loi.push(`${nhan}: ${t} xoá ${lay(r.xoa, t)}`);
    }
  };
  khong("lượt tăng dần ngay sau", tangDan);
  for (const l of kiemDoi(doi)) loi.push(`ca đổi: ${l}`);
  khong("sau khôi phục", khoiPhuc);
  return loi;
}

export const dongSo = (nhan, a, b) => `${nhan}: payload ${a} · đếm thẳng ${b} · ${a === b ? "khớp" : "LỆCH"}`;

// ---- Hàm đếm nhóm, chạy được ở máy thu lẫn cloud ----

/**
 * Đếm nhóm của danh bạ Người (E9, cũng in ở E7). `query(sql)` trả mảng dòng. Máy thu: bí danh từ bảng khung (viết tay), liên hệ lọc
 * kind 'sdt'; cloud: bảng party_aliases, party_contacts như đã nạp.
 */
export async function demNhom(query, { cloud, oLai = null }) {
  const giu = cloud ? null : (oLai ?? (await oLaiTinAnh(query)));
  const biDanh = cloud ? "party_aliases" : biDanhMayThu(giu);
  const lienHe = cloud ? "party_contacts" : `(SELECT * FROM party_contacts WHERE kind = 'sdt'${tru("id::text", giu.party_contacts)})`;
  const nguoi = cloud ? "" : tru("party_key", giu.parties), vai = cloud ? "" : tru("id::text", giu.party_roles);
  const ra = { nguoi: {}, biDanh: {}, taiKhoan: {} };
  for (const r of await query(`SELECT source, status, count(*)::int AS n FROM parties WHERE TRUE${nguoi} GROUP BY 1, 2`)) ra.nguoi[`${r.source}·${r.status}`] = r.n;
  for (const r of await query(`SELECT kind, count(*)::int AS n FROM ${biDanh} a GROUP BY 1`)) ra.biDanh[r.kind] = r.n;
  for (const r of await query(`SELECT source, count(*)::int AS n FROM ${biDanh} a WHERE kind = 'tai_khoan_nguon' GROUP BY 1`)) ra.taiKhoan[r.source] = r.n;
  ra.vai = (await query(`SELECT count(*)::int AS n FROM party_roles WHERE TRUE${vai}`))[0].n;
  ra.lienHe = (await query(`SELECT count(*)::int AS n FROM ${lienHe} c`))[0].n;
  return ra;
}

// ---- --kho ----

/** Rào đích nối, chạy TRƯỚC khi nối: chỉ Postgres trên máy này (localhost, 127.0.0.1, ::1, socket); --kho còn đòi DB tên
 *  oneinvest_* (DB thử của lượt). Trả lời từ chối hoặc null. Host lấy từ URL, tham số ?host= rồi PGHOST — host nào ngoài máy
 *  (kể cả *.supabase.co) đều bị từ chối. --hai-phia đọc DB máy thu (local) và chỉ đọc cloud qua Management API. */
export function kiemDich(url, { kho = false, env = process.env } = {}) {
  let u;
  try {
    u = new URL(url);
  } catch {
    return "DATABASE_URL không đọc được";
  }
  const host = decodeURIComponent(u.searchParams.get("host") ?? u.hostname ?? "") || env.PGHOST || "";
  const local = host === "" || host.startsWith("/") || ["localhost", "127.0.0.1", "::1", "[::1]"].includes(host);
  if (!local) return `từ chối host ngoài máy này: ${host}`;
  const db = decodeURIComponent(u.pathname.replace(/^\//, ""));
  if (kho && !/^oneinvest_[a-z0-9_]+$/.test(db)) return `--kho chỉ chạy trên DB thử oneinvest_*, không phải «${db}»`;
  return null;
}

async function dbThu(client) {
  const { rows } = await client.query("SELECT current_database() AS d");
  return /^oneinvest_[a-z0-9_]+$/.test(rows[0].d) ? rows[0].d : null;
}

async function demThang(client) {
  const ra = {};
  await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  try {
    const hoi = async (sql) => (await client.query(sql)).rows;
    ra.oLai = await oLaiTinAnh(hoi);
    ra.maAnh = new Set((await hoi("SELECT to_regclass('s03_image_post_reads') IS NOT NULL AS co"))[0].co ? (await hoi(SQL_MA_ANH)).map((r) => r.ma) : []);
    for (const [t, sql] of Object.entries(sqlDemThang(ra.oLai))) ra[t] = (await hoi(sql))[0].n;
    ra.nhom = await demNhom(hoi, { cloud: false, oLai: ra.oLai });
    ra.tatCaTaiKhoan = Object.fromEntries((await client.query(
      `SELECT source, count(*)::int AS n FROM registry_aliases WHERE object_key LIKE 'pty\\_%' AND kind = 'tai_khoan_nguon' GROUP BY 1`,
    )).rows.map((r) => [r.source, r.n]));
  } finally {
    await client.query("ROLLBACK");
  }
  return ra;
}

/** Ba dòng đổi trên DB thử, mỗi dòng giữ bản cũ để khôi phục. Trả { cu } hoặc ném khi DB không đủ dòng để đổi. */
async function doiBaDong(client, diDuoc) {
  const cu = {};
  await client.query("BEGIN");
  try {
    const { rows: p } = await client.query(
      `SELECT a.party_key, b.party_key AS vao FROM parties a JOIN parties b ON b.source = a.source AND b.party_key <> a.party_key
       WHERE a.status = 'active' AND b.status = 'active' AND a.source <> 'S03' ORDER BY a.party_key, b.party_key LIMIT 1`,
    );
    const { rows: c } = await client.query(`SELECT id FROM party_contacts WHERE kind = 'sdt' AND retracted_at IS NULL AND id::text = ANY($1) ORDER BY id LIMIT 1`, [diDuoc.contacts]);
    const { rows: v } = await client.query("SELECT row_to_json(r)::text AS j, id FROM party_roles r WHERE subject_key NOT LIKE 'S03:%' ORDER BY id LIMIT 1");
    if (!p.length || !c.length || !v.length) throw new Error("DB thử thiếu dòng để đổi (cần hai người active cùng nguồn, một liên hệ SĐT chưa rút, một vai)");
    cu.party = p[0].party_key;
    cu.contact = c[0].id;
    cu.role = v[0].j;
    await client.query("UPDATE parties SET status = 'merged', merged_into = $2 WHERE party_key = $1", [p[0].party_key, p[0].vao]);
    await client.query("UPDATE party_contacts SET retracted_at = now(), retract_reason = 'do-ng5-ca-doi' WHERE id = $1", [c[0].id]);
    // Bảng chỉ-thêm: tắt trigger trong đúng giao dịch này (session_replication_role, không DDL, tự về khi COMMIT/ROLLBACK).
    await client.query("SET LOCAL session_replication_role = replica");
    await client.query("DELETE FROM party_roles WHERE id = $1", [v[0].id]);
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  }
  return cu;
}

async function khoiPhucBaDong(client, cu) {
  await client.query("BEGIN");
  try {
    await client.query("UPDATE parties SET status = 'active', merged_into = NULL WHERE party_key = $1", [cu.party]);
    await client.query("SET LOCAL session_replication_role = replica");
    await client.query("UPDATE party_contacts SET retracted_at = NULL, retract_reason = NULL WHERE id = $1", [cu.contact]);
    // Chèn lại vai với mọi trigger bật (party_roles_cap_lop), như bản cũ chỉ tắt trigger chỉ-thêm quanh câu sửa.
    await client.query("SET LOCAL session_replication_role = origin");
    await client.query("INSERT INTO party_roles OVERRIDING SYSTEM VALUE SELECT * FROM json_populate_record(NULL::party_roles, $1::json)", [cu.role]);
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  }
}

/** Nạp DDL cloud vào lược đồ tạm, chép payload, đo cỡ từng bảng (kể cả chỉ mục). */
async function doCo(client, data, { tepDdl, sc }) {
  const s = `ng5k_${process.pid}`;
  const ra = {};
  await client.query(`DROP SCHEMA IF EXISTS ${s} CASCADE`);
  await client.query(`CREATE SCHEMA ${s}`);
  try {
    await client.query(`CREATE TABLE ${s}.ref_lookup (LIKE public.ref_lookup INCLUDING ALL)`);
    // Tệp DDL thêm cột originating_system_key vào sale_offers của cloud: khuôn cloud cần bảng sale_offers chưa có cột ấy (cùng cách E5).
    const cotTin = sc.CLOUD_ALLOW.sale_offers.filter((x) => x !== "originating_system_key").map((x) => `"${x}"`).join(", ");
    await client.query(`CREATE TABLE ${s}.sale_offers AS SELECT ${cotTin} FROM public.sale_offers LIMIT 0`);
    const coVai = (await client.query(`SELECT count(*)::int AS n FROM pg_roles WHERE rolname IN ('anon', 'authenticated')`)).rows[0].n === 2;
    const ddl = readFileSync(tepDdl, "utf8");
    await client.query(`SET search_path TO ${s}`);
    try {
      await client.query(coVai ? ddl : ddl.replace(/^REVOKE[^;]*;/gm, ""));
    } finally {
      await client.query("RESET search_path");
    }
    for (const t of BANG) {
      const rows = data.get(t) ?? [];
      for (let i = 0; i < rows.length; i += 5000) {
        await client.query(`INSERT INTO ${s}.${t} SELECT * FROM json_populate_recordset(NULL::${s}.${t}, $1::json)`, [`[${rows.slice(i, i + 5000).join(",")}]`]);
      }
      ra[t] = (await client.query(`SELECT pg_total_relation_size('${s}.${t}')::bigint AS b, (SELECT count(*)::int FROM ${s}.${t}) AS n`)).rows[0];
    }
  } finally {
    await client.query(`DROP SCHEMA IF EXISTS ${s} CASCADE`);
  }
  return ra;
}

const mb = (b) => (Number(b) / 1048576).toFixed(2);
const tongBang = (r) => ({ gui: Object.fromEntries(BANG.map((t) => [t, r.soGui?.[t] ?? 0])), xoa: Object.fromEntries(BANG.map((t) => [t, r.soXoa?.[t] ?? 0])) });

export async function chayKho({ client, out = console.log, err = console.error, sync = null, tepDdl = null } = {}) {
  if (!(await dbThu(client))) {
    err("do-danh-ba-nguoi-cloud --kho: chỉ chạy trên DB thử oneinvest_* (lệnh đổi ba dòng rồi khôi phục, dựng lược đồ tạm)");
    return 2;
  }
  const sc = sync ?? (await import("../sync-cloud.mjs"));
  // Bản chép DB máy thu trước lượt áp 177 chưa có view party_aliases: áp tệp migration thật lên DB thử (không bao giờ lên DB khác).
  if (!(await client.query("SELECT to_regclass('party_aliases') IS NOT NULL AS ok")).rows[0].ok) {
    await client.query(readFileSync(`${ROOT}${sc.MIGRATION_PARTY_ALIASES}`, "utf8"));
    out(`DB thử chưa có view party_aliases — đã áp ${sc.MIGRATION_PARTY_ALIASES}`);
  }
  const { demThoDuLieu } = await import("../../scripts/do-ten-nguon-cloud.mjs");
  const { docSourceNameEntries } = await import("../lib/source-name-entries.mjs");
  const entries = await docSourceNameEntries(client);
  const lan = (kieu, so) => sc.syncOnce({ local: client, exec: sc.execKho, log: () => {}, kho: true, sourceEntries: entries, fill: [...BANG], batNguoi: true, kieu, so });

  const a = await lan("tron", { trangThai: "rong", bang: new Map() });
  const thang = await demThang(client);
  const so = { trangThai: "tot", tuDien: a.tuDien, tronNgay: null, bang: new Map([...a.bangSo].map(([t, b]) => [t, b.moi])) };
  const b = await lan("tang-dan", so);

  // Số đếm của payload (đã che, đã soát)
  const payload = Object.fromEntries(BANG.map((t) => [t, a.soGui[t] ?? 0]));
  for (const t of BANG) out(dongSo(t, payload[t], thang[t]));
  out(`ở lại máy thu vì không có nguồn ngoài tin ảnh (AC-9, đếm bằng SQL riêng): ${BANG.map((t) => `${t} ${thang.oLai[t].length}`).join(" · ")}`);
  const maAnh = dongMangMa(a.data, thang.maAnh);
  out(`dòng payload còn mã tin ảnh (dò ${thang.maAnh.size} mã): ${Object.values(maAnh).reduce((x, y) => x + y, 0)}`);
  const pNguoi = demTheo(a.data.get("parties"), (o) => `${o.source}·${o.status}`);
  const pBiDanh = demTheo(a.data.get("party_aliases"), (o) => o.kind);
  const pTaiKhoan = demTheo((a.data.get("party_aliases") ?? []).filter((r) => JSON.parse(r).kind === "tai_khoan_nguon"), (o) => o.source);
  const lechNhom = soBang({ nguoi: pNguoi, biDanh: pBiDanh, taiKhoan: pTaiKhoan }, { nguoi: thang.nhom.nguoi, biDanh: thang.nhom.biDanh, taiKhoan: thang.nhom.taiKhoan }, { nhan: ["payload", "đếm thẳng"] });
  for (const [k, n] of Object.entries(pNguoi).sort()) out(`  parties ${k}: payload ${n} · đếm thẳng ${thang.nhom.nguoi[k] ?? 0}`);
  for (const [k, n] of Object.entries(pBiDanh).sort()) out(`  party_aliases ${k}: payload ${n} · đếm thẳng ${thang.nhom.biDanh[k] ?? 0}`);
  for (const [k, n] of Object.entries(thang.tatCaTaiKhoan).sort()) out(`  tai_khoan_nguon ${k}: máy thu ${n} · lên cloud ${pTaiKhoan[k] ?? 0}`);
  out(`người merged: ${Object.entries(thang.nhom.nguoi).filter(([k]) => k.endsWith("·merged")).reduce((s, [, n]) => s + n, 0)} · party_activity_stats ${thang.party_activity_stats} · party_activity_weeks ${thang.party_activity_weeks}`);

  const tho = Object.values(demThoDuLieu(a.data, entries)).reduce((x, y) => x + y, 0);
  const cotCam = [];
  for (const t of BANG) {
    for (const c of a.columns[t] ?? []) if (MAU_COT_CAM_RE.test(c)) cotCam.push(`${t}.${c}`);
    for (const k of khoaJsonCam(a.data.get(t) ?? [], t)) if (!cotCam.includes(k)) cotCam.push(k);
  }
  const giayDoc = (a.timings.read ?? 0) + (a.timings.che ?? 0) + (a.timings.scan ?? 0);
  let tongByte = 0, tongMe = 0;
  for (const t of BANG) {
    const rows = a.data.get(t) ?? [];
    const byte = rows.reduce((s, r) => s + Buffer.byteLength(r), 0);
    const me = sc.chunkRows(rows, sc.CHUNK_BYTES).length;
    tongByte += byte;
    tongMe += me;
    out(`  payload ${t}: ${mb(byte)} MB · ${me} mẻ`);
  }
  out(`payload sáu bảng: ${mb(tongByte)} MB · ${tongMe} mẻ · tên nguồn thô còn ${tho} · cột/khoá cấm ${cotCam.length}`);
  out(`pha đọc+che+soát các bảng Người ${giayDoc.toFixed(1)}s (trần ${TRAN_DOC_GIAY}s) · ${Object.entries(a.timings).map(([k, v]) => `${k} ${v.toFixed(1)}s`).join(" · ")}`);
  const tangDan = tongBang(b);
  out(`lượt tăng dần ngay sau: gửi ${Object.values(tangDan.gui).reduce((x, y) => x + y, 0)} · xoá ${Object.values(tangDan.xoa).reduce((x, y) => x + y, 0)}`);

  // Ca đổi ba dòng → lượt tăng dần trên cùng sổ → khôi phục → lượt tăng dần phải về 0.
  // Dòng đổi chọn trong phần đã lên và ngoài S03: đổi một dòng không được kéo theo dòng khác qua luật tin ảnh (AC-9).
  const cu = await doiBaDong(client, { contacts: (a.data.get("party_contacts") ?? []).map((r) => String(JSON.parse(r).id)) });
  let doi, khoiPhuc;
  try {
    doi = tongBang(await lan("tang-dan", so));
  } finally {
    await khoiPhucBaDong(client, cu);
  }
  for (const t of BANG) out(`  ca đổi ${t}: gửi ${doi.gui[t]} · xoá ${doi.xoa[t]}`);
  khoiPhuc = tongBang(await lan("tang-dan", so));
  out(`sau khôi phục: gửi ${Object.values(khoiPhuc.gui).reduce((x, y) => x + y, 0)} · xoá ${Object.values(khoiPhuc.xoa).reduce((x, y) => x + y, 0)}`);

  const co = await doCo(client, a.data, { tepDdl: tepDdl ?? `${ROOT}${sc.DDL_NGUOI}`, sc });
  for (const t of BANG) out(`  cỡ trên khuôn cloud ${t}: ${mb(co[t].b)} MB (kể cả chỉ mục) · ${co[t].n} dòng`);
  out(`cỡ sáu bảng trên khuôn cloud: ${mb(BANG.reduce((s, t) => s + Number(co[t].b), 0))} MB`);

  const loi = kiemKho({ payload, thang, tho, cotCam, giayDoc, tangDan, doi, khoiPhuc, maAnh });
  for (const l of lechNhom) loi.push(`nhóm ${l}`);
  for (const t of BANG) if (co[t].n !== payload[t]) loi.push(`chép vào khuôn cloud ${t}: ${co[t].n} ≠ payload ${payload[t]}`);
  for (const l of loi) err(`LỆCH ${l}`);
  if (!loi.length) out("khớp: payload sáu bảng Người = đếm thẳng; 0 tên nguồn; 0 cột cấm; tăng dần 0 → hai dòng đổi + một khoá xoá → 0");
  return loi.length ? 1 : 0;
}

// ---- --hai-phia ----

/** Mốc dòng mới nhất trên cloud của từng bảng: giờ tạo người, id lớn nhất của bí danh, vai, liên hệ (id tăng dần ở máy thu). */
export async function mocCloud(cloud) {
  const [r] = await cloud(`SELECT (SELECT max(created_at) FROM parties) AS nguoi, (SELECT max(id) FROM party_aliases) AS bi_danh,
    (SELECT max(id) FROM party_roles) AS vai, (SELECT max(id) FROM party_contacts) AS lien_he`);
  return { nguoi: r?.nguoi ?? null, biDanh: r?.bi_danh ?? null, vai: r?.vai ?? null, lienHe: r?.lien_he ?? null };
}

/** Dòng máy thu mới hơn mốc cloud, đếm theo đúng khoá của demNhom (người theo nguồn·trạng thái, bí danh theo kind, tài khoản theo
 *  nguồn, vai, liên hệ SĐT). Mốc vắng của bảng con (cloud rỗng bảng ấy) → mọi dòng của bảng ấy là mới. */
export async function dongMoi(local, moc) {
  const sau = (cot, v) => (v == null ? "TRUE" : `${cot} > ${Number(v)}`);
  const ra = { nguoi: {}, biDanh: {}, taiKhoan: {} };
  const oLai = await oLaiTinAnh(local);
  const BI_DANH_MAY_THU = biDanhMayThu(oLai);
  for (const r of await local(`SELECT source, status, count(*)::int AS n FROM parties WHERE created_at > '${new Date(moc.nguoi).toISOString()}'::timestamptz${tru("party_key", oLai.parties)} GROUP BY 1, 2`)) ra.nguoi[`${r.source}·${r.status}`] = r.n;
  for (const r of await local(`SELECT kind, count(*)::int AS n FROM ${BI_DANH_MAY_THU} a WHERE ${sau("id", moc.biDanh)} GROUP BY 1`)) ra.biDanh[r.kind] = r.n;
  for (const r of await local(`SELECT source, count(*)::int AS n FROM ${BI_DANH_MAY_THU} a WHERE kind = 'tai_khoan_nguon' AND ${sau("id", moc.biDanh)} GROUP BY 1`)) ra.taiKhoan[r.source] = r.n;
  ra.vai = (await local(`SELECT count(*)::int AS n FROM party_roles WHERE ${sau("id", moc.vai)}${tru("id::text", oLai.party_roles)}`))[0]?.n ?? 0;
  ra.lienHe = (await local(`SELECT count(*)::int AS n FROM party_contacts WHERE kind = 'sdt' AND ${sau("id", moc.lienHe)}${tru("id::text", oLai.party_contacts)}`))[0]?.n ?? 0;
  return ra;
}

/** Dung sai mỗi khoá phẳng = chênh giữa hai lần đọc máy thu (kẹp lần đọc cloud) + dòng mới của đúng khoá ấy. */
export function dungSaiTungO(may1, may2, moi) {
  const p1 = phang(may1), p2 = phang(may2), pm = phang(moi);
  const ra = {};
  for (const k of new Set([...Object.keys(p1), ...Object.keys(p2), ...Object.keys(pm)])) ra[k] = Math.abs((p1[k] ?? 0) - (p2[k] ?? 0)) + (pm[k] ?? 0);
  return ra;
}

export const cloudQuery = (exec) => async (sql) => exec(`BEGIN READ ONLY; ${sql}`);

/** AC-11: chạy bước soát rò rỉ thật, đếm lời gọi và giây. */
export async function doSoat({ sc, exec, gio = () => Date.now() }) {
  let goi = 0;
  const t0 = gio();
  const leaks = await sc.leakGate((sql, o) => { goi++; return exec(sql, o); });
  return { leaks, goi, giay: (gio() - t0) / 1000 };
}

export async function chayHaiPhia({ client, cloud, exec, out = console.log, err = console.error, sync = null, gio = undefined }) {
  const sc = sync ?? (await import("../sync-cloud.mjs"));
  const local = async (sql) => (await client.query(sql)).rows;
  const docMay = async () => {
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    try {
      return await demNhom(local, { cloud: false });
    } finally {
      await client.query("ROLLBACK");
    }
  };
  const may1 = await docMay();
  const cl = await demNhom(cloud, { cloud: true });
  const moc = await mocCloud(cloud);
  const may2 = await docMay();
  if (moc.nguoi == null) {
    // Cloud chưa có người nào: không lấy mốc 1970 (dung sai thành toàn bộ số người, ô nào cũng «khớp») — bảng Người chưa lên.
    err("LỆCH cloud: parties chưa có dòng nào — bảng Người chưa lên cloud, không đo hai phía được");
    return 1;
  }
  const moi = await dongMoi(local, moc);
  const dungSai = dungSaiTungO(may1, may2, moi);
  out(`máy thu: ${JSON.stringify(phang(may2))}`);
  out(`cloud: ${JSON.stringify(phang(cl))}`);
  out(`dung sai từng ô (chênh hai lần đọc máy thu + dòng mới của đúng bảng ấy sau dòng mới nhất trên cloud): ${JSON.stringify(dungSai)}`);
  const lech = soBang(may2, cl, { dungSai, nhan: ["máy thu", "cloud"] });
  const { leaks, goi, giay } = await doSoat({ sc, exec, gio });
  out(`leakGate: ${leaks.length} vi phạm · ${goi} lời gọi · ${giay.toFixed(1)}s (trần ${sc.LEAK_GATE_TRAN_S}s)`);
  if (giay > sc.LEAK_GATE_TRAN_S) lech.push(`leakGate: ${giay.toFixed(1)}s quá trần ${sc.LEAK_GATE_TRAN_S}s`);
  for (const l of leaks) lech.push(`leakGate: ${l}`);
  for (const l of lech) err(`LỆCH ${l}`);
  if (!lech.length) out("khớp: cloud = máy thu cùng giờ trong dung sai; leakGate 0");
  return lech.length ? 1 : 0;
}

async function khoaCloud() {
  const { readFile } = await import("node:fs/promises");
  const { homedir } = await import("node:os");
  const env = await readFile(`${homedir()}/.oneinvest/cloud.env`, "utf8");
  const token = process.env.SUPABASE_MGMT_TOKEN ?? env.match(/SUPABASE_MGMT_TOKEN=(\S+)/)?.[1];
  if (!token) throw new Error("thiếu SUPABASE_MGMT_TOKEN trong ~/.oneinvest/cloud.env");
  return token;
}

async function main() {
  const a = process.argv.slice(2);
  const { localTypes } = await import("../sync-cloud.mjs");
  const url = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
  const tuChoi = kiemDich(url, { kho: a.includes("--kho") });
  if (tuChoi) {
    console.error(`do-danh-ba-nguoi-cloud: ${tuChoi}`);
    process.exitCode = 2;
    return;
  }
  const client = new pg.Client({ connectionString: url, types: localTypes });
  await client.connect();
  try {
    if (a.includes("--kho")) {
      process.exitCode = await chayKho({ client });
      return;
    }
    if (a.includes("--hai-phia")) {
      const { mgmtExec } = await import("../sync-cloud.mjs");
      const exec = mgmtExec(await khoaCloud());
      process.exitCode = await chayHaiPhia({ client, cloud: cloudQuery(exec), exec });
      return;
    }
    console.error("do-danh-ba-nguoi-cloud: cần --kho hoặc --hai-phia");
    process.exitCode = 2;
  } finally {
    await client.end();
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(`do-danh-ba-nguoi-cloud: lỗi — ${e?.message ?? e}`);
    process.exit(1);
  });
}
