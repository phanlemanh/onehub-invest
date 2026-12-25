---
slug: giau-ten-tho-khi-chay-dev
at: 2026-12-24T08:02:07Z
verdict: findings
p0: 1
p1: 5
p2: 2
---

Một lượt, tác tử context sạch, đọc hồ sơ và mã nguồn (kể cả mã React đi kèm Next), không chạy app hay DB. Các sửa sau lượt này chưa được soát lại.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract AC-1, AC-2; evals E1, E3, E7 | Dấu riêng của trang không chứng tên giả đã được nạp ở trang ấy; chỉ đòi 2 trong 15 trang lọt trước vòng | React chỉ gửi khoảng mười đối tượng đầu, 13 trang ra số 0 rỗng mà lệnh vẫn đạt | Từng lượt mở phải lọt ở mã trước vòng, hoặc khai lý do | fixed: AC-2 đòi từng lượt phải lọt, tối đa 3 lượt khai lý do; dấu đặt cùng ô với tên giả |
| P1 | contract AC-1; evals E1 | Danh sách tên đi qua props của sáu component trang Người; chỉ đo trạng thái mở đầu | Mở ngăn hồ sơ người thì cả bảng tên xuống trình duyệt, lệnh vẫn báo 0 | Thêm lượt mở ngăn, người đã gộp, bấm liên kết, gọi lệnh máy chủ | fixed: thêm AC-7 giấu tên trong danh sách; 19 lượt mở; tài khoản đo là admin |
| P1 | contract AC-5, Context | Trang Gắn nhãn và Dòng chảy dữ liệu hiện nguyên chữ bài, ở cả bản sản xuất | Cấy tên giả vào chữ bài thì phép đo đỏ mãi vì lỗi có sẵn | Che thêm hoặc loại có tên ô | fixed: ghi ở Out of scope, đề nghị hàng riêng, dữ liệu thử không cấy vào các ô ấy |
| P1 | evals E1, E2, E4, E7 | Paths thiếu cấu hình Next và tệp trang | Ai bật cờ kênh gỡ lỗi thì hồ sơ vẫn được coi là mới | Thêm các tệp ấy | fixed: thêm next.config.ts, package.json, components/ops/people; tệp trang bị sửa thêm lúc thi công |
| P1 | evals E5 | Lần theo import mà chỉ khai thư mục app | Component mới gọi hàm nạp, hồ sơ không cũ | Thêm lib và components | fixed: thêm hai vùng |
| P1 | contract AC-3, Out of scope | Trang đọc định danh nguồn bằng câu riêng thì AC-3 không bắt | Trang mới tự đưa chữ thô qua props, không ai đo | Nói đúng phần được hưởng | fixed: sửa Out of scope, ghi giới hạn ở Notes |
| P2 | evals E6 | Chưa nêu tệp React nào | Ca đọc nhầm bản React khác, nâng Next vẫn xanh | Lấy đường dẫn qua tệp chọn bản của Next | fixed: E6 nêu tệp; E1 đòi nhật ký có đúng một lần chặn |
| P2 | evals E4 | Trần 5 chỗ chữ giờ dễ đỏ oan | Trang chủ Ops có nhiều ô tuổi dữ liệu | Chỉ đếm chỗ khác thật | fixed: chỉ đếm chỗ khác giữa hai bản |
