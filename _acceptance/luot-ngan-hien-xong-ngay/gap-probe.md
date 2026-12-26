---
slug: luot-ngan-hien-xong-ngay
at: 2026-12-25T03:09:32Z
verdict: findings
p0: 0
p1: 3
p2: 2
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | design §4, §5, evals E3 | Luật «theo bên gần giờ hơn» không hỏi lượt trước đã kết chưa, ngược với bảng phủ ca | Lượt đủ, bước mới hỏng rồi dừng hai lần, lượt kế sau 75 phút, nạp gộp: cả hai lần hỏng rơi vào lượt trước, lượt trước thành «Hỏng» | chuỗi bốn lượt, hai cách nạp | fixed: viết lại luật §4, lượt trước đã kết và nghỉ trên 60 giây thì luôn mở lượt mới; E3 thêm chuỗi này và bản phá |
| P1 | design §4, E3 | Không có luật cho bước đã khai tới sau lượt chỉ có bước lạ | Bước mới hỏng rồi dừng, người gỡ nó, lượt kế chạy đủ 11 bước lại nhập vào lượt hỏng và hiện «Hỏng» | chuỗi đủ, hỏng dừng, đủ không có bước lạ | fixed: luật 2 áp cho cả bước đã khai, nghỉ quá 60 giây thì tách; E3 thêm ca |
| P1 | design §7, AC-5, E6 | View mới đọc dòng do mã cũ ghi thì báo «Xong» sai ở bước bốn; phép đo chỉ đòi chạy không lỗi | Mã cũ nạp bốn bước lúc 10:05, áp view 10:06, lượt đang chạy hiện «Xong» rồi rút lại | khẳng định trạng thái sau khi áp đúng thứ tự | fixed: tính lại ô cả hai chiều, thứ tự áp và lùi bắt buộc, AC-5 và E6 ghim trạng thái, thêm chiều đỏ bỏ bước nạp |
| P2 | AC-3, ngoài phạm vi, E3 | Ca nghỉ dưới 60 giây không được khai là ngoại lệ | Lượt sau mở 13 giây sau lượt trước, bước mới hỏng rồi dừng: lượt trước thành «Hỏng», trái chữ của AC-3 | bảng có cột cách nạp | fixed: AC-3 ghi điều kiện 60 giây, ngoài phạm vi và bảng §5 ghi ngoại lệ, E3 ghim đúng kết quả đã khai |
| P2 | design §4 | Câu biện minh 60 giây quên hai việc làm tươi không in giờ sau lượt một bước | Bước mới đặt sau hai việc ấy, nghỉ 300 giây, bị tách thành lượt riêng | ca lượt một bước, 300 giây | fixed: sửa câu, khai thành giới hạn ở §4 và ngoài phạm vi, thêm một dòng của bảng E3 |
