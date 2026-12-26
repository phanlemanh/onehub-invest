#!/usr/bin/env node
// thuoc-tinh-can-s16.mjs — DA40 thuoc-tinh-can-s16: thuộc tính căn S16 (stg_s16_can_chi_tiet, migration 113) → phát biểu
// field_assertions resource Unit (S16, lớp fact, phương pháp source_field) cho căn danh bạ có bí danh ma_nguon S16 còn sống.
// Thiết kế: _acceptance/thuoc-tinh-can-s16/design.md §5. Luật trường: pipeline/lib/thuoc-tinh-can-s16.mjs.
//
//   node pipeline/scripts/thuoc-tinh-can-s16.mjs            chạy thử: ghi trong giao dịch rồi huỷ, in đúng bộ số của --ghi
//   node pipeline/scripts/thuoc-tinh-can-s16.mjs --ghi      ghi phát biểu (một giao dịch; chạy lại 0 dòng mới)
//     --snapshot <id>   chỉ đọc đúng lần thu ấy; lần thu không có giờ thu thì không kèm --ghi được (thoát 2)
//     --du-kien-moi <n> · --du-kien-doi <n> · --du-kien-mat <n>   số ô dự kiến, lấy từ tờ áp của hồ sơ đã ký (lib/muc-ghi-thuoc-tinh.mjs)
//     --json            thêm một dòng JSON cuối (bảng số, khoá căn của ô loại hình để trống)
//     --db-that         bắt buộc khi --ghi vào DB tên `oneinvest` (DB máy thu); DB thử oneinvest_* khác thì không cần
// DATABASE_URL (mặc định DB local :5433/oneinvest). Máy chủ ngoài máy này luôn bị chặn.
// Chạy thử không để lại dòng nào nhưng có ghi tạm: trên máy thu cũng phải giữ khoá s4 như lượt ghi.
//
// DA80 (_acceptance/thuoc-tinh-can-theo-tung-ma): mỗi mã căn đọc ở lần thu mới nhất có mã đó, vì mỗi lần thu chỉ có một phần mã. Căn không có
// lần thu mới hơn thì không bị rút, không bị chèn lại. Mã chỉ có ở lần thu không giờ thì bỏ, có đếm. Không khai số dự kiến mà có hơn 100 ô mới, hay
// ô đổi cộng ô mất hơn 100, thì không ghi dòng nào, thoát 3.
//
// DA81 (_acceptance/ghi-thuoc-tinh-s16-con-thieu): ô loại hình để trống ở hai trường hợp, xét theo thứ tự, mỗi ô một lý do —
//   shophouse     shophouse ở nhà thấp tầng (luật ở lib);
//   khu-thap-tang ô quy ra `house` mà ghi vào thì một toà đang ở bản chiếu lên cloud (registry_buildings) rời bản chiếu. Đo bằng chính bản
//                 chiếu: ghi thử trọn bộ, xem toà nào rời, quay về điểm lưu, ghi lại không có các ô ấy.
// Ô để trống không bị rút giá trị đã có từ lần thu trước. Ghi xong mà còn toà rời thì huỷ trọn giao dịch, thoát 1.
//
// DA84 (_acceptance/bo-phong-ngu-giu-cho): phòng ngủ của nhà thấp tầng và gian hàng tầng trệt là số giữ chỗ của nguồn (luật ở lib) nên để trống, và
// phát biểu S16 đã ghi ở các ô ấy bị rút với lý do «so-giu-cho:<run_id>», dù cùng giờ lần thu mới nhất. Lùi: chèn lại bản chép của đúng các dòng
// mang lý do ấy. Số người ghi tay và mọi trường khác không bị chạm.
// Không in mã căn, tên nguồn thật hay snapshot_id (tên snapshot mang tên nguồn); dự án in tên ngắn; evidence chỉ mang mã S16 + băm snapshot.
import { createHash } from "node:crypto";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { duoiDuAn } from "../lib/s16-danh-muc.mjs";
import { maskSourceNames } from "../lib/mask-source-names.mjs";
import { docSourceNameEntries } from "../lib/source-name-entries.mjs";
import { NGUON_S16, gopKhoa, khoaCan, phatBieuTuDong } from "../lib/thuoc-tinh-can-s16.mjs";
import { bangO, CO, docCo, ghiTrongMuc } from "../lib/muc-ghi-thuoc-tinh.mjs";
import { ASSERTION_FIELD as F, PROPERTY_TYPE as PT } from "../lib/vocab.generated.mjs";

export const TRUONG = [F.living_area, F.building_area_total, F.lot_size_area, F.bedrooms, F.bathrooms, F.direction_faces, F.property_type];
export const PHUONG_PHAP_BAN = "thuoc-tinh-can-s16@1";

/** Lý do để trống ô loại hình → chữ in ra. */
export const LY_DO_GIU = Object.freeze({
  shophouse: "shophouse thấp tầng, chưa xếp nhà phố hay mặt bằng",
  "khu-thap-tang": "nhà thấp tầng, ghi vào thì cả khu rời danh bạ trên cloud",
});
export const GHI_NOT = "ghi nốt sau DA12";

// Mỗi mã căn → mọi dòng của lần thu mới nhất có mã đó. Chọn lần thu trước, xét mã hai toà sau, trong đúng lần thu ấy. $1: chỉ một lần thu.
const SQL_THEO_MA = `
WITH chon AS MATERIALIZED (
  SELECT DISTINCT ON (x.du_an, upper(btrim(x.ma_can))) x.du_an, upper(btrim(x.ma_can)) AS ma, x.snapshot_id, s.collected_at
    FROM stg_s16_can_chi_tiet x JOIN airbnb_snapshots s ON s.snapshot_id = x.snapshot_id
   WHERE $1::text IS NULL OR x.snapshot_id = $1
   ORDER BY x.du_an, upper(btrim(x.ma_can)), s.collected_at DESC NULLS LAST, s.snapshot_id DESC
)
SELECT x.du_an, x.toa, x.ma_can, x.dong, x.height_type, x.house_style, x.property_type, x.floor_number, x.bedroom, x.bathroom, x.direction, x.balcony_direction,
       x.sale_price, x.area_using, x.area_building, c.snapshot_id, c.collected_at
  FROM chon c JOIN stg_s16_can_chi_tiet x ON x.snapshot_id = c.snapshot_id AND x.du_an = c.du_an AND upper(btrim(x.ma_can)) = c.ma`;

/**
 * Đọc + tính, không ghi. Trả { bang, phat, giu, giu_cho, can, chua_ap }: giu_cho là ô phòng ngủ để trống vì số giữ chỗ; phat là các dòng sẵn để chèn, giu là ô loại hình để trống vì luật shophouse, can là
 * mọi căn đọc được (kể cả căn mà nguồn bỏ trống hết ô). Mỗi phần tử mang observed_at của lần thu chứa mã của căn ấy.
 * Ô để trống vì khu thấp tầng chỉ biết được khi ghi thử — việc của ghiGiuKhu.
 */
export async function tinh(c, { snapshot = null } = {}) {
  const { rows: co } = await c.query("SELECT to_regclass('public.stg_s16_can_chi_tiet') IS NOT NULL AS co");
  const rong = { bang: [], phat: [], giu: [], giu_cho: [], can: [], can_mo_ho: [], khong_gio: 0, hai_ma: 0 };
  if (!co[0].co) return { chua_ap: true, ...rong };
  const { rows: sn } = await c.query(
    `SELECT s.snapshot_id, s.collected_at FROM airbnb_snapshots s
      WHERE EXISTS (SELECT 1 FROM stg_s16_can_chi_tiet x WHERE x.snapshot_id = s.snapshot_id)
        AND ($1::text IS NULL OR s.snapshot_id = $1)
      ORDER BY s.collected_at DESC NULLS LAST, s.snapshot_id DESC LIMIT 1`, [snapshot]);
  if (!sn.length) return { chua_ap: false, ...rong, snapshot: null };
  const { snapshot_id: snap, collected_at: lucThu } = sn[0];
  const { rows } = await c.query(SQL_THEO_MA, [snapshot]);
  const { rows: bd } = await c.query(
    `SELECT a.value, u.unit_key, u.building_key, u.floor FROM registry_aliases a JOIN units u ON u.unit_key = a.object_key
      WHERE a.source = $1 AND a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.object_key LIKE 'unt\\_%'`, [NGUON_S16]);
  const biDanh = new Map(bd.map((r) => [r.value, r]));
  // Mã mơ hồ (ở hai toà) theo v_s16_can của DA33: snapshot thuộc tính đã gộp một item mỗi mã nên bảng nạp không còn thấy
  // hai toà — luật chọn toà là của v_s16_can, nhóm mo_ho không phát biểu (bảng phủ ca §2).
  const { rows: mh } = await c.query(
    `SELECT du_an || '/' || ma_can AS k FROM v_s16_can WHERE mo_ho`).catch(() => ({ rows: [] }));
  const moHo = new Set(mh.map((r) => r.k));
  // Căn danh bạ đang mơ hồ toà: phát biểu S16 cũ của chúng phải rút (DA48), kể cả mã không còn trong snapshot này.
  const canMoHo = new Set([...moHo].flatMap((k) => biDanh.get(k)?.unit_key ?? []));
  const danhBaTheoDuAn = new Map();
  for (const r of bd) { const d = r.value.split("/")[0]; danhBaTheoDuAn.set(d, (danhBaTheoDuAn.get(d) ?? 0) + 1); }

  const bam = new Map();
  const bamCua = (id) => { if (!bam.has(id)) bam.set(id, createHash("sha256").update(id).digest("hex").slice(0, 12)); return bam.get(id); };
  const theoDuAn = new Map();
  const o = (d) => {
    let x = theoDuAn.get(d);
    if (!x) theoDuAn.set(d, (x = { du_an: d, danh_ba: danhBaTheoDuAn.get(d) ?? 0, co_tt: 0, noi: 0, chua_can: 0, nhieu_toa: 0,
      ...Object.fromEntries(TRUONG.map((t) => [t, 0])), gia_cdt: 0, tang_lech: 0 }));
    return x;
  };
  const phat = [];
  const giu = [];
  const giuCho = [];
  const cum = [...gopKhoa(rows).values()];
  const khongGio = (g) => snapshot === null && g.dong.collected_at === null;
  // Căn mang hai mã S16: theo mã có giờ thu mới hơn, không thì hai mã rút của nhau ở mỗi lượt. Cùng giờ thì theo mã đứng trước.
  const chonMa = new Map();
  let haiMa = 0;
  for (const g of cum) {
    const u = biDanh.get(khoaCan(g.du_an, g.ma))?.unit_key;
    if (!u || khongGio(g)) continue;
    const cu = chonMa.get(u);
    if (cu) haiMa++;
    const luc = (x) => new Date(x.dong.collected_at ?? 0).getTime();
    if (!cu || luc(g) > luc(cu) || (luc(g) === luc(cu) && khoaCan(g.du_an, g.ma) < khoaCan(cu.du_an, cu.ma))) chonMa.set(u, g);
  }
  const canDoc = new Map();
  let soKhongGio = 0, soMoiNhat = 0;
  for (const g of cum) {
    if (khongGio(g)) { soKhongGio++; continue; }
    if (g.dong.snapshot_id === snap) soMoiNhat++;
    const x = o(g.du_an);
    x.co_tt++;
    const can = biDanh.get(khoaCan(g.du_an, g.ma));
    const theoMa = !can || chonMa.get(can.unit_key) === g;
    if (g.nhieu_toa || moHo.has(khoaCan(g.du_an, g.ma))) {
      x.nhieu_toa++;
      if (can && theoMa) canMoHo.add(can.unit_key);
      continue;
    }
    if (!can) { x.chua_can++; continue; }
    x.noi++;
    if (g.dong.floor_number && can.floor && String(g.dong.floor_number).trim() !== can.floor) x.tang_lech++;
    if (Number(g.dong.sale_price) > 0) x.gia_cdt++;
    if (!theoMa) continue;
    const { snapshot_id: sid, collected_at: luc } = g.dong;
    const { phat: p, bo } = phatBieuTuDong(g.dong);
    const noi = { subject_key: can.unit_key, building_key: can.building_key, du_an: g.du_an, observed_at: luc ?? new Date() };
    canDoc.set(can.unit_key, noi);
    if (bo.some((b) => b.field === F.property_type && b.ly_do === "shophouse")) giu.push({ ...noi, field: F.property_type, ly_do: "shophouse" });
    if (bo.some((b) => b.ly_do === "giu-cho")) {
      // Đọc đích danh một lần thu thì chỉ rút dòng không mới hơn lần thu ấy.
      giuCho.push({ ...noi, den: snapshot === null ? null : noi.observed_at, cao: g.dong.height_type || "không rõ", kieu: g.dong.house_style || "trống",
        khai: Number(g.dong.bedroom) > 0 });
    }
    for (const t of new Set(p.map((v) => v.field))) x[t]++;
    for (const v of p) {
      phat.push({ ...noi, field: v.field, value: v.value,
        evidence: { nguon: NGUON_S16, snap_bam: bamCua(sid), lan_thu: luc ? new Date(luc).toISOString() : null } });
    }
  }
  // Căn có mã đọc được và mới hơn thì không rút trọn chỉ vì mã kia của nó mơ hồ toà: dòng cũ đã được thay theo giờ thu.
  for (const u of canDoc.keys()) canMoHo.delete(u);
  const bang = [...theoDuAn.values()].sort((a, b) => b.co_tt - a.co_tt || a.du_an.localeCompare(b.du_an));
  return { chua_ap: false, bang, phat, giu, giu_cho: giuCho, can: [...canDoc.values()], can_mo_ho: [...canMoHo], khong_gio: soKhongGio, hai_ma: haiMa,
    ma: { moi_nhat: soMoiNhat, tong: cum.length }, snapshot: { bam: bamCua(snap), luc_thu: lucThu }, observed_at: lucThu ?? new Date() };
}

const LOC_MO_HO = `resource_name = 'Unit' AND method = 'source_field'
        AND evidence ->> 'nguon' = $1 AND retracted_at IS NULL AND subject_key = ANY($2::text[])`;

/** Số căn mơ hồ còn phát biểu S16 sống và số phát biểu đó: phần lệnh --ghi sẽ rút. */
export async function demMoHo(c, canMoHo) {
  const { rows } = await c.query(`SELECT count(DISTINCT subject_key)::int AS can, count(*)::int AS phat_bieu FROM field_assertions WHERE ${LOC_MO_HO}`,
    [NGUON_S16, canMoHo]);
  return rows[0];
}

/** Rút mọi phát biểu S16 còn sống của căn đã thành mơ hồ toà (người gọi giữ giao dịch). Trả số dòng đã rút. */
export async function rutMoHo(c, canMoHo) {
  const res = await c.query(`UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = 'chuyen-mo-ho-toa' WHERE ${LOC_MO_HO}`,
    [NGUON_S16, canMoHo]);
  return res.rowCount;
}

/** Rút phát biểu phòng ngủ S16 còn sống ở ô giữ chỗ (người gọi giữ giao dịch). Trả Map căn → số dòng đã rút. */
export async function rutGiuCho(c, giuCho, runId) {
  const { rows } = await c.query(
    `UPDATE field_assertions fa SET retracted_at = clock_timestamp(), retract_reason = $4
       FROM unnest($1::text[], $2::timestamptz[]) AS g(s, den)
      WHERE fa.subject_key = g.s AND (g.den IS NULL OR fa.observed_at <= g.den) AND fa.field = $5
        AND fa.resource_name = 'Unit' AND fa.method = 'source_field' AND fa.evidence ->> 'nguon' = $3 AND fa.retracted_at IS NULL
     RETURNING fa.subject_key`,
    [giuCho.map((g) => g.subject_key), giuCho.map((g) => g.den), NGUON_S16, `so-giu-cho:${runId}`, F.bedrooms]);
  const ra = new Map();
  for (const r of rows) ra.set(r.subject_key, (ra.get(r.subject_key) ?? 0) + 1);
  return ra;
}

/**
 * Ghi phát biểu (người gọi giữ giao dịch). Trả { them, rut, truong: { <trường>: số dòng mới }, o_moi: [«căn|trường» vừa chèn] }.
 * «Lần thu sau thắng» (AC-6 của DA40): khoá sống của phát biểu không chứa observed_at, nên giá trị được xác nhận lại sẽ giữ mốc cũ và thua giá trị khác
 * của lần giữa. Vì vậy rút mọi phát biểu S16 cũ hơn giờ thu CỦA CHÍNH CĂN ẤY (DA80), rồi chèn lại trọn bộ của căn. Ô mà lần thu mới bỏ trống thì
 * rút với «nguon-bo-trong» và không có dòng thay. `can`: căn đọc được, gồm căn bị bỏ trống hết; vắng thì lấy từ phat.
 * Ô trong `giu` không bị rút: giá trị của lần thu trước còn nguyên dòng cũ (DA81).
 * Chạy lại cùng lần thu: không rút gì (cùng mốc), chèn 0 dòng.
 */
export async function ghiChiTiet(c, phat, runId, giu = [], can = phat) {
  const gio = new Map(can.map((x) => [x.subject_key, x.observed_at]));
  if (!gio.size) return { them: 0, rut: 0, truong: {}, o_moi: [] };
  const oPhat = [...new Set(phat.map((p) => `${p.subject_key}|${p.field}`))].map((k) => k.split("|"));
  const rut = await c.query(
    `UPDATE field_assertions fa SET retracted_at = clock_timestamp(),
            retract_reason = CASE WHEN EXISTS (SELECT 1 FROM unnest($6::text[], $7::text[]) AS p(s, f) WHERE p.s = fa.subject_key AND p.f = fa.field)
                                  THEN 'thay-boi-lan-thu-sau' ELSE 'nguon-bo-trong' END
       FROM unnest($1::text[], $2::timestamptz[]) AS g(s, luc)
      WHERE fa.subject_key = g.s AND fa.observed_at < g.luc
        AND fa.resource_name = 'Unit' AND fa.method = 'source_field' AND fa.evidence ->> 'nguon' = $3 AND fa.retracted_at IS NULL
        AND NOT EXISTS (SELECT 1 FROM unnest($4::text[], $5::text[]) AS g(s, f) WHERE g.s = subject_key AND g.f = field)`,
    [[...gio.keys()], [...gio.values()], NGUON_S16, giu.map((g) => g.subject_key), giu.map((g) => g.field), oPhat.map((k) => k[0]), oPhat.map((k) => k[1])]);
  const { rows } = await c.query(
    `INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, method_version, evidence,
                                   observed_at, changed_by, run_id)
     SELECT 'Unit', s, f, v, 'fact', 'source_field', $5, e, t, 'thuoc-tinh-can-s16', $7
       FROM unnest($1::text[], $2::text[], $3::text[], $4::jsonb[], $6::timestamptz[]) AS x(s, f, v, e, t)
     ON CONFLICT DO NOTHING
     RETURNING subject_key, field`,
    [phat.map((p) => p.subject_key), phat.map((p) => p.field), phat.map((p) => p.value),
      phat.map((p) => JSON.stringify(p.evidence)), PHUONG_PHAP_BAN, phat.map((p) => p.observed_at), runId]);
  const truong = {};
  for (const x of rows) truong[x.field] = (truong[x.field] ?? 0) + 1;
  return { them: rows.length, rut: rut.rowCount, truong, o_moi: rows.map((x) => `${x.subject_key}|${x.field}`) };
}

/** Ghi thẳng một tập phát biểu, trả số dòng mới. `observedAt`: giờ thu của dòng nào không tự mang giờ. Không xét khu thấp tầng, không xét mức: lệnh
 * và mọi bên ghi vào danh bạ thật dùng ghiGiuKhu trong ghiTrongMuc. */
export const ghi = async (c, phat, observedAt, runId) => (await ghiChiTiet(c, phat.map((p) => ({ observed_at: observedAt, ...p })), runId)).them;

/** Toà đang ở bản chiếu lên cloud. View đọc trực tiếp, không phải bảng làm tươi. */
const toaChieu = async (c) => new Set((await c.query("SELECT building_key FROM registry_buildings")).rows.map((r) => r.building_key));

/**
 * Cả lượt ghi, trong giao dịch của người gọi: rút căn mơ hồ toà, rút phòng ngủ giữ chỗ, ghi thử để biết khu nào rời bản chiếu, ghi thật không có
 * các ô loại hình ấy, rồi kiểm lại. Còn toà rời thì ném lỗi, người gọi ROLLBACK. Trả { them, rut, truong, o_moi, rut_mo_ho, rut_giu_cho, giu, phat }.
 */
export async function ghiGiuKhu(c, kq, runId) {
  const truoc = await toaChieu(c);
  const roi = async () => { const sau = await toaChieu(c); return [...truoc].filter((k) => !sau.has(k)); };
  const rutMh = await rutMoHo(c, kq.can_mo_ho);
  const rutGc = await rutGiuCho(c, kq.giu_cho, runId);
  const giu = [...kq.giu];
  let phat = kq.phat;
  const laNha = (p) => p.field === F.property_type && p.value === PT.house;
  if (phat.some((p) => laNha(p) && truoc.has(p.building_key))) {
    await c.query("SAVEPOINT ghi_thu");
    await ghiChiTiet(c, phat, runId, giu, kq.can);
    const mat = new Set(await roi());
    await c.query("ROLLBACK TO SAVEPOINT ghi_thu");
    const boKhu = (p) => laNha(p) && mat.has(p.building_key);
    for (const p of phat) if (boKhu(p)) giu.push({ subject_key: p.subject_key, building_key: p.building_key, du_an: p.du_an, field: p.field, ly_do: "khu-thap-tang" });
    phat = phat.filter((p) => !boKhu(p));
  }
  const kqGhi = await ghiChiTiet(c, phat, runId, giu, kq.can);
  const con = await roi();
  if (con.length) throw Object.assign(new Error(`thuoc-tinh-can-s16: huỷ: còn ${con.length} toà rời danh bạ lên cloud`), { ma: 1 });
  return { ...kqGhi, rut_mo_ho: rutMh, rut_giu_cho: rutGc, giu, phat };
}

/** Gộp ô bị giữ theo khu và theo dự án: `o` = `trong` (chưa có loại nhà, việc còn phải làm) + `dang_co` (giữ giá trị của lần thu trước). */
export async function gopGiu(c, giu) {
  const khoa = [...new Set(giu.map((g) => g.subject_key))];
  const { rows: song } = await c.query(
    `SELECT DISTINCT subject_key FROM field_assertions WHERE resource_name = 'Unit' AND method = 'source_field' AND evidence ->> 'nguon' = $1
        AND field = $2 AND retracted_at IS NULL AND subject_key = ANY($3::text[])`, [NGUON_S16, F.property_type, khoa]);
  const coCu = new Set(song.map((r) => r.subject_key));
  // Tên khu đi qua bộ che tên nguồn; sổ nguồn trống thì không in tên (maskSourceNames trả null).
  const ten = new Map();
  if (giu.length) {
    const entries = await docSourceNameEntries(c);
    const { rows } = await c.query(
      `SELECT DISTINCT ON (object_key) object_key, value FROM registry_aliases WHERE object_key = ANY($1::text[]) AND kind = 'ten' AND retired_at IS NULL
        ORDER BY object_key, array_position(ARRAY['S09', 'S08', 'S16', 'S03'], source) NULLS LAST, first_seen, id`, [[...new Set(giu.map((g) => g.building_key))]]);
    for (const r of rows) ten.set(r.object_key, maskSourceNames(r.value, entries));
  }
  const gom = (khoaCua, them) => {
    const m = new Map();
    for (const g of giu) {
      const k = `${khoaCua(g)}|${g.ly_do}`;
      const x = m.get(k) ?? { ...them(g), du_an: duoiDuAn(g.du_an), ly_do: g.ly_do, o: 0, trong: 0, dang_co: 0 };
      x.o++;
      if (coCu.has(g.subject_key)) x.dang_co++; else x.trong++;
      m.set(k, x);
    }
    return [...m.values()].sort((a, b) => a.ly_do.localeCompare(b.ly_do) || b.o - a.o || a.du_an.localeCompare(b.du_an));
  };
  return { khu: gom((g) => `${g.du_an}|${g.building_key}`, (g) => ({ khu: ten.get(g.building_key) ?? "chưa có tên" })), du_an: gom((g) => g.du_an, () => ({})) };
}

/** Dòng in của ô bị giữ: mỗi khu một dòng, rồi mỗi dự án một dòng, rồi hai số cả lượt, rồi phép cộng ô. Hai số không gộp: chỉ «giữ trống» là việc còn lại. */
export function inGiu({ khu, du_an }, soO) {
  const dong = (loai, ten, x) => `de_trong | ${loai} | ${ten} | ${x.o} ô loại hình | ${LY_DO_GIU[x.ly_do]} | ${GHI_NOT} | giữ trống ${x.trong} | giữ giá trị cũ ${x.dang_co}`;
  const tong = (k) => du_an.reduce((t, x) => t + x[k], 0);
  return [...khu.map((x) => dong("khu", `${x.khu} (${x.du_an})`, x)), ...du_an.map((x) => dong("dự án", x.du_an, x)),
    `giu_trong ${tong("trong")} · giu_gia_tri_cu ${tong("dang_co")}`,
    `o_nguon ${soO.nguon} = o_ghi ${soO.ghi} + o_de_trong ${soO.giu}`].join("\n");
}

/** Ô phòng ngủ giữ chỗ theo dự án và theo kiểu nhà: số ô để trống, nguồn có khai số ở bao nhiêu ô, số dòng vừa rút. */
export function gopGiuCho(giuCho, daRut) {
  const gom = (ten) => {
    const m = new Map();
    for (const g of giuCho) {
      const k = ten(g);
      if (!m.has(k)) m.set(k, { ten: k, o: 0, khai: 0, rut: 0 });
      const x = m.get(k);
      x.o++;
      if (g.khai) x.khai++;
      x.rut += daRut.get(g.subject_key) ?? 0;
    }
    return [...m.values()].sort((a, b) => b.o - a.o || a.ten.localeCompare(b.ten));
  };
  const du_an = gom((g) => duoiDuAn(g.du_an));
  const tong = (k) => du_an.reduce((t, x) => t + x[k], 0);
  return { tong: { o: tong("o"), khai: tong("khai"), rut: tong("rut") }, du_an, kieu: gom((g) => `${g.cao} · ${g.kieu}`) };
}

export function inGiuCho({ tong, du_an, kieu }) {
  const dong = (loai) => (x) => `  ${loai} ${x.ten} | ${x.o} | ${x.khai} | ${x.rut}`;
  return [`PHÒNG NGỦ GIỮ CHỖ: để trống ${tong.o} ô · nguồn có khai số ${tong.khai} · rút ${tong.rut} phát biểu`,
    ...(tong.o ? ["  theo dự án, kiểu nhà | ô để trống | nguồn có khai số | phát biểu rút"] : []), ...du_an.map(dong("dự án")), ...kieu.map(dong("kiểu nhà"))].join("\n");
}

/** Số ô (căn × trường; căn hai hướng là một ô): nguồn có số, ghi, để trống. */
export function demO(phat, giu) {
  const ghiO = new Set(phat.map((p) => `${p.subject_key}|${p.field}`)).size;
  const giuO = new Set(giu.map((g) => `${g.subject_key}|${g.field}`)).size;
  return { nguon: ghiO + giuO, ghi: ghiO, giu: giuO };
}

export function inBang(bang) {
  const cot = ["du_an", "danh_ba", "co_tt", "noi", "chua_can", "nhieu_toa", ...TRUONG, "gia_cdt", "tang_lech"];
  const out = [cot.join(" | ")];
  for (const r of bang) out.push(cot.map((k) => (k === "du_an" ? duoiDuAn(r[k]) : r[k])).join(" | "));
  const tong = Object.fromEntries(cot.map((k) => [k, k === "du_an" ? "TONG" : bang.reduce((s, r) => s + r[k], 0)]));
  out.push(cot.map((k) => tong[k]).join(" | "));
  return out.join("\n");
}

function chanDich(url, ghiVao, dbThat) {
  const u = new URL(url.replace(/^postgres(ql)?:/, "http:"));
  const host = process.env.PGHOST ?? u.searchParams.get("host") ?? u.hostname;
  if (!["localhost", "127.0.0.1", "::1", "[::1]", ""].includes(host)) throw Object.assign(new Error(`thuoc-tinh-can-s16: máy chủ ngoài máy này bị chặn (${host})`), { ma: 2 });
  const ten = u.pathname.replace(/^\//, "");
  if (ghiVao && ten === "oneinvest" && !dbThat) throw Object.assign(new Error("thuoc-tinh-can-s16: --ghi vào DB máy thu cần --db-that"), { ma: 2 });
}

/** Số ô của lượt, theo loại rồi theo dự án và trường. Không in mã căn. */
function inO(so, duAnCua) {
  const ra = [`Ô CỦA LƯỢT GHI: mới ${so.moi} · đổi ${so.doi} · mất ${so.mat} · xác nhận lại cùng số ${so.xac_nhan_lai}`];
  if (so.chi_tiet.length) ra.push("  dự án | trường | mới | đổi | mất", ...bangO(so.chi_tiet, (u) => (duAnCua.has(u) ? duoiDuAn(duAnCua.get(u)) : "mã mơ hồ toà")));
  return ra.join("\n");
}

async function main() {
  const a = process.argv.slice(2);
  const loi2 = (chu) => Object.assign(new Error(`thuoc-tinh-can-s16: ${chu}`), { ma: 2 });
  const coSo = ["--snapshot", ...Object.values(CO)];
  const la = a.find((x, k) => !["--ghi", "--json", "--db-that", ...coSo].includes(x) && !coSo.includes(a[k - 1]));
  if (la) throw loi2(`cờ lạ «${la}»`);
  const coGhi = a.includes("--ghi");
  const i = a.indexOf("--snapshot");
  if (i >= 0 && (!a[i + 1] || a[i + 1].startsWith("--"))) throw loi2("--snapshot cần tên lần thu");
  const snapshot = i >= 0 ? a[i + 1] : null;
  const duKien = docCo(a);
  const url = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
  chanDich(url, coGhi, a.includes("--db-that"));
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    await c.query("BEGIN");
    const kq = await tinh(c, { snapshot });
    if (kq.chua_ap) { console.log("thuoc-tinh-can-s16: chưa áp 113 — không có bảng nạp"); await c.query("ROLLBACK"); return; }
    if (!kq.snapshot) { console.log("thuoc-tinh-can-s16: bảng nạp chưa có dòng"); await c.query("ROLLBACK"); return; }
    if (snapshot && coGhi && !kq.snapshot.luc_thu) throw loi2("lần thu này không có giờ thu nên không ghi được: số của nó sẽ thắng mọi lần thu sau");
    console.log(`snapshot ${kq.snapshot.bam} · thu ${kq.snapshot.luc_thu ? new Date(kq.snapshot.luc_thu).toISOString() : "?"}`);
    console.log(`ma_s16 ${kq.ma.tong} · ở lần thu mới nhất ${kq.ma.moi_nhat} · chỉ ở lần thu không giờ, bỏ ${kq.khong_gio} · mã thứ hai của cùng căn ${kq.hai_ma}`);
    const mh = await demMoHo(c, kq.can_mo_ho);
    const runId = `ttc-${Date.now()}`;
    const oGhi = [];
    const { r, so, loi } = await ghiTrongMuc(c, { can: [...new Set([...kq.can.map((x) => x.subject_key), ...kq.can_mo_ho])], oGhi, duKien,
      ghi: async () => { const x = await ghiGiuKhu(c, kq, runId); for (const k of x.o_moi) oGhi.push(k); return x; } });
    const soO = demO(r.phat, r.giu);
    const theo = await gopGiu(c, r.giu);
    // Cột loại hình của bảng số đếm ô sẽ ghi: trừ các ô khu thấp tầng vừa biết là phải để trống.
    for (const g of r.giu) if (g.ly_do === "khu-thap-tang") kq.bang.find((x) => x.du_an === g.du_an)[F.property_type]--;
    console.log(inBang(kq.bang));
    console.log(`phat_bieu ${r.phat.length}`);
    console.log(inGiu(theo, soO));
    const giuCho = gopGiuCho(kq.giu_cho, r.rut_giu_cho);
    console.log(inGiuCho(giuCho));
    console.log(`rut_mo_ho ${mh.can} can ${mh.phat_bieu} phat_bieu`);
    console.log(`dong_moi ${r.them} · ${TRUONG.map((t) => `${t} ${r.truong[t] ?? 0}`).join(" · ")}`);
    console.log(`rut_lan_thu_truoc ${r.rut} phat_bieu`);
    console.log(inO(so, new Map(kq.can.map((x) => [x.subject_key, x.du_an]))));
    const ghiDuoc = coGhi && !loi.length;
    if (ghiDuoc) {
      await c.query("COMMIT");
      console.log(`ghi ${r.them} dòng mới · rút ${r.rut_mo_ho} phát biểu vì mơ hồ toà, ${giuCho.tong.rut} vì số giữ chỗ · run_id ${runId}`);
      // Lượt đầu chèn vài trăm nghìn phát biểu: thiếu thống kê thì câu đọc của trang Danh bạ chọn kế hoạch hàng phút (đo 18/11).
      if (r.them > 0 || r.rut > 0 || r.rut_mo_ho > 0 || giuCho.tong.rut > 0) await c.query("ANALYZE field_assertions");
    } else {
      await c.query("ROLLBACK");
      if (!coGhi) {
        for (const l of loi) console.log(`  sẽ bị chặn: ${l}`);
        console.log("chạy thử — đã huỷ, không để lại dòng nào (thêm --ghi để ghi)");
      }
    }
    if (a.includes("--json")) {
      const { chi_tiet: _, ...oLuot } = so;
      console.log(JSON.stringify({ bang: kq.bang.map((x) => ({ ...x, du_an: duoiDuAn(x.du_an) })), phat_bieu: r.phat.length, ghi: ghiDuoc ? r.them : 0,
        dong_moi: { tong: r.them, truong: r.truong }, rut: r.rut, rut_mo_ho: { ...mh, da_rut: ghiDuoc ? r.rut_mo_ho : 0 }, giu_cho: giuCho, o: soO, o_ghi: oLuot, chan: loi,
        ma: { ...kq.ma, khong_gio: kq.khong_gio, hai_ma: kq.hai_ma },
        de_trong: { ...theo, can: r.giu.map((g) => ({ unit_key: g.subject_key, ly_do: g.ly_do })) }, run_id: ghiDuoc ? runId : null }));
    }
    if (coGhi && loi.length) throw Object.assign(new Error(["thuoc-tinh-can-s16: KHÔNG ghi dòng nào, lượt này vượt mức", ...loi.map((l) => `  ${l}`)].join("\n")), { ma: 3 });
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    await c.end();
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e.message); process.exit(e.ma ?? 1); });
}
