---
slug: cloud-sync-tang-dan-va-tran
at: 2026-12-01T15:42:12Z
verdict: findings
p0: 1
p1: 4
p2: 0
claims_input: ok
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Dòng sổ chọn lượt trọn đối soát mỗi ngày (cloud lệch tới 24 giờ) ghi nguồn mục-tiêu nhưng câu trích không quyết lựa chọn; trang đợt nói «bảng lớn còn lại giữ nhịp cũ»; dòng bước phụ trích chú thích script, không phải mục tiêu [can-gia-tot-tren-invest#F1] [data-api-test-khong-troi-theo-gio#F1] | Mạnh ký vì tưởng trang đợt đã chọn «mọi bảng tăng dần + đối soát mỗi ngày»; Invest công khai hiện dữ liệu lệch tới 24 giờ chưa ai chấp nhận | Dòng chỉ-người kho_dao true lên thẻ; 0 dòng mục-tiêu có câu trích không nhắc lựa chọn | human-gate1: thành Hỏi-4 (supersedes d-20261201T153826Z-6, kho_dao true), nháp theo khuyến nghị mọi bảng tăng dần + đối soát 03:00; dòng bước phụ thay bằng một-lối (supersedes d-20261201T153826Z-10) |
| P1 | design | Trần 100 s không cộng đủ pha cố định (catalog, gate-pre, leak gate 34–46 s) với đọc, che, stage, tráo; không AC đo trọn lượt | Lượt thật 126 s quá trần ở pha tráo, cloud không bao giờ nhận dòng đổi; E10 vẫn xanh | Bảng ngân sách theo pha cộng ≤ trần; eval đo thời lượng từng pha | fixed: contract và design thêm bảng ngân sách (75 s tới COMMIT, leak gate trần riêng 45 s, cả lượt 105 s); băm dòng thô và chỉ che dòng gửi (che mọi dòng tốn 55–100 s); AC-10 in thời lượng từng pha; AC-11 đo trọn lượt sau áp |
| P1 | evals | statement_timeout tính theo từng câu; tráo nhiều câu ngắn tổng vượt trần vẫn COMMIT | E6 xanh với một câu pg_sleep dài; trên cloud 22 bảng × vài câu COMMIT dù quá trần | Ca K câu ngắn tổng vượt → lùi; đối chứng dương tổng dưới trần → COMMIT | fixed: design gói thân tráo trong một khối DO; AC-6 và E6 thêm ca K câu ngắn với đối chứng dương và chiều đỏ bỏ khối DO |
| P1 | contract | Câu UPDATE cột giờ chung cần quyền UPDATE mà role sync_swap không có (migration 139 chỉ cấp UPDATE cho areas) | Lượt tăng dần đầu tiên trên cloud thật hỏng «permission denied», chữa phải GRANT là DDL cloud trái Hỏi-3 | Đọc quyền trước Cổng; tráo trong bộ đồ thử bằng role quyền đúng catalog | fixed: bỏ câu UPDATE; cột giờ chung không vào băm, không cập nhật riêng, lượt trọn hằng ngày làm mới (không bên đọc nào trên cloud đọc chúng — Known limits); lượt tăng dần chỉ dùng DELETE, INSERT như quyền hiện có, bảng giữ-chỗ areas giữ ON CONFLICT DO UPDATE như nay; E1, E2 chạy tráo bằng role sync_swap của migration 139 trong cụm thử (bộ đồ thử HT47) |
| P1 | contract | Ngưỡng «nhịp thật ≤ 2′» của ô cơ hội không có AC, eval; phụ thuộc Hỏi-2 mà thẻ không nói ngưỡng thay thế | Mạnh từ chối Hỏi-2, E1–E10 xanh, hàng tính xong trên đường găng mà số trên màn chưa về ≤ 2′ | AC có lệnh đo p50 khoảng cách hai lượt; ghi ngưỡng thay thế khi không có Hỏi-2 | fixed: AC-11, E11 (`scripts/do-nhip-cloud-sync.mjs`, log thật cắt sẵn) là lệnh kiểm sau của hồ sơ áp; AC-11 ghi rõ không có Hỏi-2 thì ngưỡng ô cơ hội đổi thành ≤ 15′ (sửa ô, ghi sổ) |
