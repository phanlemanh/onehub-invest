---
slug: kiem-sau-dang-nhap-s03
at: 2026-12-30T02:08:08Z
verdict: findings
p0: 0
p1: 6
p2: 6
---

# Phản biện context sạch: kiem-sau-dang-nhap-s03

Một tác tử tươi chỉ đọc hồ sơ, mã trang, mã hook, mã lệnh đăng nhập; không chạy gì. Mã QR sống 100 giây và bài trùng trả 202 đã được kiểm lại bằng mã thư viện và nhật ký thật.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract | Mã QR chết sau 100 giây, «Mã QR mới» trả lại đúng mã chết | Cầm điện thoại ở giây 120, quét mãi không được | Xin mã lần hai khi lượt đầu còn sống | Đã sửa: AC-6, dừng lượt cũ rồi xin mã mới |
| P1 | contract | «Mất kết nối» mời quét lại | Tài khoản đã có phiên nên lệnh không sinh mã, người dùng vào ngõ cụt | Nút của trạng thái mất nối | Đã sửa: AC-5, dẫn sang Thu thập và runbook |
| P1 | contract | Không có thứ tự khi hai trạng thái cùng đúng; không biết bị coi là mất nối | Phút 11 mất nối và quá hạn cùng đúng; gateway im thì báo mất nối | Bảng cặp trạng thái | Đã sửa: thứ tự ở đầu Criteria, giá trị không biết |
| P1 | contract | Kho nhận mà toàn bài trùng vẫn bị coi là bài mới | Tin cũ phát lại, trang báo đã có bài | Dòng accepted 0 | Đã sửa: AC-2, E2 |
| P1 | design | Thêm tệp nạp vào zalo-admin.ts làm gãy bốn bộ kiểm đã ký | Bộ kiểm đăng nhập đỏ sau khi gộp | Chạy lại năm bộ | Đã sửa: ghép ở route, thêm E11 |
| P1 | evals | E7, E5 xanh khi trang sai | Tải lại trang thì nhãn mất; thông báo nổi còn chữ sai | Hàm trang dùng thật, quét chữ cả thư mục | Đã sửa |
| P2 | design | Đọc sót dòng ghi lúc chờ quét; 30 giây chưa có số đo | Bài đầu bị bỏ qua | Hỏi vài lần rồi mới cho thoát 0 | Đã sửa: AC-9, E9; mốc giả định ghi riêng |
| P2 | evals | Tiến trình chết vì tín hiệu treo ở chờ quét | Không xin được mã mới | SIGKILL, thiếu tệp openclaw | Đã sửa: E6 |
| P2 | evals | Tài khoản có tên hiển thị | Báo mất nối sai | Mẫu có tên | Đã sửa: E5 |
| P2 | evals | Ranh giới 1 MB và tệp thay mới chưa thử | Sót bài | Hai ca | Đã sửa: E9 |
| P2 | contract | Lời nhắc ngắn hơn điều kiện của runbook | Khởi động lại gateway quá sớm | Đọc lời nhắc | Đã sửa: AC-3 nói 15 phút và đủ bước 5; sửa runbook §6 bước 2, 3 |
| P2 | design-pass | Bản mẫu thiếu ba trạng thái, một lời sai | Duyệt trên hình thiếu | Đếm trạng thái | Đã sửa: 12 trạng thái |
