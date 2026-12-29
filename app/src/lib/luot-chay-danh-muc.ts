/**
 * BT6b xem lượt chạy trên Ops: nhãn tiếng Việt cho mọi tác vụ của máy thu. Bên khai gốc là pipeline/so-luot-chay/job.mjs và
 * job-theo-lich.mjs; ca LCO-AC-6 đỏ khi hai bên lệch. Chữ mang tên nguồn thật chỉ ghi băm «sha256:…», như bên khai gốc.
 * Bước hay tác vụ không có trong đây hiện «chưa có nhãn»: không bao giờ in tên thô, vì tên thô có thể mang tên nguồn.
 */
export type BuocKhai = readonly [khoa: string, nhan: string]
export type TacVuKhai = { id: string; schedule: string; job: string; nguon: string | null; ten: string; buoc: readonly BuocKhai[] }
export type LyDoChuaDo = "chua-ghi-gio" | "canh-rieng" | "khi-can" | "lien-tuc"
export type ChuaDoKhai = { schedule: string; nguon: string | null; ten: string; lyDo: LyDoChuaDo }

const LECH_GIA: BuocKhai = ["refresh-bait-gap", "Tính lệch giá"]
const HANG_GIA: BuocKhai = ["xep-hang-gia", "Xếp hạng giá"]
const ANH: BuocKhai = ["transform-media", "Dựng ảnh, phim"]
const KIEM_O: BuocKhai = ["kiem-o", "Kiểm ổ sao lưu"]

const JOB_S03 = "sha256:0cf291462b343e519e0576d0dcf4594628c345f8f096260423385d76562c8f07"
const NAP_S03: readonly BuocKhai[] = [
  ["truoc-lan-claude", "Nạp bài và hồ sơ"],
  ["sha256:67449d2022932d34eaee90884745827c9dd4d84a854e948b310882f7bc78d90a", "Chuyển bài thành tin"],
  ["phuong-tu-du-an", "Suy phường từ dự án"],
  ANH,
  LECH_GIA,
  HANG_GIA,
  ["day-rieng", "Đẩy tin mới lên máy chủ"],
]

export const TAC_VU: readonly TacVuKhai[] = [
  { id: "collector", schedule: "collector", job: "collector", nguon: "S01", ten: "Thu hằng tuần", buoc: [["thu-tuan", "Thu lượt tuần"]] },
  { id: "smoke", schedule: "smoke", job: "smoke", nguon: "S01", ten: "Thử nhanh", buoc: [["thu-br", "Thu thử một trang"]] },
  {
    id: "s02-ngay", schedule: "s02-ngay", job: "s02-ngay", nguon: "S02", ten: "Thu hằng ngày",
    buoc: [["dung", "Dựng bộ thu"], ["chon-vung", "Chọn vùng"], ["thu", "Thu số"], ["transform", "Chuyển dữ liệu"], ["do-phu", "Đo độ phủ"]],
  },
  { id: "s03-nap-15phut", schedule: "s03-nap-15phut", job: JOB_S03, nguon: "S03", ten: "Nạp 15 phút", buoc: NAP_S03 },
  {
    id: "s03-nap-dem", schedule: "s03-nap-dem", job: JOB_S03, nguon: "S03", ten: "Nạp đêm",
    buoc: [...NAP_S03, ["doc-gop-hang-ngay", "Đọc gộp"], ["enrich-run", "Làm giàu"]],
  },
  { id: "s03-doc-gop", schedule: "s03-nap-dem", job: "doc-gop-hang-ngay", nguon: "S03", ten: "Đọc gộp trong lượt đêm", buoc: [["hom-qua", "Bài hôm qua"], ["hom-kia", "Bài hôm kia"]] },
  {
    id: "nap-s05", schedule: "nap-s05", job: "sha256:4432b6ded430f24ea71258d3d49dadc498514aefefcbc098866e734b1dd2943e", nguon: "S05", ten: "Thu và nạp",
    buoc: [
      ["sha256:42702b3421f0b7a2fbf620ac18d85537b643ebb4bdc387b386f22870d58fc0c8", "Thu bài"],
      ["sha256:2ab701e85046f5ae10bcc4c99b57281fc127d412001e807f78a1326337dd8054", "Chuyển bài thành tin"],
      LECH_GIA,
      HANG_GIA,
    ],
  },
  {
    id: "s06-ngay", schedule: "s06-ngay", job: "sha256:6ecd45201c823483f6b3420128b8a12f72074edaa92408fb61c0a29c79ac83ae", nguon: "S06", ten: "Chế biến hằng ngày",
    buoc: [["sha256:b50732deb7e74206bb3f7228d0b188049d42eeed4f9e2daf0ba27b16f83dc6ff", "Chuyển thành tin"], ANH, LECH_GIA, ["resolve-properties", "Nối tin vào căn"], HANG_GIA],
  },
  {
    id: "thu-duoi-s06", schedule: "thu-duoi-s06", job: "thu-duoi-s06", nguon: "S06", ten: "Thu đuôi",
    buoc: [["cat-moc", "Cắt mốc"], ["doc-vung", "Đọc vùng"], ["thu", "Thu tin"], ["chon-nap", "Chọn phần nạp"], ["nap", "Nạp tin"], ["transform", "Chuyển thành tin"]],
  },
  { id: "thu-so-s06", schedule: "thu-so-s06", job: "thu-so-s06", nguon: "S06", ten: "Thu số", buoc: [["thu", "Thu số điện thoại"]] },
  { id: "s08-danh-muc", schedule: "s08-danh-muc", job: "s08-danh-muc", nguon: "S08", ten: "Thu danh mục", buoc: [["thu", "Thu danh mục"], ["nap", "Nạp danh mục"]] },
  { id: "s09-danh-ba", schedule: "s09-danh-ba", job: "s09-danh-ba", nguon: "S09", ten: "Thu danh bạ", buoc: [["thu", "Thu danh bạ"], ["nap", "Nạp danh bạ"]] },
  { id: "s10-bang-hang", schedule: "s10-bang-hang", job: "s10-bang-hang", nguon: "S10", ten: "Thu bảng hàng", buoc: [["thu", "Thu bảng hàng"], ["nap", "Nạp bảng hàng"]] },
  {
    id: "cloud-sync", schedule: "cloud-sync", job: "cloud-sync", nguon: null, ten: "Đồng bộ máy chủ",
    buoc: [
      ["ha-bung-het-han", "Hạ nhịp Bùng hết hạn"],
      ["sync-cloud", "Đẩy dữ liệu lên máy chủ"],
      ["refresh-data-flow", "Tính Dòng chảy dữ liệu"],
      ["push-ops-facts", "Đẩy bản tin Ops"],
      ["trang-thai-chao", "Cập nhật trạng thái chào"],
      ["bac-du-lieu", "Tính bậc dữ liệu"],
      ["do-danh-ba-sdt", "Đo danh bạ SĐT"],
      ["do-the-duyet", "Đo thẻ duyệt"],
      ["mau-soat-cuon-chieu", "Rút mẫu soát"],
      ["do-hang-ngay", "Đo hằng ngày"],
      ["do-lam-giau", "Đo làm giàu"],
    ],
  },
  { id: "so-luot-chay", schedule: "so-luot-chay", job: "so-luot-chay", nguon: null, ten: "Nạp sổ lượt chạy", buoc: [["nap", "Nạp sổ"]] },
  {
    id: "do-chi-tieu-thu", schedule: "do-chi-tieu-thu", job: "do-chi-tieu-thu", nguon: null, ten: "Đo chỉ tiêu thu",
    buoc: [["do-tuoi", "Đo độ tươi"], ["do-so-luong", "Đo số lượng"], ["do-tre", "Đo độ trễ"], ["dang", "Đăng kết quả"]],
  },
  {
    id: "sao-luu-ssd", schedule: "sao-luu-ssd", job: "sao-luu-ssd", nguon: null, ten: "Sao lưu ổ ngoài",
    buoc: [["cho-khoa", "Chờ khoá chấm"], KIEM_O, ["ban-phu", "Chép bản phụ"], ["ban-tu-lieu", "Chép tư liệu gốc"], ["ban-chinh", "Chép bản chính"]],
  },
  { id: "sao-luu-ssd-kiem", schedule: "sao-luu-ssd-kiem", job: "sao-luu-ssd-kiem", nguon: null, ten: "Kiểm bản sao lưu", buoc: [KIEM_O, ["kiem", "Khôi phục thử"]] },
  { id: "sao-luu-ssd-kiem-db", schedule: "sao-luu-ssd-kiem-db", job: "sao-luu-ssd-kiem-db", nguon: null, ten: "Kiểm bản sao lưu cơ sở dữ liệu", buoc: [KIEM_O, ["kiem-db", "Khôi phục cơ sở dữ liệu"]] },
]

export const CHUA_DO: readonly ChuaDoKhai[] = [
  { schedule: "s03-nhip", nguon: "S03", ten: "Kiểm nhịp kênh", lyDo: "canh-rieng" },
  { schedule: "s03-canh", nguon: "S03", ten: "Bộ canh", lyDo: "canh-rieng" },
  { schedule: "collector-api", nguon: null, ten: "Cổng nhận tin", lyDo: "lien-tuc" },
  { schedule: "canh-bao-day", nguon: null, ten: "Cảnh báo dây", lyDo: "canh-rieng" },
  { schedule: "colima-tu-len", nguon: null, ten: "Bật cơ sở dữ liệu khi khởi động", lyDo: "khi-can" },
  { schedule: "ops-apply", nguon: null, ten: "Áp lệnh Ops", lyDo: "canh-rieng" },
]
