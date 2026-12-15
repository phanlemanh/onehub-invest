---
slug: data-api-doi-khong-gian-ma-nha
at: 2026-12-14T03:50:00Z
verdict: findings
p0: 2
p1: 2
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Dòng sổ d-20261214T032543Z-5 (cloud không DDL) trích câu chỉ cho thấy hai bảng nằm trong FILL, không cho thấy FILL thay trọn hay upsert; không nói lượt sync định kỳ chạy giữa áp máy thu và lời riêng của Mạnh | FILL là upsert theo universal_property_id thì cloud mang cả 938 mã cũ lẫn 938 mã mới; sync đêm ghi cloud khi Mạnh chưa cho lời | Câu trích phải tả cách ghi; hồ sơ áp nói rõ sync định kỳ mang thay đổi lên cloud | fixed: đọc đầu sync-cloud.mjs (một giao dịch DELETE bảng thay-trọn rồi INSERT, bảng giữ-chỗ UPSERT theo khoá chính rồi xoá dòng không còn ở local — không sót, không nhân đôi); dòng sổ mới d-…-12 thay d-…-5 với câu trích ấy; design doc mục 3 và AC-8, E8 ghi lời áp máy thu cũng là lời ghi cloud |
| P0 | design | Dòng sổ d-20261214T032543Z-4 ghi máy quyết một lối (404 cho mã cũ), bỏ sót lối sống dịch tiền tố ở route rồi trả 301 | Cổng Phạm vi duyệt 404 như việc không có lối khác; Mạnh không được hỏi | Thành câu hỏi có khuyến nghị và giá của lối kia | fixed: dòng sổ mới d-…-11 thay d-…-4, thành Hỏi-3 (khuyến nghị 404, lối khác 301 kèm giá: chuỗi onehub trong data-api/src, miễn lại test PB36); AC-4 ghi vế đổi nếu Mạnh chọn 301 |
| P1 | design | Trigger history_* và chieu_view_170 của sale_offer_records không được nói tới; RAISE, AC-3, E7 chỉ đếm bốn cột đã kê | Trigger lịch sử ghi 5 424 dòng mang field_provenance cũ; E3, E7 vẫn xanh | Quét lại mọi cột text, jsonb của mọi bảng ra 0, số dòng mọi bảng kể cả history_* bằng trước | fixed: AC-3, AC-7, E3, E7 thêm phép quét toàn DB (cùng câu quét của probes/dem-db-1412.md) và đòi số dòng mọi bảng bằng trước, E3 có ca đỏ cấy dòng ngoài bốn cột; design doc ghi history_transactional chỉ nhận đổi giá, trạng thái theo CHECK field_name của 059 |
| P1 | evals | E8 hỏi lui.sql có đảo đúng các bước đổi và số chạy thử có đúng không, nhưng migration và tệp số chạy thử không nằm trong inputs | Hội đồng chấm PASS cho hồ sơ chép số tay hay lui.sql bỏ sót bước | Thêm migration, chay-thu.json, design doc vào inputs; đối chiếu số bằng máy | fixed: inputs E8 thêm db/migrations/172_doi_khong_gian_upi.sql (số dự kiến, S2 sửa nếu giám sát cấp số khác), probes/chay-thu.json, design doc; E7 viết bảng số của hồ sơ từ json và đỏ khi lệch (--soat-ho-so) |
| P2 | contract | AC-3, E3 ghim «DB dừng ở 171» trong khi số migration chưa cấp | Giám sát cấp 174 thì E3 chạy cả hai migration khác như thể của PB37 | DB dừng ở migration ngay trước <M>, số đọc từ tên tệp | fixed: AC-3 Given và E3 đổi thành «migration ngay trước <M>, số đọc từ tên tệp lúc chạy» |
