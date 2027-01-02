// quet-muc-s06.mjs — quét một mục (vùng × loại nhà × bán hay thuê) của S06 theo trang (ZC43). Hàm thuần: bên gọi đưa `goi`, `nghi`, `nhan`.
// Vì sao có tệp này: 28/12 một tin mang mã đơn vị diện tích mà nguồn không có nhãn làm nguồn trả 404 cho CẢ trang chứa nó; bộ thu bỏ hết phần
// còn lại của mục, mỗi lượt mất khoảng 7.000 tin thuê Hà Nội. Nay chia nhỏ trang ấy để chỉ bỏ đúng tin hỏng rồi đi tiếp.

/** Cỡ trang thường, rồi các cỡ khi chia nhỏ. Cỡ sau chia hết cỡ trước: tham số `page` của nguồn là vị trí chia cỡ, phải nguyên. */
export const CO_TRANG = [50, 25, 5, 1];
/** Chừng này trang liền không đọc được tin nào thì coi là nguồn hỏng, không phải một tin hỏng. */
export const HONG_LIEN_TOI_DA = 3;

/**
 * `goi(o, limit, page)` trả mảng tin (`page`: trang của mục, để ghi vào lời lỗi); ném lỗi mang `dungLuot` (403/429: ném thẳng ra ngoài) hoặc `trangHong` (nguồn từ chối cả trang vì một tin).
 * `nhan(ads, page)` nhận tin ngay khi đọc được, để lỗi giữa chừng không mất phần đã có. `nganSach.con`: số lời gọi thêm còn lại của CẢ LƯỢT.
 * Trả { so, boTin: vị trí các tin hỏng đã bỏ, lyDo: vì sao mục dở, null = mục trọn }.
 */
export async function quetMuc({ goi, nghi, nhan, toiDaTrang, nganSach }) {
  let so = 0;
  let chuaDoc = 0;
  let hongLien = 0;
  const boTin = [];
  const nhanTin = (ads, page) => { if (ads.length > 0) { nhan(ads, page); so += ads.length; } };

  /** Đọc lại đoạn [o, o + CO_TRANG[bac]) bằng cỡ nhỏ hơn. */
  const chia = async (o, bac, page) => {
    const co = CO_TRANG[bac + 1];
    if (co === undefined) { boTin.push(o); return; }
    for (let v = o; v < o + CO_TRANG[bac]; v += co) {
      if (nganSach.con <= 0) { chuaDoc += o + CO_TRANG[bac] - v; return; }
      nganSach.con -= 1;
      await nghi();
      let ads;
      try { ads = await goi(v, co, page); } catch (e) {
        if (!e.trangHong) throw e;
        await chia(v, bac + 1, page);
        continue;
      }
      nhanTin(ads, page);
      if (ads.length === 0) return; // hết danh sách ngay trong trang này; trả thiếu thì chưa phải là hết
    }
  };

  let lyDo = null;
  for (let page = 1; page <= toiDaTrang; page++) {
    const truoc = so;
    let hong = false;
    try {
      const ads = await goi(page * CO_TRANG[0], CO_TRANG[0], page);
      if (ads.length === 0) break; // hết trang
      nhanTin(ads, page);
    } catch (e) {
      if (e.dungLuot) throw e;
      if (!e.trangHong) { lyDo = e.message; break; }
      hong = true;
      try { await chia(page * CO_TRANG[0], 0, page); } catch (e2) {
        if (e2.dungLuot) throw e2;
        lyDo = e2.message;
        break;
      }
    }
    hongLien = hong && so === truoc ? hongLien + 1 : 0;
    if (hongLien >= HONG_LIEN_TOI_DA) { lyDo = `${HONG_LIEN_TOI_DA} trang liền không đọc được tin nào, tới trang ${page}`; break; }
    await nghi();
  }
  if (lyDo === null && chuaDoc > 0) lyDo = `hết ngân sách lời gọi thêm, chưa đọc tối đa ${chuaDoc} vị trí quanh tin hỏng`;
  return { so, boTin, lyDo };
}
