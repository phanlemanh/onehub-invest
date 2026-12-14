// so-bam-cloud.mjs — sổ băm của sync-cloud (HT10 cloud-sync-tang-dan-va-tran, migration 153). Sổ ghi «cloud đang giữ dòng khoá pk
// của bảng tbl với băm h» — băm dòng THÔ đọc từ máy thu (trước che), bỏ cột giờ chung. Lượt tăng dần so dòng đọc được với sổ để chỉ
// gửi dòng mới hay đổi băm và khoá vắng. Sổ chỉ ghi SAU khi tráo COMMIT; không biết tráo đã COMMIT hay chưa thì đánh dấu hỏng → lượt
// trọn. Thiết kế: docs/superpowers/specs/2026-12-01-cloud-sync-tang-dan-va-tran-design.md §1–§3.

import { createHash } from "node:crypto";
import { tachDong } from "./dong-json.mjs";

/** Cột giờ chung (một giá trị cho cả bảng, đổi mỗi lần tính lại trọn) — không vào băm. Tên bảng cloud. */
export const COT_GIO_CHUNG = Object.freeze({
  offer_price_rank: Object.freeze(["computed_at", "run_id"]),
  listing_stats: Object.freeze(["computed_at"]),
  market_asset_stats: Object.freeze(["updated_at"]),
});

/** Khoá (chuỗi JSON của các cột khoá chính, giữ nguyên chữ của dòng) và băm (base64, 16 byte đầu sha256) của một dòng row_to_json.
 *  `boCot`: cột không vào băm. `gio`: { cột: chữ giá trị } của các cột bỏ (để kiểm «một giá trị cho cả bảng»). */
export function khoaVaBam(j, pkCols, boCot = []) {
  const doan = tachDong(j);
  const bo = new Set(boCot);
  const hash = createHash("sha256");
  const gio = {};
  const khoa = new Map();
  for (const { k, a, b } of doan) {
    const raw = j.slice(a, b);
    if (bo.has(k)) {
      gio[k] = raw;
      continue;
    }
    hash.update(k);
    hash.update("\u0000");
    hash.update(raw);
    hash.update("\u0001");
    if (pkCols.includes(k)) khoa.set(k, raw);
  }
  const thieu = pkCols.filter((c) => !khoa.has(c));
  if (thieu.length) throw new Error(`dòng thiếu cột khoá ${thieu.join(", ")}`);
  const pk = `{${pkCols.map((c) => `${JSON.stringify(c)}:${khoa.get(c)}`).join(",")}}`;
  return { pk, h: hash.digest().subarray(0, 16).toString("base64"), gio };
}

/** Băm một dòng (bỏ `boCot`) — Buffer 16 byte. */
export function bamDong(j, boCot = []) {
  const doan = tachDong(j);
  const bo = new Set(boCot);
  const hash = createHash("sha256");
  for (const { k, a, b } of doan) {
    if (bo.has(k)) continue;
    hash.update(k);
    hash.update("\u0000");
    hash.update(j.slice(a, b));
    hash.update("\u0001");
  }
  return hash.digest().subarray(0, 16);
}

/** Băm từ điển che: tên nguồn, mã, cờ — đổi một chữ thì băm đổi (lượt kế trọn). */
export function bamTuDien(entries) {
  const s = [...entries].map((e) => `${e.code}\u0000${e.realName}\u0000${e.wholeOnly ? 1 : 0}`).sort().join("\u0001");
  return createHash("sha256").update(s).digest("hex").slice(0, 32);
}

/**
 * Đọc sổ trong giao dịch đang mở của `c`. Trả { trangThai: 'vang'|'rong'|'tot'|'hong', lyDo, tuDien, tronNgay, bang: Map(tbl →
 * Map(pk → h base64)), soDong }. 'vang' = DB chưa có migration 153 (chạy trọn, không ghi sổ).
 */
export async function docSo(c, { doc = true } = {}) {
  // Tra theo search_path, đúng như các câu đọc/ghi sổ dưới (không kèm lược đồ): kiểm `public.` mà đọc theo search_path thì DB có 153
  // ở public nhưng phiên trỏ lược đồ khác (lượt E4c, CI) thấy «có bảng» rồi sập ở câu đọc.
  const [{ co }] = (await c.query("SELECT to_regclass('cloud_sync_ledger') IS NOT NULL AND to_regclass('cloud_sync_ledger_meta') IS NOT NULL AS co")).rows;
  if (!co) return { trangThai: "vang", lyDo: "chưa có bảng sổ (migration 153)", bang: new Map(), soDong: 0 };
  const meta = Object.fromEntries((await c.query("SELECT k, v FROM cloud_sync_ledger_meta")).rows.map((r) => [r.k, r.v]));
  const bang = new Map();
  let soDong = 0;
  if (doc) {
    const { rows } = await c.query("SELECT tbl, pk, encode(h, 'base64') AS h FROM cloud_sync_ledger");
    for (const r of rows) {
      (bang.get(r.tbl) ?? bang.set(r.tbl, new Map()).get(r.tbl)).set(r.pk, r.h);
      soDong++;
    }
  } else {
    soDong = Number((await c.query("SELECT count(*)::bigint AS n FROM cloud_sync_ledger")).rows[0].n);
  }
  const trangThai = meta.hong ? "hong" : soDong === 0 || !meta.tu_dien ? "rong" : "tot";
  return { trangThai, lyDo: meta.hong ?? null, tuDien: meta.tu_dien ?? null, tronNgay: meta.tron_ngay ?? null, bang, soDong };
}

/**
 * So các dòng của một bảng với sổ của bảng ấy. Trả { gui: [dòng], guiPk: [pk], xoa: [pk], moi: Map(pk → h), soGiu, gioKhac: [cột] } — `moi` là
 * trạng thái sổ của bảng nếu lượt này COMMIT; `gioKhac` = cột giờ chung mang > 1 giá trị (khai sai, phải dừng).
 */
export function soSanh(rows, pkCols, soBang = new Map(), boCot = []) {
  const gui = [];
  const guiPk = [];
  const moi = new Map();
  const gioGap = new Map();
  let soGiu = 0;
  for (const j of rows) {
    const { pk, h, gio } = khoaVaBam(j, pkCols, boCot);
    for (const [k, v] of Object.entries(gio)) (gioGap.get(k) ?? gioGap.set(k, new Set()).get(k)).add(v);
    if (moi.has(pk)) throw new Error(`khoá trùng trong một lượt đọc: ${pk}`);
    moi.set(pk, h);
    if (soBang.get(pk) === h) soGiu++;
    else {
      gui.push(j);
      guiPk.push(pk);
    }
  }
  const xoa = [...soBang.keys()].filter((pk) => !moi.has(pk));
  const gioKhac = [...gioGap].filter(([, s]) => s.size > 1).map(([k]) => k);
  return { gui, guiPk, xoa, moi, soGiu, gioKhac };
}

const LO = 20000;

/**
 * Ghi sổ sau COMMIT, một giao dịch trên `c` (máy thu). `bang`: Map(tbl → { moi: Map(pk → h), gui: [pk], xoa: [pk] }). `tron`: thay
 * cả sổ bằng `moi` của mọi bảng; không thì chỉ xoá khoá `xoa` và ghi đè khoá `gui`. Xoá cờ hỏng, ghi băm từ điển (và ngày đối soát khi
 * `tronNgay`).
 */
export async function ghiSo(c, { runId, bang, tuDien, tron = false, tronNgay = null }) {
  await c.query("BEGIN");
  try {
    if (tron) await c.query("DELETE FROM cloud_sync_ledger");
    for (const [tbl, { moi, gui = [], xoa = [] }] of bang) {
      if (!tron && xoa.length) {
        for (let i = 0; i < xoa.length; i += LO) await c.query("DELETE FROM cloud_sync_ledger WHERE tbl = $1 AND pk = ANY($2::text[])", [tbl, xoa.slice(i, i + LO)]);
      }
      const ghi = tron ? [...moi.keys()] : gui;
      for (let i = 0; i < ghi.length; i += LO) {
        const pks = ghi.slice(i, i + LO);
        await c.query(
          `INSERT INTO cloud_sync_ledger (tbl, pk, h, run_id)
           SELECT $1, p, decode(h, 'base64'), $4 FROM unnest($2::text[], $3::text[]) AS x(p, h)
           ON CONFLICT (tbl, pk) DO UPDATE SET h = EXCLUDED.h, run_id = EXCLUDED.run_id`,
          [tbl, pks, pks.map((p) => moi.get(p)), runId],
        );
      }
    }
    await c.query("DELETE FROM cloud_sync_ledger_meta WHERE k = 'hong'");
    await c.query("INSERT INTO cloud_sync_ledger_meta (k, v) VALUES ('tu_dien', $1) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v", [tuDien]);
    if (tronNgay) await c.query("INSERT INTO cloud_sync_ledger_meta (k, v) VALUES ('tron_ngay', $1) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v", [tronNgay]);
    await c.query("COMMIT");
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  }
}

/** Đánh dấu sổ hỏng (lượt kế chạy trọn). Không ném: lỗi ghi cờ chỉ in ra bên gọi. */
export async function danhDauHong(c, lyDo) {
  await c.query("INSERT INTO cloud_sync_ledger_meta (k, v) VALUES ('hong', $1) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v", [String(lyDo).slice(0, 500)]);
}

/** Ngày giờ VN (UTC+7) của một thời điểm: { ngay: 'YYYY-MM-DD', gio: 0–23 }. */
export function gioVn(now) {
  const d = new Date(now.getTime() + 7 * 3600 * 1000);
  return { ngay: d.toISOString().slice(0, 10), gio: d.getUTCHours() };
}

/** Biến môi trường dạng số của lượt sync: vắng → mặc định; rỗng, không phải số hay ≤ 0 → ném, nêu tên biến và giá trị. */
export function bienSo(env, ten, macDinh) {
  const v = env[ten];
  if (v === undefined) return macDinh;
  const n = /^\d+(\.\d+)?$/.test(v) ? Number(v) : 0;
  if (!(n > 0)) throw new Error(`biến ${ten}=${JSON.stringify(v)} không hợp lệ — cần một số lớn hơn 0`);
  return n;
}
/** Biến giờ trong ngày: vắng → mặc định; chỉ nhận số nguyên 0–23, ngoài ra ném. */
export function bienGio(env, ten, macDinh) {
  const v = env[ten];
  if (v === undefined) return macDinh;
  if (!/^\d{1,2}$/.test(v) || Number(v) > 23) throw new Error(`biến ${ten}=${JSON.stringify(v)} không hợp lệ — cần giờ nguyên từ 0 tới 23`);
  return Number(v);
}

/**
 * Chọn kiểu lượt. Thứ tự: công tắc CLOUD_SYNC_KIEU khác `tang-dan` (vắng = tron: đường tăng dần chỉ bật khi có lời Hỏi-3, hồ sơ
 * áp bước 3) → `--tron` → sổ vắng/rỗng/hỏng → từ điển che đổi → lượt đầu sau giờ đối soát (CLOUD_SYNC_TRON_GIO, mặc định 03 giờ VN)
 * của một ngày chưa đối soát → tăng dần. Trả { kieu: 'tron'|'tang-dan', lyDo }.
 */
export function chonKieu({ so, tuDien, now = new Date(), env = process.env, co = {} }) {
  if (env.CLOUD_SYNC_KIEU !== "tang-dan") return { kieu: "tron", lyDo: `CLOUD_SYNC_KIEU=${env.CLOUD_SYNC_KIEU ?? "(vắng)"}` };
  if (co.tron) return { kieu: "tron", lyDo: "--tron" };
  if (so.trangThai !== "tot") return { kieu: "tron", lyDo: `sổ ${so.trangThai}${so.lyDo ? `: ${so.lyDo}` : ""}` };
  if (so.tuDien !== tuDien) return { kieu: "tron", lyDo: "từ điển che đổi" };
  const gioDs = bienGio(env, "CLOUD_SYNC_TRON_GIO", 3);
  const { ngay, gio } = gioVn(now);
  if (gio >= gioDs && so.tronNgay !== ngay) return { kieu: "tron", lyDo: `đối soát ngày ${ngay}` };
  return { kieu: "tang-dan", lyDo: null };
}
