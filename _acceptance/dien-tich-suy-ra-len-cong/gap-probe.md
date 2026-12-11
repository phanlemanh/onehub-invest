---
slug: dien-tich-suy-ra-len-cong
at: 2026-12-02T05:10:00Z
verdict: findings
p0: 0
p1: 4
p2: 1
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | design | Dòng sổ d-20261202T041551Z-5 bỏ design-pass ghi «một lối» trong khi lối dựng bản mẫu chỉ tốn công; reuse-plan có thêm chú giải tooltip mà design và AC-6 không nói | Mạnh ký Hỏi-1 chỉ thấy chuỗi ví dụ; tới Cổng Bằng chứng ảnh 375 px mới lộ chữ tràn hay tooltip chưa ai duyệt | Dòng sổ chi-nguoi supersedes thành Hỏi; xoá tooltip hay đưa vào AC | fixed: bỏ tooltip khỏi reuse-plan (chỉ đổi chuỗi trong hai ô có sẵn); dòng sổ mới supersedes d-20261202T041551Z-5 thành Hỏi-6 (bỏ bản mẫu, duyệt chữ ở Cổng Phạm vi, ảnh 1280/375 ở E6 — hay chụp bản mẫu trước) |
| P1 | contract | Lọc ý định chỉ loại inquiry trong khi ngưỡng sống nói «hay không phải tin rao»; Coverage không đếm các giá trị nhãn khác | Tin nhãn not_listing hay unknown có dải lên Invest, E4 vẫn xanh | Bảng phân bố listing_intent trên tập tin có dải; AC-4 đo giao 0 với mọi giá trị loại, mỗi giá trị đối chứng dương | fixed: đo 02/12 (bán offer 371 · không nhãn 17; thuê offer 1.932 · inquiry 4 · unknown 1 · không nhãn 129); view loại mọi nhãn khác offer (inquiry, not_listing, unknown); AC-4/E4 ma trận ba giá trị; tin không nhãn đi qua ở Known limits |
| P1 | evals | AC-2 cross-layer chỉ có E2 soát tĩnh cấu hình, không ca sync thật từ view nguồn tới bảng đích | Đường chép không nhận view hay lọc sai thì lượt sync đầu sau áp đỏ hoặc chép thiếu, Invest cloud 0 tin dải | Ca sync đầu cuối hai DB thử: đếm + băm, tin nghỉ rời, bảng vắng cảnh báo ghim, anon bị từ chối | fixed: thêm E2b (gc3_sync_pg, bộ đồ thử HT47) đúng bốn vế ấy; lệnh kiểm sau áp ghi ở ap.md |
| P1 | contract | Hàng trên đường găng mà không ghi số trên màn đổi từ đâu lên đâu; đếm độc lập của E3 dựng từ chính view đang thử | PR gộp, Hỏi-5 chưa áp hay sync chưa chạy thì Invest cloud không đổi; lỗi view lặp ở hai vế phép đếm | Ô số trên Invest cloud X → Y kèm lệnh đo; đếm độc lập viết thẳng trên field_assertions + silver_labels | fixed: mục Đường đo thêm số trên màn X → X + tin dải (lệnh ở ap.md); E3 đếm thẳng trên field_assertions + silver_labels, không đọc view |
| P2 | evals | E7 judgment hỏi chữ hiện ra nhưng inputs thiếu tệp dựng chuỗi | Hội đồng chỉ thấy lời gọi hàm, phán bừa hay UNCERTAIN | Thêm tệp hàm dựng chữ vào inputs | fixed: inputs thêm app/src/lib/deals-chi-tiet.ts, app/src/lib/format.ts |
