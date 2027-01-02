// khong-neu.ts — NB5 chap-thuan-lo-bo-sung-tin: số đo mở lô số WC (ROADMAP §3 mục 63). Tập bài: bài có nhãn «không nêu» ở ô ấy mà không phải máy gắn,
// và bộ làm giàu từng điền một số. Hai model đọc lại bằng đúng lời nhắc của lượt chấm; bài mà hai lần đọc cùng ra một số là bài máy vẫn điền sai.
import { ASSERTION_METHOD } from "../../vocab.generated.js";
import type { OKetQua } from "./doc.js";
import { bamChu, type TheCham, type Truy } from "./doc-db.js";
import { khoaGiaTri, type OCham } from "./ket-cuc.js";

export type BaiKhongNeu = TheCham & { post_id: string };
/** `read`: bài đọc đủ hai lần. `wrong`: trong số ấy, hai lần cùng ra một số. `failed`: bài thiếu một lần đọc, không tính vào mẫu số. */
export type SoDoKhongNeu = { field: OCham; run_id: string; prompt_version: string; read: number; wrong: number; failed: number };

const CAU_BAI = `
SELECT DISTINCT ON (s.post_id) s.post_id, s.text, s.group_name
  FROM stg_zalo_posts s
 WHERE s.post_id IN (SELECT i.ref_id FROM eval_label_items i JOIN eval_labels l ON l.item_id = i.item_id
                      WHERE i.source_code = 'S03' AND l.field = $1 AND l.not_stated AND l.saved_by <> 'machine')
   AND s.post_id IN (SELECT unnest(o.post_ids) FROM enrichment_proposals p JOIN sale_offer_records o ON o.offer_id = p.offer_id WHERE p.field = $1)
 ORDER BY s.post_id, s.captured_at DESC NULLS LAST`;

/** Bài của số đo, dạng thẻ chỉ hỏi một ô. Mã đề xuất 0: bài có thể không còn thẻ nào, và kết quả không bao giờ vào bảng nạp. */
export async function docBaiKhongNeu(truy: Truy, o: OCham): Promise<BaiKhongNeu[]> {
  const { rows } = await truy(CAU_BAI, [o]);
  return rows.filter((r) => typeof r.text === "string" && r.text.trim()).map((r) => ({
    post_id: r.post_id, review_id: 0, offer_id: "", source: "S03", text: r.text, text_sha256: bamChu(r.text), group_name: r.group_name ?? null,
    de_xuat: [{ id: 0, field: o, value: "", source: ASSERTION_METHOD.e2_llm, o_da_co: false }],
  }));
}

/** Số đo từ các cặp lần đọc; cặp thiếu một lần là bài hỏng. */
export function soDoKhongNeu(cap: readonly (readonly (OKetQua | undefined)[])[], chung: Pick<SoDoKhongNeu, "field" | "run_id" | "prompt_version">): SoDoKhongNeu {
  const du = cap.filter((c) => c.length === 2 && c.every(Boolean)) as [OKetQua, OKetQua][];
  const sai = du.filter(([a, b]) => a.v !== null && b.v !== null && khoaGiaTri(a.v) === khoaGiaTri(b.v));
  return { ...chung, read: du.length, wrong: sai.length, failed: cap.length - du.length };
}
