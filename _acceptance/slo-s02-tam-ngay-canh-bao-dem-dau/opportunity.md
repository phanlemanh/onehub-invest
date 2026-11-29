---
schema_version: 1
slug: slo-s02-tam-ngay-canh-bao-dem-dau
feature: SLO độ tươi của S02 là 8 ngày, đêm đầu thu S02 hỏng thì có cảnh báo ngay
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: phanlemanh@gmail.com
decided_at: 2026-11-29T07:16:55Z     # ISO UTC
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

- Câu hỏi phép đo trả lời: một đêm thu S02 hỏng thì sáng hôm sau (07:00 VN) `check-freshness` và lưới Độ tươi của `/ops` đã đỏ chưa, và vòng quay cũ quá 8 ngày có đỏ không?
- Kết quả nào là SỐNG: [đề xuất] cấy một đêm S02 hỏng (thị trường mới nhất 37 giờ) thì `check-freshness` thoát 1 và hàng S02/vn `stale` (AC-2, AC-7); trên bản chép máy thu sau áp 140, S02/vn đỏ với tuổi thị trường cũ nhất và SLO 192 (AC-8).
- Kết quả nào là CHẾT: [đề xuất] sau áp, một đêm S02 hỏng mà sáng hôm sau hàng S02/vn vẫn `fresh`, hoặc lưới `/ops` in tuổi nhỏ hơn SLO cho một hàng quá hạn.
- Ngoài ngưỡng của vòng: «có người được báo trong đêm đó» — chờ bên gọi phép đo theo lịch (VH1 `canh-bao-day-toi-nguoi`, hay một bước cuối `scripts/airdna-daily.sh` của làn ZCode); Hỏi-1 trên thẻ.
- Timebox: …
