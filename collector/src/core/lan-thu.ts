/**
 * ZC7 (claudedp-1712-6) — TÍN HIỆU LẦN THU GẦN NHẤT của từng nguồn.
 *
 * Mục đích: máy thu ghi mốc «lần thu gần nhất» của một nguồn kể cả khi lượt
 * thu không có bài mới (spool rỗng / Apify trả 0 bài / lô toàn tin trùng) —
 * đọc được từ đĩa để xây chỉ tiêu «lần thu gần nhất» mà không phải hỏi DB.
 * KHÔNG đụng stg_*: tín hiệu sống trong stateDir của máy thu (không sync).
 *
 * Khuôn tệp (DATA-CONTRACT «Tín hiệu vận hành» schemaVersion 1):
 *   { schemaVersion: 1, nguon: "S03", moc: "<ISO>", tinMoi: n, tinTrung: n,
 *     snapshotId: "<id>|null" }
 * `nguon` chỉ dùng MÃ S0x — không tên nguồn thật (tầng A không rời máy).
 * Ghi atom: tệp tạm + rename — crash giữa chừng không để lại tệp dở.
 */
import { readFile, rename, writeFile, mkdir } from "node:fs/promises";
import { join, dirname } from "node:path";

export const LAN_THU_SCHEMA_VERSION = 1;

export interface LanThu {
  schemaVersion: number;
  /** MÃ nguồn S0x — không tên thật. */
  nguon: string;
  /** Mốc ISO của lượt thu vừa xong (kể cả lượt 0 tin mới). */
  moc: string;
  /** Số tin mới nhận trong lượt (0 = lượt không có bài mới). */
  tinMoi: number;
  /** Số tin trùng bị dedup bỏ trong lượt. */
  tinTrung: number;
  /** Snapshot sinh ra từ lượt (null khi 0 tin mới — không ghi snapshot rỗng). */
  snapshotId: string | null;
}

const tenTep = (stateDir: string, nguon: string) =>
  join(stateDir, `lan-thu-gan-nhat__${nguon}.json`);

/** agent_id trong POST /agent-report → mã nguồn S0x (chỉ MÃ, không tên thật).
 *  Lô không thuộc nguồn theo dõi (agent_id lạ) → không ghi tín hiệu. */
export const NGUON_THEO_AGENT: Record<string, string> = {
  "openclaw-hook": "S03",
  "apify-facebook": "S05",
};

/** Ghi mốc lần thu gần nhất của `nguon` — ghi atom qua tệp tạm + rename. */
export async function ghiLanThu(
  stateDir: string,
  nguon: string,
  opts: { tinMoi: number; tinTrung: number; snapshotId?: string | null },
): Promise<LanThu> {
  const ky: LanThu = {
    schemaVersion: LAN_THU_SCHEMA_VERSION,
    nguon,
    moc: new Date().toISOString(),
    tinMoi: opts.tinMoi,
    tinTrung: opts.tinTrung,
    snapshotId: opts.snapshotId ?? null,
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
