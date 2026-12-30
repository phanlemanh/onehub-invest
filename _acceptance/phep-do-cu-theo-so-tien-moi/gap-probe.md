---
slug: phep-do-cu-theo-so-tien-moi
at: 2026-12-26T11:39:09Z
verdict: findings
p0: 0
p1: 5
p2: 0
---

# Phản biện context sạch: phep-do-cu-theo-so-tien-moi

Một tác tử tươi chỉ đọc thiết kế, hợp đồng, phép đo, sổ quyết định và bản bài học; không đọc mã, không chạy phép đo nào.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals | Phép đo của chính hàng này so với cây đang đứng, đúng lỗi mà hàng này đi sửa | Nhánh sau thêm một ca hợp lệ thì E1, E6 đỏ oan | Chạy ở nhánh khác vẫn xanh | Đã sửa: E1, E4, E6 so hai commit cố định, E6 đọc đúng lượt ghim đã ghi tên |
| P1 | evals | Sửa thêm sau commit chốt thì lọt, lấy main về thì đỏ oan | Một tệp sản phẩm bị sửa sau khi chốt mà vẫn xanh | Hai ca trên kho tạm | Đã sửa: trước khi gộp xét tới đầu nhánh và bỏ phần đến từ main; ghi commit gốc và đủ đường dẫn vào AC-5 |
| P1 | evals | E8 phụ thuộc DB nguồn đã có 183 chưa và nhiều dữ liệu tới đâu | Cùng mã, đổi máy hay đổi ngày thì đổi kết quả | Hai lượt trên hai trạng thái DB, JSON vượt 64 KB nhờ dữ liệu tự mồi | Đã sửa: chiều đỏ gỡ hẳn bảng, phép đo tự mồi, DB nguồn rỗng thì nói không đo được |
| P1 | contract | Lời hứa chỉ ghi DB oneinvest_p4_sca_* mâu thuẫn với test HT68, và chỉ được đo ở hai script | Người chấm đọc đúng chữ thì đánh trượt; script khác ghi nhầm DB mà không ai thấy | Năm script, mỗi script thử với DB sai tên | Đã sửa: tách lời hứa theo từng phép đo, E5 thử cả năm script |
| P1 | design, sổ | Thẻ nói ghim E12 thì giữ được phép canh, trong khi ghim rồi thì không canh gì mới | Người duyệt chọn vì tưởng còn hàng rào | Một câu nói rõ trên thẻ | Đã sửa: thiết kế, hợp đồng và câu hỏi đều nói đây là bằng chứng lúc ký |
