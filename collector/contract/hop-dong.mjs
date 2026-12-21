// hop-dong.mjs — bản MÁY KIỂM của hợp đồng thu (BT3, claudedp-1712-4): khuôn
// manifest + bản ghi thô của từng nguồn ĐANG THU, mọi schemaVersion còn hợp lệ.
// Nguồn nguồn dữ liệu: collector/docs/DATA-CONTRACT.md (mục nguồn + «Lịch sử
// phiên bản»). Bộ kiểm một snapshot: contract/kiem.mjs. Test: contract.test.mjs.
// Nguồn s07-danh-muc KHÔNG có trong bảng này: Mạnh chốt ngừng hẳn 04/12
// (claudedp-0312-33) — không còn là nguồn đang thu.

export const HOP_DONG = {
  // Khuôn manifest chung (mọi nguồn): các trường bắt buộc và kiểu của chúng.
  // `error` TUỲ CHỌN — snapshot có `error` vẫn hợp lệ về hình dạng (DATA-CONTRACT
  // «Quy tắc tiêu thụ» mục 5: dùng cho chẩn đoán, không dùng làm nguồn metrics).
  manifest: {
    batBuoc: {
      snapshotId: "string",
      city: "string",
      source: "string",
      startedAt: "iso",
      finishedAt: "iso",
      schemaVersion: "number",
      counts: "object",
      coverage: "object",
      files: "array",
    },
    tuYChon: { error: "string" },
    filesMoiDong: { name: "string", sha256: "sha256hex", bytes: "number" },
  },

  // Khuôn RawItem chung (mọi nguồn): trường bắt buộc trên từng bản ghi thô.
  item: {
    batBuoc: {
      source: "string",
      sourceId: "string",
      kind: "string",
      fetchedAt: "iso",
      payload: "object",
      meta: "object",
    },
  },

  nguon: {
    "s08-danh-muc": {
      ma: "S08",
      city: "vn",
      schemaVersions: [1, 2, 3, 4], // v4 hiện hành (inventory_unit + project_catalog); 1–3 cũ cùng hình dạng
      kinds: ["inventory_unit", "project_catalog"],
      // meta bắt buộc theo kind (DATA-CONTRACT mục nguồn S08 + v4):
      metaBatBuoc: {
        inventory_unit: ["city", "source", "projectId", "projectType", "state", "productCode"],
        project_catalog: ["city", "source", "projectId", "projectType", "state", "productCode"],
      },
      // giá trị liệt kê của meta theo kind:
      metaEnum: { inventory_unit: { state: ["notSold", "sold", "detail"] }, project_catalog: { state: ["catalog"] } },
    },

    "s09-danh-ba": {
      ma: "S09",
      city: "vn",
      schemaVersions: [15, 16], // 15 gói 1 bản đồ (ghim); 16 quỹ căn + căn cao tầng
      kinds: [
        "danh-muc", "toa", "tang", "khu-thap-tang", "can-thap-tang",
        "quy-can", "can-cao-tang",
      ],
      metaBatBuoc: {
        "danh-muc": ["duong", "status", "soDuAn"],
        toa: ["duAnId", "duAnTen", "duong", "status", "soToa"],
        tang: ["duAnId", "toaId", "toaTen", "duong", "status", "soTang"],
        "khu-thap-tang": ["duAnId", "duAnTen", "duong", "status", "soKhu"],
        "can-thap-tang": [], // hai khuôn 19/11 và bù 20/11 khác nhau — kiểm các trường chung ở dưới
        "quy-can": ["duAnId", "trang", "size", "soCanNhan", "tongNguon", "duong", "status"],
        "can-cao-tang": ["duAnId", "toaId", "toaTen", "tangId", "tangTen", "duong", "status"],
      },
      // meta TUỲ CHỌN theo khuôn: có một trong hai bộ thì hợp lệ (19/11 gốc hoặc bù 20/11)
      metaMotTrongHai: {
        "can-thap-tang": [
          ["duAnId", "khuId", "khuTen", "size", "soCanNhan", "canDuTrang"],
          ["duAnId", "khuId", "tienTo", "tongNguon", "soCanNhan"],
        ],
      },
      payloadBatBuoc: {
        // payload nguyên văn {code, data} — data là mảng; can-thap-tang/quy-can thêm meta của nguồn
        chung: ["code", "data"],
      },
    },

    "s10-bang-hang": {
      ma: "S10",
      city: "vn",
      schemaVersions: [4, 8], // 8 hiện hành (DA29); snapshot 10/11 mang 4 — cùng hình dạng
      kinds: ["stock_table", "project_tree"],
      metaBatBuoc: {
        stock_table: ["request", "endpoint", "rows", "projectLabel"],
        project_tree: ["from"],
      },
      metaMotTrongHai: {
        // từ lượt 11/11 có duAn/phanKhu; trước đó không có — cả hai cùng hợp lệ
        stock_table: [["request", "endpoint", "rows", "projectLabel"], ["request", "endpoint", "rows", "projectLabel", "duAn", "phanKhu"]],
      },
    },

    "airbnb-listing": {
      ma: "S01",
      city: "hanoi",
      schemaVersions: [1, 2, 3, 4], // máy thu có v1, v2, v4; v3 kênh khác dùng cùng hình dạng
      kinds: ["listing", "calendar", "search-page"],
      metaBatBuoc: {}, // meta tuỳ chọn — RawItem chung đã kiểm ở nhóm khuôn chung
    },

    "airbnb-discovery": {
      ma: "S01",
      city: "hanoi",
      schemaVersions: [1, 2, 3, 4],
      kinds: ["listing-ref"],
      metaBatBuoc: {},
    },

    "airdna-research": {
      ma: "S02",
      city: "vn",
      schemaVersions: [1, 2, 3, 4], // nội bộ hiệu chuẩn — dùng nội bộ không phải lý do đứng ngoài hợp đồng (2112-5)
      kinds: ["airdna-v2-market", "airdna-v2-score", "airdna-v2-submarkets", "airdna-v2-timeseries", "airdna-v2-map-listings"],
      metaBatBuoc: {},
    },

    "zalo-agent": {
      ma: "S03",
      city: "hanoi",
      schemaVersions: [1, 3, 4, 6], // v3 meta.kev, v6 meta.albumMeta; máy thu có 1, 3, 4, 6
      kinds: ["post"],
      metaBatBuoc: {},
    },

    "chotot-ads": {
      ma: "S06",
      city: ["binh-duong", "da-nang", "hai-phong", "hanoi", "hcmc"], // năm thành phố
      schemaVersions: [1],
      kinds: ["ad"],
      metaBatBuoc: {},
    },

    "s16-thuoc-tinh": {
      ma: "S16",
      city: "vn",
      schemaVersions: [12, 14], // 12 nháp 13–14/11 (chờ duyệt, bất biến); 14 thuộc tính căn (ghim)
      kinds: ["mngt-can-chi-tiet"],
      metaBatBuoc: {
        "mngt-can-chi-tiet": ["duAn", "khu", "toa"],
      },
    },
  },

  // Nguồn KHÔNG có trong bảng: s07-danh-muc (Mạnh chốt ngừng hẳn 04/12,
  // claudedp-0312-33) — không phải nguồn đang thu.

  // Danh sách KHÔNG THU (claudedp-2112-5 + 1112-3): nguồn có/không có snapshot
  // trong 30 ngày nhưng không phải nguồn đang thu — kèm lý do và ngày cuối.
  khongThu: {
    "s07-danh-muc": { lyDo: "Mạnh chốt ngừng hẳn 04/12 (claudedp-0312-33)", ngayCuoi: "2026-12-03" },
    "s05": { lyDo: "không có snapshot trong kho (nguồn tạm dừng từ trước)", ngayCuoi: null },
    "s16-vinhomes-market": { lyDo: "GĐ1 cũ — đã thay bằng s16-thuoc-tinh GĐ2", ngayCuoi: "2026-12-01" },
    "s03-tu-lieu-drive": { lyDo: "không còn lượt mới (tư liệu Drive)", ngayCuoi: "2026-12-12" },
    "s17-thua-dinh-gia": { lyDo: "làn zk chuối cũ — chưa có lượt mới", ngayCuoi: "2026-11-25" },
    "s09-du-an": { lyDo: "khuôn API v13 cũ — đã thay bằng s09-danh-ba v15/v16", ngayCuoi: null },
    "s11-nn1-du-an": { lyDo: "không còn lượt mới", ngayCuoi: null },
  },
};

/** Các nguồn đang thu (thứ tự ổn định để test/probe duyệt). */
export const CAC_NGUON_DANG_THU = Object.keys(HOP_DONG.nguon);

/** Kiểu dữ liệu hỗ trợ của bộ kiểm: iso (ISO 8601 có Z), string, number,
 *  object, array, sha256hex (64 ký tự hex), boolean, null-hoặc-x. */
export const KIEU_HOP_LE = ["string", "number", "object", "array", "iso", "sha256hex", "boolean"];

/** Kiểm một giá trị khớp kiểu khai trong hợp đồng. */
export function khopKieu(giaTri, kieu) {
  if (kieu === "iso") return typeof giaTri === "string" && !Number.isNaN(Date.parse(giaTri));
  if (kieu === "sha256hex") return typeof giaTri === "string" && /^[0-9a-f]{64}$/.test(giaTri);
  if (kieu === "array") return Array.isArray(giaTri);
  if (kieu === "object") return giaTri !== null && typeof giaTri === "object" && !Array.isArray(giaTri);
  return typeof giaTri === kieu;
}
