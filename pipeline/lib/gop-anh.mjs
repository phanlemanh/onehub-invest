// gop-anh.mjs — PL28 `gop-tin-chi-anh-o-transform`: nhận tin chỉ-ảnh S03 và gán nó vào tin chữ cùng người gửi.
// Môi giới gửi ảnh thành tin riêng (mỗi ảnh một event, chữ chỉ là URL ảnh) trước hoặc sau tin chữ mô tả căn. Hàm thuần,
// không import pg: transform-media.mjs nối bài ảnh đã gán vào danh sách bài của offer trước khi dựng dòng bảng media.

const URL_RE = /https?:\/\/\S+|www\.\S+/gi;

/** Cửa sổ gộp: bài chữ và bài ảnh cách nhau DƯỚI chừng này giây (hai phía). */
export const CUA_SO_GIAY = 120;

/** Bài chỉ có ảnh: bỏ mọi URL thì chữ còn lại trống. */
export function laChiAnh(text) {
  return (text ?? "").replace(URL_RE, " ").trim() === "";
}

const giay = (v) => new Date(v).getTime() / 1000;
const khoa = (p) => `${p.conversation_id}|${p.sender_id}`;

/**
 * Gán mỗi bài chỉ-ảnh vào bài chữ GẦN NHẤT cùng nhóm (`conversation_id`), cùng người gửi (`sender_id`), cách dưới
 * `cuaSoGiay` giây, trước hay sau (Hỏi-1, Mạnh chọn 30/10). Hoà thời gian → bài chữ đứng SAU ảnh (nếp gửi album rồi mới
 * gửi chú thích), rồi `post_id` nhỏ hơn. Thiếu nhóm hay người gửi → không gán.
 * @param {{ post_id: string, posted_at: unknown, sender_id?: string|null, conversation_id?: string|null }[]} baiChu
 * @param {typeof baiChu} baiAnh
 * @returns {Map<string, string>} post_id bài ảnh → post_id bài chữ
 */
export function ganBaiAnh(baiChu, baiAnh, { cuaSoGiay = CUA_SO_GIAY } = {}) {
  const theoNguoi = new Map();
  for (const c of baiChu) {
    if (!c.sender_id || !c.conversation_id) continue;
    const k = khoa(c);
    if (!theoNguoi.has(k)) theoNguoi.set(k, []);
    theoNguoi.get(k).push(c);
  }
  // Mỗi người trong nhóm: bài chữ sắp theo giờ, tìm nhị phân đầu cửa sổ thay vì dò cả danh sách (môi giới đăng hàng nghìn
  // bài làm vòng dò thành bình phương — E10 GT9 30/11 đo 15 giây). Luật chọn không đổi: totHon là thứ tự toàn phần.
  const giayCua = new Map();
  for (const [k, ds] of theoNguoi) {
    for (const c of ds) giayCua.set(c, giay(c.posted_at));
    // Giờ hỏng (NaN) không bao giờ lọt cửa sổ; bỏ trước khi sắp để phép sắp không lệch thứ tự.
    theoNguoi.set(k, ds.filter((c) => Number.isFinite(giayCua.get(c))).sort((x, y) => giayCua.get(x) - giayCua.get(y)));
  }
  const out = new Map();
  for (const a of baiAnh) {
    if (!a.sender_id || !a.conversation_id) continue;
    const ta = giay(a.posted_at);
    let best = null;
    const ds = theoNguoi.get(khoa(a)) ?? [];
    let lo = 0, hi = ds.length;
    // Hai biên dò lấy cả điểm đúng mép cửa sổ (< và >): chỉ phép so `d < cuaSoGiay` dưới đây quyết biên, đột biến GA-AC-2 đo nó.
    while (lo < hi) { const m = (lo + hi) >> 1; if (giayCua.get(ds[m]) < ta - cuaSoGiay) lo = m + 1; else hi = m; }
    for (let i = lo; i < ds.length; i++) {
      const c = ds[i];
      const tc = giayCua.get(c);
      if (tc > ta + cuaSoGiay) break;
      const d = Math.abs(ta - tc);
      if (!(d < cuaSoGiay)) continue;
      if (!best || d < best.d || (d === best.d && totHon(tc, c.post_id, best, ta))) best = { d, tc, id: c.post_id };
    }
    if (best) out.set(a.post_id, best.id);
  }
  return out;
}

/**
 * Số bài chữ cùng nhóm, cùng người trong cửa sổ của một bài ảnh: cùng điều kiện với `ganBaiAnh`, không chọn bài nào.
 * Từ 2 trở lên là ca máy phải chọn gần nhất, nên dễ ghép nhầm hơn.
 */
export function soChuGan(baiChu, baiAnh, { cuaSoGiay = CUA_SO_GIAY } = {}) {
  if (!baiAnh.sender_id || !baiAnh.conversation_id) return 0;
  const k = khoa(baiAnh), ta = giay(baiAnh.posted_at);
  return baiChu.filter((c) => c.sender_id && c.conversation_id && khoa(c) === k && Math.abs(giay(c.posted_at) - ta) < cuaSoGiay).length;
}

/** Hoà khoảng cách: bài chữ đứng sau ảnh thắng; cùng phía thì post_id nhỏ hơn thắng. */
function totHon(tc, id, best, ta) {
  const sau = tc > ta, bestSau = best.tc > ta;
  if (sau !== bestSau) return sau;
  return String(id) < String(best.id);
}
