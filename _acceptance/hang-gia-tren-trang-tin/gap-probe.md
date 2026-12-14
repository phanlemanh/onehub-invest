---
slug: hang-gia-tren-trang-tin
at: 2026-12-01T10:05:00Z
verdict: findings
p0: 1
p1: 4
p2: 0
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract | Dòng sổ chọn nhóm so (một dòng mỗi tin, dự án trước phường, tin giá tốt không thêm dòng) ghi mục tiêu nhưng câu trích CG7 không quyết việc chọn nhóm | Mạnh tưởng nhóm so đã có căn cứ, muốn mốc phường thì phải viết lại AC và eval sau khi ký | Dòng sổ mới, thành câu hỏi hoặc trỏ đúng căn cứ | fixed: đếm bản chép M5 thấy bảng hạng giữ đúng một dòng mỗi tin (0 tin hai dòng); dòng sổ mới trỏ luật «chọn cấp» ở pipeline/sql/422 dòng 11 — HG1 không chọn nhóm |
| P1 | contract | Số ở Hỏi-1, Hỏi-2 và Context chưa trừ trần 50%; E8, E11 không ghim số tuyệt đối | Mạnh duyệt 93.815 tin mà màn có ít hơn; loader và probe cùng hiểu sai một luật vẫn xanh | Sửa số theo chính sách, ghim số tuyệt đối vào E8 | fixed: đếm lại theo đúng luật — 78.776 tin có dòng (từng ô cấp × chiều), 2.073 giá tốt, 12.963 ẩn; E8 ghim số kèm dung sai 3% |
| P1 | contract | Chưa định phép so ngang và trần làm trên X gốc hay X đã làm tròn | X = 0,03 hiện «thấp hơn 0,0%»; X = 50,04 lệch giữa hàm câu và probe | AC định luật làm tròn trước; E1, E4 thêm ca biên | fixed: AC-1 làm tròn trước rồi so; E1 thêm X = 0,03, E4 thêm X = 50,06 và đối chứng 50,04 |
| P1 | evals | Chưa có luật cho dòng dự án quá trần mà dòng phường trong trần | Loader lùi về phường còn probe ẩn, E8 lệch | AC-4 nói rõ, E4 thêm tin | rejected: bảng hạng giữ một dòng mỗi tin (0 tin có hai dòng trên bản chép M5) nên ca này không xảy ra; AC-4 thay bằng ca dòng dự án nút không tên |
| P1 | contract | Dòng sổ bỏ design-pass là câu chỉ người mà contract không trình | Mạnh ký mà không biết đang duyệt UI chỉ bằng chữ | Thêm câu hỏi vào contract | fixed: thêm Hỏi-4 «duyệt UI không có bản mẫu» kèm khuyến nghị, lối khác, giá |
