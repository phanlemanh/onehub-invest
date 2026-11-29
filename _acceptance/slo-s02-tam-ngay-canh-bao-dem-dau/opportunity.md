---
schema_version: 1
slug: slo-s02-tam-ngay-canh-bao-dem-dau
feature: SLO độ tươi của S02 là 8 ngày, đêm đầu thu S02 hỏng thì có cảnh báo ngay
owner: phanlemanh@gmail.com
stage: discovery              # discovery | decided | archived
decision:         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: 
decided_at:     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: HT48
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng HT48 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/nap-bu-2911.md#345efb4ae09810268a2df633421d873fed2ea589` — chưa có trang: mã HT48
Mốc: chưa gắn — việc này chưa thuộc mốc nào của kế hoạch; gắn nó vào một mốc, hoặc ghi vì sao chưa.

SLO độ tươi của S02 là 8 ngày, đêm đầu thu S02 hỏng thì có cảnh báo ngay

Vì sao: Nạp bù 29/11 — GS cấp 29/11: S02 hỏng 30 đêm 29/10–27/11 không cảnh báo vì SLO đang 35 ngày.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Cấy một đêm S02 hỏng: check-freshness đỏ và có cảnh báo trong đêm đó» chưa?
- Kết quả nào là SỐNG: [đề xuất] Cấy một đêm S02 hỏng: check-freshness đỏ và có cảnh báo trong đêm đó
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Cấy một đêm S02 hỏng: check-freshness đỏ và có cảnh báo trong đêm đó» khi hết timebox
- Timebox: …
