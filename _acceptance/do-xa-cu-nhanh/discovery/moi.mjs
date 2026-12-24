// HT98, bản nháp của hàm mới (chưa vào pipeline): tìm chỗ gọi đích danh trước, rồi tra tên đứng ngay sau nó. Cùng luật với bản cũ:
// khớp dài nhất, hai tên cùng độ dài trỏ hai xã khác nhau thì không đoán.
const GOI = /(?<![\p{L}\d])(?:phường|xã|thị trấn|p\.|x\.)\s*/gu;
const HET_TEN = /(?![\p{L}\d])/uy;
export function matchXaCuCoTienTo(text, biDanh) {
  if (!biDanh || !biDanh.size || !text) return null;
  const chu = text.normalize("NFC").toLowerCase();
  const cho = [];
  for (const m of chu.matchAll(GOI)) cho.push(m.index + m[0].length);
  if (!cho.length) return null;
  const dai = [...new Set([...biDanh.keys()].map((t) => t.length))].filter((n) => n >= 2).sort((a, b) => b - a);
  for (const n of dai) {
    let id;
    for (const i of cho) {
      const thay = biDanh.get(chu.slice(i, i + n));
      if (thay === undefined || i + n > chu.length) continue;
      HET_TEN.lastIndex = i + n;
      if (!HET_TEN.test(chu)) continue;
      if (id !== undefined && id !== thay) return null;
      id = thay;
    }
    if (id !== undefined) return id;
  }
  return null;
}
