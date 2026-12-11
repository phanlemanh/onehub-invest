---
slug: so-nhom-tieu-de-mo-ta
at: 2026-11-29T22:20:00Z
verdict: findings
p0: 0
p1: 3
p2: 2
---

# Phản biện context sạch — so-nhom-tieu-de-mo-ta

Một tác tử tươi đọc design doc, contract, evals, sổ quyết định, ô cơ hội và bài học xuyên hồ sơ (claim-scan); không đọc mã.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract | Hỏi-1, Hỏi-2 chỉ ở design; lối khác của Hỏi-2 (chỉ nhóm) không có AC hay eval [data-api-nguon-an-dong-khi-so-rong#F1] | Mạnh chọn «chỉ nhóm» mà route vẫn ghi cho vùng/market, mọi eval vẫn xanh | Mục Câu hỏi trong contract kèm AC đổi theo lối; ca loại đơn vị trong E4 | fixed: thêm mục «Câu hỏi cho Cổng Phạm vi» (mỗi câu nêu AC đổi theo lối khác), AC-4 thêm ca vùng S06 và market S02 theo lối đã chọn, E4 thêm ma trận 3 loại đơn vị |
| P1 | design | Khoá original_name toàn DB căn cứ một câu ngưỡng; không phép đo giữ lời «không bên ghi nào đổi original_name» | Áp 142 xong, một bên ghi khác có upsert original_name ném lỗi, lượt đêm vỡ, eval vẫn xanh | Ghi lại dòng sổ căn cứ mot-loi; eval quét danh sách viết trước mọi bên ghi | fixed: dòng sổ d-20261129T222112Z-12 thay -4 (căn cứ mot-loi); AC-2 thêm danh sách tám bên ghi; eval E2d quét 9 tệp, mỗi tệp một assert, đối chứng đỏ |
| P1 | design | Descope RM2 trích 108 chỉ chứng có ô purpose, không trích hàng RM2 | Lộ trình coi RM2 xong mà không ai ký việc bỏ | Trích nguyên văn RM2 | fixed: dòng sổ d-20261129T222112Z-13 thay -11, trích nguyên văn lý do của RM2 trong lo-trinh.json («mục đích bán/thuê là một ô của thẻ nhóm.») |
| P2 | contract | Thiếu unitCode, expectedVersion thiếu hay âm không có AC/ô Coverage | Thiếu expectedVersion bị coi là bỏ qua bước so → đè bản người khác | Ba phần tử thêm vào ma trận E5 | fixed: AC-5 và E5 thành ma trận 8 phần tử (8 × 3 assert), đối chứng đỏ cho «thiếu expectedVersion»; trục C Coverage thêm ô |
| P2 | evals | E9 chỉ đo tiêu đề mục có mặt | Hồ sơ áp có tiêu đề rỗng vẫn OK | Kiểm thân mục + đối chứng đỏ | fixed: E9 kiểm số đếm kèm lệnh, khối lệnh ở Cách lùi, Lệnh kiểm sau, pg_dump ở Sao lưu trước; đối chứng đỏ «mục rỗng: Số chạy thử» |
