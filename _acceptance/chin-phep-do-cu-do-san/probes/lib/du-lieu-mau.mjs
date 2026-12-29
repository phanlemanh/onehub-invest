// du-lieu-mau.mjs — dữ liệu mẫu tự dựng cho chon-nap.mjs (ZC18) và bo-qua-hong.mjs (ZC26). HT99, d-20261228T121914Z-10: thư mục 231 bản thu
// của phép đo 24 giờ nằm ở một worktree ngoài kho, không còn trên Mac mini (M5 còn, đo 28/12). Bản thu ở đây do CHÍNH hàm ghi của bộ thu tạo (taoItemS06, ghiSnapshot): đúng khuôn tên,
// manifest, băm và nén. Chữ trong tin là giả. Không mạng, không DB.
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/** Ghi `soBan` bản thu vùng hcmc vào <goc>/snapshots/hcmc, mỗi bản cách nhau 5 phút (tên khác nhau, sắp theo giờ), mã tin không trùng
 *  giữa các bản. Trả đường dẫn thư mục <goc>, cùng nghĩa với $S06_DUOI_DO. */
export async function dungPhepDo(root, goc, soBan) {
  const { taoItemS06, ghiSnapshot } = await import(pathToFileURL(join(root, "pipeline/collect-s06-duoi.mjs")).href);
  const T0 = Date.parse("2026-11-24T10:00:00Z");
  for (let i = 0; i < soBan; i++) {
    const bayGio = () => new Date(T0 + i * 5 * 60_000);
    const tao = taoItemS06({ city: "hcmc", cg: 1000, st: "u", region_v2: 13000, bayGio });
    const items = Array.from({ length: 3 + (i % 4) }, (_, j) => tao({
      list_id: 990_000_000 + i * 100 + j, list_time: bayGio().getTime(), orig_list_time: bayGio().getTime(), subject: `tin mau ${i}-${j}`,
      region_v2: 13000, category: 1000, type: "u", price: 1_000_000_000 + j, area_name: "khu mau",
    }, 1));
    await ghiSnapshot({ goc, city: "hcmc", items, coverage: {}, bayGio });
  }
  return goc;
}
