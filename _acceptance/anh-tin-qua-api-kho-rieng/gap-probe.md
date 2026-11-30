---
slug: anh-tin-qua-api-kho-rieng
at: 2026-11-29T22:40:00Z
verdict: findings
p0: 2
p1: 3
p2: 0
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract (sổ -3) | Mở ảnh tin ngắn hạn S01 ghi nguồn mục-tiêu, nhưng câu trích PB2 chỉ dời câu hỏi sang PB4, chưa quyết; đây là lời hứa với khách API chỉ người biết [the-luat-s09-theo-mau-bam#F1] | Cổng Phạm vi duyệt ô rent_st vì tưởng PB2 đã quyết; AC1 bật bảng thì ảnh S01 ra API mà Mạnh chưa chọn | Dòng sổ chỉ-người mới, thành Hỏi-2; contract ghi lối khác | human-gate1: dòng sổ mới supersedes -3 thành Hỏi-2; Notes ghi lối khác (AC-1 còn ba tin, AC-3 thêm ô ngắn hạn null) |
| P0 | contract (sổ -4) | Căn cứ một-lối cho null thay [] không đứng: test PB2, HT19 chạy không có bảng nên [] cho ca có bảng không dòng không làm chúng đỏ [phieu-doc-lap-theo-gia-tri#F1] | Người duyệt tin [] không làm được; nghĩa null thành hợp đồng OpenAPI không ai cân | Căn cứ thật giết lối [], hoặc thành câu hỏi | fixed: dòng sổ mới supersedes -4, căn cứ mục-tiêu là phạm vi GS phán ở ô cơ hội «tin chưa có ảnh kho riêng thì media: null»; AC-4 đòi why nêu nghĩa null |
| P1 | evals E2, contract AC-2 | Lời hứa là quan hệ host mediaUrl = host gốc, nhưng bộ quét đếm chuỗi host; đối chứng dương chỉ ≥ 1 | URL lọt trỏ host không có trong tập rút được vẫn xanh | Assert quan hệ trên mọi media[*]; đối chứng 3/3 | fixed: AC-2 (b) quan hệ host trên mọi phần tử, đếm đủ; đối chứng dương đúng 3/3 chuỗi mang host. Phần trừ nền: rejected — ngưỡng của ô cơ hội là 0 URL nguồn trong mọi trả về, một chỗ lọt sẵn có cũng là ngưỡng chưa đạt |
| P1 | evals E1, design §3 | Fixture nối theo đúng khoá bộ đọc dùng, không chứng o.source thật là S0x; bảng phủ ca có rent_lt mà AC-1 không cấy | sale_offers.source khác dạng S0x thì test xanh mà cloud ra null; nhánh rent_lt lệch không bị bắt | Assert khoá nối; thêm tin rent_lt | fixed: AC-1 thêm tin kind=rent_lt (bốn tin) và assert khoá nối ^S[0-9]{2}$ bằng media.originating_system_name của bộ ghi hiện có (đo S0: 971.387/971.387 dòng khớp) |
| P1 | evals E3, E5, contract AC-3, AC-5 | Ô (c), (d) không ghi có bảng có dòng; AC-5 không phá kiểm https, kiểm query | (c), (d) xanh hiển nhiên khi bảng rỗng; bỏ kiểm https không đỏ ca nào | Ghi điều kiện, đối chứng mỗi ô, hai ô phá mới | fixed: AC-3 (b)–(d) có bảng với dòng của AC-1, đối chứng gốc hợp lệ ra mảng; AC-5 thêm bo-https, bo-query (tám ô) |
