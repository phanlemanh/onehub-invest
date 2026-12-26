/**
 * DA83 — tên nào là phân khu trả ra ngoài (ROADMAP §3 mục 81: một cấp, chỉ phân khu có tên riêng). Hàm thuần, không đọc DB.
 *
 * Luật có BA BẢN CHÉP vì ba nơi không nạp mã của nhau lúc chạy: `pipeline/lib/phan-khu-tra-ra.mjs`, `app/src/lib/phan-khu-tra-ra.ts`,
 * `data-api/src/lib/phan-khu-tra-ra.ts`. Đổi một bản phải đổi cả ba; test của hồ sơ phan-khu-thay-cum chạy cả ba trên cùng bảng ca.
 *
 * Xét lần lượt các nút `subzone` của một dự án:
 *   1. nút nghỉ → bỏ;
 *   2. tên chỉ là phần đầu tên toà («S1», «R1») → cụm, bỏ. Xét theo tên, không theo dấu cụm của nguồn, nên cụm có tên riêng được giữ;
 *   3. loại hàng, công trình («TMDV», «Parking zone»…) → bỏ;
 *   4. tên là bí danh của một cụm cùng dự án («Sapphire 2» là S2) → bỏ;
 *   5. nút trùng tên y hệt (chỉ khác hoa thường, khoảng trắng) → một lần. Tên gần giống («Rainbow», «The Rainbow») giữ cả hai.
 */

const LOAI_HANG = new Set(["tmdv", "parkingzone", "nhadexe", "technopark"]);

/** Khoá so tên trùng y hệt: chỉ bỏ qua hoa thường và khoảng trắng. */
const khoaTrung = (s) => s.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
/** Khoá so với bí danh cụm và loại hàng: bỏ dấu, chữ «The» đầu, dấu câu. */
const khoa = (s) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase().trim().replace(/^the\s+/, "").replace(/[^a-z0-9]/g, "");
const laDangMa = (n) => /^[A-Z]{1,2}\d{1,2}$/i.test(n.name.trim());
const laLoaiHang = (n) => LOAI_HANG.has(khoa(n.name).replace(/^(tmdv)\d+$/, "$1"));

/** Khoá của mọi tên và bí danh các cụm còn sống trong danh sách nút. */
function khoaCuaCum(nut) {
  const cum = nut.filter((n) => n.node_type === "subzone" && !n.nghi && laDangMa(n));
  return new Set(cum.flatMap((n) => [n.name, ...(n.aliases ?? [])]).map(khoa).filter((k) => k !== ""));
}

/** Tên phân khu của chính nút, theo bước 1–4; không phải phân khu trả ra thì `null`. */
const tenRieng = (n, cuaCum) =>
  n.node_type !== "subzone" || n.nghi || laDangMa(n) || laLoaiHang(n) || cuaCum.has(khoa(n.name)) ? null : n.name;

/** Tên các phân khu của MỘT dự án, đã bỏ trùng, xếp theo tiếng Việt. `nut` là mọi nút dưới dự án ấy; nút cũ hơn giữ cách viết. */
export function tenPhanKhuCuaDuAn(nut) {
  const cuaCum = khoaCuaCum(nut);
  const giu = new Map();
  for (const n of [...nut].sort((a, b) => Number(a.id) - Number(b.id))) {
    const ten = tenRieng(n, cuaCum);
    if (ten === null) continue;
    const k = khoaTrung(ten);
    if (!giu.has(k)) giu.set(k, ten);
  }
  return [...giu.values()].sort((a, b) => a.localeCompare(b, "vi", { numeric: true }));
}

/**
 * Tên phân khu của một nút: phân khu ra tên của nó, cụm leo lên cha tới phân khu có tên; nút nghỉ, loại hàng, bí danh của cụm, nút loại
 * khác hay hết đường thì `null`. `nut` là mọi nút dưới dự án của nút ấy.
 */
export function phanKhuCuaNut(id, nut) {
  const theoMa = new Map(nut.map((n) => [String(n.id), n]));
  const daQua = new Set();
  let ma = String(id);
  for (;;) {
    const n = theoMa.get(ma);
    if (!n || daQua.has(ma) || n.node_type !== "subzone" || n.nghi) return null;
    if (!laDangMa(n)) return tenRieng(n, khoaCuaCum(nut));
    daQua.add(ma);
    ma = String(n.parent_id);
  }
}
