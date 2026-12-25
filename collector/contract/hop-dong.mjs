// hop-dong.mjs — bản MÁY KIỂM của hợp đồng thu (BT3, claudedp-1712-4): khuôn
// manifest + bản ghi thô của từng nguồn ĐANG THU, mọi schemaVersion còn hợp lệ.
// 2112-22 (phán về tên nguồn): khoá và mọi chữ trong tệp này CHỈ ghi mã S0x —
// tên nguồn thật không nằm trên git. Mã nguồn máy kiểm dạng sNN-<việc> (s08-…,
// s09-…, s16-…) không chứa tên thật, ghi thẳng. Mã còn lại (S01…S06) tra tên
// thật lúc chạy qua SỔ NGUỒN của máy thu (`source_registry.source_ids` — xem
// `docBangTen()` trong kiem.mjs, một câu truy vấn, chỉ đọc). Kinds có tên nguồn
// (S02 dạng v2-<loại>) kiểm bằng tiền tố, không liệt kê nguyên chuỗi.
// Nguồn dữ liệu: collector/docs/DATA-CONTRACT.md (mục nguồn + «Lịch sử phiên bản»).
// Bộ kiểm một snapshot: contract/kiem.mjs. Test: contract.test.mjs.
// Nguồn s07-danh-muc KHÔNG có trong bảng này: Mạnh chốt ngừng hẳn 04/12
// (claudedp-0312-33) — không còn là nguồn đang thu.

// KIỂU của từng trường bắt buộc: nguồn → loại bản ghi → nhóm → kiểu → trường. Đếm TRỌN kho máy thu 22/12/2026 (71.607 bản, hơn 5 triệu
// bản ghi): trường có mặt ở 100% bản ghi, ghi đúng các kiểu đã gặp; «null» chỉ có khi đã gặp null; «any» = mới gặp null hay chưa đủ mẫu.
export const KIEU_TRUONG = {
  "S01": {
    "listing": {
      meta: {
        "string": ["discoverySnapshot"],
        "boolean": ["hasCalendar", "hasPdp", "hasPrice", "hasState"],
      },
      payload: {
        "string": ["url"],
        // deferredState null: bộ thu ghi null cho căn đã rời, trang trống, trang thiếu JSON nhúng (DATA-CONTRACT v17); kho tới 22/12 chưa có bản null
        "object|null": ["calendar", "deferredState", "pdpSections"],
        "any": ["pdpBookIt"],
      },
    },
    "listing-ref": {
      meta: {
        "string": ["city", "method"],
        "number": ["page"],
      },
      payload: {
        "string": ["href"],
        "string|null": ["title"],
        "any": ["price"],
      },
    },
  },
  "S02": {
    "*": {
      meta: {
        "string": ["apiPath"],
      },
      payload: {
        "string": ["method", "url"],
        "object|null": ["reqBody"],
        "object": ["data"],
      },
    },
  },
  "S03": {
    // version 1 giữ khuôn cũ (ngoài phạm vi sửa của vòng — P1 25/12)
    "post@1": {
      meta: {
        "string": ["agent", "city", "group", "ts"],
        "object": ["kev"],
      },
      payload: {
        "string": ["agent_id", "conversationId", "group", "senderId", "senderName", "text"],
        "array|null": ["media"],
      },
    },
    "post": {
      meta: {
        "string": ["agent", "city", "group", "ts"],
        "object": ["kev"],
      },
      // tin thiếu người gửi: ba trường nhận dạng sender có thể là null (BT4 lần 1, đếm từ kho)
      payload: {
        "string": ["agent_id", "group", "text"],
        "string|null": ["conversationId", "senderId", "senderName"],
        "array|null": ["media"],
      },
    },
    "tai-bu-anh-2511": {
      meta: {
        "array": ["mediaFiles"],
      },
      payload: {
        "string": ["agent_id", "author", "conversationId", "group", "senderId", "senderName", "text"],
        "array": ["media"],
      },
    },
  },
  "S06": {
    // kênh số người bán (phiên bản 5): list_id là chuỗi — đếm 4.855 bản ghi ở kho riêng
    "ad@5": {
      meta: {},
      payload: {
        "string": ["list_id"],
      },
    },
    "ad": {
      meta: {
        "string": ["city", "st"],
        "number": ["cg", "page"],
      },
      payload: {
        "number": ["account_id", "ad_id", "area", "category", "contain_videos", "list_id", "number_of_images", "region"],
        "string": ["account_name", "account_oid", "body", "category_name", "date", "size_unit_string", "state", "status", "subject", "type"],
        "array": ["ad_features", "ad_labels", "business_days", "cta_buttons", "fee_type", "image_thumbnails", "images", "inspection_images",
          "label_campaigns", "params", "pty_characteristics", "special_display_images", "specific_service_offered", "videos"],
        "object": ["feature_params", "seller_info"],
        "boolean": ["is_show_price_diff"],
      },
    },
  },
  "s08-danh-muc": {
    "inventory_unit": {
      meta: {
        "string": ["city", "productCode", "projectId", "projectType", "source", "state"],
      },
      payload: {
        "string": ["fund_groups_sell_code", "price_description", "product_code", "product_name", "project_code", "project_name", "project_type",
          "state", "state_line", "state_line_name", "subdivision_name"],
        "number": ["apartment_price", "price_per_meter", "project_id", "total_area", "total_records"],
        "string|null": ["apartment_type_name", "base_direction_name", "delivery_standard_name", "number_of_room", "number_of_wc", "row_code",
          "row_name"],
        "number|null": ["built_up_area", "carpet_area", "construction_area", "early_payment_price", "land_area"],
        "boolean": ["is_not_show"],
      },
    },
    "inventory_unit/detail": {
      meta: {
        "string": ["city", "productCode", "projectId", "projectType", "source", "state"],
      },
      payload: {
        "object": ["project_info"],
        "array": ["image_data", "img_360_data", "link_general", "link_utility"],
      },
    },
    "project_catalog": {
      meta: {
        "string": ["city", "productCode", "projectId", "projectType", "source", "state"],
      },
      payload: {
        "number": ["area", "favorite_count", "investor_rel", "max_apartment_price", "min_apartment_price", "out_of_stock", "project_id", "sequence",
          "view_count"],
        "string": ["investor", "project_address", "project_code", "project_name", "project_slogan", "project_slug", "project_type", "published_date",
          "share_content", "state"],
        "string|null": ["total_area"],
        "object": ["avatar"],
        "boolean": ["is_favourite", "is_hot"],
        "number|null": ["total_sale"],
        "any": ["distribution_level"],
      },
    },
  },
  "s09-danh-ba": {
    "can-cao-tang": {
      meta: {
        "string": ["duAnId", "duong", "tangId", "tangTen", "toaId", "toaTen"],
        "number": ["soCan", "status"],
        "any": ["loi"],
      },
      payload: {
        "number": ["code"],
        "array": ["data"],
      },
    },
    "can-thap-tang": {
      meta: {
        "string": ["duAnId", "khuId", "tienTo"],
        "string|null": ["khuTen"], // null ở cả 91 bản ghi bộ 19/11
        "number": ["size", "soCanNhan", "tongNguon"],
        "boolean": ["canDuTrang"],
        "any": ["loi"],
      },
      payload: {
        "number": ["code"],
        "array": ["data"],
        "object": ["meta"],
      },
    },
    "danh-muc": {
      meta: {
        "string": ["duong"],
        "number": ["soDuAn", "status"],
        "any": ["loi"],
      },
      payload: {
        "number": ["code"],
        "array": ["data"],
      },
    },
    "khu-thap-tang": {
      meta: {
        "string": ["duAnId", "duAnTen", "duong"],
        "number": ["soKhu", "status"],
        "any": ["loi"],
      },
      payload: {
        "number": ["code"],
        "array": ["data"],
      },
    },
    // version 15 giữ khuôn cũ (ngoài phạm vi sửa của vòng — P1 25/12)
    "quy-can@15": {
      meta: {
        "string": ["duAnId", "duong"],
        "number": ["size", "soCanNhan", "status", "tongNguon", "trang"],
        "any": ["loi"],
      },
      payload: {
        "array": ["data"],
        "object": ["meta"],
      },
    },
    "quy-can": {
      // 2012-4 lần 6 (2): duong và status thôi bắt buộc ở v16 (metaBatBuoc v16 bỏ
      // hai trường) — bảng kiểu GIỮ string/number khi có mặt (Trả-lần-1 B.4)
      meta: {
        "string": ["duAnId", "duong"],
        "number": ["size", "soCanNhan", "status", "tongNguon", "trang"],
        "any": ["loi"],
      },
      // BT4 lần 1 (E9, Trả-lần-1 B.1): data/meta KHÔNG được nới thành null —
      // chỉ payload THUẦN null được miễn khi meta.loi là chữ khác rỗng
      payload: {
        "array": ["data"],
        "object": ["meta"],
      },
    },
    "tang": {
      meta: {
        "string": ["duAnId", "duong", "toaId", "toaTen"],
        "number": ["soTang", "status"],
        "any": ["loi"],
      },
      payload: {
        "number": ["code"],
        "array": ["data"],
      },
    },
    "toa": {
      meta: {
        "string": ["duAnId", "duAnTen", "duong"],
        "number": ["soToa", "status"],
        "any": ["loi"],
      },
      payload: {
        "number": ["code"],
        "array": ["data"],
      },
    },
  },
  "s10-bang-hang": {
    "project_tree": {
      meta: {
        "string": ["from"],
      },
      payload: {
        "array": ["items"],
      },
    },
    "stock_table": {
      meta: {
        "object": ["request"],
        "string": ["endpoint", "projectLabel"],
        "number": ["rows"],
        "boolean": ["sessionLoggedIn"],
      },
      payload: {
        "string": ["html", "html_options_TCBG"],
        "string|null": ["order_by"],
        "number": ["total_record"],
      },
    },
  },
  "s16-thuoc-tinh": {
    "mngt-can-chi-tiet": {
      meta: {
        "string": ["duAn", "khu", "toa"],
      },
      payload: {
        "string": ["areaClusterAlias", "balconyDirection", "deliveryStatus", "direction", "floorNumber", "floors", "furnitureStatus", "heightType",
          "houseStatus", "houseStyle", "juridicalStatus", "khu", "proj", "projectAlias", "propertyType", "tower", "unitNumber"],
        "array": ["editableFields"],
        "number": ["areaBuilding", "areaUsing", "bathroom", "bedroom", "initialInvestmentCost", "investmentCapital", "purchaseDate", "purchasePrice",
          "salePrice"],
      },
    },
  },
};
const tenTruong = (khoa, loai, nhom) => Object.values(KIEU_TRUONG[khoa][loai][nhom]).flat();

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

  // Khối seller (DATA-CONTRACT «seller.phoneStatus»): xét ở phiên bản khai sellerBatBuocTheoVersion.
  seller: {
    kieu: { accountRef: "string", displayName: "string|null", seenAt: "iso" },
    phoneStatus: ["available", "hidden_by_source", "not_tried", "error"],
    phone: /^\+84\d{8,10}$/, // hoặc null khi chưa có số; «available» thì phải có số
  },

  // KHÓA NGUỒN: mã S0x thuần (S01…) hoặc mã nguồn máy kiểm dạng sNN-<việc>
  // (không chứa tên thật). `ma` là mã sổ nguồn để tra `source_ids` lúc chạy.
  // meta/payload bắt buộc THEO KIND — đếm 100% trên các bản trong 30 ngày
  // (2012-4 lần 4, điểm 2); trường không đủ 100% thì KHÔNG khai (báo LL).
  nguon: {
    "S01": {
      ma: "S01",
      // đối chiếu cả kho (2012-4 lần 6): bản thật ở ba thành phố
      city: ["hanoi", "hcmc", "vn"],
      schemaVersions: [1, 2, 3, 4, 17], // 17 bộ thu chi tiết (claudedp-2112-28): payload như v4 cộng một khoá phụ
      // GỘP hai nguồn máy kiểm của S01 (tra tên thật qua sổ): bản liệt kê và
      // danh sách tham chiếu — chỉ khai kinds CÓ bản chứng trong 30 ngày
      // (hai kind khác của nguồn không có bản nào trong 30 ngày — báo LL, không khai mù)
      kinds: ["listing", "listing-ref"],
      // đếm 100% từ 15 bản listing + 35 bản listing-ref trong 30 ngày (21/12):
      metaBatBuoc: {
        listing: ["discoverySnapshot", "hasCalendar", "hasPdp", "hasPrice", "hasState"],
        "listing-ref": ["city", "method", "page"],
      },
      // 2012-4 lần 6 (1): version 1 cũ hơn — chưa có hai trường (đếm 100% toàn
      // kho: listing v1 483 item chỉ có 4 trường; listing-ref v1 1563 item page 99%)
      metaTheoVersion: {
        "1": {
          listing: ["discoverySnapshot", "hasCalendar", "hasPdp", "hasState"],
          "listing-ref": ["city", "method"],
        },
      },
      payloadBatBuoc: {
        listing: ["calendar", "deferredState", "pdpSections", "url"],
        "listing-ref": ["href", "price", "title"],
      },
      payloadBatBuocTheoVersion: {
        "1": { "listing-ref": ["href", "title"] },
        // v17: như v4 cộng khoá phụ thật (bộ thu chi tiết 2112-28) — có mặt, có thể null
        "17": { listing: ["calendar", "deferredState", "pdpSections", "url", "pdpBookIt"] },
      },
    },

    "S02": {
      ma: "S02",
      // đối chiếu cả kho (2012-4 lần 6): bản v1 tháng 10 ở ba thành phố
      city: ["hanoi", "hcmc", "vn"],
      schemaVersions: [1, 2, 3, 4], // nội bộ hiệu chuẩn — dùng nội bộ không phải lý do đứng ngoài hợp đồng (2112-5)
      // 2012-4 lần 6 (3): hai bản đầu của version 1 KHÔNG thuộc khuôn hiện hành
      // (kinds không mang mẫu v2-, meta không có apiPath) — ghi rõ ngoài khuôn
      // kèm lý do + khoảng ngày; bộ kiểm và ca đầu-cuối bỏ qua đúng khoảng này
      ngoaiKhuon: { "1": { lyDo: "khuôn trước khuôn v2 — kinds khác, meta khác", tuNgay: "2026-10-18", denNgay: "2026-10-18" } },
      // kinds thật mang chuỗi v2- ở GIỮA (trước nó còn chữ) — khai là CHỨA,
      // không phải tiền tố (2012-4 lần 5 điểm 3); kiểm chặt: sau chuỗi phải còn loại
      kinds: { chua: ["v2-"] },
      // 8 kind trong 30 ngày (24 bản) — tất cả cùng hình dạng:
      metaBatBuoc: { "*": ["apiPath"] },
      payloadBatBuoc: { "*": ["data", "method", "reqBody", "url"] },
    },

    "S03": {
      ma: "S03",
      city: "hanoi",
      schemaVersions: [1, 3, 4, 6], // v3 meta.kev, v6 media album; máy thu có 1, 3, 4, 6
      kinds: ["post"],
      // 2012-4 lần 8 (C): năm bản bài-thử 18–19/10 (mỗi bản 420 item hai loại
      // tin bán/thuê — kinds ngoài khai, không phải bản thu thật) — khai ngoài
      // khuôn kèm lý do + khoảng ngày; bộ kiểm trả BỎ QUA cho đúng khoảng này
      ngoaiKhuon: { "1": { lyDo: "bản bài-thử hai loại tin — kinds ngoài khai", tuNgay: "2026-10-18", denNgay: "2026-10-19" } },
      // đếm 100% từ 316.229 item post (32185 bản, 30 ngày):
      metaBatBuoc: { post: ["agent", "city", "group", "kev", "ts"] },
      // 2012-4 lần 6 (1): trường bắt buộc xét THEO schemaVersion — version 1
      // chưa có trường kev (đếm 100% trên 9.583 post của 3.025 bản v1: chỉ
      // agent/city/group/ts); version 3 trở lên dùng khai thường ở trên
      metaTheoVersion: { "1": { post: ["agent", "city", "group", "ts"] } },
      // payload v1 chưa có bốn trường (đếm 100% 9.583 post v1: agent_id, group, text;
      // bốn trường còn lại chỉ 99%); v3 trở lên đủ bảy trường như khai thường
      payloadBatBuocTheoVersion: {
        "1": { post: ["agent_id", "group", "text"] },
      },
      payloadBatBuoc: { post: ["agent_id", "conversationId", "group", "media", "senderId", "senderName", "text"] },
      // LL phán 22/12: 35 bản tải bù ảnh ngày 25/11 (17.223 bản ghi, pipeline/backfill-s03-media-2511.mjs) là bản HỢP LỆ — DATA-CONTRACT
      // «Quy tắc tiêu thụ» mục 7 đòi nạp lại chúng. Bản ghi không có kind, meta chỉ mang mediaFiles; nhận diện bằng coverage.loai.
      khuonTheoLoai: {
        "tai-bu-anh-2511": {
          khongKind: true,
          metaBatBuoc: tenTruong("S03", "tai-bu-anh-2511", "meta"),
          payloadBatBuoc: tenTruong("S03", "tai-bu-anh-2511", "payload"),
        },
      },
    },

    "S06": {
      ma: "S06",
      city: ["binh-duong", "da-nang", "hai-phong", "hanoi", "hcmc"], // năm thành phố
      // 1 = bộ thu tin (hai lệnh thu, ghi collector/snapshots); 5 = kênh số người bán (pipeline/thu-so-s06.mjs, ghi kho riêng
      // ~/.oneinvest/thu-so-s06/seller-v5): thành phố «vn», không có meta, có seller. Đếm 22/12 trên 132 bản, 20.752 bản ghi.
      schemaVersions: [1, 5],
      cityTheoVersion: { "5": "vn" },
      metaTuyChonVersion: [5],
      metaTheoVersion: { "5": { ad: [] } },
      payloadBatBuocTheoVersion: { "5": { ad: ["list_id"] } },
      sellerBatBuocTheoVersion: { "5": ["accountRef", "displayName", "phone", "phoneStatus", "seenAt"] },
      kinds: ["ad"],
      // đếm 100% từ 3.320.874 item ad (531 bản, 30 ngày); `region` chỉ 17%,
      // `region_v2` 83% — KHÔNG khai (báo LL theo 2112-5)
      metaBatBuoc: { ad: ["cg", "city", "page", "st"] },
      payloadBatBuoc: {
        ad: [
          "account_id", "account_name", "account_oid", "ad_features", "ad_id", "ad_labels",
          "area", "body", "business_days", "category", "category_name", "contain_videos",
          "cta_buttons", "date", "feature_params", "fee_type", "image_thumbnails", "images",
          "inspection_images", "is_show_price_diff", "label_campaigns", "list_id",
          "number_of_images", "params", "pty_characteristics", "region", "seller_info",
          "size_unit_string", "special_display_images", "specific_service_offered", "state",
          "status", "subject", "type", "videos",
        ],
      },
    },

    "s08-danh-muc": {
      ma: "S08",
      city: "vn",
      schemaVersions: [4], // kho chỉ có v4 (8 bản); số khác chưa có bản nào để đối chiếu
      kinds: ["inventory_unit", "project_catalog"],
      metaBatBuoc: {
        inventory_unit: ["city", "source", "projectId", "projectType", "state", "productCode"],
        project_catalog: ["city", "source", "projectId", "projectType", "state", "productCode"],
      },
      // căn: trường theo trạng thái — bản chi tiết (detail) mang khối khác hẳn dòng hàng (notSold, sold)
      payloadBatBuoc: {
        inventory_unit: tenTruong("s08-danh-muc", "inventory_unit", "payload"),
        project_catalog: tenTruong("s08-danh-muc", "project_catalog", "payload"),
      },
      nhanhTheoMeta: { inventory_unit: { truong: "state", nhanh: { detail: "inventory_unit/detail" } } },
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
        // đếm 100% từ bản cao tầng 27/11 (165 item) + 3 bản quỹ căn 12/2020:
        // quy-can/can-cao-tang đều có 'loi'; cao tầng thêm 'soCan';
        // BT4 lần 1 (E9): quy-can thôi đòi duong và status (bản quỹ căn 23/12 không luôn mang)
        "quy-can": ["duAnId", "trang", "size", "soCanNhan", "tongNguon", "duong", "status", "loi"],
        "can-cao-tang": ["duAnId", "toaId", "toaTen", "tangId", "tangTen", "duong", "status", "loi", "soCan"],
      },
      // BT4 lần 1 (E9): version 16 thôi đòi duong/status ở quỹ căn (bản 23/12 không luôn mang)
      metaTheoVersion: { "16": { "quy-can": ["duAnId", "trang", "size", "soCanNhan", "tongNguon", "loi"] } },
      // meta TUỲ CHỌN theo khuôn: có một trong hai bộ thì hợp lệ (19/11 gốc hoặc bù 20/11)
      metaMotTrongHai: {
        "can-thap-tang": [
          ["duAnId", "khuId", "khuTen", "size", "soCanNhan", "canDuTrang"],
          ["duAnId", "khuId", "tienTo", "tongNguon", "soCanNhan"],
        ],
      },
      // payload bắt buộc THEO KIND (đếm 100% trong 30 ngày): can-cao-tang bọc
      // {code, data}; quy-can trả {data, meta} — khai chung "code" cho mọi kind
      // là sai (đã làm (2)/(2b) đỏ trên bản quỹ căn)
      payloadBatBuoc: {
        "danh-muc": ["code", "data"], toa: ["code", "data"], tang: ["code", "data"], "khu-thap-tang": ["code", "data"],
        "can-thap-tang": ["code", "data", "meta"],
        "can-cao-tang": ["code", "data"],
        "quy-can": ["data", "meta"],
      },
      // BT4 lần 2 (B.3, MỞ LẠI 2512-9): payload null hợp lệ KHI meta.loi là chữ khác
      // rỗng — luật nằm TRONG bảng khuôn (đừng cứng ở kiem.mjs; P1 soát 25/12);
      // version 15 giữ bắt buộc
      payloadNullQuaLoi: { "16": { "quy-can": ["loi"] } },
    },

    "s10-bang-hang": {
      ma: "S10",
      city: "vn",
      schemaVersions: [4, 8], // 8 hiện hành (DA29); snapshot 10/11 mang 4 — cùng hình dạng
      kinds: ["stock_table", "project_tree"],
      metaBatBuoc: {
        // 2012-4 lần 6: đếm 100% theo version+mốc — bản v4 đầu tháng 11 chưa có
        // nhãn dự án (mỗi mốc thêm trường), chỉ bốn trường này có mọi bản
        stock_table: ["endpoint", "request", "rows"],
        project_tree: ["from"],
      },
      payloadBatBuoc: {
        stock_table: tenTruong("s10-bang-hang", "stock_table", "payload"),
        project_tree: tenTruong("s10-bang-hang", "project_tree", "payload"),
      },
      // (không khai một-trong-hai: bộ khai mở rộng chứa trọn bộ gốc — luật thừa,
      // bỏ theo 2012-4 lần 5 điểm 1; meta bắt buộc xét theo metaBatBuoc như thường)
    },

    "s16-thuoc-tinh": {
      ma: "S16",
      city: "vn",
      schemaVersions: [14], // 14 thuộc tính căn (ghim); bản nháp 12 nằm ở thư mục GĐ1, thuộc danh sách không thu
      kinds: ["mngt-can-chi-tiet"],
      metaBatBuoc: {
        "mngt-can-chi-tiet": ["duAn", "khu", "toa"],
      },
      // đếm trên 107.047 bản ghi cùng loại ở thư mục GĐ1 (18–27/11); thư mục hiện hành mới có một bản 0 bản ghi
      payloadBatBuoc: { "mngt-can-chi-tiet": tenTruong("s16-thuoc-tinh", "mngt-can-chi-tiet", "payload") },
    },
  },

  // Nguồn KHÔNG có trong bảng: s07-danh-muc (Mạnh chốt ngừng hẳn 04/12,
  // claudedp-0312-33) — không phải nguồn đang thu.

  // Danh sách KHÔNG THU (claudedp-2112-5 + 1112-3). Khoá sNN-… khớp ĐÚNG tên thư mục; khoá «S05» khớp mã sổ của thư mục chưa có trong bảng.
  // Chỉ miễn cho bản tới hết `ngayCuoi`: nguồn thu lại thì bản mới HỎNG, tới khi có người khai khuôn. `null` = chưa từng có bản.
  khongThu: {
    "s07-danh-muc": { ma: "S07", lyDo: "Mạnh chốt ngừng hẳn 04/12 (claudedp-0312-33)", ngayCuoi: "2026-12-03" },
    S05: { ma: "S05", lyDo: "nguồn tạm dừng, không có snapshot trong kho", ngayCuoi: null },
    S16: { ma: "S16", lyDo: "GĐ1 cũ — đã thay bằng GĐ2 (khoá s16-thuoc-tinh)", ngayCuoi: "2026-12-01" },
    "s03-tu-lieu-drive": { ma: "S03", lyDo: "không còn lượt mới (tư liệu Drive)", ngayCuoi: "2026-11-12" },
    "s17-thua-dinh-gia": { ma: "S17", lyDo: "làn zk chuối cũ — chưa có lượt mới", ngayCuoi: "2026-11-25" },
    "s09-du-an": { ma: "S09", lyDo: "khuôn API v13 cũ — đã thay bằng s09-danh-ba v15/v16", ngayCuoi: "2026-11-13" },
    "s11-nn1-du-an": { ma: "S11", lyDo: "không còn lượt mới", ngayCuoi: "2026-11-10" },
  },
};

/** Các nguồn đang thu (thứ tự ổn định để test/probe duyệt). */
export const CAC_NGUON_DANG_THU = Object.keys(HOP_DONG.nguon);

/** Khoá là MÃ SỔ thuần ("S01") → tên thư mục thật tra qua sổ nguồn lúc chạy
 *  (docBangTen trong kiem.mjs); khoá dạng sNN-<việc> → chính nó là tên thư mục. */
export const KHOA_TRA_SO = (k) => /^S\d\d$/.test(k);
export const KHOA_SNN = (k) => /^s\d\d-/.test(k);

/** Kiểu dữ liệu hỗ trợ của bộ kiểm: iso (ISO 8601 có Z), string, number,
 *  object, array, sha256hex (64 ký tự hex), boolean. */
export const KIEU_HOP_LE = ["string", "number", "object", "array", "iso", "sha256hex", "boolean"];

/** Kiểm một giá trị khớp kiểu khai trong hợp đồng. */
export function khopKieu(giaTri, kieu) {
  if (kieu.includes("|")) return kieu.split("|").some((k) => khopKieu(giaTri, k));
  if (kieu === "any") return giaTri !== undefined;
  if (kieu === "null") return giaTri === null;
  if (kieu === "iso") return typeof giaTri === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/.test(giaTri) && !Number.isNaN(Date.parse(giaTri));
  if (kieu === "sha256hex") return typeof giaTri === "string" && /^[0-9a-f]{64}$/.test(giaTri);
  if (kieu === "array") return Array.isArray(giaTri);
  if (kieu === "object") return giaTri !== null && typeof giaTri === "object" && !Array.isArray(giaTri);
  return typeof giaTri === kieu;
}

/** Đường tệp khai trong manifest: tương đối, nằm trong bản thu (media/a.jpg được, «..», «.», đường tuyệt đối thì không). */
export const duongTepAnToan = (ten) => ten !== "" && !ten.startsWith("/") && !ten.includes("\\") && !ten.split("/").some((d) => d === "" || d === "." || d === "..");

/** Mốc của một bản thu: finishedAt, rồi startedAt, rồi ngày trong tên thư mục (lượt đứt có thể ghi null cả hai); null khi không có gì. */
export function mocCua(manifest, tenThuMuc) {
  for (const m of [manifest.finishedAt, manifest.startedAt]) if (khopKieu(m, "iso")) return m;
  return /__(\d{4}-\d\d-\d\d)T\d{6}/.exec(tenThuMuc)?.[1] ?? null;
}

/** Kind khớp khai kinds của một nguồn: mảng → nằm trong danh sách; khai
 *  `{ chua: [...] }` → chứa một trong các chuỗi VÀ còn loại đứng sau chuỗi
 *  (S02: kinds thật mang v2- ở giữa — 2012-4 lần 5: contains đúng nghĩa,
 *  chuỗi kết thúc ngay sau mẫu thì từ chối). */
export function khopKind(khai, kind) {
  const ks = khai?.kinds;
  if (Array.isArray(ks)) return ks.includes(kind);
  if (ks && Array.isArray(ks.chua)) {
    if (typeof kind !== "string") return false;
    return ks.chua.some((p) => { const i = kind.indexOf(p); return i >= 0 && kind.length > i + p.length; });
  }
  return false;
}

/** Meta bắt buộc của một kind — xét THEO schemaVersion nếu khai
 *  metaTheoVersion (vd S03 v1 chưa có trường kev), không thì khai thường. */
export function metaBatBuocCua(khai, kind, version) {
  // khai theo version chỉ GHI ĐÈ kind mà nó khai — kind không nêu thì rơi khai chung
  const tvKind = khai.metaTheoVersion?.[String(version)]?.[kind];
  if (tvKind !== undefined) return tvKind;
  const tvSao = khai.metaTheoVersion?.[String(version)]?.["*"];
  if (tvSao !== undefined) return tvSao;
  const b = khai.metaBatBuoc ?? {};
  if (b[kind] !== undefined) return b[kind];
  if (b["*"] !== undefined) return b["*"];
  return null; // không khai theo kind — meta tuỳ chọn (khuôn chung đã kiểm)
}

/** Bản (mốc của mocCua) có nằm ngoài khuôn khai rõ của (nguồn, version)?
 *  Khuôn ngoaiKhuon ghi lý do + khoảng ngày — bộ kiểm và ca đầu-cuối bỏ qua. */
export function ngoaiKhuon(khai, version, moc) {
  const o = khai?.ngoaiKhuon?.[String(version)];
  if (!o) return null;
  const ngay = String(moc ?? "").slice(0, 10);
  if (ngay >= o.tuNgay && ngay <= o.denNgay) return o.lyDo;
  return null;
}

/** Khuôn riêng của một bản ghi: các trường bắt buộc ở meta, payload và kiểu của chúng — một nơi quyết theo khoá nguồn, loại bản ghi,
 *  schemaVersion, nhánh theo meta (S08) và loại lượt (coverage.loai). */
export function khuonCua(khoa, { kind, version, loai, meta }) {
  const khai = HOP_DONG.nguon[khoa];
  const rieng = khai.khuonTheoLoai?.[loai];
  const nh = rieng ? null : khai.nhanhTheoMeta?.[kind];
  const nhanh = nh?.nhanh[meta?.[nh.truong]];
  const bang = KIEU_TRUONG[khoa] ?? {};
  const kieuBang = (rieng ? bang[loai] : bang[`${kind}@${version}`] ?? bang[nhanh ?? kind] ?? bang["*"]) ?? {};
  const kieu = (nhom) => Object.fromEntries(Object.entries(kieuBang[nhom] ?? {}).flatMap(([k, ds]) => ds.map((t) => [t, k])));
  return {
    khongKind: rieng?.khongKind === true && kind === undefined,
    meta: (rieng ? rieng.metaBatBuoc : metaBatBuocCua(khai, kind, version)) ?? [],
    payload: (rieng ? rieng.payloadBatBuoc
      : nhanh ? tenTruong(khoa, nhanh, "payload")
        : khai.payloadBatBuocTheoVersion?.[String(version)]?.[kind] ?? khai.payloadBatBuoc?.[kind] ?? khai.payloadBatBuoc?.["*"]) ?? [],
    kieuMeta: kieu("meta"), kieuPayload: kieu("payload"),
  };
}

/** Dòng «không thu» của một thư mục nguồn ngoài bảng; null khi không có dòng nào. */
export function khongThuCua(ten, bangTen) {
  return HOP_DONG.khongThu[ten] ?? (KHOA_SNN(ten) && ten in HOP_DONG.nguon ? null : khoaMa(bangTen?.get(ten))) ?? null;
}
const khoaMa = (ma) => (ma && KHOA_TRA_SO(ma) ? HOP_DONG.khongThu[ma] ?? null : null);
/** Bản có mốc `moc` còn được miễn theo dòng «không thu» ấy không. */
export const conMien = (dong, moc) => dong.ngayCuoi !== null && Boolean(moc) && moc.slice(0, 10) <= dong.ngayCuoi;
