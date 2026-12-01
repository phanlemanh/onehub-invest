---
slug: s03-chu-in-dam-unicode-doc-nham-thue
at: 2026-11-29T05:00:00Z
verdict: findings
p0: 1
p1: 4
p2: 0
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract | Dòng sổ d-20261129T045256Z-2 ghi nguồn muc-tieu nhưng câu trích (chú thích mã của doc-so-m2-bi-sot) không quyết việc đưa NFKC vào mọi trường; lối «chỉ loại + giá» còn sống [ghi-tam-do-sau-co-han#F1] | Mạnh duyệt vì tưởng phạm vi trường đã có lời quyết từ trước | Thay d-2 bằng câu chỉ-người có lối khác | human-gate1: dòng d-20261129T045720Z-11 supersedes d-2, thành Hỏi-3 (khuyến nghị mọi trường, lối khác chỉ loại + giá kèm giá) |
| P1 | contract | Ca gốc Treo-9 (tin ORIGAMI trộn một bài thuê thật với 6 bài bán in đậm) rơi vào ô E, AC-7 chỉ đếm ô D | Ô D về 0, E7 xanh mà tin ORIGAMI vẫn mang bài bán | Ô «tin thuê có ít nhất một bài bán chữ kiểu» = 0 và ghim riêng tin ORIGAMI | fixed: AC-7 và E7 đổi ô một thành «ít nhất một bài», thêm ghim ORIGAMI; Đường đo thêm ô bốn |
| P1 | evals | Ô Yêu cầu (31 → ~307) và ô G không có ngưỡng ở AC-7, E7 | Câu tìm in đậm vẫn thành tin trên dữ liệu thật mà E7 không đỏ | Ngưỡng 250–330 và ô G không còn trong tin | fixed: AC-7, E7 thêm ngưỡng 250–330 và ba bài ô G |
| P1 | evals | Quyết định khoá gom giữ chữ gốc (d-4) không có chiều đỏ | Đổi repostKey sang băm chữ NFKC mà E5 vẫn xanh; hàng nghìn tin đổi offer_id | Assert một bài thường đi nhánh text: + đột biến băm NFKC | fixed: AC-5, E5 thêm assert nhánh text: và đột biến gọi tên bài |
| P1 | contract | Hỏi-1 (nhanh-bai-s03) không có AC ở cả hai lối | Lối Thêm bọc sai chỗ, 1.565 bài vẫn lệch nhánh mà không eval nào đỏ | Bảng lối → AC | fixed: thêm AC-9 và E12 cho cả hai lối (Thêm: 50/50 nhánh khớp + ghim dòng quyết nhánh; Giữ: dòng Known limits có số 1.565) |
