---
slug: dien-tich-suy-ra-toa-truc
at: 2026-12-02T03:45:00Z
verdict: findings
p0: 1
p1: 4
p2: 0
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract | Hỏi-1 (ngưỡng 80 %) và Hỏi-4 (p10–p90, ≥ 5 tin) trình như hai câu độc lập; với dữ liệu liên tục, giấu một số thì dải p10–p90 về lý thuyết trúng dưới 80 %; luật nhóm dưới n_min sau khi giấu chưa ghi; AC-6 chỉ phán trên tổng, mức phân khu yếu bị che | Mạnh ký «80 %, p10–p90» tưởng là một mức chất lượng; S4 thoát 1 dù dữ liệu tốt | Chạy khô thử ngược trên DB máy thu trước thẻ, in theo loại × mức; gộp hai câu thành một cặp; ghi luật nhóm dưới n_min; AC-6 phán thêm theo mức | fixed: đo thật 02/12 (chỉ đọc) — p10–p90 trúng bán 88 %, thuê 82 %, phân khu 85/84 % (dữ liệu nhiều số tròn); số và hai lối khác (p5–p95, min–max) lên thẻ; Hỏi-1 cũ và Hỏi-4 cũ gộp thành Hỏi-1 mới (cặp dải × ngưỡng); luật: tin thử dùng mức sâu nhất còn ≥ 5 mẫu sau khi giấu, không đủ thì lên mức, hết mức thì không vào tập thử; AC-6 phán theo loại và theo từng mức có ≥ 30 tin thử |
| P1 | design | Dòng sổ d-4 đổi đối chiếu S08 → phát biểu Unit (S16) ghi «một lối», nhưng lối «bỏ/hoãn đối chiếu» vẫn sống; ngưỡng sống trong ô vẫn chữ S08 | Mạnh duyệt tưởng so S08, tới Cổng Bằng chứng mới thấy so S16 | Dòng sổ mới chi-nguoi supersedes d-4 thành Hỏi; sửa câu ngưỡng theo lối chọn | fixed: dòng sổ mới supersedes d-20261202T033841Z-4, thành Hỏi-4 trên thẻ (dùng danh bạ Unit/S16 · hoãn đối chiếu tới khi S08 có diện tích theo căn); câu ngưỡng trong ô sửa sau khi Mạnh chọn |
| P1 | evals | E3 băm trước/sau một lần --write nhưng không chạy bộ phân xử trong khoảng đo — «chỉ vào field_provenance» chưa được đo | Bộ phân xử có nhánh dự phòng lấy phát biểu suy ra khi cột trống, chỉ chạy ở lượt nạp sau; E3 vẫn xanh | Sau --write chạy resolve_offer_fields trên bản chép rồi mới băm; chiều đỏ bộ phân xử nhận lớp inferred | fixed: E3 và AC-3 chạy resolve_offer_fields cho mọi tin được suy trước khi băm lần sau; chiều đỏ --thu-pha cho bộ phân xử nhận inferred ⇒ thoát 1 nêu «area_m2 lệch» |
| P1 | evals | Trigger so value_low ≤ value trên cột text; ca E5 đều hai chữ số nên so theo chữ cũng qua | Dải [95; 105] bị từ chối («95» > «105»), lượt nạp chỉ JOB WARN, không tin nào có dải | Thêm ca 95/105 nhận, 100/64 từ chối, 9.5/12.0 nhận | fixed: design ghi so bằng ::numeric; E5 thêm ba ca ấy |
| P1 | design | Luật mẫu theo mức mơ hồ (mẫu mức toà có gồm tin gắn trục không); thiếu ô «lên phân khu»; E1 thiếu ca toà thiếu mẫu lên phân khu; E4 thiếu ca tin nghỉ | Mã chọn «mẫu chỉ tin gắn đúng mức», hàng nghìn tin mất dải, số trên thẻ đếm theo luật khác | Ghi luật ở §3; đếm lại bảng phủ có ô «lên phân khu»; ca E1 toà 4 mẫu lên phân khu; ca E4 tin nghỉ | fixed: §3 ghi «mẫu mức X = mọi tin có số thuộc X, kể cả tin gắn sâu hơn»; bảng phủ đếm lại theo luật ấy (lên phân khu hôm nay 0 tin: tin gắn toà không mang phân khu); E1 thêm ca toà 4 mẫu + phân khu 6 mẫu ⇒ dtsr-phan-khu (chiều đỏ); E4 thêm ca tin nghỉ ⇒ rút «dtsr: hết nhóm» |
