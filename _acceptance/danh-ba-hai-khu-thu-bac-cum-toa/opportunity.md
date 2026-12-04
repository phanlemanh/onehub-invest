---
schema_version: 1
slug: danh-ba-hai-khu-thu-bac-cum-toa
feature: Danh bạ dựng hai khu theo thứ bậc cụm toà, toà con nằm dưới cụm thay vì ngang hàng
owner: phanlemanh@gmail.com
stage: discovery              # discovery | decided | archived
decision:         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: 
decided_at:     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: DA59
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng DA59 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/nap-bu-2911.md#345efb4ae09810268a2df633421d873fed2ea589` — chưa có trang: mã DA59
Mốc: chưa gắn — việc này chưa thuộc mốc nào của kế hoạch; gắn nó vào một mốc, hoặc ghi vì sao chưa.

Danh bạ dựng hai khu theo thứ bậc cụm toà, toà con nằm dưới cụm thay vì ngang hàng

Vì sao: Nạp bù 29/11 — hang-viec dãy P2; migration 132.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Mọi toà con của khu thử nằm dưới đúng một cụm toà» chưa?
- Kết quả nào là SỐNG: [đề xuất] Mọi toà con của khu thử nằm dưới đúng một cụm toà
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Mọi toà con của khu thử nằm dưới đúng một cụm toà» khi hết timebox
- Timebox: tới 2026-12-11 (đề xuất; DA59 là hàng nạp bù, chưa gắn mốc nào trong chín mốc 01/12)
