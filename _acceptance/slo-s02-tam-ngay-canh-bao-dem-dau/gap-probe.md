---
slug: slo-s02-tam-ngay-canh-bao-dem-dau
at: 2026-11-29T05:42:12Z
verdict: findings
p0: 2
p1: 3
p2: 0
---
## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Căn cứ d-7, d-9 (không màn đổi) mâu thuẫn §2 hứa lưới /ops hiện «vòng quay cũ … 929 giờ»; lưới chỉ vẽ ageHours/sloHours, không vẽ reason | Lưới hiện «quá hạn — 17 giờ (SLO 192)»: đỏ mà tuổi nhỏ hơn SLO | AC đo chữ lưới, hoặc sửa §2 | fixed: hàng mã hai ngưỡng mang đúng cặp tuổi/ngưỡng đang quyết trạng thái (lỡ nhịp: mới nhất/36; còn lại: cũ nhất/192), lưới không đổi mã nên d-7, d-9 đúng căn cứ; AC-3 thêm describe in «929 giờ (SLO 192 giờ)»; §2 sửa câu số trên màn |
| P0 | design | d-3 ghi một-lối trong khi lối late và lối dẫn SLO từ nhịp × số đêm vòng quay còn sống [s06-thu-duoi-snapshot-hong-khong-chan#F1] | Người duyệt tưởng cột mới là bắt buộc | Thành câu hỏi kèm đủ lối và giá | fixed: dòng sổ mới Hỏi-3 (chi-nguoi, supersedes d-3), design §5 thêm lối dẫn từ nhịp; cả ba lối vẫn cần migration nên hạng T3 không đổi |
| P1 | contract | Thiếu thứ tự triển khai và hồ sơ áp năm thứ | Kéo main trước khi áp 140 thì khối freshness lỗi | Mục áp đủ năm thứ + lệnh kiểm sau | fixed: ho-so-ap.md (sao lưu, lệnh áp, số chạy thử = AC-8, cách lùi, kiểm sau), thứ tự áp-trước-kéo ở design §2 và Notes; push-ops-facts bọc khối bằng measure() nên chỉ khối freshness mang lỗi |
| P1 | contract | Chưa định nghĩa reason khi cả hai ngưỡng đỏ; AC-8 ghim cứng «vòng quay» trên dữ liệu sẽ tự xanh | S4 sau 05/12 hay sau một đêm hỏng làm E8 đỏ oan | Ô cả hai đỏ + AC-8 kỳ vọng tính từ max/min | fixed: AC-2 thêm ô cả hai đỏ (cặp lỡ nhịp, reason lỡ nhịp trước); AC-8 suy kỳ vọng từ max()/min() đo độc lập theo luật 36/192 |
| P1 | contract | opportunity.md SỐNG có vế «cảnh báo trong đêm đó» không có đường đo (đã descope ở Hỏi-1) | Cổng Đáng chấm SỐNG không bao giờ đạt | Sửa ngưỡng cho khớp | fixed: opportunity.md ngưỡng SỐNG/CHẾT theo AC-2, AC-7, AC-8; vế đẩy tới người ghi chờ VH1/Hỏi-1. Thêm: AC-7 nói rõ schema tạm chỉ chép cấu trúc (LIKE), sổ tạm chỉ S02 |
