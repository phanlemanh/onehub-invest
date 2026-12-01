---
schema_version: 1
slug: chep-nguyen-db-sang-m5
feature: Bản chép nguyên DB máy thu sang M5 qua đường đẩy một chiều, M5 không giữ tầng A ngoài bản chép
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build             # Mạnh 30/11 08:21:09Z ở phiên PT.LT, nguyên văn «Theo khuyến nghị» cho câu 6 «Cổng Đáng gom: HT32, HT51 …» (LUAT.md đợt dot0-cam-mau; GS đã đối chiếu dòng người gõ)
decided_by: Mạnh
decided_at: 2026-11-30T08:21:09Z
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: HT32
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng HT32 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/nap-bu-2911.md#345efb4ae09810268a2df633421d873fed2ea589` — chưa có trang: mã HT32
Mốc: chưa gắn — việc này chưa thuộc mốc nào của kế hoạch; gắn nó vào một mốc, hoặc ghi vì sao chưa.

Bản chép nguyên DB máy thu sang M5 qua đường đẩy một chiều, M5 không giữ tầng A ngoài bản chép

Vì sao: Nạp bù 29/11 — GS 26/11 sau khi Mạnh «Cắt cả hai» HT18, HT25 (P2, ưu tiên thấp).

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «M5 nhận bản chép, băm khớp; lệnh đẩy chỉ chạy được bằng khoá đẩy» chưa?
- Kết quả nào là SỐNG: [đề xuất] M5 nhận bản chép, băm khớp; lệnh đẩy chỉ chạy được bằng khoá đẩy
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «M5 nhận bản chép, băm khớp; lệnh đẩy chỉ chạy được bằng khoá đẩy» khi hết timebox
- Timebox: …
