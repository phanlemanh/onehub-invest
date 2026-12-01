---
slug: sync-cloud-swap-vuot-tran-cong-mgmt
at: 2026-11-29T03:00:00Z
verdict: findings
p0: 0
p1: 2
p2: 3
---
## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals | DB thử không giống cloud (RLS, policy, trigger, chủ bảng) và cả hai đường có thể chạy bằng superuser; không chiều đỏ cho thiếu BYPASSRLS | Lên cloud thì DELETE dưới RLS ra 0 dòng âm thầm, trigger đòi quyền ngoài danh sách, hay không tạo được role BYPASSRLS — chỉ lộ sau khi đã áp DDL cloud | Bộ đồ thử rút catalog cloud; đường Postgres nối bằng sync_swap; NOBYPASSRLS thì lượt đỏ; thử CREATE ROLE BYPASSRLS trong giao dịch rồi ROLLBACK trước S2 | fixed: AC-11 + E12; E1, E8 nối bằng sync_swap thật; design §4 thêm bước soát cloud trước S2 (trong lời Hỏi-1) |
| P1 | contract | Bước đặt mật khẩu lên cloud không có AC | ALTER ROLE PASSWORD chữ rõ qua mgmt để lại mật khẩu trong log DDL hay log API phía Supabase | Gửi bộ kiểm SCRAM-SHA-256 tính sẵn; chặn thân request; chiều đỏ gửi chữ rõ | fixed: AC-10 + E11; design §3 |
| P2 | evals | E3 không kiểm kết nối đã ROLLBACK hay đóng và lượt kế | Phiên idle in transaction aborted giữ khoá, lượt sau timeout nối tiếp | Không còn phiên sync_swap idle in transaction; lượt kế sync xong; chiều đỏ bỏ ROLLBACK | fixed: AC-3 và E3 thêm hai vế + chiều đỏ |
| P2 | contract | AC-1 nguyên văn buildSwapSql trái AC-6 đòi 300 s | Tách SQL riêng làm E1 đỏ, hay giữ 120 s làm E6 đỏ | Sửa 300 s trong buildSwapSql dùng chung; E6 đọc câu đã gửi | fixed: AC-1, AC-6, E1, E6; design §3 |
| P2 | contract | Trục lượt trước dở không có AC | Dọn theo cả bảng xoá stage của lượt khác, hay DO đếm lẫn | Cấy run_id khác, đếm giữ nguyên qua lượt xong và lượt hỏng | fixed: AC-5 và E5 thêm vế + chiều đỏ dọn theo cả bảng |
