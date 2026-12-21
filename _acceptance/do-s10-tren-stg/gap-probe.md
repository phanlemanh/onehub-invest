---
slug: do-s10-tren-stg
at: 2026-12-21T10:07:31Z
verdict: findings
p0: 2
p1: 3
p2: 0
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | ledger, contract | Câu trích của dòng 2 bỏ vế «nên lượt thu hỏng ra 0 dòng không còn hiện tươi»; điều kiện bật của hàng trái lựa chọn máy đã quyết [noi-du-an-s06#F1] | Lượt tốt 168 giờ trước, lượt hỏng 1 giờ trước: phép đo xanh vì S10 «fresh», còn ngưỡng đòi không fresh | Đưa thành câu hỏi, nêu đủ hai câu và độ trễ | human-gate1: thành Hỏi-1, dòng sổ mới thay dòng 2; hợp đồng và thiết kế nêu cả hai câu và hai lối |
| P0 | ledger | Dòng 5 ghi «một lối» nhưng lối xét theo cửa sổ giờ thu chưa chết [danh-ba-len-cloud#F1] | Người ký tưởng không có cách nào khác khi cả lượt 0 căn mà S10 vẫn tươi | Gộp vào câu hỏi trên thành bảng lối | human-gate1: lối cửa sổ giờ thành lối B của Hỏi-1; dòng 5 bị thay, chỉ còn bác lối đỏ theo từng bản thu. Đã đếm 21/12: trên sáu ngày thu, hai lối cho cùng kết quả, B không đỏ nhầm lần nào |
| P1 | evals | Không ca nào đo ba trạng thái S10 ở khối ops-facts | Bảng căn trong mẫu rỗng nên hai vế cùng «none», phép so vẫn xanh | Ca ba trạng thái với giá trị viết trước, có chiều đỏ | fixed: E7 thêm ca FR1-AC-6 cho khối ops-facts, mẫu có dòng căn; vùng thêm tệp test của nó |
| P1 | contract | /ops không có ảnh chụp; không ghi app ở máy thu đổi khi nào | CLI báo S10 quá hạn, /ops máy thu vẫn tươi vì app chạy bản cũ | Ghi rõ bước sau gộp và lệnh kiểm | fixed: Notes nêu ba nơi đọc đổi lúc nào và lệnh kiểm sau gộp. Không thêm ảnh chụp: không đổi giao diện, bỏ có tên trong sổ |
| P1 | design, evals | Bảng phủ ca chưa có số thật; mẫu dữ liệu chèn tay, chưa đi qua bộ nạp | Bộ nạp ghi khác mẫu tay thì ca xanh mà lượt hỏng thật vẫn tươi | Đếm khi có khoá; một ca đi qua bộ nạp thật | fixed: E3 thêm ca chạy import-airbnb.mjs. Phần đếm: xong 21/12 trên bản chép ở M5, bảng phủ ca đã có số |
