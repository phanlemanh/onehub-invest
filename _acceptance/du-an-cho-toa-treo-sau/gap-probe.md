---
slug: du-an-cho-toa-treo-sau
at: 2026-12-21T23:10:20Z
verdict: findings
p0: 2
p1: 3
p2: 0
---

# Phản biện ngữ cảnh sạch — du-an-cho-toa-treo-sau

Một tác tử tươi chỉ đọc design doc, contract, evals, sổ quyết định và tệp bài học (claim-scan, 12 dòng).

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract | Thứ tự đưa ra: sổ tự lên cloud qua cloud-sync từ main, /v1/properties chỉ đổi khi triển khai data-api; sổ không có dòng nào | Gộp xong, /v1/projects báo thêm 31 và 17 toà mà ?project= vẫn trả số cũ — đúng điều PB41 tránh | Dòng sổ chi-nguoi kho_dao true cho thứ tự; Notes nêu đường lên cloud | human-gate1: thành Hỏi-3 (d-…-12), Notes và design §4a nêu đường sổ lên cloud |
| P0 | contract | Dòng d-…-7 ghi máy quyết ngữ nghĩa dự án cha không cộng dự án con, trích L11 chỉ quyết SubdivisionName của toà | DA8 đưa dự án cha vào, ?project=<cha> trả 0 toà mà đối tác đã tích hợp theo nghĩa ấy | Thay bằng dòng chi-nguoi | human-gate1: thành Hỏi-2 (d-…-11, supersedes d-…-7); AC-3, AC-5 ghi «theo khuyến nghị Hỏi-2» |
| P1 | evals | Không eval nào cho /v1/properties chạy trên bảng chiếu do bộ chiếu thật sinh từ dữ liệu thật | Bảng chiếu cloud thiếu nút cụm hay nút building thì 48 toà vẫn null sau triển khai mà E4–E7 vẫn xanh | Eval route trên lược đồ chiếu dựng từ bản chép bằng mã chiếu của kho | fixed: thêm E13 (chieu-that) và vế chiếu của AC-7; design §6 ghi asset_nodes, registry_buildings lên cloud nguyên bảng |
| P1 | evals | Ngưỡng AC-8 «2 dòng đổi» không được assert, E8 có lối thoát 0 khi chưa có sổ cũ | Bản chép chưa có sổ cũ thì AC-8 ký mà không con số nào được kiểm | Assert tập dòng đổi = {1, 16}, dựng sổ cũ khi thiếu | fixed: E12 assert tập {1, 16}, dựng sổ cũ bằng luật hai cấp, không lối thoát 0 khi chưa đo; AC-8 sửa theo |
| P1 | evals | E10 cho đổi «câu kỳ vọng còn viết luật hai cấp» mà không có danh sách viết trước | Sửa một kỳ vọng ngoài phạm vi để test xanh, hồi quy bị che | Danh sách đóng + soát diff | fixed: E10 liệt ba câu SQL được sửa; chay.sh hoi-quy đỏ khi một dòng đổi của năm tệp không chạm parent_id, node_type, duAnCuaNut, SQL_DU_AN_GAN_NHAT |
