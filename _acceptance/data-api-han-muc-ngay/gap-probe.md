---
slug: data-api-han-muc-ngay
at: 2026-12-02T04:08:29Z
verdict: findings
p0: 4
p1: 1
p2: 0
claims_input: ok
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Dòng sổ trần theo khách trích PB13 Hỏi-3, câu ấy chỉ nói hạn mức lưu ở đâu, không quyết đếm gộp theo khách | Mạnh ký vì tưởng cách đếm đã chốt; đối tác nhiều khoá mỗi dịch vụ chỉ còn một phần trần | Trích một câu quyết rõ cách đếm hoặc thành Hỏi | fixed: dòng sổ mới supersedes, trích ROADMAP §3 mục 65 câu (5) đặt hạn mức theo khách (nội bộ, đối tác thử) |
| P0 | contract | Dòng sổ «429 không đếm» trích bắt-khi «khớp số lời gọi», đọc theo chữ nói ngược lại; lý do Remaining sai | Người duyệt tin bắt-khi đã đạt trong khi hàng đổi nghĩa; Ops mất số lượt bị từ chối | Thành Hỏi chỉ-người, viết lại Đường đo | human-gate1: thành Hỏi-1 (khuyến nghị không đếm 429, lối khác và giá ở design §2.3); Đường đo viết lại theo lời chốt |
| P0 | contract | Bỏ coverage-scan với lý do «chỉ sinh lại §3» trong khi §3 thiếu hạn mức rỗng và trần < số đã dùng [data-api-kiem-khoa-khach-tu-db#F1] | Quota NULL hay hạ trần giữa ngày cho kết quả sai mà test vẫn xanh | Thêm chiều trạng thái hạn mức vào §3, ô AC đo | fixed: §3 thêm chiều «có trần · rỗng · trần < số đã dùng»; AC-2 đo hạn mức rỗng (410, không header, không đếm) và hạ trần 5 → 2 (429, Remaining 0); dòng sổ descope mới supersedes |
| P0 | design | Dòng sổ «đếm hỏng thì đóng» trích câu (8) — hạn mức tin có liên hệ, câu bị cắt | Gate duyệt fail-closed vì tin mục 65 đã chốt cho lượt gọi | Trích câu quyết riêng, hoặc một-lối có lý do | fixed: dòng sổ mới supersedes với căn cứ một-lối — mở khi đếm hỏng bỏ trần đúng lúc không ai đo, trái rào mục 65 (PB14, PB15 trước khi mở L2, L3) |
| P1 | design | Câu SQL không khoá khách: CTE khác khoá đọc ảnh chụp cũ, vượt trần theo số lời gọi dở dang chứ không theo số khoá | Hai khoá, trần 10, 20 lời gọi đồng thời mỗi khoá → tổng 20 | Thêm AC-3(c) hoặc khoá theo khách | fixed: thiết kế đổi sang giao dịch giữ pg_advisory_xact_lock theo khách rồi mới đếm (trần chính xác); AC-3(c) hai khoá 20 lời gọi đồng thời → tổng đúng 10; ô phá bo-khoa-khach |
