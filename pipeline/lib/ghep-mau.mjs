// ghep-mau.mjs — hồ sơ ghep-anh-tren-the-gan-nhan: ghép của từng dòng mẫu gắn nhãn. GT2 (lop-bai-dang-chung): cụm lấy từ lớp lần
// đăng chung (lan-dang.mjs), cùng lớp với transform-media và đọc ảnh bằng model; cột ghep mang dấu nguồn ghép (`cach`) và tên luật.
// Hàm thuần, không import pg. Bên đọc là app/src/lib/labels-anh.ts (`docGhep`), app không import pipeline nên đọc qua cột.
import { laChiAnh } from "./gop-anh.mjs";
import { lanDang } from "./lan-dang.mjs";

/** Tên luật ghi kèm mỗi ghép: lệnh đo do-lan-dang.mjs chỉ so lát mang luật này với lớp; lát không có là lát đóng băng trước GT2. */
export const LUAT_GHEP = "lan-dang@1";

/**
 * @param {{ item_id: number|string, ref_id: string }[]} items dòng mẫu của một lát
 * @param {{ post_id: string, text?: string|null, posted_at: unknown, sender_id?: string|null, conversation_id?: string|null, album_meta?: object|null }[]} posts
 * @param {{ luc?: string|null }} [opts] `luc`: giờ ghép (ISO), lệnh đo tính lại lớp chỉ trên bài đăng trước giờ này
 * @returns {Map<string, { chu_ref: string|null, anh_refs: string[], so_chu_gan: number, trung_voi: string|null, cach: "suy-ra"|"album"|null, so_anh_album: number, luat: string, luc: string|null }|null>}
 *   khoá là `String(item_id)`. Bài có chữ không cụm là null: đường đọc giữ như trước.
 */
export function ghepChoMau(items, posts, { luc = null } = {}) {
  const theoId = new Map(posts.map((p) => [p.post_id, p]));
  const { lan, theoBai } = lanDang(posts);
  const cuaLan = (l) => ({
    chu_ref: l.chu_ref, anh_refs: [...l.anh_refs], so_chu_gan: l.so_chu_gan, trung_voi: null, cach: l.cach,
    so_anh_album: l.anh_refs.filter((id) => theoBai.get(id)?.cach === "album").length, luat: LUAT_GHEP, luc,
  });
  const out = new Map();
  const daiDien = new Map();
  for (const it of [...items].sort((a, b) => Number(a.item_id) - Number(b.item_id))) {
    const p = theoId.get(it.ref_id);
    let g = null;
    if (p) {
      const l = lan.get(theoBai.get(p.post_id)?.lan_id);
      if (l) g = cuaLan(l);
      else if (laChiAnh(p.text)) g = { chu_ref: null, anh_refs: [p.post_id], so_chu_gan: 0, trung_voi: null, cach: null, so_anh_album: 0, luat: LUAT_GHEP, luc };
    }
    if (g?.chu_ref) {
      if (daiDien.has(g.chu_ref)) g.trung_voi = daiDien.get(g.chu_ref);
      else daiDien.set(g.chu_ref, it.ref_id);
    }
    out.set(String(it.item_id), g);
  }
  return out;
}
