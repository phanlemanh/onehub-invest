// ten-nguon-tang.mjs — tên nguồn thật (tầng A) mà một nhánh THÊM vào tệp, so với điểm tách khỏi main. DA43, ca AC-9.
// Tệp máy sinh (LO-TRINH.html) bị vẽ lại thì chép cả tên đã có trên main; chép lại không phải thêm (cùng cách gcq1_ranh, gcq2_ranh).
// Giới hạn: đếm theo tệp, nên dời một tên từ chỗ này sang chỗ khác trong cùng tệp không tính là thêm.
import { findSourceNames, fold } from "./mask-source-names.mjs";

/** Map «mã + dạng chữ khớp» → số lần. Tách theo dạng chữ để đổi tên này lấy tên khác không bù nhau. */
function demTheoTen(chu, entries) {
  const m = new Map();
  for (const h of findSourceNames(chu, entries)) {
    const k = `${h.code}\u0000${fold(chu.slice(h.start, h.end).normalize("NFC"))}`;
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return m;
}

/** tep: { đường: { truoc, sau } } → [{ path, code, them }] cho mỗi tên có số lần tăng. Không trả tên. */
export function tenNguonTang(tep, entries) {
  const out = [];
  for (const [path, { truoc, sau }] of Object.entries(tep)) {
    if (typeof truoc !== "string" || typeof sau !== "string") throw new Error(`tenNguonTang: thiếu chữ trước hay sau của ${path}`);
    const cu = demTheoTen(truoc, entries);
    for (const [k, n] of demTheoTen(sau, entries)) {
      const them = n - (cu.get(k) ?? 0);
      if (them > 0) out.push({ path, code: k.split("\u0000")[0], them });
    }
  }
  return out;
}
