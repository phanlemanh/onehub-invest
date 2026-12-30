---
slug: bieu-do-chuan-dau-ra-theo-ngay
at: 2026-12-26T05:16:40Z
verdict: findings
p0: 0
p1: 7
p2: 3
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | design, evals | Chưa nói máy chủ biết nguồn tạm dừng bằng cách nào | Câu đọc vỡ trên máy chủ, hoặc nguồn đã dừng còn hình tới 7 ngày | E7 ca tạm dừng, E8 DB thiếu sổ nguồn | fixed: chỉ hiện nguồn có dòng ở ngày đo mới nhất |
| P1 | contract, design | Thiếu ca bước đo đã đứng | Đo hỏng 3 ngày mà nhãn vẫn ghi đạt cả bốn chuẩn | E7 hai ca 3 ngày và 10 ngày | fixed: giữ hình, ghi «Chưa đo từ ngày …», thêm vào AC-7 |
| P1 | design | Luật trống hay 0 không áp được cho ngày cũ và mơ hồ với S02 | S03 đứt một ngày trong quá khứ hiện trống thay vì 0 | E3 thêm ngày cũ, S02, nguồn không có mức | fixed: xếp nhịp một lần cho mỗi nguồn theo dòng mới nhất, áp mọi ngày |
| P1 | design, evals | Hàm gộp của BT21 chỉ bảy ngày và ghi 0 cho tệp hỏng | Một bản hỏng làm mất cột 110 nghìn tin của S06, hoặc cộng thiếu mà không báo | E5 ca hỏng một phần | fixed: viết phần gộp riêng, giữ tổng đọc được kèm số bản hỏng |
| P1 | evals | Phép đo máy thu không mở trang thật và không có chiều đỏ | Khối chưa gắn vào trang mà vẫn in 7 trên 7 | E10 lấy HTML hai trang, chiều đỏ 6 trên 7 | fixed: viết lại E10 |
| P1 | design, evals | Chưa khớp ba dạng thiếu mức của C2 | Nguồn chưa khai trần bị ghi là không có trần; mức chưa duyệt bị kẻ | E2 ba dạng, mỗi dạng một câu | fixed: chỉ kẻ mức đã duyệt |
| P1 | contract | Không nêu hồ sơ khác bị cũ | Tới lúc gộp mới biết BT21 và C2 phải ghim lại | Lưới trước gộp ở bước kế hoạch | fixed: dời lệnh mới ra ngoài thư mục của BT21, ghi vào Notes |
| P2 | evals | Phép soát S02 bỏ sót cách in số và API | Số S02 in kiểu 987.654 lọt vào trang mà phép đo vẫn xanh | E6 ba cách in và thân API | fixed: sửa E6, ghi khối không vào API |
| P2 | design | Một ngày trên trục ghép từ hai dòng đo | Lỡ một ngày đo thì cột ngày trước trống, trông như không thu | E3 bỏ đúng một dòng | fixed: định nghĩa rõ, nhãn phân biệt chưa đo với không thu |
| P2 | evals | Phép quét số viết cứng đỏ giả; số quá cũ vẽ như số mới | Lớp chuyển động duration-200 làm phép đo đỏ | E2 ca đổi mức 200 thành 237; E4 ca số quá cũ | fixed: bỏ phép quét, thêm ca số quá cũ |
