// doi-chieu.mjs — luật đối chiếu một căn × một chế độ của probe E6 (CG22), tách khỏi DB để test thuần (doi-chieu.test.mjs).
//
// Vì sao cần đọc lại: probe đọc số «Căn cùng tiêu chí» trên dòng của mọi trang trước, rồi mới mở tab từng căn — trên DB máy thu lượt
// mở tab kéo dài cỡ 3 giờ. Tập lọc tin theo `last_seen >= now() - 45 ngày`, nên giữa hai lần đọc có tin qua mốc 45 ngày rời tập
// (vòng M5 01/12 08:43–11:57Z: 13 tin hạng thật qua mốc trong khung). Hai dạng lệch giả do số trên dòng cũ:
//   (a) tin cùng tiêu chí rời tập → tab mở ra hụt đúng số tin rời (3→2);
//   (b) chính căn đang xem rời tập → tab trả tong 0, 0 dòng, trong khi số trên dòng (đọc lúc trước) còn 1 hay 145.
// Luật: khớp ngay với số đã đọc thì thôi. Lệch thì đọc lại số trên dòng NGAY LÚC NÀY (docLaiSo) rồi mở tab lại; chỉ tính lệch khi vẫn
// lệch với số mới. Căn đã rời tập (docLaiSo trả null) chỉ hợp lệ khi tab trả tong 0 và 0 dòng. Mọi ca «doi-tap»/«roi-tap» được đếm và
// in riêng — không nuốt im.

/**
 * @param {number} so số trên dòng đã đọc ở lượt đi trang
 * @param {() => Promise<{ tong: number; rows: unknown[] }>} moTab mở tab của căn (getCanCungTieuChi)
 * @param {() => Promise<number | null>} docLaiSo số trên dòng đọc lại lúc này; null = căn không còn trong danh sách
 * @returns {Promise<{ ket: "khop" | "doi-tap" | "roi-tap" | "lech"; chi?: string }>}
 */
// Khớp = số dòng bằng min(số, 20) VÀ tổng của tab bằng số (S4 vòng 2, finding AC-6): căn đông (> 20) luôn ra 20 dòng, chỉ `tong`
// mới lộ ra tab hụt căn suy ra.
const dung = (kq, so) => kq.rows.length === Math.min(so, 20) && kq.tong === so;

export async function xetCan(so, moTab, docLaiSo) {
  const kq = await moTab();
  if (dung(kq, so)) return { ket: "khop" };
  const moi = await docLaiSo();
  if (moi === null) {
    return kq.tong === 0 && kq.rows.length === 0
      ? { ket: "roi-tap", chi: `số trên dòng cũ ${so}, căn đã rời tập` }
      : { ket: "lech", chi: `căn rời tập mà tab còn tong ${kq.tong}, ${kq.rows.length} dòng` };
  }
  const kq2 = await moTab();
  if (moi !== so && dung(kq2, moi)) return { ket: "doi-tap", chi: `số trên dòng ${so}→${moi}` };
  return { ket: "lech", chi: `số ${moi}, tab tong ${kq2.tong}, dòng ${kq2.rows.length}` };
}
