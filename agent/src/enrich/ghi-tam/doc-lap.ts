// doc-lap.ts — NB10 AC-2, NB13: một lời gọi model chỉ là PHIẾU THỨ HAI khi lời nhắc thật sự gửi đi không mang đáp án của luật.
// Thuần (không DB, không model). ROADMAP §3 mục 63 QĐ3 điều kiện (1): hai phiếu độc lập trùng nhau.
import { createHash } from "node:crypto";
import { ENRICH_FIELD } from "../../vocab.generated.js";

/**
 * Dấu đáp án của luật trong lời nhắc: hai dòng bối cảnh E1 cũ (loại hình, mã toà đọc từ tên nhóm) và mọi dạng danh sách toà
 * (model chọn lại từ danh sách được đưa thì không độc lập ở trường toà). So không phân biệt hoa thường, sau NFC.
 * NB13: vế nhãn là lớp thứ hai; thước chính là vế giá trị (`xetDocLap` có `dapAn`).
 */
export const DAU_DAP_AN_LUAT: readonly string[] = [
  "loại hình từ nhóm",
  "mã tòa phát hiện",
  "mã toà phát hiện",
  "danh sách tòa",
  "danh sách toà",
  "các tòa của dự án",
  "các toà của dự án",
];

/** Giá trị luật E1 đã đọc cho chính tin, kèm đúng đoạn chữ tin đã nhét vào lời nhắc (NB13). */
export type DapAnLuat = {
  /** Đoạn chữ tin mà bộ dựng lời nhắc đã đưa (`text.slice(0, 500)`) — phần lời nhắc ngoài đoạn này là «ngoài chữ tin». */
  tin: string;
  block_raw?: readonly (string | null | undefined)[];
  property_type?: readonly (string | null | undefined)[];
};

type TruongDapAn = typeof ENRICH_FIELD.block_raw | typeof ENRICH_FIELD.property_type;
export type LyDoDocLap = "doc-lap" | "rong" | "nhan" | "khong-tach-duoc" | `gia_tri:${TruongDapAn}`;

const thoat = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Giá trị có mặt như một chữ trọn (không dính chữ hay số liền kề), không phân biệt hoa thường, sau NFC. */
const coGiaTri = (chu: string, v: string) =>
  new RegExp(`(?<![\\p{L}\\p{N}])${thoat(v.normalize("NFC").toLowerCase())}(?![\\p{L}\\p{N}])`, "u").test(chu);

/**
 * Xét phiếu model. Lời nhắc null/rỗng (bên gọi không trả lời nhắc đã gửi) → không biết model đã thấy gì → không độc lập.
 * Có `dapAn` (NB13): bỏ đúng một lần đoạn chữ tin khỏi lời nhắc — model đọc chữ tin là đọc nguồn, không phải chép đáp án —
 * rồi phần còn lại mang một giá trị luật thì không độc lập. Lời nhắc không chứa nguyên văn đoạn chữ tin → không tách được →
 * không độc lập (mục 63 QĐ3: chỉ tự ghi khi đủ điều kiện). Vắng `dapAn` → chỉ vế nhãn, đúng hành vi NB10.
 */
export function xetDocLap(prompt: string | null | undefined, dapAn?: DapAnLuat): { docLap: boolean; lyDo: LyDoDocLap } {
  if (typeof prompt !== "string" || prompt.length === 0) return { docLap: false, lyDo: "rong" };
  const p = prompt.normalize("NFC");
  const thap = p.toLowerCase();
  if (DAU_DAP_AN_LUAT.some((d) => thap.includes(d))) return { docLap: false, lyDo: "nhan" };
  if (!dapAn) return { docLap: true, lyDo: "doc-lap" };
  const tin = (dapAn.tin ?? "").normalize("NFC");
  const i = p.indexOf(tin);
  if (i < 0) return { docLap: false, lyDo: "khong-tach-duoc" };
  const ngoai = (p.slice(0, i) + "\n" + p.slice(i + tin.length)).toLowerCase();
  for (const truong of [ENRICH_FIELD.block_raw, ENRICH_FIELD.property_type] as const) {
    for (const v of dapAn[truong] ?? []) {
      if (typeof v === "string" && v.trim() && coGiaTri(ngoai, v.trim())) return { docLap: false, lyDo: `gia_tri:${truong}` };
    }
  }
  return { docLap: true, lyDo: "doc-lap" };
}

export function phieuDocLap(prompt: string | null | undefined, dapAn?: DapAnLuat): boolean {
  return xetDocLap(prompt, dapAn).docLap;
}

/** Cụm chữ luật đã khớp trong căn cứ E1 («luật từ khoá: «chung cư» trong tin → apartment» → «chung cư»); không có → null. */
export function cumTuCanCu(basis: string | null | undefined): string | null {
  const m = /«([^»]+)»/.exec(basis ?? "");
  return m ? m[1].trim() || null : null;
}

/** Băm lời nhắc để soi lại sau (evidence.loi_nhac_bam) — 16 ký tự đầu sha256. */
export function bamLoiNhac(prompt: string | null | undefined): string | null {
  if (typeof prompt !== "string") return null;
  return createHash("sha256").update(prompt).digest("hex").slice(0, 16);
}
