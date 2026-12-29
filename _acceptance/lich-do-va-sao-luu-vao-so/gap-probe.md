---
slug: lich-do-va-sao-luu-vao-so
at: 2026-12-29T12:28:40Z
verdict: findings
p0: 2
p1: 3
p2: 0
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | evals E1, E10, contract AC-5, sổ câu chờ người | Bản chép hai tệp cũ dùng để so cũng lên kho công khai mà không phép đo nào soát | Người chọn giấu các tên ấy, tệp mới sạch, bản chép cũ vẫn lộ | Soát mọi tệp vòng này thêm hoặc đổi | fixed: AC-5 và E10 phủ cả bản chép cũ; Notes ghi hai lối của Hỏi-1; chưa đẩy bản chép nào; câu Hỏi-1 nói rõ cả bản chép cũ |
| P0 | sổ quyết định dòng 2, 3, 7 | Căn cứ máy ghi không quyết được lựa chọn; việc không báo ngày lỡ sao lưu bị ghi như chuyện của bộ cảnh báo | Người duyệt tưởng đã có chỗ báo khi lỡ sao lưu | Câu trích đọc riêng phải loại được lối khác | fixed: ba dòng thay bằng căn cứ mới; báo lỡ ngày sao lưu thuộc hàng HT16 chưa làm, ghi rõ ở Out of scope; dòng 13 thay lần hai sau lượt đọc lại |
| P1 | contract AC-3, evals E5 | Tả sai chỗ ghi nhật ký: lịch đo dùng một tệp chung, không phải hai | Mã đúng mà phép đo đỏ, người làm tự nới | Chỗ ghi lấy theo từng lịch | fixed: AC-3, E5 ghi theo từng lịch |
| P1 | contract AC-1, evals E1 | Ngoại lệ được phép chưa đủ; mã thoát và dãy bước từng cảnh chưa viết ra | Cảnh mất DB: bản cũ thoát 0, bản mới khác 0, phép đo đỏ oan | Bảng 34 dòng viết trước | fixed: probes/canh.tsv, thêm ngoại lệ thứ tư, E5 so đủ 29 cảnh do lịch gọi |
| P1 | design mục 4, contract AC-2, evals E2 | Thước trễ chết lúc nạp thoát 1, bị đọc thành ô đỏ | Đổi tên cột, thước chết, lịch vẫn báo thành công | Mã 1 chỉ đạt khi có kết quả | fixed: đổi luật ở design, thêm ca ở E2 và ở bảng cảnh |

Đọc lại phần sửa bằng tác tử khác lúc 2026-12-29T12:37:57Z theo lời giám sát: hai mục P0 còn hở ở câu Hỏi-1 và dòng sổ 13, thêm 4 mục P1 và 6 mục P2; đã sửa cả
(ngoại lệ `JOB FAIL`, phạm vi và `paths` của E10, hai lối của Hỏi-1, cảnh thước trễ chết, thứ tự hồ sơ áp, chữ trên thẻ).
