---
slug: chua-bo-nho-cho-luot-dong-bo
at: 2027-01-01T21:15:29Z
verdict: findings
p0: 1
p1: 7
p2: 4
---

Một lượt, tác tử ngữ cảnh sạch, đọc hồ sơ, mã và nhật ký máy thu; chạy lại mô hình sáu lượt, số khớp thiết kế §3. Không chạy test nào của kho. Máy soạn đã kiểm lại dẫn chứng của mục 1, 3, 7, 8 trước khi sửa. Phần sửa chưa được soát lần hai.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract, evals, design | Thêm một tên cảnh báo buộc phải đổi hằng đếm tên trong test đã ký và thêm dòng ở canh-bao-day.md, hai việc hồ sơ đang cấm | E7a và E7c không thể cùng xanh | E7a cho đúng hai chỗ, E7c xanh | fixed: thiết kế §9 nêu đúng hai chỗ được đổi; thêm tệp vào danh sách và paths |
| P1 | contract, decisions | Ngưỡng 80% không còn chỗ thừa khi phép đo đọc thấp 20% | Cảnh báo mở sau khi đã tràn | E5 ca 69 và 70 | fixed: ngưỡng 70%, còn khoảng 850 MB |
| P1 | contract, design | Nhịp tăng lấy thiếu đoạn nhanh nhất và không nói danh bạ Người cũng tăng | Người duyệt tưởng còn bốn tới bảy tháng | AC-6 đếm lại sáu bảng Người | fixed: 8.700 tới 29.400 dòng mỗi ngày; nhịp của danh bạ Người ghi là chưa biết |
| P1 | AC-5, E5 | Mất phép đo thì cảnh báo mù mà không ai biết; dòng đo rỗng có thể đóng cảnh báo | Tệp đo bị xoá, cảnh báo im mãi | E5 ba ca không đo được | fixed: hai lượt chép trọn liền không đo được thì mở; không đo được thì không đóng |
| P1 | AC-5 | Mã 134 là tiến trình tự huỷ, không riêng tràn bộ nhớ | Cảnh báo nói sai nguyên nhân | E5 hai ca mã 134 | fixed: chỉ nói đã tràn khi có chữ tràn của Node |
| P1 | E6 | Trần 2.048 không đặt được qua tệp bọc | Chiều đỏ không bao giờ đỏ | E6 in trần thật, mã 134 | fixed: gọi node thẳng và in trần thật |
| P1 | design | Bảng chồng hàng thiếu hai tệp tài liệu với AC7 và chuyện làm cũ bằng chứng của nhau với HT115, HT113 | Mất một lượt chấm dài ở M5 | Thứ tự ghi ở thiết kế §9 | fixed: thiết kế §9 |
| P1 | AC-7, E7c | Sót hai phép đo đã ký đọc cloud-sync.sh: một của DO2, một của truong-nhan-s03-081 | Một cái đỏ trên nhánh, một cái bỏ sót bước đồng bộ mà vẫn xanh | E1 so dòng gọi từng chữ, E7c đọc danh sách quét | fixed: đặt cờ bằng biến quanh bước, dòng gọi giữ nguyên từng chữ; ghi ca đỏ trên nhánh và bước ghim lại |
| P2 | AC-1, E1 | Đếm sai số bước; biến rỗng in hay không in nói trái nhau; không có mức trần tối đa | Gõ nhầm 81920 thì cảnh báo không bao giờ mở | E1 bốn giá trị hỏng | fixed |
| P2 | design, contract | 47% và 98% tính bằng hai công thức; RSS lượt 03:45 là số cụt | So sánh phóng đại | Một công thức ti-le | fixed: 47% và 92%; ghi «ít nhất» |
| P2 | AC-8 | Lượt 03:45 ngày 02/01 mất 1.357 giây trên trần 1.500 | Đủ bộ nhớ mà lượt đẩy đầu của NG5 vẫn hỏng vì quá giờ | E8 điều kiện thời gian | fixed: thành điều kiện ở AC-8 và mục chưa biết; nguyên nhân chậm ngoài phạm vi |
| P2 | E3b, E6, E7b, Notes | Thứ tự đọc có thể đổi; lượt qua 03:00 tự thành lượt trọn; danh sách bên đọc thiếu; câu đọc như đã từng tràn | Đỏ giả, hiểu nhầm | E3b, E6, E7b | fixed |
