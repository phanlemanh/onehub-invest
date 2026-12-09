---
slug: canh-bao-day-kho-rieng-nhan
at: 2026-12-06T07:50:00Z
verdict: findings
p0: 1
p1: 3
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract | Sổ d-4 tự đổi ngưỡng «đẩy commit bị từ chối» thành phép gửi dispatch, trong khi lối đo trực tiếp hơn vẫn sống (tạo blob qua API, không để lại nhánh) [data-api-han-muc-ngay#F1] [ghi-suy-ra-tu-quy-uoc-nhom#F1] | Mạnh ký và tin ngưỡng được đo nguyên văn; thật ra chỉ đo phép thay thế, đúng khi luật quyền dispatch trùng luật ghi Contents | Thêm lời gọi tạo blob ở kho điều phối, mong 404 hoặc 403, ô đỏ «ghi được nội dung kho điều phối» | fixed: lời gọi 3 POST git/blobs vào bảng §2.1 thiết kế, AC-3, E3; dòng sổ d-20261206T073659Z-15 thay d-4 |
| P1 | contract | Ngưỡng «token cũ đã thu hồi» đo bằng phép thử chạy trên token mới, nên luôn ĐẠT dù token cũ còn sống | Mạnh quên hay thu hồi nhầm token; bước 10 vẫn ĐẠT, hồ sơ báo đạt ngưỡng | Giữ tệp token cũ riêng; sau thu hồi chạy kiểm thu hồi trên tệp ấy, mong 401 | fixed: cờ --kiem-thu-hoi (thiết kế §2.1, AC-3, AC-4, E3, E4), hồ sơ áp bước 5 giữ tệp cũ, bước 8 chạy kiểm rồi xoá tệp |
| P1 | evals | Thiết kế đọc mã HTTP từ stderr; gh api thành công thoát 0 và không in mã, nên gh giả tự viết làm E3 xanh còn máy thu thật ra «không kiểm được» | Bước 6 hồ sơ áp thoát 6 trên token đúng, chuyển kho kẹt sau khi đã kéo main | Đọc mã từ dòng trạng thái của gh api --include; gh giả phát khuôn thật; chiều đỏ đọc stderr | fixed: thiết kế §2.1 đọc dòng trạng thái --include, AC-3 khuôn gh giả (401 và lỗi kết nối chép từ gh thật với GH_TOKEN giả), ô ĐẠT stderr rỗng, chiều đỏ «đọc mã từ stderr»; 204 và 404 thật chỉ thấy ở bước 6 hồ sơ áp — hồ sơ ghi dừng và báo nếu lệch |
| P1 | contract | Không AC nào phủ đổi kho giữa sự cố đang mở; tệp trạng thái giữ s03 đã gửi nên không gửi lại tới kho nhận | S03 DOWN lúc kéo main, không issue mới ở kho nhận, issue cũ đóng tay — sự cố không còn issue | Ca AC-1 đổi kho: trạng thái sinh bằng bộ đẩy thật với hằng cũ, khoảng hở thoát 4, rồi 1 issue ở kho nhận | fixed: thiết kế §2.3 tệp trạng thái mang khoá kho, lệch kho thì gửi lại; AC-1 ca đổi kho + chiều đỏ, E1; sổ d-20261206T073659Z-16 |
| P2 | contract | Phép thử chỉ chứng token không đụng kho điều phối, không chứng token chỉ có một kho | Mạnh lỡ chọn thêm kho khác; phép thử vẫn ĐẠT | Ghi số kho trên trang token bằng 1 | fixed: hồ sơ áp bước 3 ghi số kho (phải 1), lệnh kiểm sau báo số ấy, Coverage ghi giới hạn đo máy, E6 hỏi bước này |
