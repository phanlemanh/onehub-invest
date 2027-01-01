#!/usr/bin/env node
// thuoc-tinh-can-nguon-kho.mjs — DA77 chuan-hoa-thuoc-tinh-can: đối chiếu thuộc tính căn S10, S08 với S16 theo một quy ước, rồi bù ô S16 trống
// của căn có trong danh bạ bằng nhóm so đã đạt ngưỡng. Quy ước: docs/architecture/quy-uoc-thuoc-tinh-can.md. Lõi: pipeline/lib/thuoc-tinh-can-chuan.mjs.
//
//   node pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs               đối chiếu: in nhóm so, số ô bù được, số ô chờ căn; không ghi
//   node pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs --ghi         thêm phát biểu còn thiếu, rút phát biểu không còn đúng (một giao dịch)
//   node pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs --rut S08     rút mọi phát biểu của đúng một nguồn (S08 hay S10) — cách lùi
//     --du-kien-moi <n> · --du-kien-doi <n> · --du-kien-mat <n>   số ô dự kiến của lượt lớn có chủ ý, lấy từ ap.md của hồ sơ đã ký
//     --json      thêm một dòng JSON cuối
//     --db-that   bắt buộc khi --ghi hay --rut vào DB tên `oneinvest` (DB máy thu)
// DATABASE_URL (mặc định DB local :5433/oneinvest). Máy chủ ngoài máy này luôn bị chặn.
// --ghi từ chối (thoát 2) khi bản chiếu danh bạ chưa có lớp lọc của migration 181: số bù chỉ ở máy thu, không lên cloud.
// Mỗi mã căn đọc ở lần thu mới nhất có mã đó (DA80): căn rời bảng hàng giữ số đã bù. Lượt --ghi có hơn 100 ô mới, hoặc ô đổi cộng ô mất hơn 100,
// hay lệch số đã khai quá 1% và 5 ô thì không ghi dòng nào, thoát 3 (pipeline/lib/muc-ghi-thuoc-tinh.mjs).
// Chỉ ghi, rút dòng rule_id ttc-s10, ttc-s08; không chạm phát biểu của S16. Không in mã căn, tên nguồn thật, tên snapshot; dự án in tên ngắn.
import { createHash } from "node:crypto";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { NOI_DU_AN_S16, duoiDuAn } from "../lib/s16-danh-muc.mjs";
import { khoaCan, LOAI_HINH_S16, phatBieuTuDong } from "../lib/thuoc-tinh-can-s16.mjs";
import { CO, bangO, docCo, ghiTrongMuc, xetMuc } from "../lib/muc-ghi-thuoc-tinh.mjs";
import { NGUON_BU, NGUONG, TRUONG, doiChieu } from "../lib/thuoc-tinh-can-chuan.mjs";
import { ASSERTION_FIELD as F } from "../lib/vocab.generated.mjs";

export const LUAT = Object.freeze({ S10: "ttc-s10", S08: "ttc-s08" });
export const PHUONG_PHAP_BAN = "thuoc-tinh-can-nguon-kho@1";
const BANG_CAN = ["stg_s16_can_chi_tiet", "stg_s10_stock", "stg_s08_inventory", "project_links", "s10_project_links", "s08_project_links", "v_s16_can", "v_unit_thuoc_tinh"];
const o2 = (unit, field) => `${unit}|${field}`;
const bam = (s) => (s ? createHash("sha256").update(s).digest("hex").slice(0, 12) : null);

/** Dự án S16 → nút danh bạ: bảng nối duyệt sẵn (năm dự án), rồi project_links S16. */
async function docDuAnS16(c) {
  const { rows } = await c.query(`SELECT DISTINCT du_an FROM v_s16_can UNION SELECT DISTINCT du_an FROM stg_s16_can_chi_tiet`);
  const { rows: nut } = await c.query(`SELECT id::text AS id, slug FROM asset_nodes WHERE slug = ANY($1)`, [Object.values(NOI_DU_AN_S16)]);
  const { rows: noi } = await c.query(`SELECT source_project_id AS p, asset_node_id::text AS id FROM project_links WHERE source = 'S16' AND status = 'noi'`);
  const theoSlug = new Map(nut.map((r) => [r.slug, r.id]));
  const theoMa = new Map(noi.map((r) => [r.p, r.id]));
  return new Map(rows.map((r) => [r.du_an, theoSlug.get(NOI_DU_AN_S16[duoiDuAn(r.du_an)]) ?? theoMa.get(r.du_an) ?? null]));
}

/** Dự án của một nguồn → dự án S16 gần nhất phía trên cây. Liên kết `noi` ở bảng riêng của nguồn hoặc project_links: hai bảng bù nhau. */
async function docNoi(c, nguon, nutS16) {
  const bang = nguon === "S10" ? "s10_project_links" : "s08_project_links";
  const { rows } = await c.query(
    `WITH RECURSIVE l AS (
       SELECT project_id AS p, asset_node_id AS nut FROM ${bang} WHERE status = 'noi'
       UNION SELECT source_project_id, asset_node_id FROM project_links WHERE source = $1 AND status = 'noi'
     ), len AS (
       SELECT p, nut, 0 AS bac FROM l WHERE nut IS NOT NULL
       UNION ALL SELECT x.p, n.parent_id, x.bac + 1 FROM len x JOIN asset_nodes n ON n.id = x.nut WHERE n.parent_id IS NOT NULL AND x.bac < 12
     ) SELECT DISTINCT ON (p) p, nut::text AS nut FROM len WHERE nut::text = ANY($2) ORDER BY p, bac`, [nguon, [...nutS16.keys()]]);
  return new Map(rows.map((r) => [r.p, nutS16.get(r.nut)]));
}

/** Dòng của MỌI lần thu của các dự án đã nối; lõi chọn lần thu mới nhất của từng mã (chonLanThu). */
async function docNguon(c, nguon, noi) {
  const [bang, luc, cot] = nguon === "S10"
    ? ["stg_s10_stock", "captured_at", "block_type, unit_number, property_sub_type_raw, lot_size_m2, building_area_m2, direction_faces_raw"]
    : ["stg_s08_inventory", "coalesce(fetched_at, captured_at)", `product_code, project_type, land_area, construction_area, base_direction_name,
        number_of_room, number_of_wc, payload ->> 'carpet_area' AS carpet_area, payload ->> 'built_up_area' AS built_up_area`];
  const { rows } = await c.query(`SELECT project_id, snapshot_id AS snap, ${luc} AS luc, ${cot} FROM ${bang} WHERE project_id = ANY($1)`, [[...noi.keys()]]);
  const ra = new Map();
  for (const r of rows) { const d = noi.get(r.project_id); if (!ra.has(d)) ra.set(d, []); ra.get(d).push(r); }
  return ra;
}

/** Đọc và tính, không ghi. `nguong` chỉ để test tiêm ngưỡng khác.
 * @param {any} c @param {{ nguong?: { ti_le: number, mau: number, lech: number } }} [opts] */
export async function tinh(c, { nguong = NGUONG } = {}) {
  const { rows: co } = await c.query(`SELECT t FROM unnest($1::text[]) t WHERE to_regclass('public.' || t) IS NULL`, [BANG_CAN]);
  if (co.length) return { thieu_bang: co.map((r) => r.t) };
  const duAn = await docDuAnS16(c);
  const nutS16 = new Map([...duAn].filter(([, n]) => n).map(([d, n]) => [n, d]));
  const vao = new Map([...duAn.keys()].map((d) => [d, { du_an: d, ma: [], s16: new Map(), s10: [], s08: [], can: new Map(), da_co: null }]));

  const { rows: ma } = await c.query(
    `SELECT du_an, ma, bool_or(mo_ho) AS mo_ho FROM (
       SELECT du_an, ma_can AS ma, mo_ho FROM v_s16_can
       UNION ALL SELECT du_an, upper(btrim(ma_can)), count(DISTINCT toa) > 1 FROM stg_s16_can_chi_tiet GROUP BY snapshot_id, 1, 2) x GROUP BY 1, 2`);
  for (const r of ma) vao.get(r.du_an).ma.push({ ma: r.ma, mo_ho: r.mo_ho });
  const { rows: tt } = await c.query(
    `SELECT DISTINCT ON (t.du_an, upper(btrim(t.ma_can))) t.*, upper(btrim(t.ma_can)) AS ma FROM stg_s16_can_chi_tiet t JOIN airbnb_snapshots s USING (snapshot_id)
      ORDER BY t.du_an, upper(btrim(t.ma_can)), s.collected_at DESC NULLS LAST, t.snapshot_id DESC, t.dong`);
  for (const r of tt) {
    const gt = {};
    const pbS16 = phatBieuTuDong(r);
    for (const p of pbS16.phat) if (p.field === F.direction_faces) (gt[p.field] ??= []).push(p.value); else gt[p.field] = p.value;
    gt[F.direction_faces]?.sort();
    // Ô lệnh S16 cố ý để trống, nên không phải ô S16 không khai: loại hình của shophouse thấp tầng (DA81); phòng ngủ là số giữ chỗ (DA84), không có
    // số thật nào để so nên mang null.
    const giu = {};
    for (const b of pbS16.bo) {
      if (b.ly_do === "shophouse") giu[b.field] = LOAI_HINH_S16[String(r.property_type).trim().toUpperCase()] ?? null;
      if (b.ly_do === "giu-cho") giu[b.field] = null;
    }
    vao.get(r.du_an).s16.set(r.ma, { cao: r.height_type, gt, giu });
  }
  const { rows: bd } = await c.query(
    `SELECT a.value, u.unit_key FROM registry_aliases a JOIN units u ON u.unit_key = a.object_key AND u.status = 'active'
      WHERE a.source = 'S16' AND a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.object_key LIKE 'unt\\_%'`);
  const unitCua = new Map(bd.map((r) => [r.value, r.unit_key]));
  for (const d of vao.values()) for (const m of d.ma) { const u = unitCua.get(khoaCan(d.du_an, m.ma)); if (u) d.can.set(m.ma, u); }

  // Ô đã có phát biểu của bên khác (S16, người sửa, nguồn khác) thì không bù; registry_inherit không tính, như view 113.
  const { rows: pb } = await c.query(
    `SELECT id::text AS id, subject_key, field, value, rule_id FROM field_assertions
      WHERE resource_name = 'Unit' AND retracted_at IS NULL AND method <> 'registry_inherit' AND field = ANY($1)`, [TRUONG]);
  const daCo = new Set();
  const song = [];
  const luatCuaMinh = new Set(Object.values(LUAT));
  for (const r of pb) if (luatCuaMinh.has(r.rule_id)) song.push(r); else daCo.add(o2(r.subject_key, r.field));
  const lanThu = [];
  for (const nguon of NGUON_BU) {
    const noi = await docNoi(c, nguon, nutS16);
    const dong = await docNguon(c, nguon, noi);
    for (const [d, rows] of dong) vao.get(d)[nguon.toLowerCase()] = rows;
    const { rows: tong } = await c.query(`SELECT count(DISTINCT project_id)::int AS n FROM ${nguon === "S10" ? "stg_s10_stock" : "stg_s08_inventory"}`);
    const luc = [...dong.values()].flat().reduce((x, r) => (r.luc && (!x || r.luc > x) ? r.luc : x), null);
    lanThu.push({ nguon, du_an_noi: noi.size, du_an_tong: tong[0].n, moi_nhat: luc ? new Date(luc).toISOString().slice(0, 10) : null });
  }
  for (const d of vao.values()) {
    d.da_co = (u, f) => daCo.has(o2(u, f));
    for (const [m, s] of d.s16) { const u = d.can.get(m); if (u) for (const f of Object.keys(s.gt)) daCo.add(o2(u, f)); }
  }
  return { ...doiChieu([...vao.values()], { nguong }), lan_thu: lanThu, song, da_co: daCo };
}

const NGUON_CUA = Object.freeze(Object.fromEntries(Object.entries(LUAT).map(([n, l]) => [l, n])));

/** Vì sao rút một dòng của ô không còn khớp. `khong-con-can-cu` luôn kèm nguyên nhân để người chạy biết phải xem gì. */
function lyDoRut(kq, r, x, phan) {
  if (kq.da_co.has(o2(r.subject_key, r.field))) return { ly_do: "s16-da-co-so" };
  const o = kq.o_nguon.get(`${NGUON_CUA[r.rule_id]}|${r.subject_key}|${r.field}`);
  if (phan === "giu-cho") return { ly_do: "so-giu-cho" };
  if (x) return { ly_do: "gia-tri-nguon-doi" };
  if (o === "trong") return { ly_do: "nguon-bo-trong" };
  if (o === "co" && phan === "cho-da12") return { ly_do: "gia-tri-nguon-doi" };
  if (o === "co" && phan === "hai-nguon-lech") return { ly_do: "khong-con-can-cu", nguyen_nhan: phan };
  if (o === "co" && phan) return { ly_do: "nhom-khong-dat" };
  return { ly_do: "khong-con-can-cu", nguyen_nhan: o && o !== "co" ? o : kq.mo_ho.has(r.subject_key) ? "mo-ho" : "mat-lien-ket" };
}

/** So ô cần có với phát biểu đang sống → { them, rut }. So theo Ô: tập (nguồn, giá trị) đổi thì rút cả ô rồi chèn lại, vì view gom hướng theo cùng giờ thu. */
export function keHoach(kq) {
  const can = new Map();
  const phan = new Map();
  for (const x of kq.o) {
    if (!x.unit_key) continue;
    phan.set(o2(x.unit_key, x.field), x);
    if (x.phan === "dat") can.set(o2(x.unit_key, x.field), x);
  }
  const dau = (luat, gt) => `${luat}=${[gt].flat().sort().join(",")}`;
  const cu = new Map();
  for (const r of kq.song) { const k = o2(r.subject_key, r.field); if (!cu.has(k)) cu.set(k, []); cu.get(k).push(r); }
  const them = [];
  const rut = [];
  for (const [k, ds] of cu) {
    const x = can.get(k);
    const o = phan.get(k);
    const giong = (y) => Boolean(y?.chon) && new Set(ds.map((r) => r.rule_id)).size === 1 && dau(ds[0].rule_id, ds.map((r) => r.value)) === dau(LUAT[y.chon.nguon], y.chon.gt);
    if (x && giong(x)) { can.delete(k); continue; }
    // ô chờ DA12: số cũ chỉ ở lại khi nguồn vẫn nói đúng số ấy
    if (o?.phan === "cho-da12" && giong(o)) continue;
    for (const r of ds) rut.push({ id: r.id, subject_key: r.subject_key, field: r.field, ...lyDoRut(kq, r, x, o?.phan) });
  }
  for (const x of can.values()) {
    const { nguon, gt, n, k, cot, dong } = x.chon;
    for (const value of [gt].flat()) {
      them.push({ subject_key: x.unit_key, field: x.field, value, rule_id: LUAT[nguon], observed_at: dong.luc,
        evidence: { nguon, truong_nguon: cot, khop: k, co_mau: n, ti_le: Math.round((1000 * k) / n) / 1000, snap_bam: bam(dong.snap),
          lan_thu: dong.luc ? new Date(dong.luc).toISOString() : null, ...(x.field === F.living_area ? { living_area_source: "Builder" } : {}) } });
    }
  }
  return { them, rut };
}

/** Rút rồi chèn (người gọi giữ giao dịch). `lop`, `phuongPhap` chỉ để test tiêm lớp sai. */
export async function ghi(c, kh, runId, { lop = "observed", phuongPhap = "e1_rule" } = {}) {
  let rut = 0;
  for (const ly of new Set(kh.rut.map((r) => r.ly_do))) {
    const res = await c.query(`UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = $2
                                WHERE id = ANY($1::bigint[]) AND retracted_at IS NULL AND rule_id = ANY($3)`,
      [kh.rut.filter((r) => r.ly_do === ly).map((r) => r.id), ly, Object.values(LUAT)]);
    rut += res.rowCount;
  }
  if (!kh.them.length) return { them: 0, rut };
  const cot = (k) => kh.them.map((p) => p[k]);
  const res = await c.query(
    `INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at, changed_by, run_id)
     SELECT 'Unit', s, f, v, $7, $8, $9, r, e, coalesce(t, now()), 'thuoc-tinh-can-nguon-kho', $10
       FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::jsonb[], $6::timestamptz[]) AS x(s, f, v, r, e, t)
     ON CONFLICT DO NOTHING`,
    [cot("subject_key"), cot("field"), cot("value"), cot("rule_id"), kh.them.map((p) => JSON.stringify(p.evidence)), cot("observed_at"), lop, phuongPhap, PHUONG_PHAP_BAN, runId]);
  return { them: res.rowCount, rut };
}

/** Cách lùi: rút mọi phát biểu sống của đúng một nguồn. */
export async function rutNguon(c, nguon) {
  if (!LUAT[nguon]) throw Object.assign(new Error("thuoc-tinh-can-nguon-kho: --rut nhận S08 hoặc S10"), { ma: 2 });
  const res = await c.query(`UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = 'lui-tay'
                              WHERE resource_name = 'Unit' AND rule_id = $1 AND retracted_at IS NULL`, [LUAT[nguon]]);
  return res.rowCount;
}

/** Số ô dự tính của lượt đối chiếu, không ghi. Ô rút vì S16 đã có số đếm riêng (`tra_s16`): đổi hay giữ thì chỉ biết khi so view lúc ghi. */
export function duTinh(kq, kh) {
  const gt = (ds) => { const m = new Map(); for (const r of ds) { const k = o2(r.subject_key, r.field); m.set(k, [...(m.get(k) ?? []), String(r.value)].sort()); } return m; };
  const cu = gt(kq.song);
  const moi = gt(kh.them);
  const ra = { moi: 0, doi: 0, mat: 0, tra_s16: 0, chi_tiet: [] };
  const ghi = (k, loai) => { const [unit_key, field] = k.split("|"); ra[loai]++; ra.chi_tiet.push({ unit_key, field, loai }); };
  for (const [k, v] of moi) if (!cu.has(k)) ghi(k, "moi"); else if (cu.get(k).join() !== v.join()) ghi(k, "doi");
  const rut = new Map(kh.rut.map((r) => [o2(r.subject_key, r.field), r.ly_do]));
  for (const [k, ly] of rut) if (!moi.has(k)) { if (ly === "s16-da-co-so") ra.tra_s16++; else ghi(k, "mat"); }
  return ra;
}

/** Căn, ô vẫn có số dù đã rời bảng hàng, theo nguồn và ngày thấy lần cuối. */
function giuDaRoi(kq) {
  const m = new Map();
  for (const x of kq.o) {
    if (!x.unit_key || x.phan !== "dat" || !x.chon.dong.roi) continue;
    const k = `${x.chon.nguon}|${x.chon.dong.roi}`;
    if (!m.has(k)) m.set(k, { can: new Set(), o: 0 });
    m.get(k).can.add(x.unit_key);
    m.get(k).o++;
  }
  return [...m].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => { const [nguon, ngay] = k.split("|"); return { nguon, ngay, can: v.can.size, o: v.o }; });
}

const dem = (ds, khoa) => { const m = new Map(); for (const x of ds) { const k = khoa(x); m.set(k, (m.get(k) ?? 0) + 1); } return [...m].sort(([a], [b]) => a.localeCompare(b)); };

const viSaoRut = (r) => (r.nguyen_nhan ? `${r.ly_do} (${r.nguyen_nhan})` : r.ly_do);

/** Các con số của một lượt, không mang mã căn. */
export function tomTat(kq, kh) {
  const coCan = kq.o.filter((x) => x.unit_key);
  const cho = kq.o.filter((x) => !x.unit_key);
  const theoTruong = (ds) => Object.fromEntries(TRUONG.map((t) => [t, ds.filter((x) => x.field === t && x.phan === "dat").length]));
  const theoPhan = (ds) => Object.fromEntries(["dat", "hai-nguon-lech", "duoi-nguong", "thieu-mau"].map((p) => [p, ds.filter((x) => x.phan === p).length]));
  return { bu: { tong: coCan.filter((x) => x.phan === "dat").length, truong: theoTruong(coCan), phan: theoPhan(coCan) },
    cho_can: { tong: cho.filter((x) => x.phan === "dat").length, truong: theoTruong(cho), phan: theoPhan(cho) },
    trung_hai_nguon: { co_can: coCan.filter((x) => x.trung_hai_nguon).length, cho_can: cho.filter((x) => x.trung_hai_nguon).length },
    giu_cho_da12: { co_can: coCan.filter((x) => x.phan === "cho-da12").length, cho_can: cho.filter((x) => x.phan === "cho-da12").length },
    giu_cho: { co_can: coCan.filter((x) => x.phan === "giu-cho").length, cho_can: cho.filter((x) => x.phan === "giu-cho").length },
    giu_da_roi: giuDaRoi(kq), rut_vi: Object.fromEntries(dem(kh.rut, viSaoRut)),
    them: kh.them.length, rut: kh.rut.length };
}

export function inBang(kq, kh) {
  const t = tomTat(kq, kh);
  const ten = (d) => duoiDuAn(d);
  const ra = ["LẦN THU: nguồn | dự án đã nối / có trong bảng nạp | mới nhất"];
  for (const l of kq.lan_thu) ra.push(`  ${l.nguon} | ${l.du_an_noi}/${l.du_an_tong} | ${l.moi_nhat ?? "-"}`);
  ra.push("DỰ ÁN: tên | mã S16 | có căn | chưa có căn | trùng khoá | mơ hồ toà | mã S10 | mã S08");
  for (const d of [...kq.du_an].sort((a, b) => ten(a.du_an).localeCompare(ten(b.du_an)))) ra.push(`  ${ten(d.du_an)} | ${d.ma_s16} | ${d.co_can} | ${d.chua_co_can} | ${d.trung_khoa} | ${d.mo_ho} | ${d.s10} | ${d.s08}`);
  ra.push("NHÓM SO VỚI S16: nguồn | dự án | nhà | trường | khớp/so được | tỉ lệ | phán");
  for (const x of [...kq.nhom].sort((a, b) => `${a.nguon}${ten(a.du_an)}${a.cao}${a.field}`.localeCompare(`${b.nguon}${ten(b.du_an)}${b.cao}${b.field}`))) {
    ra.push(`  ${x.nguon} | ${ten(x.du_an)} | ${x.cao ? "cao" : "thấp"} | ${x.field} | ${x.k}/${x.n} | ${((100 * x.k) / x.n).toFixed(1)}% | ${x.phan}`);
  }
  ra.push("Ô S16 TRỐNG: căn | dự án | trường | phán | nguồn | số ô");
  for (const [k, n] of dem(kq.o, (x) => `${x.unit_key ? "có căn" : "chờ căn"} | ${ten(x.du_an)} | ${x.field} | ${x.phan} | ${x.chon?.nguon ?? "-"}`)) ra.push(`  ${k} | ${n}`);
  ra.push(`trùng hai nguồn (chỉ đếm, không tính là đạt): có căn ${t.trung_hai_nguon.co_can} · chờ căn ${t.trung_hai_nguon.cho_can}`);
  ra.push("BỎ: nguồn | trường | lý do | số căn");
  for (const x of [...kq.bo].sort((a, b) => `${a.nguon}${a.field}${a.ly_do}`.localeCompare(`${b.nguon}${b.field}${b.ly_do}`))) ra.push(`  ${x.nguon} | ${x.field} | ${x.ly_do} | ${x.n}`);
  ra.push("GIỮ VÌ CĂN ĐÃ RỜI BẢNG HÀNG: nguồn | thấy lần cuối | số căn | số ô");
  for (const x of t.giu_da_roi) ra.push(`  ${x.nguon} | ${x.ngay} | ${x.can} | ${x.o}`);
  ra.push(`ô loại nhà Shophouse, TMDV của S10 ở nhà thấp tầng — giữ, chờ DA12: có căn ${t.giu_cho_da12.co_can} · chờ căn ${t.giu_cho_da12.cho_can}`);
  ra.push(`ô phòng ngủ S16 ghi số giữ chỗ (nhà thấp tầng, gian hàng) — để trống, không nguồn nào điền thay: có căn ${t.giu_cho.co_can} · chờ căn ${t.giu_cho.cho_can}`);
  ra.push(`BÙ ĐƯỢC ${t.bu.tong} ô · CHỜ CĂN ${t.cho_can.tong} ô · đang có ${kq.song.length} phát biểu · cần thêm ${t.them}, rút ${t.rut}`);
  for (const [k, n] of dem(kh.rut, viSaoRut)) ra.push(`  rút vì ${k}: ${n}`);
  return ra.join("\n");
}

/** Xét máy chủ và tên DB mà pg thật sự nối (Client.host, Client.database), không xét chữ trong URL: phần URL không ghi thì pg lấy từ biến PG*. */
function chanDich(c, ghiVao, dbThat) {
  if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(c.host) && !c.host.startsWith("/")) throw Object.assign(new Error("thuoc-tinh-can-nguon-kho: máy chủ ngoài máy này bị chặn"), { ma: 2 });
  if (ghiVao && c.database === "oneinvest" && !dbThat) throw Object.assign(new Error("thuoc-tinh-can-nguon-kho: ghi vào DB máy thu cần --db-that"), { ma: 2 });
}

/** Số bù chỉ ở máy thu (AC-7): hai view tính của bản chiếu lên cloud phải có lớp lọc của migration 181 trước khi ghi. DB chưa có bản chiếu thì qua. */
async function chanBanChieu(c) {
  const { rows } = await c.query(`SELECT v FROM unnest(ARRAY['v_toa_l4', 'v_chieu_units']) v
    WHERE to_regclass('public.v_toa_l4') IS NOT NULL AND coalesce(pg_get_viewdef(to_regclass('public.' || v)), '') !~ 'rule_id.*!~~ ''ttc-%'''`);
  if (rows.length) throw Object.assign(new Error(`thuoc-tinh-can-nguon-kho: ${rows.map((r) => r.v).join(", ")} chưa bỏ số bù, số bù sẽ lên cloud — áp migration 181 trước`), { ma: 2 });
}

/** Số ô của lượt, theo loại rồi theo dự án và trường. */
function inO(kq, so, dau) {
  const ra = [`${dau}: mới ${so.moi} · đổi ${so.doi} · mất ${so.mat}${so.xac_nhan_lai === undefined ? "" : ` · xác nhận lại cùng số ${so.xac_nhan_lai}`}${so.tra_s16 ? ` · trả về cho S16 ${so.tra_s16}` : ""}`];
  if (so.chi_tiet.length) ra.push("  dự án | trường | mới | đổi | mất", ...bangO(so.chi_tiet, (u) => { const d = kq.du_an_cua.get(u); return d ? duoiDuAn(d) : "không rõ dự án"; }));
  return ra.join("\n");
}

async function main() {
  const a = process.argv.slice(2);
  const coSo = ["--rut", ...Object.values(CO)];
  const la = a.find((x, i) => !["--ghi", "--json", "--db-that", ...coSo].includes(x) && !coSo.includes(a[i - 1]));
  if (la) throw Object.assign(new Error(`thuoc-tinh-can-nguon-kho: cờ lạ «${la}»`), { ma: 2 });
  const coGhi = a.includes("--ghi");
  const i = a.indexOf("--rut");
  const nguonRut = i >= 0 ? a[i + 1] : null;
  if (i >= 0 && (coGhi || !LUAT[nguonRut])) throw Object.assign(new Error("thuoc-tinh-can-nguon-kho: --rut nhận S08 hoặc S10, không đi cùng --ghi"), { ma: 2 });
  const duKien = docCo(a);
  if (i >= 0 && Object.values(duKien).some((x) => x !== null)) throw Object.assign(new Error("thuoc-tinh-can-nguon-kho: --rut không đi cùng số dự kiến"), { ma: 2 });
  const url = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
  const c = new pg.Client({ connectionString: url });
  chanDich(c, coGhi || i >= 0, a.includes("--db-that"));
  await c.connect();
  try {
    await c.query(coGhi || i >= 0 ? "BEGIN" : "BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY");
    if (coGhi || i >= 0) await c.query("SELECT pg_advisory_xact_lock(hashtext('thuoc-tinh-can-nguon-kho'))");
    if (i >= 0) {
      const n = await rutNguon(c, nguonRut);
      await c.query("COMMIT");
      if (n) await c.query("ANALYZE field_assertions");
      console.log(`rút ${n} phát biểu của ${nguonRut}`);
      if (a.includes("--json")) console.log(JSON.stringify({ rut_nguon: nguonRut, rut: n }));
      return;
    }
    if (coGhi) await chanBanChieu(c);
    const kq = await tinh(c);
    if (kq.thieu_bang) { await c.query("ROLLBACK"); console.log(`thuoc-tinh-can-nguon-kho: chưa áp đủ migration, thiếu ${kq.thieu_bang.join(", ")}`); return; }
    const kh = keHoach(kq);
    console.log(inBang(kq, kh));
    const inJson = (o) => { if (a.includes("--json")) console.log(JSON.stringify({ ...tomTat(kq, kh), nhom: kq.nhom.map((x) => ({ ...x, du_an: duoiDuAn(x.du_an) })), ...o })); };
    const boChiTiet = ({ chi_tiet: _, ...so }) => so;
    if (!coGhi) {
      await c.query("COMMIT");
      const so = duTinh(kq, kh);
      console.log(inO(kq, so, "Ô DỰ TÍNH NẾU GHI"));
      const loi = xetMuc(so, duKien);
      for (const l of loi) console.log(`  sẽ bị chặn: ${l}`);
      console.log("chỉ đối chiếu — không ghi (thêm --ghi để ghi)");
      inJson({ da_ghi: null, o_ghi: boChiTiet(so), chan: loi });
      return;
    }
    const luot = `ttnk-${Date.now()}`;
    const oGhi = kh.them.map((x) => o2(x.subject_key, x.field));
    const { r, so, loi } = await ghiTrongMuc(c, { can: [...new Set([...kh.them, ...kh.rut].map((x) => x.subject_key))], oGhi, duKien, ghi: () => ghi(c, kh, luot) });
    console.log(inO(kq, so, "Ô CỦA LƯỢT GHI"));
    if (loi.length) {
      await c.query("ROLLBACK");
      inJson({ da_ghi: null, o_ghi: boChiTiet(so), chan: loi });
      throw Object.assign(new Error(["thuoc-tinh-can-nguon-kho: KHÔNG ghi dòng nào, lượt này vượt mức", ...loi.map((l) => `  ${l}`)].join("\n")), { ma: 3 });
    }
    await c.query("COMMIT");
    if (r.them || r.rut) await c.query("ANALYZE field_assertions");
    console.log(`ghi thêm ${r.them} dòng · rút ${r.rut} dòng · lượt ${luot}`);
    inJson({ da_ghi: r, o_ghi: boChiTiet(so), chan: [] });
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
