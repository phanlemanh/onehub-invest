---
schema_version: 1
slug: bi-danh-toa-con-thieu
feature: Tin căn hộ S03 ghi tên toà mà danh bạ đã có toà nhưng thiếu bí danh (Smart City; H2, E1, E2) gắn được đúng toà
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # Mạnh «Theo khuyến nghị» câu 6 (LUAT.md đợt, 2026-11-30T08:21:09Z)
decided_by: Mạnh
decided_at: 2026-11-30T08:21:09Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: DA75
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng DA75 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/chin-moc-3011.md#92ab6b8246ec1a886d96acba503e54dd54405903` — chưa có trang: mã DA75
Mốc: Tin căn hộ S03 gắn toà của danh bạ và có hạng cấp toà, lọc được theo tầng — chưa có ngày.

Tin căn hộ S03 ghi tên toà mà danh bạ đã có toà nhưng thiếu bí danh (Smart City; H2, E1, E2) gắn được đúng toà

Vì sao: Đo 30/11: Smart City 474 tin, 0 khớp dù danh bạ có 11 nút con — lỗi bí danh, không phải thiếu nút. Cổng Đáng: build (Mạnh 30/11 08:21Z, câu 6). Mạnh chốt 30/11 08:21Z «Theo khuyến nghị» (bản lập lại lộ trình theo mốc, ROADMAP §3 mục 69).

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Smart City từ 0 / 474 tin khớp lên số chốt ở Cổng Phạm vi; tin ghi H2 (79), E1 (52), E2 (51) gắn toà; số tin gắn nhầm toà không tăng» chưa?
- Kết quả nào là SỐNG: [đề xuất] Smart City từ 0 / 474 tin khớp lên số chốt ở Cổng Phạm vi; tin ghi H2 (79), E1 (52), E2 (51) gắn toà; số tin gắn nhầm toà không tăng
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Smart City từ 0 / 474 tin khớp lên số chốt ở Cổng Phạm vi; tin ghi H2 (79), E1 (52), E2 (51) gắn toà; số tin gắn nhầm toà không tăng» khi hết timebox
- Timebox: …
