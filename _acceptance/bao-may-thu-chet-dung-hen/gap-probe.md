---
slug: bao-may-thu-chet-dung-hen
at: 2026-12-29T07:22:00Z
verdict: findings
p0: 1
p1: 10
p2: 3
---

Một lượt, tác tử context sạch, chỉ đọc. Ngoài hồ sơ, tác tử đọc mã dead-man hiện có và giờ trong hai nhật ký của máy thu. Bốn số được đo thêm sau lượt này: phát lại 18 ngày, 55 lượt đọc cũ, khoảng đẩy dài nhất, thời gian phát hiện
bộ hẹn giờ chết. Các sửa sau lượt này chưa được soát lại.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract, AC-5 | «Hồi» không nói tính từ lúc nào | Mạng về 11:24, số liệu đẩy lại 11:59: hứa 30 phút mà thật ra 51 | Tính từ lần đẩy | fixed: tính từ lần đẩy đầu, 20 phút; ghi riêng độ trễ của lần đẩy |
| P1 | AC-5, E5 | Câu «chỉ sự cố 29/12» sai với S03 | S03 đứt 27/12 cũng mở cảnh báo mà phép đo không thấy | Phát lại cả chuỗi S03 | fixed: phát lại 11–29/12, viết trước 2 và 2 lần |
| P1 | AC-5 | Ngưỡng 90 phút sát mép | Có khoảng 88,6 phút khi máy vẫn sống | In ba khoảng dài nhất | accepted: giữ ngưỡng của VH4, nêu ở Out of scope |
| P1 | AC-7 | Đọc hỏng một lần là mở cảnh báo, nay đọc 96 lần mỗi ngày | Cảnh báo mở rồi đóng nhiều lần | Đếm lượt cũ hỏng | accepted: 0 trong 55 lượt cũ; nêu ở Out of scope |
| P1 | AC-8, E8 | Lệnh đo tính cả lượt không chạy | Mọi lượt bị bỏ mà vẫn báo 100% | Bốn chuỗi kết cục | fixed: chỉ tính lượt xanh |
| P1 | AC-6, E6 | Luật đóng, mở hở | Một lượt chạy tay đóng nhầm; nhịp đầu sau khi sống lại mở nhầm | Hai ô mới | fixed: đóng khi hai lượt gọi cách không quá 20 phút |
| P1 | thiết kế, AC-9 | Chưa chứng khoá sẵn có đọc được danh sách lượt chạy | Bật canh là mọi lượt đỏ | Bước kiểm sau khi bật | fixed: lượt kế phải xanh, không thì đặt lại 0 |
| P1 | AC-4, vùng | Bảng kiểm kê route của bộ app đếm 40 | Bộ app đỏ sau khi hồ sơ xanh | Khai tệp vào vùng | fixed |
| P1 | lộ trình, thiết kế | Hai đường route khác nhau, vùng thiếu tệp | Sửa ngoài vùng khai | Một đường ở ba nơi | fixed: ops/dead-man-timer |
| P1 | AC-7 | Hứa mọi phép đo của VH4 mà chỉ chạy hai | VH4 thành cũ không ai tính trước | Thu lại câu hứa | fixed: thu câu, ghi kế hoạch chạy lại |
| P1 | Out of scope, sổ | Người duyệt tưởng sẽ được báo | Máy chết 2 giờ sáng, cảnh báo mở mà không ai biết | Đưa thành câu hỏi | fixed: thành câu hỏi trên thẻ |
| P2 | thiết kế, sổ | Thời gian phát hiện bộ hẹn giờ chết tính thiếu 60 phút | Ghi 3 giờ, thật là 4,5 | Chạy lại bộ tính | fixed: giữa 4,5 giờ, dài nhất 19 giờ |
| P2 | lộ trình bat_khi | Đòi tắt thử bộ hẹn giờ trên bản thật mà không có bước làm | Mất tới 19 giờ không ai canh máy thu | Bỏ vế ấy | fixed: dựa vào E6 |
| P2 | evals, thiết kế | Thiếu tệp ở paths, danh sách chế độ thứ hai, bảng phủ ca | Sửa cổng khoá mà phép đo không thành cũ | Thêm tệp và bảng | fixed |
