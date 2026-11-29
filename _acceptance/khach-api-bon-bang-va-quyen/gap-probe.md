---
slug: khach-api-bon-bang-va-quyen
at: 2026-11-29T10:05:00Z
verdict: findings
p0: 2
p1: 3
p2: 0
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Chỗ đặt lớp và hạn mức (theo khách hay theo khoá) ghi máy quyết với câu trích không quyết được | PB14, PB15 viết S1 trên lớp theo khách; sau muốn hai khoá cùng khách khác lớp phải thêm migration khi đã có khách thật | Dòng chỉ người mới thay dòng cũ, có lối khác và AC đổi thế nào | human-gate1: Hỏi-3 thay dòng sổ cũ; design §2 có khuyến nghị, lối khác, AC đổi theo lối khác; «tắt từng khách» ghi rõ hai nghĩa |
| P0 | design | Cách băm khoá ghi một-lối trong khi HMAC có pepper và prefix cộng băm chậm đều sống; căn cứ RLS trích chú thích code | Người duyệt không cân cách băm; CHECK 64 hex khoá cứng SHA-256 trần | Viết lại thành câu cho người hoặc lý do so với lối sống; căn cứ RLS trích lời quyết | human-gate1: Hỏi-4 thay dòng băm; dòng RLS đổi căn cứ sang ROADMAP §2 (luật Supabase khoá anon + RLS) |
| P1 | evals | AC-4 thiếu đối chứng dương cho REVOKE anon và thiếu ô phá bỏ REVOKE | Role anon mới tạo vốn không quyền nên E4 xanh dù REVOKE hỏng | Fixture default privileges kiểu Supabase, đối chứng dương, ô bo-revoke | fixed: AC-4 đặt ALTER DEFAULT PRIVILEGES GRANT ALL cho anon, authenticated và kiểm bảng thử có SELECT trước khi áp 141; AC-6 thêm ô bo-revoke |
| P1 | contract | Role có phạm vi cả cụm; tạo anon trong lượt và DROP ROLE ở lùi đụng DB khác | Cụm dính anon sau lượt đầu; DROP ROLE lỗi hay xoá role giữa lượt khác | Role của lượt không để lại gì; lùi chỉ xoá role khi không còn dùng | fixed: AC-4 tạo anon, authenticated trong một giao dịch ROLLBACK; AC-7(d) và design lùi: DROP ROLE chỉ khi không còn quyền ở DB nào khác, còn thì in một dòng |
| P1 | evals | AC-5 chỉ so cột, không so ràng buộc và chỉ mục của lược đồ mẫu | Lược đồ mẫu thiếu PK (key_id, day) mà E5 xanh; ON CONFLICT của PB15 lỗi trên CI | So tập pg_constraint và pg_get_indexdef, ô phá bỏ PK | fixed: AC-5 so tập ràng buộc và chỉ mục theo danh sách viết trước; AC-6 thêm ô mau-bo-pk |
