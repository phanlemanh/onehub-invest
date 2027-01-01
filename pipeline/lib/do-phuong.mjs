// do-phuong.mjs — PL22 duong-theo-tung-tin, Việc 2 (AC-2): dò tên phường trong chữ bài trên danh sách chuẩn hoá MỘT lần.
// Cùng nghĩa với matchPhuongThiTruong (N1): khớp tên dài nhất, khớp dài nhất rơi vào hai thị trường thì không đoán. Bản cũ chuẩn hoá lại
// vài nghìn tên và dựng lại biểu thức cho từng bài; ở đây chữ bài đi qua một lượt, mỗi vị trí chỉ xét các tên bắt đầu bằng đúng hai ký tự ấy.

const HUONG_GHEP = /^(?:đông|tây)\s*(?:nam|bắc)$/u;
const TIEN_TO = /^(Quận|Huyện|Phường|Thị xã|Thị trấn|Xã)\s+/i;

/**
 * @param {{ id: string, name: string, market: string }[]} entries
 * @returns {{ muc: { id: string, slug: string, market: string }[], theoDau: Map<string, { v: string, dichDanh: RegExp|null, muc: number[] }[]> }}
 *   `theoDau`: hai ký tự đầu của tên → các tên, dài trước; `dichDanh`: tên trùng hướng nhà chỉ tính khi bài gọi đích danh phường/xã.
 */
export function dungDsPhuong(entries) {
  const muc = [];
  const theoTen = new Map();
  for (const [i, e] of entries.entries()) {
    const slug = e.id.slice(e.market.length + 1);
    muc.push({ id: e.id, slug, market: e.market });
    const ten = new Set([e.name, slug.replace(/-/g, " "), e.name.replace(TIEN_TO, "")].map((v) => v.normalize("NFC").toLowerCase()));
    for (const v of ten) {
      if (v.length < 2 || /^[\d\s]+$/.test(v)) continue;
      let n = theoTen.get(v);
      if (!n) {
        n = { v, dichDanh: HUONG_GHEP.test(v) ? new RegExp(`(?<![\\p{L}])(?:phường|p\\.|p|xã)\\s*${v}(?![\\p{L}])`, "u") : null, muc: [] };
        theoTen.set(v, n);
      }
      n.muc.push(i);
    }
  }
  const theoDau = new Map();
  for (const n of theoTen.values()) {
    const k = n.v.slice(0, 2);
    (theoDau.get(k) ?? theoDau.set(k, []).get(k)).push(n);
  }
  for (const ds of theoDau.values()) ds.sort((a, b) => b.v.length - a.v.length);
  return { muc, theoDau };
}

/** @returns {{ id: string, slug: string, market: string } | null} */
export function doPhuong(text, { muc, theoDau }) {
  const chu = text.normalize("NFC").toLowerCase();
  let dai = 0;
  let trung = new Set(); // các tên dài nhất đã khớp
  for (let i = 0; i + 1 < chu.length; i++) {
    const ds = theoDau.get(chu.slice(i, i + 2));
    if (!ds) continue;
    for (const n of ds) {
      if (n.v.length < dai) break;
      if (!chu.startsWith(n.v, i) || (n.dichDanh && !n.dichDanh.test(chu))) continue;
      if (n.v.length > dai) { dai = n.v.length; trung = new Set(); }
      trung.add(n);
      break; // tên ngắn hơn ở cùng vị trí không thể thắng
    }
  }
  if (!dai) return null;
  let dau = Infinity;
  for (const n of trung) dau = Math.min(dau, n.muc[0]);
  const best = muc[dau];
  for (const n of trung) for (const i of n.muc) if (muc[i].market !== best.market) return null;
  return { ...best };
}
