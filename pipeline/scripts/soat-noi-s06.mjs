#!/usr/bin/env node
// soat-noi-s06.mjs — DA7 noi-du-an-s06 AC-6: lệnh soát CHỈ ĐỌC trạng thái nối mã dự án S06 (≥10 tin căn hộ đang rao). Chạy trong
// giao dịch READ ONLY. In: số mã, số có trạng thái, noi theo hạng nút, chua_noi theo lý do máy và lý do người, mã chưa người quyết,
// cặp noi không kiểm được tỉnh, cặp lệch tỉnh, nút đúc thiếu xã. Bất biến đỏ → dòng «ĐỎ <tên>: …» nêu mã, thoát 1:
//   thieu-trang-thai     mã ≥10 tin không có dòng project_links
//   lech-tinh            cặp noi (bí danh sống) mà tỉnh của nút không thuộc tỉnh có tin của mã; mã không biết tỉnh thì so tỉnh của
//                        xã người ghi trên tờ (ly_do «xa:<id>»)
//   khong-kiem-duoc-tinh cặp noi của mã không biết tỉnh (tin chưa gắn xã) mà không có xã người ghi
//   nut-duc-khong-xa     nút ứng viên (mot_loi_khai) nhận mã S06 mà area_ids[1] không phải khu cấp xã
//   chua-nguoi-quyet     (chỉ với --doi-nguoi-quyet) mã chua_noi chưa có quyết người trên tờ chưa đảo
// Nút xác minh có area_ids[1] cấp tỉnh chỉ in «CẢNH BÁO nut-xac-minh-cap-tinh» kèm số nút, số mã, không đỏ (Hỏi-4, Known limits).
//   node pipeline/scripts/soat-noi-s06.mjs [--doi-nguoi-quyet]
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { docLink, docMa, kiemLechTinh, kiemThieuTrangThai } from "../noi-du-an-s06.mjs";
import { laNguoiQuyet, TIEN_TO_NGUOI, TIEN_TO_XA } from "../lib/noi-du-an-s06-quyet.mjs";

const DB_URL = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
const CAP_XA = "submarket";
const SO_IN = 20; // dòng ĐỎ in tối đa ngần ấy mã

/** Nút của mọi dòng noi S06: hạng, cấp và tỉnh của area_ids[1]. */
async function docNutNoi(c) {
  const { rows } = await c.query(`
    SELECT n.id::int AS id, n.catalog_tier, a.region_type,
           CASE WHEN a.region_type = 'market' THEN a.id ELSE a.parent_id END AS tinh
      FROM asset_nodes n LEFT JOIN areas a ON a.id = n.area_ids[1]
     WHERE n.id IN (SELECT asset_node_id FROM project_links WHERE source = 'S06' AND status = 'noi')`);
  return new Map(rows.map((r) => [r.id, r]));
}

/** Cặp noi lệch tỉnh: câu kiểm DA32 (theo tỉnh của tin) cộng mã không biết tỉnh so theo xã người ghi. */
async function lechTinh(c, { ma, link, nut }) {
  const ra = new Set((await kiemLechTinh(c)).map((r) => r.ma));
  const xaGhi = [...link.values()].filter((l) => l.status === "noi" && String(l.ly_do ?? "").startsWith(TIEN_TO_XA));
  const { rows } = await c.query(`SELECT id, CASE WHEN region_type = 'market' THEN id ELSE parent_id END AS tinh FROM areas WHERE id = ANY($1::text[])`,
    [xaGhi.map((l) => l.ly_do.slice(TIEN_TO_XA.length))]);
  const tinhXa = new Map(rows.map((r) => [r.id, r.tinh]));
  for (const l of xaGhi) {
    const m = ma.get(l.ma);
    if (!m || m.tinh.length) continue; // mã biết tỉnh: câu DA32 đã so
    const t = tinhXa.get(l.ly_do.slice(TIEN_TO_XA.length));
    if (t == null || nut.get(l.node_id)?.tinh !== t) ra.add(l.ma);
  }
  return [...ra].sort();
}

export async function soat(c, { doiNguoiQuyet = false } = {}) {
  const ma = new Map((await docMa(c)).map((m) => [m.ma, m]));
  const link = await docLink(c);
  const nut = await docNutNoi(c);
  const cua = [...ma.keys()].map((k) => link.get(k)).filter(Boolean);
  const noi = cua.filter((l) => l.status === "noi");
  const chuaNoi = cua.filter((l) => l.status === "chua_noi");
  const dem = (ds, khoa) => ds.reduce((m, x) => m.set(khoa(x), (m.get(khoa(x)) ?? 0) + 1), new Map());
  const inDem = (m) => [...m].sort((a, b) => String(a[0]).localeCompare(String(b[0]))).map(([k, n]) => `${k} ${n}`).join(" · ") || "0";

  const theoHang = dem(noi, (l) => nut.get(l.node_id)?.catalog_tier ?? "(không nút)");
  const lyDoNguoi = chuaNoi.filter((l) => String(l.ly_do ?? "").startsWith(TIEN_TO_NGUOI));
  const lyDoMay = dem(chuaNoi.filter((l) => !String(l.ly_do ?? "").startsWith(TIEN_TO_NGUOI)), (l) => l.ly_do);
  const chuaNguoi = chuaNoi.filter((l) => !laNguoiQuyet(l)).map((l) => l.ma);
  const khongKiem = noi.filter((l) => ma.get(l.ma).tinh.length === 0 && !String(l.ly_do ?? "").startsWith(TIEN_TO_XA)).map((l) => l.ma);
  const lech = await lechTinh(c, { ma, link, nut });
  const thieu = (await kiemThieuTrangThai(c)).map((r) => r.ma);
  const ducKhongXa = [...link.values()]
    .filter((l) => l.status === "noi" && nut.get(l.node_id)?.catalog_tier === "mot_loi_khai" && nut.get(l.node_id)?.region_type !== CAP_XA)
    .map((l) => l.ma);
  const capTinh = noi.filter((l) => nut.get(l.node_id)?.catalog_tier !== "mot_loi_khai" && nut.get(l.node_id)?.region_type === "market");

  const dong = [
    `soat-noi-s06: mã ≥10 tin ${ma.size} · có trạng thái ${cua.length}`,
    `noi theo hạng nút: ${inDem(theoHang)}`,
    `chua_noi theo lý do máy: ${inDem(lyDoMay)}`,
    `chua_noi theo lý do người: ${lyDoNguoi.length}`,
    `mã chưa người quyết: ${chuaNguoi.length}`,
    `cặp noi không kiểm được tỉnh: ${khongKiem.length}`,
    `cặp noi lệch tỉnh: ${lech.length}`,
    `nút đúc không xã cấp phường: ${new Set(ducKhongXa.map((m) => link.get(m).node_id)).size}`,
  ];
  if (capTinh.length) {
    dong.push(`CẢNH BÁO nut-xac-minh-cap-tinh: ${new Set(capTinh.map((l) => l.node_id)).size} nút, ${capTinh.length} mã (Hỏi-4, Known limits — không đỏ)`);
  }
  const do_ = [
    ["thieu-trang-thai", thieu],
    ["lech-tinh", lech],
    ["khong-kiem-duoc-tinh", khongKiem],
    ["nut-duc-khong-xa", ducKhongXa],
    ...(doiNguoiQuyet ? [["chua-nguoi-quyet", chuaNguoi]] : []),
  ].filter(([, ds]) => ds.length);
  for (const [ten, ds] of do_) {
    const s = [...ds].sort();
    dong.push(`ĐỎ ${ten}: ${s.length} mã — ${s.slice(0, SO_IN).join(", ")}${s.length > SO_IN ? ", …" : ""}`);
  }
  dong.push(do_.length ? `soat-noi-s06: ${do_.length} bất biến đỏ` : "soat-noi-s06: sạch");
  return { dong, do: do_.map(([ten]) => ten) };
}

async function main(argv) {
  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  try {
    await c.query("BEGIN READ ONLY");
    const kq = await soat(c, { doiNguoiQuyet: argv.includes("--doi-nguoi-quyet") });
    await c.query("ROLLBACK");
    for (const d of kq.dong) console.log(d);
    return kq.do.length ? 1 : 0;
  } finally {
    await c.end();
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then((m) => { process.exitCode = m; }, (e) => { console.error(e.message); process.exitCode = 2; });
}
