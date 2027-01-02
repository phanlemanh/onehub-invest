// so-bam-cloud.mjs — sổ băm của sync-cloud (HT10 cloud-sync-tang-dan-va-tran, migration 153). Sổ ghi «cloud đang giữ dòng khoá pk
// của bảng tbl với băm h» — băm dòng THÔ đọc từ máy thu (trước che), bỏ cột giờ chung. Lượt tăng dần so dòng đọc được với sổ để chỉ
// gửi dòng mới hay đổi băm và khoá vắng. Sổ chỉ ghi SAU khi tráo COMMIT. Lượt hỏng để lại dấu cho lượt kế (HT85: pha hỏng, mã lượt cloud đã
// nhận, số lần thử lại). Thiết kế: docs/superpowers/specs/2026-12-01-cloud-sync-tang-dan-va-tran-design.md §1–§3 và
// docs/superpowers/specs/2026-12-23-bat-lai-dong-bo-tang-dan-design.md.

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

const jsonHay = (v) => {
  try {
    const o = JSON.parse(v);
    return o && typeof o === "object" ? o : null;
  } catch {
    return null;
  }
};
const CO_BANG = "SELECT to_regclass('cloud_sync_ledger') IS NOT NULL AND to_regclass('cloud_sync_ledger_meta') IS NOT NULL AS co";
/** Máy thu có hai bảng sổ (migration 153)? Tra theo search_path, đúng như các câu đọc/ghi sổ (không kèm lược đồ): kiểm `public.` mà đọc
 *  theo search_path thì DB có 153 ở public nhưng phiên trỏ lược đồ khác (lượt E4c, CI) thấy «có bảng» rồi sập ở câu đọc. */
const coBangSo = async (c) => (await c.query(CO_BANG)).rows[0].co;

/**
 * Đọc sổ trong giao dịch đang mở của `c`. Trả { trangThai: 'vang'|'rong'|'tot'|'hong', lyDo, tuDien, tronNgay, bang: Map(tbl → Map(pk → h
 * base64)), soDong, demBang: Map(tbl → số dòng) } và trạng thái HT85: luotNhan (mã lượt gần nhất cloud đã nhận, null = chưa có), thuLai (số
 * lượt liền đã bắt đầu gửi mà chưa xong), epTron (chữ của lệnh ép), mo: Map(bảng → { xoa, ly_do, luc, tho }), chan ({ bảng: … } hay null).
 * 'vang' = DB chưa có migration 153 (chạy trọn, không ghi sổ). `doc: false` chỉ đếm, không nạp băm.
 */
export async function docSo(c, { doc = true } = {}) {
  const moi = { luotNhan: null, thuLai: 0, epTron: null, mo: new Map(), chan: null, demBang: new Map() };
  if (!(await coBangSo(c))) return { trangThai: "vang", lyDo: "chưa có bảng sổ (migration 153)", bang: new Map(), soDong: 0, ...moi };
  const meta = Object.fromEntries((await c.query("SELECT k, v FROM cloud_sync_ledger_meta")).rows.map((r) => [r.k, r.v]));
  const bang = new Map();
  let soDong = 0;
  if (doc) {
    const { rows } = await c.query("SELECT tbl, pk, encode(h, 'base64') AS h FROM cloud_sync_ledger");
    for (const r of rows) {
      (bang.get(r.tbl) ?? bang.set(r.tbl, new Map()).get(r.tbl)).set(r.pk, r.h);
      soDong++;
    }
    for (const [t, m] of bang) moi.demBang.set(t, m.size);
  } else {
    for (const r of (await c.query("SELECT tbl, count(*)::bigint AS n FROM cloud_sync_ledger GROUP BY tbl")).rows) {
      moi.demBang.set(r.tbl, Number(r.n));
      soDong += Number(r.n);
    }
  }
  moi.luotNhan = meta.luot_nhan ?? null;
  moi.thuLai = Number(meta.thu_lai ?? 0) || 0;
  moi.epTron = meta.ep_tron ?? null;
  moi.chan = jsonHay(meta.chan);
  for (const [k, v] of Object.entries(meta)) if (k.startsWith("mo:")) moi.mo.set(k.slice(3), { ...jsonHay(v), tho: v });
  const trangThai = meta.hong ? "hong" : soDong === 0 || !meta.tu_dien ? "rong" : "tot";
  return { trangThai, lyDo: meta.hong ?? null, tuDien: meta.tu_dien ?? null, tronNgay: meta.tron_ngay ?? null, bang, soDong, ...moi };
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
 * sổ của ĐÚNG các bảng trong `bang` bằng `moi` — bảng lượt này bỏ qua giữ sổ của nó, vì cloud vẫn giữ dòng cũ của nó (HT85 AC-3: xoá cả sổ thì
 * khi bảng có lại, dòng máy thu đã bỏ nằm mãi trên cloud), băm về rỗng để dòng nào cũng gửi lại: câu ghi của một lượt cũ có thể COMMIT
 * ngay trước câu tráo của lượt trọn này, nên băm cũ không còn chắc tả đúng cloud. Không `tron` thì chỉ xoá khoá `xoa` và ghi đè khoá `gui`. Cùng giao dịch: ghi mã lượt cloud đã nhận,
 * băm từ điển (và ngày đối soát khi `tronNgay`); xoá cờ hỏng, số lần thử lại, dấu chặn; `daDoc` = { epTron, mo } lượt này đã đọc — chỉ xoá đúng
 * chữ ấy, lệnh gõ giữa lượt còn cho lượt kế. `rieng` (PL22): lượt đẩy riêng chỉ biết phần tin S03, nên chỉ ghi dòng đã gửi, dòng đã rút và mã
 * lượt cloud vừa nhận; mọi cờ của lượt thường để nguyên.
 */
export async function ghiSo(c, { runId, bang, tuDien, tron = false, tronNgay = null, daDoc = {}, rieng = false }) {
  if (rieng && tron) throw new Error("đẩy riêng không ghi sổ kiểu chép trọn");
  const dat = (k, v) => c.query("INSERT INTO cloud_sync_ledger_meta (k, v) VALUES ($1, $2) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v", [k, v]);
  await c.query("BEGIN");
  try {
    if (tron) await c.query("DELETE FROM cloud_sync_ledger WHERE tbl = ANY($1::text[])", [[...bang.keys()]]);
    if (tron) await c.query("UPDATE cloud_sync_ledger SET h = '' WHERE tbl <> ALL($1::text[]) AND h <> ''", [[...bang.keys()]]);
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
    if (rieng) {
      await dat("luot_nhan", runId);
      await c.query("COMMIT");
      return;
    }
    await c.query("DELETE FROM cloud_sync_ledger_meta WHERE k IN ('hong', 'thu_lai', 'chan')");
    const dung = [...(daDoc.epTron ? [["ep_tron", daDoc.epTron]] : []), ...[...(daDoc.mo ?? [])].map(([t, m]) => [`mo:${t}`, m.tho])];
    for (const [k, v] of dung) await c.query("DELETE FROM cloud_sync_ledger_meta WHERE k = $1 AND v = $2", [k, v]);
    await dat("tu_dien", tuDien);
    await dat("luot_nhan", runId);
    if (tronNgay) await dat("tron_ngay", tronNgay);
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

/** HT85: lượt hỏng ở `pha` → lượt kế chép trọn và in pha ấy. Máy thu chưa có bảng sổ thì không làm gì. */
export async function ghiHong(c, pha) {
  if (await coBangSo(c)) await danhDauHong(c, `pha ${pha}`);
}
/** HT85 AC-4: dấu «đang chạy», ghi lúc lượt mở, gỡ khi bắt đầu gửi hay khi lượt hỏng có bắt lỗi. Còn dấu của lượt trước nghĩa là nó bị giết hay
 *  hết bộ nhớ trước lúc gửi → ghi cờ hỏng để lượt này chép trọn. */
export async function danhDauChay(c, runId) {
  if (!(await coBangSo(c))) return;
  if ((await c.query("SELECT 1 FROM cloud_sync_ledger_meta WHERE k = 'dang_chay'")).rows.length) await danhDauHong(c, "pha truoc-gui");
  await c.query("INSERT INTO cloud_sync_ledger_meta (k, v) VALUES ('dang_chay', $1) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v", [runId]);
}
export async function boDauChay(c) {
  if (await coBangSo(c)) await c.query("DELETE FROM cloud_sync_ledger_meta WHERE k = 'dang_chay'");
}
/** HT85: cộng một TRƯỚC khi gửi (không ở lúc bắt lỗi, để lượt bị giết giữa chừng cũng được đếm); lượt xong thì ghiSo xoá. Trả số mới. */
export async function tangThuLai(c) {
  if (!(await coBangSo(c))) return 0;
  await boDauChay(c); // từ đây lượt bị giết đã có thu_lai và mã lượt trên cloud nói thay
  const { rows } = await c.query(`INSERT INTO cloud_sync_ledger_meta AS m (k, v) VALUES ('thu_lai', '1')
    ON CONFLICT (k) DO UPDATE SET v = (CASE WHEN m.v ~ '^[0-9]{1,6}$' THEN m.v::int ELSE 0 END + 1)::text RETURNING v`);
  return Number(rows[0].v);
}
/** HT85: ghi (hay gỡ, khi null) danh sách bảng đang bị chặn xoá: { bảng: { xoa, so, tu } }. */
export async function ghiChan(c, chan) {
  if (!(await coBangSo(c))) return;
  if (chan) await c.query("INSERT INTO cloud_sync_ledger_meta (k, v) VALUES ('chan', $1) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v", [JSON.stringify(chan)]);
  else await c.query("DELETE FROM cloud_sync_ledger_meta WHERE k = 'chan'");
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
/** Công tắc kiểu lượt: vắng, `tron` hay `tang-dan`. Chữ khác (gõ sai, có nháy, có dấu cách) → ném, không lặng lẽ chép trọn mãi. */
export function bienKieu(env) {
  const v = env.CLOUD_SYNC_KIEU;
  if (v !== undefined && v !== "tron" && v !== "tang-dan") throw new Error(`biến CLOUD_SYNC_KIEU=${JSON.stringify(v)} không hợp lệ — cần tang-dan hay tron`);
}
/** Biến giờ trong ngày: vắng → mặc định; chỉ nhận số nguyên 0–23, ngoài ra ném. */
export function bienGio(env, ten, macDinh) {
  const v = env[ten];
  if (v === undefined) return macDinh;
  if (!/^\d{1,2}$/.test(v) || Number(v) > 23) throw new Error(`biến ${ten}=${JSON.stringify(v)} không hợp lệ — cần giờ nguyên từ 0 tới 23`);
  return Number(v);
}

/** Số lượt liền đã bắt đầu gửi mà chưa xong thì thôi thử tăng dần (HT85 AC-4). */
export const THU_LAI_TOI_DA = 3;
/** Ba biến của lượt đọc được từ tệp cấu hình máy thu (cloud.env). Giữ nguyên chữ sau dấu bằng, kể cả rỗng, để bienSo nêu tên biến sai; một biến
 *  khai nhiều dòng thì dòng cuối thắng, như khi shell nạp tệp. */
export const BIEN_TEP = Object.freeze(["CLOUD_SYNC_KIEU", "CLOUD_SYNC_TRAN_GIAY", "CLOUD_SYNC_DOI_TOI_DA"]);
export function docCauHinhTep(chu) {
  const o = {};
  for (const [, k, v] of String(chu).matchAll(/^([A-Z_]+)=([^\r\n]*)\r?$/gm)) if (BIEN_TEP.includes(k)) o[k] = v;
  return o;
}

/**
 * Chọn kiểu lượt. Dừng ở lý do chép trọn đầu tiên đúng: công tắc CLOUD_SYNC_KIEU khác `tang-dan` (vắng = tron) → `--tron` → lệnh ép → sổ
 * vắng/rỗng/hỏng → sổ chưa có mã lượt → mã lượt trên cloud (`dauCloud`) khác sổ hay không đọc được (null) → THU_LAI_TOI_DA lượt liền gửi hỏng →
 * số dòng cloud khác sổ (`lechSo`: [{ bang, cloud, so }]) → từ điển che đổi → lượt đầu sau giờ đối soát (CLOUD_SYNC_TRON_GIO, mặc định 03 giờ VN)
 * của một ngày chưa đối soát. Không lý do nào → tăng dần. `so.luotNhan`, `dauCloud` để `undefined` là bên gọi không hỏi (lượt khô, ca thuần của
 * HT10); null là đã hỏi mà không có. Trả { kieu: 'tron'|'tang-dan', lyDo }.
 */
export function chonKieu({ so, tuDien, now = new Date(), env = process.env, co = {}, dauCloud, lechSo = [] }) {
  const tron = (lyDo) => ({ kieu: "tron", lyDo });
  if (env.CLOUD_SYNC_KIEU !== "tang-dan") return tron(`CLOUD_SYNC_KIEU=${env.CLOUD_SYNC_KIEU ?? "(vắng)"}`);
  if (co.tron) return tron("--tron");
  if (so.epTron) return tron("ép một lượt trọn");
  const pha = so.trangThai === "hong" && so.lyDo?.match(/^pha (\S+)$/)?.[1];
  if (pha) return tron(`lượt trước hỏng ở pha ${pha}`);
  if (so.trangThai !== "tot") return tron(`sổ ${so.trangThai}${so.lyDo ? `: ${so.lyDo}` : ""}`);
  if (so.luotNhan === null) return tron("sổ chưa có mã lượt");
  if (dauCloud === null) return tron("không đọc được mã lượt trên cloud");
  if (dauCloud !== undefined && dauCloud !== so.luotNhan) return tron("mã lượt trên cloud khác sổ");
  if (so.thuLai >= THU_LAI_TOI_DA) return tron("ba lượt liền gửi hỏng");
  if (lechSo.length) return tron(`cloud khác sổ: ${lechSo.map((l) => `${l.bang} ${l.cloud} so ${l.so}`).join(", ")}`);
  if (so.tuDien !== tuDien) return tron("từ điển che đổi");
  const gioDs = bienGio(env, "CLOUD_SYNC_TRON_GIO", 3);
  const { ngay, gio } = gioVn(now);
  if (gio >= gioDs && so.tronNgay !== ngay) return tron(`đối soát ngày ${ngay}`);
  return { kieu: "tang-dan", lyDo: null };
}

/**
 * HT85 AC-1: lượt tăng dần sắp gửi `dong` dòng (gồm khoá xoá và dòng con kéo theo) có nên chép trọn luôn không. Trả null hay lý do. `daChay` giây
 * đã qua của lượt, `tran` trần lượt tăng dần, `giayNghin` giây ước cho mỗi nghìn dòng.
 */
export function quaNhieu({ dong, daChay, tran, doiToiDa, giayNghin }) {
  if (dong > doiToiDa) return `đổi ${dong} dòng, quá ${doiToiDa}`;
  const them = (dong * giayNghin) / 1000;
  if (daChay + them > tran) return `không đủ thời gian: đã ${daChay.toFixed(1)} s, ước thêm ${them.toFixed(1)} s, trần ${tran} s`;
  return null;
}

// ---------------------------------------------------------------- PL22: phần sổ của đường đẩy riêng tin S03
/** Phần sổ thuộc tin S03 của ba bảng khoá offer_id: Map(bảng → Map(pk → h base64)). Tin nghỉ vẫn tính là S03, để khoá của nó được rút. Khoá sổ là
 *  chữ row_to_json của dòng nên dựng lại bằng to_json, dò theo khoá chính của sổ thay vì bóc JSON cả bảng. */
export async function docSoRieng(c, bang) {
  const ra = new Map(bang.map((t) => [t, new Map()]));
  const { rows } = await c.query(
    `SELECT l.tbl, l.pk, encode(l.h, 'base64') AS h
       FROM (SELECT '{"offer_id":' || to_json(offer_id)::text || '}' AS pk FROM sale_offer_records WHERE source = 'S03') s
       JOIN cloud_sync_ledger l ON l.pk = s.pk AND l.tbl = ANY($1::text[])`, [bang]);
  for (const r of rows) ra.get(r.tbl).set(r.pk, r.h);
  return ra;
}
/** Trong các khoá `pks` của bảng `tbl`, khoá nào cloud đang có theo sổ. */
export async function khoaCoTrongSo(c, tbl, pks) {
  if (!pks.length) return new Set();
  return new Set((await c.query("SELECT pk FROM cloud_sync_ledger WHERE tbl = $1 AND pk = ANY($2::text[])", [tbl, pks])).rows.map((r) => r.pk));
}
const COT_RIENG = "s03_cot_rieng";
/** Cột cloud nhận ở lần đẩy riêng gần nhất: { bảng: [cột] } hay null. Băm tính trên đúng các cột gửi, mà cột cloud thiếu thì chỉ cloud mới biết. Nhớ lại
 *  để lượt không có gì đổi so được ngay ở máy thu, không phải hỏi cloud. Nhớ sai chỉ làm băm lệch, tức là hỏi cloud thừa một lần rồi nhớ lại. */
export async function docCotRieng(c) {
  return jsonHay((await c.query("SELECT v FROM cloud_sync_ledger_meta WHERE k = $1", [COT_RIENG])).rows[0]?.v);
}
export async function ghiCotRieng(c, cot) {
  await c.query("INSERT INTO cloud_sync_ledger_meta (k, v) VALUES ($1, $2) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v", [COT_RIENG, JSON.stringify(cot)]);
}
