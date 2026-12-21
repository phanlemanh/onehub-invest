/**
 * ZC7 (claudedp-1712-6) — TÍN HIỆU LẦN THU GẦN NHẤT của từng nguồn.
 *
 * Mục đích: máy thu ghi mốc «lần thu gần nhất» của một nguồn kể cả khi lượt
 * thu không có bài mới (lô toàn tin trùng / beat lượt-rỗng từ nhịp tim) —
 * đọc được từ đĩa để xây chỉ tiêu «lần thu gần nhất» mà không phải hỏi DB.
 * KHÔNG đụng stg_*: tín hiệu sống trong stateDir của máy thu (không sync).
 *
 * Khuôn tệp (DATA-CONTRACT «Tín hiệu vận hành» schemaVersion 2, mở lại
 * claudedp-1712-6): mốc phân biệt HAI thứ —
 *   { schemaVersion: 2, nguon: "S03", moc: "<ISO lần kiểm gần nhất>",
 *     tinMoi: n, tinTrung: n, mocCoTin: "<ISO lần cuối CÓ tin>|null" }
 * - `moc` là mốc của lần KIỂM GẦN NHẤT (mọi POST hợp lệ, kể cả beat 0 tin từ
 *   nhịp tim S03).
 * - `tinMoi`/`tinTrung`/`mocCoTin` là của lần CÓ TIN MỚI gần nhất: lô 0 tin
 *   (beat / lô toàn trùng) KHÔNG xoá mất chúng — chỉ nhích `moc`.
 * - KHÔNG có snapshotId: snapshot zalo-agent gộp tin nhiều nguồn, không gán
 *   nguồn riêng được (mốc phản ánh LƯỢT THU, không phản ánh snapshot).
 * `nguon` chỉ dùng MÃ S0x — không tên nguồn thật (tầng A không rời máy).
 * Ghi atom: tệp tạm + rename — crash giữa chừng không để lại tệp dở.
 */
import { readFile, rename, writeFile, mkdir } from "node:fs/promises";
import { join, dirname } from "node:path";

export const LAN_THU_SCHEMA_VERSION = 2;

export interface LanThu {
  schemaVersion: number;
  /** MÃ nguồn S0x — không tên thật. */
  nguon: string;
  /** Mốc ISO của lần KIỂM GẦN NHẤT (mọi POST hợp lệ, kể cả beat 0 tin). */
  moc: string;
  /** Số tin mới của lần CÓ TIN gần nhất (giữ nguyên khi lần kiểm không có tin mới). */
  tinMoi: number;
  /** Số tin trùng của lần CÓ TIN gần nhất. */
  tinTrung: number;
  /** Giờ ISO của lần CÓ TIN gần nhất (null khi chưa từng có tin mới). */
  mocCoTin: string | null;
}

const tenTep = (stateDir: string, nguon: string) =>
  join(stateDir, `lan-thu-gan-nhat__${nguon}.json`);

/** agent_id trong POST /agent-report → mã nguồn S0x (chỉ MÃ, không tên thật).
 *  Lô không thuộc nguồn theo dõi (agent_id lạ) → không ghi tín hiệu. */
export const NGUON_THEO_AGENT: Record<string, string> = {
  "openclaw-hook": "S03",
  "apify-facebook": "S05",
};

/** Ghi mốc lần thu gần nhất của `nguon` — ghi atom qua tệp tạm + rename.
 *  Lô có tin mới (tinMoi > 0) cập nhật cả tinMoi/tinTrung/mocCoTin; lô 0 tin
 *  (beat / lô toàn trùng) chỉ nhích `moc` — GIỮ số và giờ của lần có tin gần
 *  nhất trước đó (mở lại 1712-6: beat không xoá mất tinMoi của lô có tin). */
export async function ghiLanThu(
  stateDir: string,
  nguon: string,
  opts: { tinMoi: number; tinTrung: number },
): Promise<LanThu> {
  const cu = await docLanThu(stateDir, nguon);
  const moc = new Date().toISOString();
  const coTinMoi = opts.tinMoi > 0;
  const ky: LanThu = {
    schemaVersion: LAN_THU_SCHEMA_VERSION,
    nguon,
    moc,
    tinMoi: coTinMoi ? opts.tinMoi : (cu?.tinMoi ?? 0),
    tinTrung: coTinMoi ? opts.tinTrung : (cu?.tinTrung ?? 0),
    mocCoTin: coTinMoi ? moc : (cu?.mocCoTin ?? null),
  };
  await mkdir(stateDir, { recursive: true });
  const dich = tenTep(stateDir, nguon);
  const tam = `${dich}.tmp-${process.pid}`;
  await writeFile(tam, JSON.stringify(ky, null, 2) + "\n", "utf8");
  await rename(tam, dich);
  return ky;
}

/** Đọc mốc lần thu gần nhất của `nguon`; chưa có (chưa từng ghi) → null. */
export async function docLanThu(
  stateDir: string,
  nguon: string,
): Promise<LanThu | null> {
  try {
    const raw = JSON.parse(await readFile(tenTep(stateDir, nguon), "utf8")) as LanThu;
    if (raw.schemaVersion !== LAN_THU_SCHEMA_VERSION) return null; // khuôn lạ — bỏ
    return raw;
  } catch {
    return null; // chưa có tệp
  }
}
