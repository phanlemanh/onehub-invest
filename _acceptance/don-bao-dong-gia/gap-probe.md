---
slug: don-bao-dong-gia
at: 2026-12-21T12:18:46Z
verdict: findings
p0: 1
p1: 4
p2: 0
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract AC-6, AC-7 | Hai tín hiệu cùng nuôi một khoá mà chỉ một bên loại lượt chỉ lỗi model; chưa nói lượt ấy làm gì với issue đang mở. | Hai lượt chỉ hỏng bước model có thể mở issue đồng bộ cloud oan, hoặc issue thật treo mãi. | Chạy bộ đẩy với lệnh thước thật: 3 lượt chỉ lỗi model cho 0 issue, đối chứng 2 lượt đồng bộ hỏng cho 1. | fixed: hợp đồng HT27 chỉ đếm bước đồng bộ nên thước không đỏ vì model; ghi vào AC-7, thêm luật lượt chỉ lỗi model tính như xanh đối với job, thêm bốn ô vào E6 |
| P1 | contract, sổ quyết định | Ba vế của ngưỡng ở Cổng Đáng rơi mà không có dòng bỏ có tên; căn cứ giữ mã thoát không quyết được lựa chọn. | Người duyệt ký mà không thấy phạm vi đã đổi so với câu đã duyệt 20/12. | Mỗi vế cũ có tiêu chí hoặc một dòng bỏ kèm số đo hôm nay. | fixed: thêm ba dòng sổ, một dòng Out of scope |
| P1 | contract AC-6, E6 | Mốc 20 giờ không nói đo tới lần hỏng gần nhất hay tới giờ hiện tại. | Hỏng một đêm lẻ mà tối hôm sau đã mở issue. | Hỏng một lần rồi tua gần 24 giờ cho 0 issue, hỏng lần hai cho 1. | fixed: đo giữa lần hỏng đầu và lần hỏng gần nhất, thêm ô và chiều đỏ |
| P1 | design mục 2, AC-1, E1 | Số lượt giảm nhưng đã có lượt xong thì chưa định nghĩa. | Máy khởi động lại, job hỏng ngay, lượt đỏ bị nuốt tới lịch tuần sau. | Ba ô 5 xuống 1: mã 1, mã 0, đang chạy. | fixed: tính là một kết cục mới, thêm ba ô và chiều đỏ |
| P1 | E9, AC-9 | Số 13 chưa nói có gồm thước Đồng bộ cloud; fixture chưa nói lượt gõ tay ở đâu. | Người duyệt chọn ngưỡng theo số 13 mà khi chạy thật ra số khác. | Chạy lại với lệnh thước thật vẫn ra 13; số lượt fixture khớp lệnh đếm. | fixed: AC-9 đo cả hai cách; lượt gõ tay không vào nhật ký của launchd, ca lượt tay đo riêng ở AC-2 |
