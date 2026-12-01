---
schema_version: 1
slug: data-api-truong-vi-tri
feature: "/v1/listings của data-api trả các trường vị trí đã có trên cloud: toà, tầng, đường, số tầng, mặt tiền, tên dự án"
owner: phanlemanh@gmail.com
stage: discovery              # discovery | decided | archived
decision:         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: 
decided_at:     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: API1
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng API1 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` — chưa có trang: trang đợt audit-truong-tin-3011, mã API1
Mốc: Đối tác gọi data-api bằng khoá của mình, được đúng lớp, đúng hạn mức; owner cấp, thu hồi, xoay khoá trên /ops/api-clients — chưa có ngày.

/v1/listings của data-api trả các trường vị trí đã có trên cloud: toà, tầng, đường, số tầng, mặt tiền, tên dự án

Vì sao: Audit 30/11 (L14): data-api chưa trả các trường vị trí cloud đã có; mã khai latitude, longitude mà sale_offers trên cloud không có hai cột ấy.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Gọi /v1/listings trên DB thử dựng từ lược đồ cloud: số tin có từng trường khớp đếm cloud (đo 30/11: toà 4.734 · tầng 207 · đường 93.574 · số tầng 24.658 · mặt tiền 30.155 · tên dự án 10.645); latitude, longitude không ra khi cloud không có cột; mỗi trường thuộc đúng lớp của bảng PB12. Lệnh đo: phụ lục P2 của docs/research/audit-truong-tin-invest-3011.md» chưa?
- Kết quả nào là SỐNG: [đề xuất] Gọi /v1/listings trên DB thử dựng từ lược đồ cloud: số tin có từng trường khớp đếm cloud (đo 30/11: toà 4.734 · tầng 207 · đường 93.574 · số tầng 24.658 · mặt tiền 30.155 · tên dự án 10.645); latitude, longitude không ra khi cloud không có cột; mỗi trường thuộc đúng lớp của bảng PB12. Lệnh đo: phụ lục P2 của docs/research/audit-truong-tin-invest-3011.md
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Gọi /v1/listings trên DB thử dựng từ lược đồ cloud: số tin có từng trường khớp đếm cloud (đo 30/11: toà 4.734 · tầng 207 · đường 93.574 · số tầng 24.658 · mặt tiền 30.155 · tên dự án 10.645); latitude, longitude không ra khi cloud không có cột; mỗi trường thuộc đúng lớp của bảng PB12. Lệnh đo: phụ lục P2 của docs/research/audit-truong-tin-invest-3011.md» khi hết timebox
- Timebox: …
