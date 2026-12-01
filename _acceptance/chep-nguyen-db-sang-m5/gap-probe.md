---
slug: chep-nguyen-db-sang-m5
at: 2026-11-30T11:00:00Z
verdict: findings
p0: 2
p1: 3
p2: 0
claims_input: ok
---
## Findings

Phản biện chạy trên bản S1 trước khi ghi ba ràng buộc GS phán (bước áp sau chữ ký, đường tạm, bước nhận từ chối đầu vào lạ). Mục nào vẫn đúng với bản hiện tại thì xử lý như dưới.

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Bước nhận DROP bản chép cũ trên M5 mỗi lượt (giữ một bản cũ), DROP _moi khi lỗi, xoá dump tạm chứa tầng A — sổ không có dòng chỉ-người, kho_dao không ghi | Từ lượt thứ hai, lệnh tự DROP một DB nhiều GB trên M5 không ai cho phép; phiên đang đọc bản cũ mất DB | Dòng sổ chỉ-người kho_dao true thành câu Hỏi ở Cổng Phạm vi; lệnh in tên và cỡ DB bị DROP | human-gate1: thành Hỏi ở thẻ (dòng sổ chỉ-người, khuyến nghị cho phép vì nguồn còn ở máy thu; DROP _moi và dump tạm là dọn vật chính lượt tạo theo GS 30/11) |
| P0 | design | Dòng d-5 cho máy quyết cài đè tệp ở đích command= của khoá đẩy, đổi quyền thật của khoá đẩy (pg_restore, DROP, đổi tên DB) mà không có lời Mạnh | AC-6 xanh vì authorized_keys không đổi nhưng khoá đẩy có quyền mới chưa ai ký | Dòng chỉ-người nêu bảng quyền trước và sau | rejected: bước nhận HT25 Mạnh duyệt 25/11 (ADR-0019 nhánh HT25, Cổng 1 và 1.5) đã pg_restore, ANALYZE, đổi tên, DROP bản cũ trên M5 — quyền không mới; phần đổi là bỏ soát tầng A, đã có luật PR #618; và d-5 đã bị d-7 thay: cài lên command= là bước áp chỉ sau chữ ký Cổng Bằng chứng của Mạnh theo ap.md (AC-9) — chính chữ ký đó là lời riêng |
| P1 | evals | E7 so sha256 trong COMMENT với ke.json — cùng một nguồn, luôn đúng | Bước nhận bỏ kiểm sha mà E7 vẫn xanh | Bước nhận tự tính sha256 trên byte nhận; so với sha256 máy thu tính; đối chứng một byte sửa trên M5 thật | fixed: AC-7 và E7 đòi hai phép tính độc lập in cả hai, kèm ca luồng sửa một byte bị từ chối «sha256», oid đích thử giữ nguyên |
| P1 | evals | Rào không chạm oneinvest trên M5 chỉ có ca âm ở vai may-thu; thiếu ca đối số thừa; ngưỡng cỡ ±1% đỏ giả | Đường đổi đích của itest sống ở vai may-phat-trien, nhan có đối số thừa đè oneinvest | E6 thêm ma trận đối số thừa; thay ±1% bằng oid và tập DB | fixed: E6 thêm bốn ca đối số thừa (nhan/lui/trang-thai kèm tên DB), số docker exec = 0; AC-6 ghi lệnh con kèm đối số thừa bị từ chối; E7 bỏ ±1%, dùng oid và tập datname |
| P1 | contract | Dump dài trên máy thu làm lượt nạp đêm chờ khoá, không AC nào đo | E7 trùng lượt nạp S03, transform bị bỏ | Lấy mẫu pg_stat_activity trong dump; E7 dưới khoá s4 | fixed: AC-7 và E7 chạy dưới khoá s4 của đợt và lấy mẫu pg_stat_activity mỗi 5 giây, ngưỡng 0 phiên chờ khoá quá 30 giây, số ghi vào ADR-0019 |
