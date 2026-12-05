// that-chung.mjs — hàm dùng chung của phép đo trên bản chép DB máy thu (that.mjs). Không nối DB khi import.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { than600 } from "../../../pipeline/lib/than-600.mjs";
import { khoiView } from "./khoi-view.mjs";

export const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const doc = (t) => readFileSync(path.join(GOC, t), "utf8");
export const SQL_600 = doc("pipeline/sql/600_data_flow.sql");
export const VIEW = {
  138: khoiView(doc("db/migrations/138_offer_unit_can_tu_phat_bieu.sql")),
  160: doc("db/migrations/160_offer_unit_gom_mot_lan.sql"),
};

/** Lỗi «không đủ điều kiện đo»: that.mjs thoát mã 2 và in đúng thông điệp. */
export class ThieuDieuKien extends Error {}

/**
 * 600 như trước SM1: bỏ khoá advisory, các CTE moc_* và khoá milestones. Ba khuôn chép NGUYÊN VĂN từ
 * _acceptance/so-so-tren-man-theo-ngay/probes/do-may-thu.mjs (tệp ấy chạy đo ngay khi import nên không import được; test giữ
 * hai bản trùng nhau). Khuôn lệch thì ném, không đo oan.
 */
export const KHUON_BO_SO_MOC = [
  [/^SELECT pg_advisory_xact_lock\(hashtext\('s03-moc-ngay'\)\);\n/m, ""],
  [/,\n-- SM1: bốn số mốc[\s\S]*?\n\)\nINSERT INTO data_flow_snapshot/, "\nINSERT INTO data_flow_snapshot"],
  [/,\n\s*'milestones', \(SELECT items FROM moc_chuoi\)/, ""],
];
export function boSoMoc(sql) {
  return KHUON_BO_SO_MOC.reduce((s, [tu, thanh]) => {
    const moi = s.replace(tu, thanh);
    if (moi === s) throw new Error(`that-chung: khuôn bỏ số mốc không khớp 600: ${tu}`);
    return moi;
  }, sql);
}

/** Thân 600 không tự BEGIN/COMMIT, để phép so chạy trong giao dịch rồi ROLLBACK. Dùng than600 của pipeline (ném khi lệch khuôn). */
export const boGiaoDich = (sql) => than600(sql);

/**
 * Kiểm năm điều kiện của «Cách đo chung» trong hợp đồng. Thiếu một điều kiện thì ném ThieuDieuKien nêu tên.
 * @param {import("pg").Client} c
 */
export async function kiemDieuKien(c) {
  const [r] = (await c.query(`
    SELECT (SELECT coalesce(last_analyze, last_autoanalyze) IS NOT NULL FROM pg_stat_user_tables
             WHERE relname = 'sale_offer_records' AND schemaname = 'public') AS analyze_,
           to_regclass('public.offer_unit') IS NOT NULL AND
             coalesce((SELECT pg_get_viewdef('public.offer_unit'::regclass) LIKE '%can_pb%'
                        WHERE to_regclass('public.offer_unit') IS NOT NULL), false) AS co_138,
           to_regclass('public.offer_registry_link') IS NOT NULL AS co_148,
           to_regclass('pg_temp.flow_s03_branch') IS NOT NULL AS co_nhanh,
           coalesce(current_setting('oneinvest.flow_branch', true), '') = 'on' AS co_co`)).rows;
  const thieu = [];
  if (!r.analyze_) thieu.push("ANALYZE (sale_offer_records chưa được ANALYZE)");
  if (!r.co_138) thieu.push("138 (offer_unit chưa có can_pb)");
  if (!r.co_148) thieu.push("148 (thiếu offer_registry_link)");
  if (!r.co_nhanh) thieu.push("flow_s03_branch (chưa nạp nhánh bài)");
  else if (!Number((await c.query(`SELECT count(*) AS n FROM pg_temp.flow_s03_branch`)).rows[0].n)) thieu.push("flow_s03_branch (rỗng)");
  if (!r.co_co) thieu.push("cờ nhánh oneinvest.flow_branch");
  if (thieu.length) throw new ThieuDieuKien(`không đủ điều kiện đo: ${thieu.join("; ")}`);
}

/**
 * Đổi offer_unit sang bản 138 hay 160, rồi đọc lại pg_get_viewdef và kiểm có hay không có MATERIALIZED ở gom. Lệch thì ném.
 * @param {import("pg").Client} c @param {"138"|"160"} ban
 */
export async function doiView(c, ban) {
  if (!VIEW[ban]) throw new Error(`doiView: không có bản ${ban}`);
  await c.query(VIEW[ban]);
  const d = (await c.query(`SELECT pg_get_viewdef('public.offer_unit'::regclass) AS d`)).rows[0].d;
  const mat = /gom AS MATERIALIZED/.test(d);
  if (mat !== (ban === "160")) throw new Error(`doiView: muốn bản ${ban} nhưng viewdef ${mat ? "có" : "không có"} MATERIALIZED ở gom`);
  console.log(`  viewdef: bản ${ban} · gom ${mat ? "MATERIALIZED" : "thường"}`);
}

/** Các đường lá khác nhau giữa hai JSON (đường dạng a.b[2].c). */
export function duongLech(a, b, goc = "") {
  if (a === b) return [];
  const laDoiTuong = (x) => x !== null && typeof x === "object";
  if (!laDoiTuong(a) || !laDoiTuong(b) || Array.isArray(a) !== Array.isArray(b)) return [goc || "(gốc)"];
  const khoa = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...khoa].flatMap((k) => duongLech(a[k], b[k], Array.isArray(a) ? `${goc}[${k}]` : goc ? `${goc}.${k}` : k));
}
