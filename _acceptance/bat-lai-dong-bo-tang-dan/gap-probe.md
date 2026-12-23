---
slug: bat-lai-dong-bo-tang-dan
at: 2026-12-23T15:31:36Z
verdict: findings
p0: 0
p1: 13
p2: 5
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | design, AC-4, decisions | Lượt trọn xanh chen giữa hai lượt tăng dần đỏ nên kho cảnh báo không kêu | Lượt tăng dần nào cũng quá trần, không ai biết | Nhật ký xen kẽ sáu lượt phải ra đỏ | fixed: thước «Đồng bộ cloud» đếm lượt tăng dần hỏng trong 24 giờ, AC-9, E9 |
| P1 | design, AC-1, AC-4, bảng phủ ca | Lớp chặn xoá quá nửa (HT10 AC-7) bị vô hiệu bởi luật hỏng thì chép trọn, và bởi ngưỡng N | Thay 67 % khoá của bảng tin mà tổng không tụt: dừng một lượt rồi tự lên cloud | 4 tin nghỉ, 4 tin mới phải dừng ở cả hai lượt và khi quá N | fixed: lớp chặn chạy trước khi đổi kiểu, không mở đường chép trọn; E4 |
| P1 | design, AC-3, E3 | Luật bảng chưa có trong sổ không chừa bảng không khoá | Một bảng không khoá làm mọi lượt chép trọn | Ca HT10-AC-5/khong-khoa xanh | fixed: chỉ áp cho bảng có khoá; E3 thêm ca |
| P1 | design, AC-10, decisions | Điều kiện lùi «lệch số dòng ở 03:00» không đo được; câu hỏi không nêu nó | Dòng thừa cả ngày, 03:00 xoá sạch, không ai biết | So số dòng cloud với sổ ở đầu lượt | fixed: thành luật (b), gộp với luật bảng vắng sổ; câu hỏi nêu đủ hai điều kiện |
| P1 | design, AC-5, E5 | ep-tron gõ giữa lượt thì lượt ấy xoá cờ | Người trực ép chép trọn mà lượt kế vẫn tăng dần | Đặt cờ sau khi lượt đã đọc sổ | fixed: khoá riêng, chỉ lượt đã đọc mới xoá; E5 |
| P1 | design, decisions | 240 giây không đủ cho 200.000 dòng khi máy bận; giá mỗi dòng bỏ che và soát | Mất 240 giây rồi mới chép trọn | Phân bố 70 lượt thật | fixed: tính lại, 0,6 giây mỗi nghìn dòng; thêm vế thời gian còn lại vào AC-1 |
| P1 | contract, E11 | Bốn lời đã ký của HT10 đổi mà không nêu | Mạnh ký mà không thấy | Mục liệt lời cũ, lời mới | fixed: mục «Lời của HT10 đổi theo hàng này» |
| P2 | AC-4, E4 | «Mọi pha» không phủ tiến trình bị giết | Sổ cũ hơn cloud, dòng thừa tới 03:00 | Giết sau COMMIT | fixed: AC-4 thu hẹp; luật (b) bắt khi số dòng lệch, E3 thêm ca; phần không lệch ghi vào «Không giảm được» |
| P2 | E4 | Lượt trọn hỏng ở soát sau khi ghi thì lượt kế lại tăng dần | Lời E4 sai với mã | Ca lượt trọn hỏng ở soát | fixed: cờ ghi ở một chỗ sau ghi sổ, cho cả hai kiểu |
| P2 | design, AC-1, AC-6 | Lệnh đồng bộ chưa đọc trần và N từ tệp cấu hình | Bật mà trần vẫn 100 giây; trần sai khuôn chặn cả lượt trọn | E6 với N và trần sai khuôn trong tệp | fixed: nêu rõ phần mã phải thêm; E6 hai ca |
| P1 | design, AC-4, E4 (lượt hai) | Lượt sau ghi đè dấu của lượt trước | Đứt sau khi cloud nhận, rồi lượt trọn đứt trước: lượt ba tưởng sổ còn đúng | Chuỗi hai lần cắt | fixed: bỏ dấu tạm, sổ nhớ mã lượt cuối cloud đã nhận; E4 |
| P1 | design, AC-11, E12 (lượt hai) | Lệnh mở không mở được ca tổng dòng cũng tụt, đúng lớp đã chặn ngày 11/12 | Gõ lệnh xong vẫn bị chặn | 4 trên 6 tin nghỉ | fixed: lớp chặn khoá chạy trước, lệnh mở cả hai lớp; E12 |
| P1 | design, AC-4 (lượt hai) | Lỗi lặp lại qua cổng quản trị không vào số đếm | Hỏng mãi tới 03:00 | Lượt thứ tư phải chép trọn | fixed: đếm mọi lượt được thử lại; E4 |
| P1 | design, E13 (lượt hai) | Kho cảnh báo không chở tên bảng và im khi issue đã mở | Chặn xảy ra mà không ai biết trong 6 giờ | Issue mở sẵn rồi bị chặn | fixed: khoá cảnh báo riêng, tên bảng từ danh sách đóng; E13 |
| P1 | design, AC-3, AC-11 (lượt hai) | Bảng bị bỏ qua mất sổ nên lọt lớp chặn | 67 % khoá đổi lên thẳng cloud | Bỏ qua một lượt trọn rồi mất khoá | fixed: lượt trọn chỉ thay sổ của bảng nó gửi; E3, E12 |
| P1 | design, AC-11 (lượt hai) | Miễn trừ HT64 và lúc tăng dần tắt là hai lối không ai xem | Co bảng lên cloud | Nêu rõ hoặc bỏ | fixed: chặn cả khi tắt. Giữ HT64 vì lời đã ký, nêu ở hợp đồng và thẻ |
| P2 | design, E4 (lượt hai) | Lấy được khoá chưa đủ để biết câu cũ đã khép | Câu cũ tới muộn sau khi đọc dấu | Câu cũ COMMIT muộn | fixed: so mã lần hai trong giao dịch ghi; E4 |
| P2 | design, AC-7 (lượt hai) | Lượt trọn nạp cả sổ: bộ nhớ chưa tính; máy không có sổ thì dừng hẳn | Hết bộ nhớ ở mọi lượt | In đỉnh bộ nhớ | fixed: đọc khoá theo khúc, ngưỡng 110 % ở AC-7; máy không có sổ chạy như cũ, E4 |

Lượt hai chỉ soát phần sửa theo hai phán của giám sát ngày 23/12. Bản sửa sau lượt hai chưa được phản biện thêm.
Người phản biện là tác tử ngữ cảnh riêng, chỉ đọc mã và hồ sơ. Bên soạn đã đối chiếu các đoạn mã được trích và tính lại phân bố thời gian từ nhật ký.
