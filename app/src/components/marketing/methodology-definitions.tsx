import { COST_DEFAULTS, LT_TAX_PCT } from "@/lib/yield";
import type { Definition } from "./definition-grid";

// Nội dung trang Phương pháp (/methodology) — tách khỏi page.tsx để test đọc đúng mảng trang hiển thị
// (page.tsx chỉ được export metadata + default).

const pct = (v: number) => `${Math.round(v * 100)}%`;

export const METRICS: Definition[] = [
  {
    id: "lich-tuong-lai",
    question: "Số liệu tính trên khoảng thời gian nào?",
    answer:
      "Trên lịch đặt phòng của các tháng TỚI, tính từ ngày quét. Tháng gần đã có nhiều đêm được đặt; tháng xa còn ít, vì khách chưa đặt tới. Vì vậy công suất của các tháng xa thấp hơn thực tế — không có nghĩa là thị trường yếu. Chúng tôi chưa có lịch sử nhiều năm nên chưa so với cùng kỳ năm trước và chưa tính mùa vụ.",
  },
  {
    id: "da-dat",
    question: "Thế nào là một đêm “đã đặt”?",
    answer:
      "Đêm mà lịch trên nền tảng không còn cho đặt. Con số này có thể gồm cả đêm chủ nhà tự khoá lịch, nên công suất là cận trên của số đêm có khách thật.",
  },
  {
    id: "cong-suat",
    question: "Công suất (occupancy)",
    answer: "Đêm đã đặt ÷ (đêm đã đặt + đêm còn trống). Khi gộp nhiều tháng hoặc nhiều listing, chúng tôi gộp theo số đêm chứ không lấy trung bình các tháng.",
  },
  {
    id: "adr",
    question: "Giá phòng (ADR)",
    answer:
      "Doanh thu ÷ đêm đã đặt. Doanh thu ở đây là giá NIÊM YẾT của đêm, chưa trừ giảm giá, chưa gồm phí dọn dẹp và phí dịch vụ của nền tảng. Khi một khu vực có đêm đặt nhưng chưa thu được giá, ADR hiển thị là “—”, không phải 0.",
  },
  {
    id: "revpar",
    question: "RevPAR",
    answer: "Doanh thu ÷ tổng đêm khả dụng (đã đặt + còn trống). Gộp cả giá lẫn công suất vào một số — chỉ số mặc định để xếp hạng phường.",
  },
  {
    id: "listing",
    question: "Listing hoạt động",
    answer: "Số listing có lịch trong tháng đông nhất của cửa sổ dữ liệu.",
  },
  {
    id: "phan-vi",
    question: "Các bậc màu và nhãn “Nhóm đầu / Khá / Trung bình / Thấp”",
    answer:
      "Theo phân vị p30, p60, p90 của các khu vực cùng cấp (phường cùng thị trường, hoặc listing cùng phường). Bản đồ và thanh trong bảng xếp hạng dùng cùng 4 bậc. Bảng xếp hạng chỉ tính khu vực có từ 5 listing trở lên — một hai listing cho số quá cực đoan.",
  },
];

export const YIELD: Definition[] = [
  {
    id: "doanh-thu-mot-can",
    question: "Doanh thu ngắn hạn của một căn được ước tính thế nào?",
    answer:
      "Lấy các listing so sánh: cùng phường và cùng số phòng ngủ (cần ít nhất 5); không đủ thì lấy cả thị trường cùng số phòng ngủ; vẫn không đủ thì lấy cả thị trường. Với mỗi listing: giá niêm yết × công suất 90 đêm đầu của lịch × 365. Kết quả là trung vị, kèm khoảng p25–p75. Diện tích không ảnh hưởng doanh thu vì nền tảng không công bố diện tích.",
  },
  {
    id: "chi-phi",
    question: "Chi phí mặc định gồm những gì?",
    answer: `Phí quản lý ${pct(COST_DEFAULTS.mgmtPct)} doanh thu, phí nền tảng ${pct(COST_DEFAULTS.platformPct)}, thuế ${pct(COST_DEFAULTS.taxPct)} (tham khảo: hộ kinh doanh dịch vụ lưu trú 5% GTGT + 2% TNCN), chi phí cố định ${COST_DEFAULTS.fixedMonthly / 1e6} triệu ₫/tháng, nội thất ban đầu ${COST_DEFAULTS.setupCost / 1e6} triệu ₫. Tất cả sửa được trên form — đây là giả định, không phải số đo.`,
  },
  {
    id: "dai-han",
    question: "So với cho thuê dài hạn thế nào?",
    answer: `Giá thuê dài hạn trung vị của phường, trừ thuế ${pct(LT_TAX_PCT)} (tham khảo: cho thuê tài sản 5% GTGT + 5% TNCN). Mốc “ngang thuê dài hạn” trên biểu đồ là biên lợi nhuận mà ngắn hạn cần đạt để thu nhập ròng bằng thuê dài hạn.`,
  },
  {
    id: "do-tin-cay",
    question: "Độ tin cậy Cao / Trung bình / Thấp nghĩa là gì?",
    answer:
      "Cao: ≥ 10 listing cùng phường, cùng số phòng ngủ, giá không quá phân tán. Trung bình: ≥ 5 listing (có thể đã lùi về cả thị trường). Thấp: phải lấy cả thị trường bất kể số phòng ngủ.",
  },
];

// Đích của lời giải thích trên thẻ tin (components/listing/offer-label-help.tsx): đổi id ở đây thì đổi cả bên đó.
export const OFFER_LABELS: Definition[] = [
  {
    id: "chua-xac-minh",
    question: "Nhãn “Chưa xác minh” trên thẻ tin",
    answer:
      "Tin đến từ nhóm cộng đồng và chưa được đối chiếu với nguồn khác. Tin vẫn được hiện để bạn thấy nhiều lựa chọn hơn; giá, diện tích và vị trí cần được bạn tự kiểm trước khi quyết định.",
  },
  {
    id: "so-chua-xac-minh",
    question: "Nhãn “Chưa xác minh” cạnh số điện thoại",
    answer:
      "Số không lấy trực tiếp từ chính tin đó: suy từ tin hoặc bài khác của cùng tài khoản, hoặc chưa đủ bằng chứng. Bạn vẫn xem được số; khi gọi, hãy hỏi lại có đúng người đăng tin không.",
  },
  {
    id: "gia-tot",
    question: "Nhãn “Giá tốt”, “Chưa xác minh” và “Cần xác minh” trên căn giá tốt",
    answer:
      "Máy chấm từ tin rao: giá nằm trong 20% thấp nhất của các căn cùng dự án, cùng loại hình, và thấp hơn trung vị nhóm từ 5%; nhóm so sánh có từ 10 căn. Dòng “So với N căn ở … · thấp hơn trung vị X%” cho biết nhóm và mức chênh; vế “độ tin cậy” theo số căn đem so, ba mức: thấp khi dưới 20 căn, trung bình từ 20 căn, cao từ 50 căn. Mọi căn giá tốt đều mang “Chưa xác minh” vì đội chưa gọi người bán. Căn rẻ hơn trung vị quá 35% mang thêm “Cần xác minh” và đứng cuối danh sách; rẻ quá 50% thì không mang nhãn. Đây là chỉ số của tin rao, không phải giá giao dịch.",
  },
  {
    id: "the-khong-nhan",
    question: "Thẻ không có nhãn nghĩa là gì?",
    answer:
      "Tin không thuộc diện gắn nhãn ở trên, không có nghĩa là đã được kiểm chứng. Chúng tôi chưa kiểm tra từng tin; mọi thông tin trên thẻ vẫn là điều người đăng rao.",
  },
];

export const SOURCES: Definition[] = [
  {
    id: "thu-ngan-han",
    question: "Listing thuê ngắn hạn (tự thu thập)",
    answer:
      "Hà Nội và TP. Hồ Chí Minh: collector duyệt tìm kiếm trên nền tảng thuê ngắn hạn bằng trình duyệt thật rồi đọc lịch và giá của từng listing, chạy định kỳ. Mỗi lần quét chỉ thấy một phần thị trường, nên số listing “mới” là mới xuất hiện trong kết quả, không hẳn mới đăng.",
  },
  {
    id: "ranh-gioi",
    question: "Ranh giới phường",
    answer: "Từ OpenStreetMap (đơn vị hành chính sau sáp nhập 2025). Listing được gán vào phường theo toạ độ.",
  },
  {
    id: "gia-rao",
    question: "Giá bán và giá thuê dài hạn",
    answer:
      "Trung vị giá rao của tin bán, tin thuê thật theo phường, từ 3 tin trở lên, chưa phủ mọi thị trường. Đây là giá rao, chưa phải giá giao dịch. Tin từ nhóm cộng đồng chưa đối chiếu với nguồn khác mang nhãn “Chưa xác minh”.",
  },
  {
    id: "hieu-chuan",
    question: "Có dùng nguồn tham chiếu trả phí không?",
    answer:
      "Chỉ nội bộ, để đối chiếu và hiệu chuẩn phương pháp. Số của nguồn này không hiển thị trên các trang dành cho nhà đầu tư.",
  },
];
