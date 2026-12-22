---
slug: pipeline-that-chia-phan
at: 2026-12-21T14:11:33Z
verdict: findings
p0: 0
p1: 4
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals E2 (AC-2) | Chỉ đo lệnh xoá có được gọi, không đo DB thật đã mất | Tiến trình mẹ bị SIGKILL lúc ca đang giữ giao dịch, hay lúc DB phụ đang dựng: docker giả vẫn ghi đã gọi, DB nằm lại trên đĩa M5 | Đếm DB và tiến trình thật sau khi giết | fixed: thêm E9 trên container thật; hạn riêng 90 giây cho ca đang dựng |
| P1 | evals E4, E7, E8 | Phép so neo vào nhánh chính, vốn trôi | Hàng sau sửa config.yaml hay tệp test hợp lệ thì hồ sơ này đỏ; E4 so với chính nó nên luôn xanh | Neo vào commit gốc và commit chốt cố định | fixed: rang/moc.json, bỏ tệp của hàng khác khỏi paths, thêm đối chứng sau khi gộp |
| P1 | design, contract AC-5, evals E5 | Sàn đĩa ghi 10 GB ở design, 25 GB ở hợp đồng; sổ không có dòng cho ba ngưỡng | Mã theo 10 GB, người duyệt ký 25 GB, E5 không phân biệt được | Một số ở mọi chỗ, thử hai bên biên | fixed: thống nhất 25 GB, E5 thử biên, thêm một câu vào sổ |
| P1 | contract AC-1, AC-3; evals E1, E3, E6 | Thiếu kết cục «ca tự bỏ qua» | Thợ phụ mất DATABASE_URL thì ca DO1-AC tự bỏ qua, lượt xanh mà không kiểm gì | Ca của danh sách bị bỏ qua là đỏ; skipped 0 | fixed: AC-1, Coverage, E1, E6 |
| P2 | design «Số thợ», contract AC-1, AC-4 | Máy thu đi đường cũ nên không đối chiếu tên ca | Ca đổi tên mà danh sách chưa đổi: Mac mini vẫn xanh | Ô vai may-thu thiếu một ca | fixed: máy thu giữ lời gọi cũ, vẫn đối chiếu tên ca |
