// job-theo-lich.mjs — BT6 so-luot-chay-moi-job: mọi lịch của máy thu. Có sổ thì ở MUC (mục S06 của BT5 nằm ở job.mjs), chưa in giờ từng bước thì ở CHUA_IN.
// Chữ mang tên nguồn thật chỉ ghi băm, dạng "sha256:<64 hex>": nhãn lịch, tên trong dòng ghim, tên bước. `ten` là tên in ra màn hình.
// `steps` bằng dãy bước của tệp bọc, ca SLM-AC-7 đỏ khi lệch. `oldSteps`: chuỗi trước lần thêm bước gần nhất, chỉ tính cho lượt đứng trước lần
// đầu bước mới xuất hiện. Tệp bọc thêm bước thì cùng PR: chép `steps` đang có vào `oldSteps`, rồi mới sửa `steps` và dạng ngắn nào cũng chạy bước
// ấy; quên thì lượt trọn chuỗi cũ hiện «dở» (BT35). `shortForms`: dãy ngắn hơn mà tệp bọc vẫn coi là xong. `dauKet`: chữ mở đầu của dòng tệp bọc in khi bỏ phần còn lại của
// chuỗi; dạng ngắn trùng đoạn đầu của chuỗi dài hơn chỉ kết khi có dòng ấy đứng sau (BT33).
import { JOBS } from "./job.mjs";

const TAC_VU_S03 = "sha256:0cf291462b343e519e0576d0dcf4594628c345f8f096260423385d76562c8f07";
const TRANSFORM_S03 = "sha256:67449d2022932d34eaee90884745827c9dd4d84a854e948b310882f7bc78d90a";
const BUOC_S03 = ["truoc-lan-claude", TRANSFORM_S03, "phuong-tu-du-an", "transform-media", "refresh-bait-gap", "xep-hang-gia", "day-rieng"];
const BUOC_S03_CU = BUOC_S03.filter((b) => b !== "day-rieng");
const BUOC_DEM = ["doc-gop-hang-ngay", "enrich-run"];
// PL22: day-rieng có ở mọi lượt (công tắc `s03:lan-nhanh` chưa là day thì là lệnh rỗng). Công tắc bật thì lượt nhanh để ba bước ảnh, giá mồi, hạng
// giá cho nhịp 15 phút.
const S03_BAT = [...BUOC_S03.slice(0, 3), "day-rieng"];

export const THEO_LICH = [
  {
    schedule: "cloud-sync", ten: "cloud-sync", label: "com.oneinvest.cloud-sync", job: "cloud-sync", source: null,
    steps: ["ha-bung-het-han", "sync-cloud", "refresh-data-flow", "push-ops-facts",
      "trang-thai-chao", "bac-du-lieu", "do-danh-ba-sdt", "do-the-duyet", "mau-soat-cuon-chieu", "do-hang-ngay", "do-lam-giau"],
    // Dấu bước phụ còn mới: chỉ đẩy dữ liệu. Tác vụ đo riêng còn mới: bỏ bảy bước đo.
    shortForms: [["sync-cloud"], ["ha-bung-het-han", "sync-cloud", "refresh-data-flow", "push-ops-facts"]],
    dauKet: "bước đo: ",
  },
  {
    schedule: "s03-nap-15phut", ten: "s03-nap-15phut", label: "com.oneinvest.s03-nap-15phut", job: TAC_VU_S03, source: "S03",
    steps: BUOC_S03, oldSteps: BUOC_S03_CU, shortForms: [S03_BAT],
  },
  {
    schedule: "s03-nap-dem", ten: "s03-nap-dem", label: "sha256:835624ebfae1c278846ec8df8433539db9e93bbe6bc942bc4b4a460575fd57d1", job: TAC_VU_S03, source: "S03",
    steps: [...BUOC_S03, ...BUOC_DEM], oldSteps: [...BUOC_S03_CU, ...BUOC_DEM],
  },
  {
    // Tác vụ con chạy trong lượt đêm, in vào cùng log.
    schedule: "s03-nap-dem", ten: "s03-nap-dem/doc-gop", label: "sha256:835624ebfae1c278846ec8df8433539db9e93bbe6bc942bc4b4a460575fd57d1", job: "doc-gop-hang-ngay", source: "S03",
    steps: ["hom-qua", "hom-kia"],
  },
  {
    schedule: "nap-s05", ten: "nap-s05", label: "sha256:e1cf5c2309c1a87de193fd13aff8bf6fc27b39fbe628e650695396c5db303972", job: "sha256:4432b6ded430f24ea71258d3d49dadc498514aefefcbc098866e734b1dd2943e", source: "S05",
    steps: [
      "sha256:42702b3421f0b7a2fbf620ac18d85537b643ebb4bdc387b386f22870d58fc0c8",
      "sha256:2ab701e85046f5ae10bcc4c99b57281fc127d412001e807f78a1326337dd8054",
      "refresh-bait-gap",
      "xep-hang-gia",
    ],
  },
  { schedule: "so-luot-chay", ten: "so-luot-chay", label: "com.oneinvest.so-luot-chay", job: "so-luot-chay", source: null, steps: ["nap"] },
  {
    // Bản dựng thường đã có nên bước dựng không chạy. Vòng xoay hết thị trường thì tệp bọc dừng sau chon-vung: không khai thành dạng ngắn, vì lượt
    // bị giết giữa lúc thu cũng để lại đúng dãy ấy; ca này hiện «dở» (0 trong 65 lượt tới 23/12).
    schedule: "s02-ngay", ten: "s02-ngay", label: "sha256:fd666e773997209b2b3558cc92df0c424d975dd43bafcf7dd6c6550e290cda19", job: "s02-ngay", source: "S02",
    steps: ["dung", "chon-vung", "thu", "transform", "do-phu"],
    shortForms: [["chon-vung", "thu", "transform", "do-phu"]],
  },
  { schedule: "collector", ten: "collector", label: "com.oneinvest.collector", job: "collector", source: "S01", steps: ["thu-tuan"] },
  { schedule: "smoke", ten: "smoke", label: "com.oneinvest.smoke", job: "smoke", source: "S01", steps: ["thu-br"] },
  { schedule: "s08-danh-muc", ten: "s08-danh-muc", label: "com.oneinvest.s08-danh-muc", job: "s08-danh-muc", source: "S08", steps: ["thu", "nap"] },
  {
    // Nhịp không có việc không in dòng nào, nên sổ chỉ đếm nhịp có nạp hoặc có lỗi. Dãy này đúng cho MỘT vùng (mặc định của tệp bọc): mở thêm
    // vùng thì ba bước thu, chon-nap, nap lặp theo vùng và sổ tách mỗi vùng thành một lượt.
    schedule: "thu-duoi-s06", ten: "thu-duoi-s06", label: "com.oneinvest.thu-duoi-s06", job: "thu-duoi-s06", source: "S06",
    steps: ["cat-moc", "doc-vung", "thu", "chon-nap", "nap", "transform"],
  },
  { schedule: "thu-so-s06", ten: "thu-so-s06", label: "com.oneinvest.thu-so-s06", job: "thu-so-s06", source: "S06", steps: ["thu"] },
  // S09, S10: thu xong mà không ra bản mới thì tệp bọc thoát 0 và không nạp. Không khai dãy ["thu"] là dạng ngắn: lượt bị giết lúc nạp cũng để
  // lại đúng dãy ấy, và lượt không ra bản mới thì DB không có gì mới, nên cả hai hiện «dở».
  { schedule: "s09-danh-ba", ten: "s09-danh-ba", label: "com.oneinvest.s09-danh-ba", job: "s09-danh-ba", source: "S09", steps: ["thu", "nap"] },
  { schedule: "s10-bang-hang", ten: "s10-bang-hang", label: "com.oneinvest.s10-bang-hang", job: "s10-bang-hang", source: "S10", steps: ["thu", "nap"] },
  { schedule: "do-chi-tieu-thu", ten: "do-chi-tieu-thu", label: "com.oneinvest.do-chi-tieu-thu", job: "do-chi-tieu-thu", source: null, steps: ["do-tuoi", "do-so-luong", "do-tre", "dang"] },
  // Ba lịch sao lưu chung tệp bọc scripts/sao-luu-ssd.sh, mỗi lịch một lệnh. Lượt tự bỏ (khung giờ ưu tiên, chưa tới Chủ nhật đầu tháng, tải cao)
  // không in dòng nào nên không thành lượt. Ổ vắng thì chuỗi dừng ở kiem-o với mã khác 0.
  { schedule: "sao-luu-ssd", ten: "sao-luu-ssd", label: "com.oneinvest.sao-luu-ssd", job: "sao-luu-ssd", source: null, steps: ["cho-khoa", "kiem-o", "ban-phu", "ban-tu-lieu", "ban-chinh"] },
  { schedule: "sao-luu-ssd-kiem", ten: "sao-luu-ssd-kiem", label: "com.oneinvest.sao-luu-ssd-kiem", job: "sao-luu-ssd-kiem", source: null, steps: ["kiem-o", "kiem"] },
  { schedule: "sao-luu-ssd-kiem-db", ten: "sao-luu-ssd-kiem-db", label: "com.oneinvest.sao-luu-ssd-kiem-db", job: "sao-luu-ssd-kiem-db", source: null, steps: ["kiem-o", "kiem-db"] },
];

/** Mười chín mục của mười tám lịch có sổ. */
export const MUC = [...JOBS, ...THEO_LICH];

// Không đưa vào sổ: nổ quá dày hoặc không có lượt. Bảng job ở scripts/lib/canh-bao/job.mjs canh kết cục của chúng.
const QUA_LAUNCHD = "theo dõi qua launchd";

/** Lịch chưa đo: lý do và làn phải sửa. `running`: chạy liên tục, không có «lượt» để đếm. */
export const CHUA_IN = [
  { schedule: "s03-nhip", label: "sha256:4ec49f9c5bce601e280c0ab1866793a1d7318182236a9a688c5fea17784bd847", reason: `${QUA_LAUNCHD}, nổ 15 phút một lần`, lane: "ZCode" },
  { schedule: "s03-canh", label: "sha256:49c4f53d65e2c15d78d5b2734fe6d849b1664b0d15610b0b3b65d9e237ed4ca4", reason: `${QUA_LAUNCHD}, nổ 5 phút một lần`, lane: "ZCode" },
  { schedule: "collector-api", label: "com.oneinvest.collector-api", reason: `${QUA_LAUNCHD}, tiến trình thường trực, không có lượt`, lane: "ZCode", running: true },
  { schedule: "canh-bao-day", label: "com.oneinvest.canh-bao-day", reason: `${QUA_LAUNCHD}, nổ 5 phút một lần`, lane: "Claude" },
  { schedule: "colima-tu-len", label: "com.oneinvest.colima-tu-len", reason: `${QUA_LAUNCHD}, chạy lúc DB chưa lên`, lane: "Claude" },
  { schedule: "ops-apply", label: "com.oneinvest.ops-apply", reason: `${QUA_LAUNCHD}, nổ mỗi phút`, lane: "Claude" },
];
