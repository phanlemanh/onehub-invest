/**
 * Bộ kiểm sổ quyền dùng của nguồn (BT11, thay danh sách nguồn ẩn của PB10). Sổ là hằng MÁY SINH `SOURCE_RIGHTS`
 * (`src/contract/vocab.generated.ts`, sinh từ `source_rights` của `pipeline/mappings.yaml`). Sổ hỏng — không phải mảng, rỗng,
 * mã sai khuôn hay trùng, thiếu một loại dữ liệu, giá trị lạ — thì trả `null`: route đọc tin phải ĐÓNG, không đoán quyền.
 * Nguồn không có trong sổ thì không có trong danh sách trả ra, nên không hiện. Không viết tay mã nguồn nào ở đây (PB7 AC-2).
 */
const KHUON_MA = /^S\d{2}$/;
const LOAI = ["listings", "media", "project_info", "developer_price", "aggregate_index"] as const;
const GIA_TRI: readonly unknown[] = ["portal", "api", "calibration", "internal"];

export type QuyenApi = { listings: string[]; media: string[] };

/** Nguồn được dùng ở mặt API, theo loại dữ liệu mà /v1/listings trả; `null` khi sổ hỏng. */
export function kiemQuyenNguon(so: unknown): QuyenApi | null {
  if (!Array.isArray(so) || so.length === 0) return null;
  const thay = new Set<string>();
  const ra: QuyenApi = { listings: [], media: [] };
  for (const muc of so) {
    if (typeof muc !== "object" || muc === null) return null;
    const m = muc as Record<string, unknown>;
    const ma = m.code;
    if (typeof ma !== "string" || !KHUON_MA.test(ma) || thay.has(ma)) return null;
    thay.add(ma);
    for (const loai of LOAI) {
      const v = m[loai];
      if (!Array.isArray(v) || v.some((x) => !GIA_TRI.includes(x))) return null;
      if ((loai === "listings" || loai === "media") && v.includes("api")) ra[loai].push(ma);
    }
  }
  return ra;
}

/** Thân lỗi khi sổ hỏng — mã riêng, cùng lệ AUTH_NOT_CONFIGURED (Mạnh chọn ở Cổng Phạm vi PB10, Hỏi-1). */
export const LOI_NGUON_AN = {
  code: "HIDDEN_SOURCES_NOT_CONFIGURED",
  message: "Danh sách nguồn không hiển thị công khai chưa cấu hình được — /v1/listings tạm đóng",
} as const;
