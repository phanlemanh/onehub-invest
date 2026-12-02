// toa-quy-uoc-nhom.mjs — hồ sơ _acceptance/ghi-suy-ra-tu-quy-uoc-nhom (GCQ2): tin S03 của nhóm có trường toà quy ước đã bật
// nhận toà (UPI) thành phát biểu suy ra; chữ bài thắng; tắt, đổi phiên bản hay thẻ bác/nghỉ thì rút.
// Thiết kế: design.md §3 D2–D7, D10 · Kế hoạch: docs/superpowers/plans/2026-12-02-ghi-suy-ra-tu-quy-uoc-nhom.md Task 2–3.
//
// Phần THUẦN: `toaTuQuyUoc` (quyết ghi/không + lý do). Khớp bí danh dùng đúng `apQuyUoc` của GCQ1 và bộ đọc `docBoDoc` mà lệnh đo
// GCQ1 đã dùng, để giá trị ghi trùng giá trị đã chạy thử. Tên toà (GCQ1 so theo tên danh bạ đã `chuanChu`) đổi ra UPI qua danh bạ
// của các dự án trên thẻ địa chỉ. Khoá nhóm là tầng A: không vào `evidence`, không vào log — mọi chỗ in ra dùng `card_code`.
import { apQuyUoc, chuanChu, LY_DO as LY_DO_GCQ1, mauNguyenCum } from "./quy-uoc-nhom.mjs";
import { docBoDoc } from "../scripts/do-quy-uoc-nhom.mjs";

export const RULE_ID = "quy-uoc-nhom-toa";
export const METHOD_VERSION = "quy-uoc-nhom-toa@1";
/** Hỏi-2 (Mạnh duyệt 02/12): ngoài trạng thái `dat` của GCQ1, tỉ lệ điểm n_dung / n_doi phải ≥ 0,95. Hằng DUY NHẤT. */
export const TI_LE_DIEM_TOI_THIEU = 0.95;

/** Lý do của quyết định (một bài). */
export const LY_DO = Object.freeze({
  ghi: "ghi", chuBaiThang: "chu-bai-thang", traiVung: "trai-vung", tatQuyUoc: "tat-quy-uoc", duoi95: "duoi-95", moHo: "mo-ho",
  khongKhop: "khong-khop", ngoaiLe: "ngoai-le", toaNghi: "toa-nghi", ngoaiDuAn: "ngoai-du-an",
});
/** Lý do rút một phát biểu quy ước đang sống. */
export const LY_DO_RUT = Object.freeze({ tatQuyUoc: "tat-quy-uoc", doiPhienBan: "doi-phien-ban", chuBaiThang: "chu-bai-thang" });

const khong = (ly_do) => ({ ghi: false, ly_do });

/**
 * Quyết định một bài. Thứ tự xét: tắt (`trang_thai ≠ dat` → tat-quy-uoc; tỉ lệ < 0,95 → duoi-95) → tin đã có toà ghép từ chữ bài
 * (chu-bai-thang) → `apQuyUoc` (ngoại lệ → ngoai-le; bộ đọc đọc toà khác bí danh → chu-bai-thang; không bí danh → khong-khop; bí
 * danh khớp hai toà → mo-ho) → tên toà ra UPI trong các dự án của thẻ (0 → ngoai-du-an, ≥ 2 → mo-ho) → toà nghỉ/gộp (toa-nghi) →
 * tin đã gắn vùng mà toà không thuộc chuỗi vùng (trai-vung) → ghi.
 * @param {{ chu: string, kind?: string|null, coGhepToa?: boolean, vungNode?: string|string[]|null,
 *           boDoc?: { building: string|null, price: string|null, floorBand: string|null, floor?: string|null } }} bai
 *   `coGhepToa`: tin của bài đã có phát biểu toà sống của bốn rule ghép toà; `vungNode`: vùng (id nút) ghép toà đã gắn cho tin;
 *   `boDoc` chỉ cho test — mặc định `docBoDoc(chu)` của GCQ1.
 * @param {{ muc: object, trangThai: { trang_thai: string, n_doi?: number, n_dung?: number }, version: number, content_hash: string }|null} quy
 * @param {{ duAn: string[], upiTheoTen: Map<string, Map<string, { upi: string, status: string, merged_into: string|null,
 *           chuoiVung: (string|number)[] }|{ mo_ho: true }>> }} danhBa  `duAn`: id nút dự án của thẻ (chuỗi)
 * @param {{ _dotBien?: "bo-kiem-ghep-toa"|"bo-kiem-dat"|"bo-kiem-vung"|"bo-kiem-du-an" }} [opts] chỉ cho ca đột biến của test
 * @returns {{ ghi: boolean, upi?: string, viet?: string, ten?: string, ly_do: string }}
 */
export function toaTuQuyUoc(bai, quy, danhBa, { _dotBien } = {}) {
  const tt = quy?.trangThai ?? { trang_thai: "chua_do" };
  if (!quy?.muc) return khong(LY_DO.tatQuyUoc);
  if (_dotBien !== "bo-kiem-dat" && tt.trang_thai !== "dat") return khong(LY_DO.tatQuyUoc);
  if (!(tt.n_doi > 0 && tt.n_dung / tt.n_doi >= TI_LE_DIEM_TOI_THIEU)) return khong(LY_DO.duoi95);
  if (_dotBien !== "bo-kiem-ghep-toa" && bai.coGhepToa) return khong(LY_DO.chuBaiThang);

  const text = String(bai.chu ?? "").normalize("NFC");
  const bd = bai.boDoc ?? docBoDoc(text);
  const kq = apQuyUoc({ chu: text, kind: bai.kind ?? bd.kind ?? null }, bd, quy.muc).building;
  if (kq.ly_do === LY_DO_GCQ1.ngoaiLe) return khong(LY_DO.ngoaiLe);
  if (kq.ly_do === LY_DO_GCQ1.chuBaiThang) return khong(LY_DO.chuBaiThang);
  const doc = bd.building == null ? null : chuanChu(bd.building);
  const khop = (quy.muc.bi_danh_toa ?? [])
    .filter((x) => mauNguyenCum(x.viet).test(text) || (doc != null && chuanChu(x.viet) === doc))
    .sort((a, b) => (a.viet < b.viet ? -1 : a.viet > b.viet ? 1 : 0));
  const toaKhop = [...new Set(khop.map((x) => chuanChu(x.toa)))];
  const ten = kq.gia_tri == null ? null : chuanChu(kq.gia_tri);
  if (ten == null || !toaKhop.includes(ten)) return khong(toaKhop.length >= 2 ? LY_DO.moHo : LY_DO.khongKhop);
  const viet = khop.find((x) => chuanChu(x.toa) === ten).viet;

  const duAnXet = _dotBien === "bo-kiem-du-an" ? [...danhBa.upiTheoTen.keys()] : (danhBa.duAn ?? []).map(String);
  const trung = new Map();
  for (const d of duAnXet) {
    const x = danhBa.upiTheoTen.get(d)?.get(ten);
    if (!x) continue;
    if (x.mo_ho) return khong(LY_DO.moHo);
    trung.set(x.upi, x);
  }
  if (trung.size === 0) return khong(LY_DO.ngoaiDuAn);
  if (trung.size >= 2) return khong(LY_DO.moHo);
  const [toa] = trung.values();
  if (toa.status !== "active" || toa.merged_into != null) return khong(LY_DO.toaNghi);
  const vung = bai.vungNode == null ? [] : [].concat(bai.vungNode).map(String);
  const chuoi = new Set((toa.chuoiVung ?? []).map(String));
  if (_dotBien !== "bo-kiem-vung" && vung.some((v) => !chuoi.has(v))) return khong(LY_DO.traiVung);
  return { ghi: true, upi: toa.upi, viet, ten, ly_do: LY_DO.ghi };
}
