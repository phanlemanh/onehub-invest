---
slug: danh-tinh-rieng-tro-ly-gan-nhan
at: 2026-12-29T12:29:05Z
verdict: findings
p0: 2
p1: 3
p2: 0
---

Một lượt, tác tử ngữ cảnh sạch, chỉ đọc năm tệp, không đọc mã nguồn. Các sửa sau lượt này chưa được soát lại.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | decisions; contract AC-10, Out of scope | Lối chặn bằng mã còn sống mà sổ ghi là đã chết; hợp đồng không nêu câu hỏi 1 và hệ quả của nó | Mạnh ký mà không biết từ nay phải tự bấm Lưu từng thẻ; trả lời «không» thì phép đo đỏ dù mã đúng | Câu hỏi nêu đủ ba lối; phép đo chốt theo câu trả lời | human-gate1: câu hỏi 1 nêu ba lối; hợp đồng thêm mục Câu chờ Mạnh quyết; AC-10 và E10 theo câu trả lời |
| P0 | decisions | Hai căn cứ không quyết được lựa chọn; lỗi sai kiểu của NB2 bị hoãn mà sổ không ghi | Người duyệt tin là không còn lối khác; ký ô đầu tiên khi lỗi còn nguyên | Viết lại căn cứ, thêm dòng hoãn | fixed: hai dòng sổ mới thay dòng cũ, nêu lối còn sống; thêm một dòng hoãn kèm điều kiện |
| P1 | evals E2; contract AC-2 | Không nói đối chứng nằm ngoài khoảng băm; giờ dùng của khoá có thể bị ghi | Phép băm lệch dù mọi cửa từ chối đúng | Băm mọi cột, đối chứng chạy sau | fixed: mã hôm nay chỉ ghi giờ dùng sau khi khoá qua bước kiểm phạm vi, nên giữ lời hứa không dòng nào đổi; E2 nêu thứ tự và thêm chiều đỏ cho đúng ca ấy |
| P1 | evals E9; contract AC-9 | Chỉ chạy bốn trong chín nhóm ca của NB2, bỏ sót tệp test thứ hai | Một ca ở tệp thứ hai hỏng mà vẫn xanh | Chạy đủ hai tệp, đếm ca | fixed: E9 chạy cả chín nhóm, 13 và 7 ca, 0 dòng assert đổi |
| P1 | evals E5 | Ca từ chối không ghim lý do; có thể thoát 2 vì thiếu cấu hình | Quên luật cấm cloud mà phép đo vẫn xanh | Ghim thông điệp, đối chứng cùng môi trường | fixed: môi trường giả đủ cấu hình, đối chứng bằng phạm vi cũ, ba bản sao mỗi bản bỏ một luật |
