---
slug: bao-khi-muc-thu-tut
at: 2027-01-02T02:58:01Z
verdict: findings
p0: 3
p1: 12
p2: 8
---

Một lượt, tác tử context sạch, chỉ đọc hồ sơ nháp, mã và nhật ký quét; không chạy test. Nó tính lại mọi ô của bảng ngưỡng và thấy khớp.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design §3 | Khoá cảnh báo lệch khuôn kho nhận | Bộ đẩy ghi đã gửi mà không có issue nào | Gói tin qua bộ nhận thật | fixed: đổi khoá, thêm vào AC-8, E8 |
| P0 | contract | Không có luật dựng nền lần đầu | Gộp giữa sự cố thì nền thành 700 tin, không bao giờ báo | Nhật ký thật, chưa có trạng thái | fixed: AC-5, E5, vạch đọc riêng |
| P0 | evals E4 | Chiều đỏ «1% không mở lần nào» sai trên số thật | Căn hộ thuê Hà Nội xuống 0 tin ngày 01/01 | Phát lại 97 lượt | fixed: E4 |
| P1 | contract AC-5 | Mất trạng thái ngay sau khi máy khởi động lại thì đóng nhầm | 30/12 14:15 | Ca chưa lượt nào xong | fixed: AC-5, E5 |
| P1 | evals | Trạng thái mới dễ bị rơi khi ghi rồi đọc lại tệp | Mỗi 5 phút mất lịch sử | Ca đi qua tệp trên đĩa | fixed: ghi ở đầu evals |
| P1 | design §3 | Dùng lại trường nhật ký cũ làm đổi cảnh báo job S06 đang có | Chữ ngưỡng đổi | Ca đã ký | fixed: trường riêng |
| P1 | design §3 | Tên vào danh sách job hỏng làm đỏ năm ca đã ký | CI đỏ | Chạy tệp ca cũ | fixed: danh sách riêng như HT130; AC-8 cấm sửa ca cũ |
| P1 | contract AC-1 | Chưa nói ranh giới lượt khi lượt kế đã chạy | Nửa lượt bị tính là xong | Ca lượt đang chạy | fixed: AC-1, E1 |
| P1 | contract | Lượt xong ngay trước khi máy khởi động lại không được đọc | 30/12 14:06 | Ca phiên mới | fixed: vạch đọc riêng |
| P1 | evals E5 | Tả sai lượt 30/12: có năm mục, không chỉ Hà Nội | Ca đỏ oan | Nhật ký thật | fixed: E6 |
| P1 | contract AC-6 | Dòng nhận mức mới áp mấy lần | Mục ấy không bao giờ báo nữa | Tụt lần hai | fixed: AC-7, E7 |
| P1 | contract | Mục hay vùng biến mất mà lượt vẫn xong | Im lặng, hoặc nhắc mãi khi vùng bị tắt | Ca vắng mục, ca tắt vùng | fixed: AC-6, E6 |
| P1 | contract AC-5 | Nguồn tạm dừng cũng thoát 0 không có dòng số | WARN oan | Ba dòng tạm dừng | fixed: AC-6 |
| P1 | contract Notes | Thiếu phụ thuộc ZC43, HT111, AC7 | Viết mã trên nền thiếu dòng | Đọc nhánh | fixed: design §5, Notes |
| P1 | evals E1 | Bộ quét đọc DB trước khi gọi nguồn | Ca không chạy được nếu không giả `pg` | Mẫu của ZC43 | fixed: E1 |
| P2 | nhiều chỗ | Tám ghi chú: nhật ký sắp quá 2 MB, trần 10.500, đóng sau hai nhịp, tụt nhiều nấc, tên mục lạ, lùi mã, chuyển hàng việc, chung tệp mẫu với HT133 | | | fixed hoặc ghi ở design §3, §5, Out of scope, Notes |
