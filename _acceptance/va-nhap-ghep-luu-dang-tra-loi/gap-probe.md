---
slug: va-nhap-ghep-luu-dang-tra-loi
at: 2026-12-01T04:00:00Z
verdict: findings
p0: 0
p1: 3
p2: 1
claims_input: ok
---

# Phản biện ngữ cảnh sạch

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract, evals | Không eval nào nối «lời gọi ra object» với «thẻ được ghi nháp»; ô màn 232 → ≥ 340/349 chỉ được hứa ở ap.md | AC-6 xanh 112/117 nhưng luật trích loại thêm, ô màn dừng 330 sau áp | Dòng tệp --ghi-dang mang ghi_draft; ngưỡng AC-6 quy ra ô màn | fixed: nháp ghi cho MỌI trả lời object (kể cả ô rỗng — luật trích chỉ bỏ ô, không bỏ thẻ), dòng tệp có ghi_draft; AC-6 nêu 95% của 117 = 112 thẻ = ô màn ≥ 344/349, trên ngưỡng 340; ap.md dừng khi lệch quá 10 |
| P1 | evals | E4 chỉ dùng client pg giả đúng khuôn bên ghi; câu INSERT chưa thử trên bảng 052 thật | Sai tên cột so với 052: E4 xanh, lượt áp in một WARN, tắt sổ, ai_calls vẫn 0 | itest trên lược đồ tạm chạy 052 thật, không WARN, đối chứng bảng thiếu | fixed: E4b label-nhap-ghep-ai-calls.itest.mjs (lược đồ tạm + 052 thật, 3 dòng đúng cột, 0 WARN; đối chứng lược đồ trống → một WARN 42P01); phá tên cột latency_ms thì đỏ 42703 — đã thử |
| P1 | design, decisions | Khoản chi của các lượt gọi model chưa có số | Người ký Cổng Phạm vi không thấy chi phí lượt thử và lượt áp | Ghi số chi ước bằng tiền vào design và sổ | fixed: đo 01/12 117 lời gọi = 362.946 token vào, 82.795 ra ≈ 0,08 USD; dòng sổ S1 nêu tổng dưới 0,4 USD; design + ap.md ghi số |
| P2 | evals | dang-sau.jsonl không mang sha mã hay trần đã gửi | Tệp sinh từ bản dở dang vẫn qua E6 | Dòng đầu tệp: sha, max_token_ra, model, giờ; E6 kiểm sha là tổ tiên HEAD | fixed: nhapLat ghi dòng đầu xuất xứ; --kiem đòi sha tổ tiên HEAD, max_token_ra = 8000, out ≤ 8000 — ca đỏ «SHA KHONG THUOC NHANH» trong label-nhap-ghep-dang.test |
