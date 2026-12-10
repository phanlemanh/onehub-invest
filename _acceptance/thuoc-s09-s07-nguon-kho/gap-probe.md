---
slug: thuoc-s09-s07-nguon-kho
at: 2026-12-01T09:00:00Z
verdict: findings
p0: 1
p1: 3
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Dòng sổ d-1 trích câu về nhịp, không phải câu bộ đo hợp mọi bảng của stg_tables; d-2 ghi một-lối mà lối thay hẳn tập id chỉ «có thể» chết | Người ký tưởng câu trích đã chứng bộ đo hợp bảng và mọi lối khác của source_ids đều chết; lựa chọn chạm che tên qua cổng không ai cân | Thay d-1 bằng câu trích về đo qua stg_tables; d-2 trỏ chỗ đọc source_ids làm khoá che tên hoặc thành Hỏi | fixed: hai dòng sổ mới supersedes d-1 (trích dòng «mã khác … của snapshot có dòng ở một bảng trong stg_tables của chính mã» ở scripts/lib/freshness.mjs) và d-2 (tier-a-guard.mjs, source-name-entries.mjs đọc source_ids làm token che tên → thay hẳn là lọt tầng A) |
| P1 | contract | Không ràng buộc một nguồn chỉ thuộc một mã | Nguồn ghi cả bảng S09 lẫn S16 được cộng vào hai mã; chỗ ánh xạ nguồn sang mã đếm đôi; E3, E7 vẫn xanh | Ca cấy nguồn ở hai mã, ghim kết quả; AC-7 không nguồn nào ở hai mã | fixed: AC-3 thêm vế nguồn ở bảng nạp của hai mã không cộng vào mã nào kèm NOTICE chỉ nêu mã, chiều đỏ bỏ chặn; AC-7 thêm vế không nguồn nào ở hai mã (đo 01/12: 0 nguồn dùng chung) |
| P1 | contract | AC-7 ghim hằng fresh và trước áp ≥ 400 giờ theo thời gian thực; ca trên CI DB trống chưa khai | Lượt chấm sau 05/12 01:00Z mà S09 chưa thu thì E7 đỏ dù 149 đúng; CI đỏ hoặc skip rộng nuốt lượt chấm | Trạng thái theo quan hệ tuổi ≤ SLO, trước áp theo tuổi độc lập của stg_s09_item; dòng skip ghim cho CI | fixed: AC-7 viết lại theo quan hệ; dòng bỏ qua đúng một chuỗi «NK5-AC-7: DB không có bản thu S09», E7 đòi KHÔNG có dòng đó |
| P1 | contract | AC-4 chỉ quét chuỗi trong nháy đơn, bỏ chú thích | Chú thích mang tên miền thật lên kho công khai, E4 vẫn xanh | Quét toàn văn đối chiếu giá trị sổ của DB lượt, không in giá trị; chiều đỏ cấy chú thích | fixed: AC-4 vế (b) quét toàn văn với real_name, source_ids, nguồn snapshot của DB lượt, chiều đỏ cấy chú thích gọi số dòng |
| P2 | evals | Thông điệp ca đỏ trên dữ liệu thật có thể in nguyên mảng source_ids | E7 đỏ một lần thì log và báo cáo mang id thật lên kho công khai | Thông điệp chỉ mã và số; chiều đỏ không khớp giá trị | fixed: AC-3, AC-7 ghim thông điệp chỉ mang mã và số đếm; ca so bằng đếm, không deepStrictEqual trên mảng id thật |
