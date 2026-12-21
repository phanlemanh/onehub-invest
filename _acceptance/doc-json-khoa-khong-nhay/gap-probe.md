---
slug: doc-json-khoa-khong-nhay
at: 2026-12-17T03:12:00Z
verdict: findings
p0: 1
p1: 1
p2: 1
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Máy tự quyết để mở khoá chữ có dấu, backtick, khoá số; dòng sổ ranh giới «định danh ASCII nối dấu hai chấm» ghi nguồn mục tiêu nhưng câu trích AC5 chỉ quyết luật nhiều object, và ghi kho_dao false dù chạm ảnh ra công khai | Model trả mẫu sạch rồi {giấy_tờ: true, …,} hỏng; định danh ASCII dừng ở chữ có dấu, khối bị bỏ qua, ảnh giấy tờ ra công khai; Mạnh duyệt với niềm tin đã đóng hết | Hỏi ba lối a/b/c ở Cổng Phạm vi kèm giá; dòng sổ mới supersedes d-2; thêm ô khoá có dấu vào E1 | human-gate1: thành Hỏi-1 (khuyên lối c, kho_dao true), dòng d-20261217T032330Z-8 supersedes d-2; bản nháp design, contract, evals theo lối c: ô khoá có dấu (E1), ô backtick và khoá số (E3); Context sửa câu PB40 |
| P1 | evals | AC-6 hứa không ca cũ nào đổi kỳ vọng nhưng E6 chỉ chạy test, không có lệnh sinh bằng chứng bốn tệp test không đổi | Luật mới làm đỏ một ô cũ, người sửa kỳ vọng cho xanh, E6 vẫn PASS và repin AC1, AC4, AC5 xanh trên test đã đổi | Eval riêng git diff --exit-code từ đầu nhánh AC5 trên bốn tệp; bảng soát trước các chuỗi có ngoặc của ô cũ | fixed: E7 (config:executors.script.ac6_test_cu_khong_doi) ghim bốn tệp không đổi so với 91de1e89; design thêm bảng soát trước, 0 ô đổi |
| P2 | evals | Chiều đỏ E1, E2 dùng bản chép bộ đọc AC5 tự dựng, không gì buộc bản chép khớp code AC5 thật | Bản chép sai vẫn mở ở ô khoá trần, thước «không mù» thành mù | Chạy bản chép trên toàn ma trận AC5-AC-4, AC5-AC-7, phải ra đúng kết quả AC5 ở mọi ô | fixed: E1 thêm đối chứng bản chép trên 21 ô ma trận AC5, ghim «AC6 bản chép bộ đọc AC5 lệch» |
