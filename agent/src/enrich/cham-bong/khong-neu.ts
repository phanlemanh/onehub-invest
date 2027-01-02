// khong-neu.ts — NB5 chap-thuan-lo-bo-sung-tin: số đo mở lô số WC (ROADMAP §3 mục 63). Tập bài: đúng 36 bài của lượt soát 24/11, dựng lại bằng chính câu đếm hôm ấy.
// Bài ở ba lát nhãn dưới, nhãn ghi «không nêu» ô ấy, mà lời nhắc đọc gộp cũ (dg3-s03-v3) từng điền số. Chốt giờ đọc để lượt đọc sau không đổi tập.
// Hai model đọc lại bằng đúng lời nhắc của lượt chấm; bài mà hai lần đọc cùng ra một số là bài máy vẫn điền sai.
import { ASSERTION_METHOD } from "../../vocab.generated.js";
import type { OKetQua } from "./doc.js";
import { bamChu, type TheCham, type Truy } from "./doc-db.js";
import { khoaGiaTri, type OCham } from "./ket-cuc.js";

/** Khoá tập: băm của danh sách mã bài đã xếp, mỗi mã một dòng. Lệch là tập đã đổi (nhãn, chữ bài hay bảng đọc gộp), số đo không còn so được với 24/11. */
export const KHOA_TAP_2411 = "5f8ebfd289c17cefa949285c97a86cc6048f760a249d6ca86302eb57ba15911c";
export const bamTap = (bai: readonly { post_id: string }[]): string => bamChu(bai.map((b) => b.post_id).sort().join("\n"));
export type BaiKhongNeu = TheCham & { post_id: string };
/** `read`: bài đọc đủ hai lần. `wrong`: trong số ấy, hai lần cùng ra một số. `failed`: bài thiếu một lần đọc, không tính vào mẫu số. */
export type SoDoKhongNeu = { field: OCham; run_id: string; prompt_version: string; read: number; wrong: number; failed: number };

const LAT_2411 = ["hai-khu-ghep-b", "hai-khu-ghep-c", "s03-theo-nhom"];
const CAU_BAI = `
SELECT DISTINCT ON (s.post_id) s.post_id, s.text, s.group_name
  FROM stg_zalo_posts s
 WHERE s.post_id IN (SELECT i.ref_id FROM eval_label_items i JOIN eval_labels l ON l.item_id = i.item_id
                      CROSS JOIN LATERAL (SELECT b.probabilities -> 'o' -> l.field ->> 'v' AS v FROM silver_labels b
                                           WHERE b.source_code = 'S03' AND b.post_id = i.ref_id AND b.prompt_version = 'dg3-s03-v3' AND b.json_ok
                                             AND b.labeled_at < '2026-11-24T01:05:53Z' ORDER BY b.labeled_at DESC LIMIT 1) cu
                      WHERE i.source_code = 'S03' AND i.lat = ANY ($2) AND l.field = $1 AND l.not_stated AND cu.v <> '')
 ORDER BY s.post_id, s.captured_at DESC NULLS LAST`;

/** Bài của số đo, dạng thẻ chỉ hỏi một ô. Mã đề xuất 0: bài có thể không còn thẻ nào, và kết quả không bao giờ vào bảng nạp. */
export async function docBaiKhongNeu(truy: Truy, o: OCham, khoa: string): Promise<BaiKhongNeu[]> {
  const { rows } = await truy(CAU_BAI, [o, LAT_2411]);
  const bai = rows.filter((r) => typeof r.text === "string" && r.text.trim()).map((r) => ({
    post_id: r.post_id, review_id: 0, offer_id: "", source: "S03", text: r.text, text_sha256: bamChu(r.text), group_name: r.group_name ?? null,
    de_xuat: [{ id: 0, field: o, value: "", source: ASSERTION_METHOD.e2_llm, o_da_co: false }],
  }));
  if (bamTap(bai) !== khoa) throw new Error(`tập bài đo «không nêu» đã đổi: ${bai.length} bài, băm ${bamTap(bai).slice(0, 12)}, cần ${khoa.slice(0, 12)}`);
  return bai;
}

/** Số đo từ các cặp lần đọc; cặp thiếu một lần là bài hỏng. */
export function soDoKhongNeu(cap: readonly (readonly (OKetQua | undefined)[])[], chung: Pick<SoDoKhongNeu, "field" | "run_id" | "prompt_version">): SoDoKhongNeu {
  const du = cap.filter((c) => c.length === 2 && c.every(Boolean)) as [OKetQua, OKetQua][];
  const sai = du.filter(([a, b]) => a.v !== null && b.v !== null && khoaGiaTri(a.v) === khoaGiaTri(b.v));
  return { ...chung, read: du.length, wrong: sai.length, failed: cap.length - du.length };
}
