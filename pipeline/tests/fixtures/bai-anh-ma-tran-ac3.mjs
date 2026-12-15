// bai-anh-ma-tran-ac3.mjs — GT9 bai-anh-thanh-tin-s03, AC-3: ma trận viết trước, mỗi ô một bài chỉ có ảnh mang một nhãn đọc gộp.
// Dùng chung cho test thuần (lib/bai-anh-thanh-tin.test.mjs, chạy lõi xetBaiAnh) và itest (tests/bai-anh-thanh-tin.itest.mjs, chạy
// transform thật rồi đọc sổ s03_image_post_reads). Ô chặn: không thành tin, sổ ghi đúng `ly_do`. Ô đối chứng (`ly_do` null): thành tin.
// Số ô cố định: test so số assert với độ dài mảng.

/** Ngày bật của ma trận (giờ Việt Nam): bài phụ của ô «tệp mang hai nhãn» đăng trước ngày này nên không được xét, chỉ cho nhãn. */
export const TU_NGAY_AC3 = "2026-11-15";
const GIO_O = (i) => `2026-11-16T${String(1 + Math.floor(i / 6)).padStart(2, "0")}:${String((i % 6) * 10).padStart(2, "0")}:00Z`;

/** Ô nhãn đọc gộp mặc định: tin bán 3,2 tỷ, 70 m², 2 PN, một căn. `ghi` đè giá trị thô; `trich` là trích dẫn của ô giá. */
export function oNhan(ghi = {}) {
  const { trich = "", ...gt } = ghi;
  const goc = {
    kind: "sale", price_min_vnd: 3_200_000_000, price_max_vnd: null, area_m2: 70, bedrooms: 2, multi_unit: "no", seller_phone: null,
    building: null, ...gt,
  };
  return Object.fromEntries(Object.entries(goc).map(([k, v]) => [k, { v, trich: k === "price_min_vnd" ? trich : "" }]));
}

/**
 * Mỗi ô: `id` (tên ô trong thông điệp), `ly_do` (mã lý do sổ phải ghi; null = phải thành tin), `intent`, `json_ok`, `ghi` (đè ô nhãn),
 * `tepChung` (ô không có nhãn riêng, chỉ nhận nhãn qua tệp dùng chung với hai bài phụ mang hai nhãn khác nội dung).
 */
export const MA_TRAN_AC3 = [
  { id: "nhan-loi-json", ly_do: "nhan-loi", json_ok: false },
  { id: "khong-phai-tin-rao", ly_do: "khong-phai-tin-rao", intent: "not_listing" },
  { id: "yeu-cau", ly_do: "khong-phai-tin-rao", intent: "inquiry" },
  { id: "thieu-loai", ly_do: "thieu-loai", ghi: { kind: null } },
  { id: "thieu-gia", ly_do: "thieu-gia", ghi: { price_min_vnd: null } },
  { id: "gia-phi-ly-thue-tren", ly_do: "gia-phi-ly", ghi: { kind: "rent_lt", price_min_vnd: 1_000_000_000 } },
  { id: "gia-phi-ly-thue-duoi", ly_do: "gia-phi-ly", ghi: { kind: "rent_lt", price_min_vnd: 900_000 } },
  { id: "gia-phi-ly-ban-tren", ly_do: "gia-phi-ly", ghi: { price_min_vnd: 100_010_000_000 } },
  { id: "gia-phi-ly-ban-duoi", ly_do: "gia-phi-ly", ghi: { price_min_vnd: 190_000_000 } },
  { id: "khoang-gia-rong", ly_do: "khoang-gia-rong", ghi: { price_max_vnd: 3_600_000_000 } },
  { id: "bang-tinh-gia", ly_do: "nghi-bang-tinh", ghi: { price_min_vnd: 6_515_411_528, price_max_vnd: 6_515_411_528 } },
  { id: "so-tien-giam", ly_do: "nghi-tien-giam", ghi: { price_min_vnd: 4_100_000_000, trich: "Giá 5,8 tỷ, cắt hẳn 1,7 tỉ" } },
  { id: "nhieu-can", ly_do: "nhieu-can", ghi: { multi_unit: "yes" } },
  { id: "tep-hai-nhan", ly_do: "nhan-xung-dot", tepChung: true },
  { id: "doi-chung-gia-thu-ve", ly_do: null, ghi: { trich: "giá thu về 3,2 tỷ" } },
  { id: "doi-chung-gia-ttc", ly_do: null, ghi: { trich: "giá TTC 3,2 tỷ" } },
  { id: "doi-chung-cat-lo", ly_do: null, ghi: { trich: "cắt lỗ 500 triệu, bán 3,2 tỷ" } },
  { id: "doi-chung-chua-vat", ly_do: null, ghi: { price_min_vnd: 9_920_000_000, price_max_vnd: 9_920_000_000, trich: "9,92 tỷ chưa gồm VAT" } },
].map((o, i) => ({ intent: "offer", json_ok: true, ghi: {}, tepChung: false, ...o, gio: GIO_O(i) }));

/** Hai bài phụ của ô «tệp mang hai nhãn»: cùng tệp, hai nhãn khác giá, đăng trước ngày bật. */
export const BAI_PHU_TEP_CHUNG = [
  { id: "phu-1", gio: "2026-11-10T03:00:00Z", ghi: {} },
  { id: "phu-2", gio: "2026-11-10T04:00:00Z", ghi: { price_min_vnd: 5_000_000_000 } },
];

/** Mã lý do của lib không thuộc ma trận AC-3, kèm chỗ đo. */
export const NGOAI_AC3 = {
  "trung-tin-chu": "AC-5 (ca GT9-AC-5)",
  "thieu-nguoi-dang": "ngoài danh sách AC-3 (test thuần «thiếu cả người đăng lẫn SĐT»)",
};

/** Mỗi luật chặn của ma trận: [mã lý do, chuỗi gốc trong lib, bản gỡ luật] — khối `if` rỗng, các luật sau vẫn chạy. */
export const LUAT_AC3 = [
  ...["nhan-loi", "khong-phai-tin-rao", "thieu-loai", "thieu-gia", "gia-phi-ly", "khoang-gia-rong", "nghi-tien-giam", "nghi-bang-tinh", "nhieu-can"]
    .map((r) => [r, `return { ok: false, reason: "${r}" };`, "{}"]),
  ["nhan-xung-dot", `ghi(p, chon, bam, "nhan-xung-dot"); continue;`, ""],
];
