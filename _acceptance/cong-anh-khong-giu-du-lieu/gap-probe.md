---
slug: cong-anh-khong-giu-du-lieu
at: 2026-12-15T07:45:00Z
verdict: findings
p0: 2
p1: 2
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Dòng sổ d-20261215T070757Z-3 ghi nguồn mục tiêu nhưng câu trích chỉ tả hành vi bộ đọc gộp, không quyết việc để Haiku, GLM không khoá nhà cung cấp trên cổng ảnh. Cùng lớp với [data-api-day-cong-khai-tu-main#F1]. | Mạnh tưởng luật «chỉ khoá DeepSeek» cho cổng ảnh đã chốt sẵn, ký mà không thấy đây là lựa chọn về điều kiện gửi ảnh giấy tờ (luật 6). | Dòng sổ mới thay d-3, trích bat_khi; vế Haiku, GLM không có câu nguồn thì lên thẻ thành câu Hỏi. | human-gate1: dòng d-20261215T071030Z-10 thay d-3, thành Hỏi-1 (chỉ người có, khuyến nghị chỉ khoá DeepSeek); AC-2 ghi là nháp theo khuyến nghị. |
| P0 | design | Dòng sổ d-20261215T070757Z-2 ghi một lối nhưng lối chép khuôn cờ riêng vẫn sống; dùng tuyChonGui buộc cờ cổng ảnh theo bộ đọc gộp. Cùng lớp với [data-api-day-cong-khai-tu-main#F1]. | Một việc sau đổi tuyChonGui vì bộ đọc gộp lặng lẽ đổi điều kiện gửi ảnh giấy tờ, không thẻ nào nhắc cổng ảnh. | Dòng sổ mới thay d-2, hoặc chứng lối chép khuôn thứ ba thật sự chết. | fixed: dòng d-20261215T071030Z-9 thay d-2 — test cổng ảnh ghim thêm giá trị cờ bằng chữ nên đổi tuyChonGui làm test đỏ gọi tên (AC-1, E1); lối chép khuôn thứ ba chết vì là đúng lớp lỗi Ngoài-3 của AC1. |
| P1 | evals | Không eval nào đo «cổng ảnh không dùng đường Anthropic thẳng»; E6 thiếu tệp định nghĩa getModel. | getModel đổi sang gọi thẳng Anthropic theo env, Haiku bỏ qua providerOptions.gateway; E1–E6 vẫn xanh. | Thêm models.ts vào inputs E6; hoặc ca test với ANTHROPIC_API_KEY trong env. | fixed: E6 thêm agent/src/runtime/models.ts và câu hỏi nhánh môi trường; E1 chạy với ANTHROPIC_API_KEY=khoa-gia và vẫn đòi Gateway giả nhận đủ ba yêu cầu. Đã đọc models.ts: gw() luôn đi Gateway. |
| P1 | evals | E4 không nói cách chạy test trên bản cũ; import tương đối gãy, test có thể import ký hiệu mới. | Bản cũ đỏ vì module thiếu hay TypeError chứ không ở dòng ghim; hoặc gọi Gateway thật bằng khoá .env. | Ghim cơ chế worktree tạm; test không import ký hiệu mới; xoá khoá model khỏi env; Gateway giả nhận yêu cầu trước dòng ghim. | fixed: E4 ghim worktree tạm dưới mktemp -d ở 0c1199a3, chỉ chép đè tệp test, env không khoá, danh sách ký hiệu được import, gỡ worktree, git status trước sau giống nhau; AC-3 đòi dòng ghim sau khi Gateway giả nhận yêu cầu Haiku. |
| P2 | evals | E5 «TEN_MODEL deepEqual bản AC1» không ghim chữ; có thể tự so với chính nó. | Đổi mã trong bảng mã Gateway làm chữ sổ ai_calls đổi mà E5 vẫn xanh. | Ghim ba chuỗi nguyên văn, assert dùng literal. | fixed: E5 và AC-4 ghim ba chuỗi chữ của bản AC1, không đọc từ module. |
