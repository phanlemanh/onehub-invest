---
slug: tin-s03-ngung-rao
at: 2026-12-30T01:40:16Z
verdict: findings
p0: 1
p1: 4
p2: 0
---

# Phản biện ngữ cảnh sạch

Người đọc: một tác tử con chỉ đọc năm tệp (thiết kế, hợp đồng, phép đo, sổ quyết định, bài học hồ sơ trước). Giờ ở đầu tệp là lúc ghi tệp này.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | decisions, contract, design | Mốc đứt 6 giờ và việc chỉ áp S03 thiếu căn cứ đủ | Đêm vắng bài bị tính là đứt nên 21 ngày thành khoảng 27; người duyệt tưởng trung vị đã sạch cả S06 | Đếm quãng đứt theo nhiều mốc; nói rõ S06 còn góp giá | fixed: đo thật 6 quãng từ 6 giờ (bản chép 30/12), ngắn nhất 7,5 giờ ban ngày, mốc 12 giờ sót một lần; hai dòng sổ thay thế; Out of scope nói rõ S06; E2 thêm ca đêm vắng |
| P1 | contract AC-4, AC-12, E4, E12 | Kho đối chứng mất dải diện tích; ca được bỏ qua không ghi đích danh | E4 đỏ dù mã đúng; E12 xanh vì bỏ qua bừa | Giữ bảng dải; danh sách bỏ qua đích danh | fixed: sửa AC-4, AC-12, E4, E12 |
| P1 | design, contract AC-6, AC-7, AC-11 | Tin withdrawn vì lý do khác cũng bị gọi là quá 21 ngày | Câu lý do sai, lùi không về như cũ | Đếm tin withdrawn trước khi áp; một định nghĩa chung | fixed: đo 0 tin withdrawn trước khi áp ở mọi nguồn; hợp đồng thêm định nghĩa, chỉ S03 |
| P1 | contract AC-10, AC-11, E4, E5, E9 đến E12 | Số chạy thử trôi theo ngày; mốc so là main đang chạy | Áp đúng mà kiểm sau đỏ; sau gộp chiều đỏ hết đỏ [chin-phep-do-cu-do-san#F1] | Đo kỳ vọng tại chỗ trước khi áp; ghim sha | fixed: AC-10, AC-11, E10, E11 đổi; mốc so ghim b77b045bf |
| P1 | contract AC-5, AC-7, E5, E7 | Hai màn người nhìn không có phép đo trên màn | Ops hiện ô trống mà test vẫn xanh | Ui-check trên DB thử qua bước thật | fixed: thêm E5b, E7b, E7c, nhãn cross-layer cho AC-7 |

Ghi chú 30/12 chiều: sau lượt phản biện, AC-10 và AC-11 cũ gộp thành AC-10; AC-11 nay là thời gian chạy của bước trạng thái. Mã trong bảng trên là mã lúc phản biện.
