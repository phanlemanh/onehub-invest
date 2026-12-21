#!/usr/bin/env node
// noi-du-an-s06.mjs — DA32 ma-du-an-s06-thanh-nut: mã dự án S06 (≥10 tin căn hộ đang rao) thành bí danh của đúng một nút dự án
// qua một thẻ luật theo nguồn mà người xem mẫu trước khi áp (ROADMAP §3 mục 44 Hỏi-1, mục 48 QĐ5).
//   node noi-du-an-s06.mjs --the <tệp>                         dựng thẻ luật (chỉ đọc), dòng cuối «băm: <hex>»
//   node noi-du-an-s06.mjs --ap --bam <hex> --nguoi <tên>      áp đúng thẻ đã xem (băm lệch → không ghi gì)
//   node noi-du-an-s06.mjs --dao <rule_id> --nguoi <tên>       đảo cả loạt: bí danh nghỉ, trạng thái về chua_noi/dao-luat
// DA7 noi-du-an-s06 — tờ quyết cho mã thẻ luật để chua_noi (design §2 điểm 2–5):
//   node noi-du-an-s06.mjs --to-quyet <tệp.json>                dựng tờ (chỉ đọc) + <tệp>.md, dòng cuối «băm tờ trống: <hex>»
//   node noi-du-an-s06.mjs --kiem-quyet <tệp.json>              rào từng dòng tờ đã điền (không ghi), dòng cuối «băm tờ đã điền: <hex>»
//   node noi-du-an-s06.mjs --ap-quyet <tệp.json> --bam <hex> --nguoi <tên>   áp đúng tờ đã điền; một rào đỏ → không ghi dòng nào
// Tệp tờ để ở state/ (gitignored: có mã nguồn). Luật xếp ngả ở lib/noi-du-an-s06-lop.mjs, tờ ở lib/noi-du-an-s06-quyet.mjs.
// Áp lên DB máy thu là lời riêng của Mạnh («Áp thẻ luật S06 <băm>», «Áp tờ quyết S06 <băm>»).
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { phanLop, dungThe, chuanTen, LY_DO } from "./lib/noi-du-an-s06-lop.mjs";
import {
  CAN_CU_NGUOI, TIEN_TO_NGUOI, TIEN_TO_XA, RAO, bamTo, deXuat, docQuyet, dongLoi, dungTo, kiemTo, laNguoiQuyet, vaoTo,
} from "./lib/noi-du-an-s06-quyet.mjs";

export const NGUON = "S06";
export const CAN_CU = "S06-ma-nguon";
export const NGUONG_TIN = 10;
const DB_URL = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";

// Tin S06 căn hộ đang rao có mã dự án nguồn; tỉnh = thị trường của xã (cây khu hai cấp: xã → thị trường).
const SQL_TIN = `
  SELECT c.payload ->> 'projectid' AS ma, c.payload ->> 'pty_project_name' AS ten, r.area_id,
         (c.payload ->> 'latitude')::float AS lat,
         CASE WHEN a.region_type = 'market' THEN a.id ELSE a.parent_id END AS tinh
    FROM sale_offer_records r
    JOIN stg_chotot_ads c ON c.list_id::text = r.originating_system_key
    LEFT JOIN areas a ON a.id = r.area_id
   WHERE r.source = 'S06' AND r.property_type = 'apartment' AND r.retired_at IS NULL AND r.superseded_by IS NULL
     AND coalesce(c.payload ->> 'projectid', '') <> ''`;

/** Một dòng mỗi mã ≥10 tin: tên, số tin, tỉnh (mảng), xã nhiều tin nhất (hoà → id nhỏ nhất), độ tản vĩ độ (m). */
export const SQL_DOC_MA = `
  WITH o AS (${SQL_TIN}),
  xa AS (SELECT DISTINCT ON (ma) ma, area_id FROM o WHERE area_id IS NOT NULL
          GROUP BY ma, area_id ORDER BY ma, count(*) DESC, area_id)
  SELECT o.ma, min(o.ten) AS ten, count(*)::int AS so_tin,
         coalesce(array_agg(DISTINCT o.tinh) FILTER (WHERE o.tinh IS NOT NULL), '{}') AS tinh,
         xa.area_id AS xa_nhieu, ax.name AS xa_ten, at.name AS tinh_ten,
         coalesce((max(o.lat) - min(o.lat)) * 111000, 0)::float AS dlat_m
    FROM o LEFT JOIN xa ON xa.ma = o.ma
    LEFT JOIN areas ax ON ax.id = xa.area_id
    LEFT JOIN areas at ON at.id = CASE WHEN ax.region_type = 'market' THEN ax.id ELSE ax.parent_id END
   GROUP BY o.ma, xa.area_id, ax.name, at.name
  HAVING count(*) >= ${NGUONG_TIN}
   ORDER BY o.ma`;

export async function docMa(client) {
  return (await client.query(SQL_DOC_MA)).rows.map((r) => ({
    ma: r.ma, ten: r.ten ?? "", soTin: r.so_tin, tinh: r.tinh, xaNhieu: r.xa_nhieu,
    xaTen: r.xa_ten, tinhTen: r.tinh_ten, dlatM: r.dlat_m,
  }));
}

export async function docNut(client) {
  return (await client.query(`
    SELECT n.id::int AS id, n.name, n.aliases, n.catalog_tier,
           CASE WHEN a.region_type = 'market' THEN a.id ELSE a.parent_id END AS tinh
      FROM asset_nodes n LEFT JOIN areas a ON a.id = n.area_ids[1]
     WHERE n.node_type = 'project'`)).rows;
}

// Dòng project_links của mã kèm căn cứ, dấu đảo của luật trỏ tới (DA7: nhận ra quyết người), căn cứ của luật đã đúc nút, và
// mã mà nút được đúc cho (nut_cua_ma: bí danh đầu tiên của nút — bước đúc ghi bí danh của mã ngay sau khi đúc, cùng giao dịch).
export async function docLink(client) {
  const { rows } = await client.query(`
    SELECT pl.source_project_id AS ma, pl.asset_node_id::int AS node_id, pl.status, pl.ly_do, pl.rule_id::int AS rule_id,
           n.catalog_tier, r.can_cu AS luat_can_cu, r.dao_at IS NOT NULL AS luat_dao, rn.can_cu AS nut_can_cu,
           (SELECT substring(a.value FROM 7) FROM registry_aliases a
             WHERE a.source = $1 AND a.kind = 'ma_nguon' AND a.object_key = 'node:' || pl.asset_node_id AND a.value LIKE 'du\\_an/%'
             ORDER BY a.id LIMIT 1) AS nut_cua_ma
      FROM project_links pl LEFT JOIN asset_nodes n ON n.id = pl.asset_node_id
      LEFT JOIN project_link_rules r ON r.id = pl.rule_id
      LEFT JOIN project_link_rules rn ON rn.id::text = n.meta ->> 'rule_id'
     WHERE pl.source = $1`, [NGUON]);
  return new Map(rows.map((r) => [r.ma, r]));
}

async function docBiDanh(client) {
  const { rows } = await client.query(`
    SELECT id, substring(value FROM 7) AS ma, object_key FROM registry_aliases
     WHERE source = $1 AND kind = 'ma_nguon' AND retired_at IS NULL AND value LIKE 'du\\_an/%'`, [NGUON]);
  return new Map(rows.map((r) => [r.ma, r]));
}

/** Dựng thẻ trên dữ liệu hiện tại. ds: mỗi mã một dòng kèm kết cục. */
export async function dungTheLuat(client) {
  const ma = await docMa(client);
  const nut = await docNut(client);
  const link = await docLink(client);
  const tenNut = new Map(nut.map((n) => [n.id, n.name]));
  const ds = ma.map((m) => {
    const l = link.get(m.ma);
    // Nút ứng viên «của chính mã» chỉ tính nút thẻ luật đúc CHO mã này; nút tờ quyết đúc bỏ cùng tờ khi đảo, và tờ nối mã vào nút
    // thẻ luật đúc cho mã khác thì đảo tờ không để lượt thẻ kế tự nối lại (DA7 AC-5, finding vòng 1).
    const daNoi = l ? {
      asset_node_id: l.node_id,
      laUngVien: l.node_id != null && l.catalog_tier === "mot_loi_khai" && l.nut_can_cu !== CAN_CU_NGUOI && l.nut_cua_ma === m.ma,
      nguoiQuyet: laNguoiQuyet(l),
    } : null;
    const kq = phanLop(m, nut, daNoi);
    return { ma: m.ma, ten: m.ten, tinh: m.tinhTen, xa: m.xaTen, soTin: m.soTin, xaId: m.xaNhieu, kq,
      tenNut: kq.node_id != null ? tenNut.get(kq.node_id) : undefined };
  });
  return { ...dungThe(ds), ds };
}

async function moGiaoDich(client, giaoDich) {
  if (giaoDich === "ngoai") await client.query("SAVEPOINT ms6_gd"); else await client.query("BEGIN");
}
async function dongGiaoDich(client, giaoDich, ok) {
  if (giaoDich === "ngoai") await client.query(ok ? "RELEASE SAVEPOINT ms6_gd" : "ROLLBACK TO SAVEPOINT ms6_gd");
  else await client.query(ok ? "COMMIT" : "ROLLBACK");
}

async function slugRieng(client, ten) {
  const goc = chuanTen(ten).replace(/ /g, "-") || "du-an";
  const { rows } = await client.query(`SELECT slug FROM asset_nodes WHERE slug = $1 OR slug ~ ('^' || $1 || '-[0-9]+$')`, [goc]);
  const co = new Set(rows.map((r) => r.slug));
  if (!co.has(goc)) return goc;
  for (let i = 2; ; i++) if (!co.has(`${goc}-${i}`)) return `${goc}-${i}`;
}

/** Áp thẻ luật đúng băm. Trả rule_id (null khi không đổi gì). Băm lệch → ném «bam-lech», không ghi gì. */
export async function apTheLuat(client, { bam, nguoi, giaoDich = "rieng", _sauNutDau = null }) {
  if (!/^[0-9a-f]{64}$/.test(String(bam ?? ""))) throw new Error("bam-sai-khuon: cần --bam <64 hex>");
  if (!String(nguoi ?? "").trim()) throw new Error("thieu-nguoi: cần --nguoi <tên>");
  await moGiaoDich(client, giaoDich);
  let ok = false;
  try {
    await client.query("LOCK TABLE project_links IN SHARE ROW EXCLUSIVE MODE");
    const the = await dungTheLuat(client);
    if (the.bam !== bam) throw new Error(`bam-lech: thẻ hiện tại ${the.bam}, băm khai ${bam} — dựng thẻ mới rồi xem lại`);
    const link = await docLink(client);
    const biDanh = await docBiDanh(client);
    const dungRoi = (d) => {
      if (d.kq.status === "giu") return true; // DA7: mã người quyết không đổi
      const l = link.get(d.ma);
      const a = biDanh.get(d.ma);
      if (d.kq.status === "chua_noi") return l?.status === "chua_noi" && l.ly_do === d.kq.ly_do && !a;
      if (d.kq.node_id == null) return false; // mã cần đúc nút mới
      return l?.status === "noi" && l.node_id === d.kq.node_id && a?.object_key === `node:${d.kq.node_id}`;
    };
    if (the.ds.every(dungRoi)) { ok = true; return { rule_id: null, khongDoi: true }; }
    const { rows: [luat] } = await client.query(
      `INSERT INTO project_link_rules (source, can_cu, mau_bam, so_ma, decided_by) VALUES ($1, $2, $3, $4, $5) RETURNING id::int`,
      [NGUON, CAN_CU, bam, the.ds.length, String(nguoi).trim()]);
    let daDuc = 0;
    for (const d of the.ds) {
      if (d.kq.status === "giu") continue; // DA7: dòng và bí danh của mã người quyết giữ nguyên
      const a = biDanh.get(d.ma);
      if (d.kq.status === "chua_noi") {
        if (a) await client.query("UPDATE registry_aliases SET retired_at = now() WHERE id = $1", [a.id]);
        await client.query(
          `INSERT INTO project_links (source, source_project_id, asset_node_id, status, can_cu, ly_do, rule_id)
           VALUES ($1, $2, $3, 'chua_noi', $4, $5, $6)
           ON CONFLICT (source, source_project_id) DO UPDATE SET status = 'chua_noi', ly_do = EXCLUDED.ly_do,
             can_cu = EXCLUDED.can_cu, rule_id = EXCLUDED.rule_id, updated_at = now()`,
          [NGUON, d.ma, link.get(d.ma)?.node_id ?? null, CAN_CU, d.kq.ly_do, luat.id]);
        continue;
      }
      let nodeId = d.kq.node_id;
      if (nodeId == null) {
        const ten = String(d.ten).trim();
        const { rows: [n] } = await client.query(
          `INSERT INTO asset_nodes (node_type, name, slug, aliases, area_ids, catalog_tier, meta)
           VALUES ('project', $1, $2, ARRAY[lower($1)], $3, 'mot_loi_khai', $4) RETURNING id::int`,
          [ten, await slugRieng(client, ten), d.xaId ? [d.xaId] : [], { nguon: NGUON, rule_id: luat.id }]);
        nodeId = n.id;
        if (++daDuc === 1 && _sauNutDau) await _sauNutDau();
      }
      const key = `node:${nodeId}`;
      if (a && a.object_key !== key) await client.query("UPDATE registry_aliases SET retired_at = now() WHERE id = $1", [a.id]);
      if (!a || a.object_key !== key) {
        await client.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'ma_nguon', $2, $3)`,
          [key, `du_an/${d.ma}`, NGUON]);
      }
      await client.query(
        `INSERT INTO project_links (source, source_project_id, asset_node_id, status, can_cu, ly_do, rule_id)
         VALUES ($1, $2, $3, 'noi', $4, NULL, $5)
         ON CONFLICT (source, source_project_id) DO UPDATE SET asset_node_id = EXCLUDED.asset_node_id, status = 'noi',
           ly_do = NULL, can_cu = EXCLUDED.can_cu, rule_id = EXCLUDED.rule_id, updated_at = now()`,
        [NGUON, d.ma, nodeId, CAN_CU, luat.id]);
    }
    ok = true;
    return { rule_id: luat.id, khongDoi: false };
  } finally {
    await dongGiaoDich(client, giaoDich, ok);
  }
}

/** Đảo một luật: bí danh của các mã luật đã nối nghỉ, trạng thái về chua_noi/dao-luat (giữ nút), luật ghi người đảo. */
export async function daoTheLuat(client, { ruleId, nguoi, giaoDich = "rieng", _giuaChung = null }) {
  if (!String(nguoi ?? "").trim()) throw new Error("thieu-nguoi: cần --nguoi <tên>");
  await moGiaoDich(client, giaoDich);
  let ok = false;
  try {
    const { rows: [luat] } = await client.query("SELECT id, dao_at FROM project_link_rules WHERE id = $1 FOR UPDATE", [ruleId]);
    if (!luat) throw new Error(`luat-khong-co: ${ruleId}`);
    if (luat.dao_at) throw new Error(`da-dao: luật ${ruleId} đã đảo`);
    const { rowCount: soBiDanh } = await client.query(`
      UPDATE registry_aliases a SET retired_at = now()
        FROM project_links pl
       WHERE pl.source = $1 AND pl.rule_id = $2 AND pl.status = 'noi'
         AND a.source = $1 AND a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.value = 'du_an/' || pl.source_project_id`,
      [NGUON, ruleId]);
    if (_giuaChung) await _giuaChung();
    await client.query(`
      UPDATE project_links SET status = 'chua_noi', ly_do = $3, updated_at = now()
       WHERE source = $1 AND rule_id = $2 AND status = 'noi'`, [NGUON, ruleId, LY_DO.daoLuat]);
    await client.query("UPDATE project_link_rules SET dao_by = $2, dao_at = now() WHERE id = $1", [ruleId, String(nguoi).trim()]);
    ok = true;
    return { soBiDanh };
  } finally {
    await dongGiaoDich(client, giaoDich, ok);
  }
}

// ---- DA7: tờ quyết cho mã thẻ luật để chua_noi (design §2 điểm 2–4) ----
// Chữ từng tin (tiêu đề + nội dung) của các mã vào tờ — nguồn của đề xuất.
const SQL_CHU = `
  SELECT c.payload ->> 'projectid' AS ma, concat_ws(' ', c.subject, c.payload ->> 'subject', c.payload ->> 'body') AS chu
    FROM sale_offer_records r
    JOIN stg_chotot_ads c ON c.list_id::text = r.originating_system_key
   WHERE r.source = 'S06' AND r.property_type = 'apartment' AND r.retired_at IS NULL AND r.superseded_by IS NULL
     AND c.payload ->> 'projectid' = ANY($1::text[])`;
const SQL_KHU = `SELECT id, region_type, CASE WHEN region_type = 'market' THEN id ELSE parent_id END AS tinh
  FROM areas WHERE id = ANY($1::text[])`;

/** Nút dự án (cho đề xuất) và mọi nút có id trong ids (cho rào), kèm cấp và tỉnh của area_ids[1]. */
async function docNutTo(client, ids = []) {
  return (await client.query(`
    SELECT n.id::int AS id, n.name, n.aliases, n.node_type, a.region_type,
           CASE WHEN a.region_type = 'market' THEN a.id ELSE a.parent_id END AS tinh
      FROM asset_nodes n LEFT JOIN areas a ON a.id = n.area_ids[1]
     WHERE n.node_type = 'project' OR n.id = ANY($1::bigint[])`, [ids])).rows;
}

/** Hàng của tờ: mã ≥10 tin `chua_noi` do máy (vaoTo), kèm dòng project_links. */
async function docHang(client) {
  const ma = await docMa(client);
  const link = await docLink(client);
  return { ma, link, hang: ma.filter((m) => vaoTo(link.get(m.ma))) };
}

/** Dựng tờ trên dữ liệu hiện tại (chỉ đọc): { to, markdown, bam } — bam là băm tờ trống. */
export async function dungToQuyet(client) {
  const { link, hang } = await docHang(client);
  const chu = new Map();
  for (const r of (await client.query(SQL_CHU, [hang.map((m) => m.ma)])).rows) {
    if (!chu.has(r.ma)) chu.set(r.ma, []);
    chu.get(r.ma).push(r.chu ?? "");
  }
  const nut = (await docNutTo(client)).filter((n) => n.node_type === "project").map((n) => ({ ...n, coXa: n.region_type === "submarket" }));
  return dungTo(hang.map((m) => ({
    ma: m.ma, ten: m.ten, tinh: m.tinhTen ?? null, xa: m.xaTen ?? null, xa_id: m.xaNhieu ?? null, so_tin: m.soTin,
    ly_do_may: link.get(m.ma).ly_do, de_xuat: deXuat({ ten: m.ten, tinh: m.tinh, chu: chu.get(m.ma) ?? [] }, nut),
  })));
}

/** Ngữ cảnh rào: mã ≥10 tin, nút và khu được tờ nhắc tới, hàng hiện tại (mã → lý do máy). */
async function dungNguCanh(client, to) {
  const { ma, link, hang } = await docHang(client);
  const qs = (Array.isArray(to?.dong) ? to.dong : []).map((d) => docQuyet(d?.quyet));
  const idNut = qs.filter((q) => q.loai === "noi").map((q) => q.nodeId);
  const idKhu = [...new Set([...qs.filter((q) => q.xa).map((q) => q.xa), ...ma.map((m) => m.xaNhieu).filter(Boolean)])];
  return {
    ma: new Map(ma.map((m) => [m.ma, m])),
    nut: new Map((await docNutTo(client, idNut)).map((n) => [n.id, n])),
    khu: new Map((await client.query(SQL_KHU, [idKhu])).rows.map((r) => [r.id, r])),
    hang: new Map(hang.map((m) => [m.ma, link.get(m.ma).ly_do])),
    link,
  };
}

/** Rào cả tờ trên DB hiện tại, không ghi: { loi, ketQua, bam } — bam là băm tờ đã điền. */
export async function kiemQuyet(client, to) {
  const ctx = await dungNguCanh(client, to);
  return { ...kiemTo(to, ctx), bam: bamTo(Array.isArray(to?.dong) ? to.dong : []) };
}

/** Lệnh áp tờ từ chối cả tờ: thông điệp nêu số dòng của tờ, từng dòng vi phạm và tên rào. */
export class LoiTo extends Error {
  constructor(soDong, loi) {
    super([`ap-quyet: từ chối cả tờ — tờ ${soDong} dòng, ${loi.length} vi phạm, 0 dòng ghi`, ...loi.map((l) => `  ${dongLoi(l)}`)].join("\n"));
    this.loi = loi;
  }
}

/** Đọc tệp tờ JSON; hỏng → LoiTo khuon-sai cả tờ. */
export function docTepTo(tep) {
  try {
    return JSON.parse(readFileSync(tep, "utf8"));
  } catch (e) {
    throw new LoiTo(0, [{ dong: 0, rao: RAO.khuonSai, chi: `không đọc được tờ JSON (${e.message})` }]);
  }
}

/**
 * Áp tờ đã điền đúng băm (design §2 điểm 2–4). Băm lệch, hay một dòng đỏ rào → LoiTo, không ghi dòng nào. Tờ đã áp (luật
 * S06-nguoi-duyet cùng băm, chưa đảo) → { khongDoi: true }, không ghi. Ghi: một dòng project_link_rules; mỗi dòng đã điền một
 * dòng project_links trỏ luật ấy (noi/duc → status noi + bí danh du_an/<mã>; tu-choi → chua_noi, ly_do «nguoi:<lý do>»).
 */
export async function apQuyet(client, { to, bam, nguoi, giaoDich = "rieng" }) {
  if (!/^[0-9a-f]{64}$/.test(String(bam ?? ""))) throw new Error("bam-sai-khuon: cần --bam <64 hex>");
  if (!String(nguoi ?? "").trim()) throw new Error("thieu-nguoi: cần --nguoi <tên>");
  if (!Array.isArray(to?.dong)) throw new LoiTo(0, [{ dong: 0, rao: RAO.khuonSai, chi: "tờ không có mảng «dong»" }]);
  const soDong = to.dong.length;
  const bamThat = bamTo(to.dong);
  if (bamThat !== bam) {
    throw new LoiTo(soDong, [{ dong: 0, rao: RAO.bamLech, chi: `băm tờ đã điền ${bamThat}, băm khai ${bam} — chạy --kiem-quyet rồi xem lại` }]);
  }
  await moGiaoDich(client, giaoDich);
  let ok = false;
  try {
    await client.query("LOCK TABLE project_links IN SHARE ROW EXCLUSIVE MODE");
    const { rows: daAp } = await client.query(
      `SELECT id::int FROM project_link_rules WHERE source = $1 AND can_cu = $2 AND mau_bam = $3 AND dao_at IS NULL ORDER BY id LIMIT 1`,
      [NGUON, CAN_CU_NGUOI, bam]);
    if (daAp.length) { ok = true; return { rule_id: daAp[0].id, khongDoi: true }; }
    const ctx = await dungNguCanh(client, to);
    const { loi, ketQua } = kiemTo(to, ctx);
    if (loi.length) throw new LoiTo(soDong, loi);
    const dien = ketQua.filter((k) => k.q.loai !== "trong");
    if (!dien.length) { ok = true; return { rule_id: null, khongDoi: true, trong: soDong }; }
    const { rows: [luat] } = await client.query(
      `INSERT INTO project_link_rules (source, can_cu, mau_bam, so_ma, decided_by) VALUES ($1, $2, $3, $4, $5) RETURNING id::int`,
      [NGUON, CAN_CU_NGUOI, bam, dien.length, String(nguoi).trim()]);
    const biDanh = await docBiDanh(client);
    const dem = { noi: 0, duc: 0, "tu-choi": 0 };
    for (const { dong: so, q } of dien) {
      const d = to.dong[so - 1];
      const a = biDanh.get(d.ma);
      dem[q.loai] += 1;
      if (q.loai === "tu-choi") {
        if (a) await client.query("UPDATE registry_aliases SET retired_at = now() WHERE id = $1", [a.id]);
        await client.query(
          `INSERT INTO project_links (source, source_project_id, asset_node_id, status, can_cu, ly_do, rule_id)
           VALUES ($1, $2, $3, 'chua_noi', $4, $5, $6)
           ON CONFLICT (source, source_project_id) DO UPDATE SET status = 'chua_noi', ly_do = EXCLUDED.ly_do,
             can_cu = EXCLUDED.can_cu, rule_id = EXCLUDED.rule_id, updated_at = now()`,
          [NGUON, d.ma, ctx.link.get(d.ma)?.node_id ?? null, CAN_CU_NGUOI, `${TIEN_TO_NGUOI}${q.lyDo}`, luat.id]);
        continue;
      }
      let nodeId = q.nodeId;
      if (q.loai === "duc") {
        const xa = q.xa ?? ctx.ma.get(d.ma)?.xaNhieu;
        const { rows: [n] } = await client.query(
          `INSERT INTO asset_nodes (node_type, name, slug, aliases, area_ids, catalog_tier, meta)
           VALUES ('project', $1, $2, ARRAY[lower($1)], $3, 'mot_loi_khai', $4) RETURNING id::int`,
          [q.ten, await slugRieng(client, q.ten), [xa], { nguon: NGUON, rule_id: luat.id }]);
        nodeId = n.id;
      }
      const key = `node:${nodeId}`;
      if (a && a.object_key !== key) await client.query("UPDATE registry_aliases SET retired_at = now() WHERE id = $1", [a.id]);
      if (!a || a.object_key !== key) {
        await client.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'ma_nguon', $2, $3)`,
          [key, `du_an/${d.ma}`, NGUON]);
      }
      await client.query(
        `INSERT INTO project_links (source, source_project_id, asset_node_id, status, can_cu, ly_do, rule_id)
         VALUES ($1, $2, $3, 'noi', $4, $5, $6)
         ON CONFLICT (source, source_project_id) DO UPDATE SET asset_node_id = EXCLUDED.asset_node_id, status = 'noi',
           ly_do = EXCLUDED.ly_do, can_cu = EXCLUDED.can_cu, rule_id = EXCLUDED.rule_id, updated_at = now()`,
        [NGUON, d.ma, nodeId, CAN_CU_NGUOI, q.xa ? `${TIEN_TO_XA}${q.xa}` : null, luat.id]);
    }
    ok = true;
    return { rule_id: luat.id, khongDoi: false, dem, trong: soDong - dien.length };
  } finally {
    await dongGiaoDich(client, giaoDich, ok);
  }
}

/** Tên tệp Markdown đi kèm tờ JSON. */
export const tepMd = (tep) => (/\.json$/i.test(tep) ? tep.replace(/\.json$/i, ".md") : `${tep}.md`);

// ---- Ba câu kiểm bất biến (AC-5); dùng lại ở bản chạy trên dữ liệu thật ----
const SQL_BI_DANH_SONG = `SELECT substring(value FROM 7) AS ma, object_key FROM registry_aliases
  WHERE source = 'S06' AND kind = 'ma_nguon' AND retired_at IS NULL AND value LIKE 'du\\_an/%' AND object_key LIKE 'node:%'`;

/** Mã có bí danh còn hiệu lực trỏ từ hai nút trở lên. */
export async function kiemHaiNut(client) {
  return (await client.query(`SELECT ma FROM (${SQL_BI_DANH_SONG}) b GROUP BY ma HAVING count(DISTINCT object_key) > 1 ORDER BY ma`)).rows;
}

/** Cặp mã–nút còn hiệu lực mà tỉnh của nút không nằm trong các tỉnh có tin của mã. */
export async function kiemLechTinh(client) {
  return (await client.query(`
    WITH o AS (${SQL_TIN}),
    t AS (SELECT ma, array_agg(DISTINCT tinh) FILTER (WHERE tinh IS NOT NULL) AS tinh FROM o GROUP BY ma),
    b AS (${SQL_BI_DANH_SONG})
    SELECT b.ma FROM b
      JOIN asset_nodes n ON n.id = substring(b.object_key FROM 6)::bigint
      LEFT JOIN areas a ON a.id = n.area_ids[1]
      JOIN t ON t.ma = b.ma
     WHERE NOT (CASE WHEN a.region_type = 'market' THEN a.id ELSE a.parent_id END = ANY (t.tinh))
        OR a.id IS NULL
     ORDER BY b.ma`)).rows;
}

/** Mã ≥10 tin thiếu dòng project_links. */
export async function kiemThieuTrangThai(client) {
  return (await client.query(`
    SELECT m.ma FROM (${SQL_DOC_MA}) m
     WHERE NOT EXISTS (SELECT 1 FROM project_links pl WHERE pl.source = 'S06' AND pl.source_project_id = m.ma)
     ORDER BY m.ma`)).rows;
}

// ---- CLI ----
function thamSo(argv) {
  const a = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === "--ap") a.ap = true;
    else if (["--the", "--bam", "--nguoi", "--dao", "--to-quyet", "--kiem-quyet", "--ap-quyet"].includes(k)) a[k.slice(2)] = argv[++i];
    else a._.push(k);
  }
  return a;
}

async function main(argv) {
  const a = thamSo(argv);
  const client = new pg.Client({ connectionString: DB_URL });
  await client.connect();
  try {
    if (a.the) {
      const the = await dungTheLuat(client);
      writeFileSync(a.the, the.markdown);
      const tin = Object.values(the.tong).reduce((s, t) => s + t.tin, 0);
      console.log(`thẻ: ${the.ds.length} mã ≥${NGUONG_TIN} tin, ${tin} tin, băm ${the.bam} → ${a.the}`);
    } else if (a.ap) {
      const kq = await apTheLuat(client, { bam: a.bam, nguoi: a.nguoi });
      console.log(kq.khongDoi ? "đã áp, không đổi" : `đã áp luật ${kq.rule_id}`);
    } else if (a.dao) {
      const kq = await daoTheLuat(client, { ruleId: Number(a.dao), nguoi: a.nguoi });
      console.log(`đã đảo luật ${a.dao}: ${kq.soBiDanh} bí danh nghỉ`);
    } else if (a["to-quyet"]) {
      const { to, markdown, bam } = await dungToQuyet(client);
      writeFileSync(a["to-quyet"], JSON.stringify(to, null, 2) + "\n");
      writeFileSync(tepMd(a["to-quyet"]), markdown);
      const tin = to.dong.reduce((s, d) => s + d.so_tin, 0);
      const dx = to.dong.reduce((s, d) => s + d.de_xuat.length, 0);
      const coDx = to.dong.filter((d) => d.de_xuat.length).length;
      console.log(`tờ quyết: ${to.dong.length} mã, ${tin} tin, ${dx} đề xuất (${coDx} mã có đề xuất) → ${a["to-quyet"]}, ${tepMd(a["to-quyet"])}`);
      console.log(`băm tờ trống: ${bam}`);
    } else if (a["kiem-quyet"]) {
      const to = docTepTo(a["kiem-quyet"]);
      const { loi, ketQua, bam } = await kiemQuyet(client, to);
      for (const k of ketQua) {
        const ghi = k.loi.length ? `ĐỎ ${k.loi.map((l) => `${l.rao} — ${l.chi}`).join("; ")}`
          : k.q.loai === "trong" ? "trống — giữ dòng máy" : `hợp lệ — ${k.q.loai}`;
        console.log(`dòng ${k.dong}: ${ghi}`);
      }
      for (const l of loi.filter((x) => x.dong === 0)) console.log(dongLoi(l));
      const dien = ketQua.filter((k) => k.q && k.q.loai !== "trong").length;
      console.log(loi.length ? `kiem-quyet: ${loi.length} vi phạm — lệnh áp sẽ từ chối cả tờ` : `kiem-quyet: hợp lệ, ${dien}/${ketQua.length} dòng đã điền`);
      console.log(`băm tờ đã điền: ${bam}`);
      if (loi.length) process.exitCode = 1;
    } else if (a["ap-quyet"]) {
      const kq = await apQuyet(client, { to: docTepTo(a["ap-quyet"]), bam: a.bam, nguoi: a.nguoi });
      if (kq.trong != null && kq.rule_id == null) console.log("tờ không có dòng đã điền — không ghi");
      else if (kq.khongDoi) console.log("đã áp, không đổi");
      else console.log(`đã áp tờ: luật ${kq.rule_id} — noi ${kq.dem.noi} · duc ${kq.dem.duc} · tu-choi ${kq.dem["tu-choi"]} · trống ${kq.trong}`);
    } else {
      console.error("dùng: --the <tệp> | --ap --bam <hex> --nguoi <tên> | --dao <rule_id> --nguoi <tên> | --to-quyet <tệp> | --kiem-quyet <tệp> | --ap-quyet <tệp> --bam <hex> --nguoi <tên>");
      process.exitCode = 2;
    }
  } finally {
    await client.end();
  }
}

// So bằng realpath: launchd gọi qua symlink ~/dev/one-invest (scripts/entrypoint-symlink.test.mjs AC-3).
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((e) => { console.error(e.message); process.exitCode = 1; });
}
