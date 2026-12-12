---
schema_version: 1
slug: data-api-cau-dem-luot-v1-me
feature: Mô tả usage.calls của /v1/me nói đúng lời gọi nào được đếm, kể cả đường lạ 404 và đường đã gỡ 410, có phép kiểm máy
owner: phanlemanh@gmail.com
stage: decided                # discovery | decided | archived
decision: build   # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-12T23:17:21Z # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: PB35
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng PB35 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` — chưa có trang: trang đợt cong-nha-phat-trien-1212, mã PB35
Mốc: Phần sau của MSA — khách API thật: các hàng cắt khỏi mốc lõi ngày 02/12, chưa có hạn — chưa có ngày.

Mô tả usage.calls của /v1/me nói đúng lời gọi nào được đếm, kể cả đường lạ 404 và đường đã gỡ 410, có phép kiểm máy

Vì sao: Mục Ngoài-4 của PB28: soát tay vòng 4 thấy câu «lớp của đường có trong thoả thuận» sai cho hai ca mã vẫn đếm (PB15-N3); Mạnh chọn «mở hợp đồng mới» khi ký PB28 ngày 13/12.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Mô tả usage.calls ở /openapi.json và mục /v1/me của README cùng nói: đếm lời gọi có khoá đã qua kiểm khoá, thoả thuận, lớp (khi đường mang lớp) và còn dưới trần, bất kể kết quả, kể cả đường lạ 404 và đường đã gỡ 410; test đỏ khi mô tả còn câu cũ; trên DB thử khoá hợp lệ gọi đường lạ → 404 và calls của /v1/me tăng 1, gọi đường đã gỡ → 410 và calls tăng 1; hành vi mã không đổi» chưa?
- Kết quả nào là SỐNG: [đề xuất] Mô tả usage.calls ở /openapi.json và mục /v1/me của README cùng nói: đếm lời gọi có khoá đã qua kiểm khoá, thoả thuận, lớp (khi đường mang lớp) và còn dưới trần, bất kể kết quả, kể cả đường lạ 404 và đường đã gỡ 410; test đỏ khi mô tả còn câu cũ; trên DB thử khoá hợp lệ gọi đường lạ → 404 và calls của /v1/me tăng 1, gọi đường đã gỡ → 410 và calls tăng 1; hành vi mã không đổi
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Mô tả usage.calls ở /openapi.json và mục /v1/me của README cùng nói: đếm lời gọi có khoá đã qua kiểm khoá, thoả thuận, lớp (khi đường mang lớp) và còn dưới trần, bất kể kết quả, kể cả đường lạ 404 và đường đã gỡ 410; test đỏ khi mô tả còn câu cũ; trên DB thử khoá hợp lệ gọi đường lạ → 404 và calls của /v1/me tăng 1, gọi đường đã gỡ → 410 và calls tăng 1; hành vi mã không đổi» khi hết timebox
- Timebox: [đề xuất] một nhịp sau khi PB28 gộp, trước khi PB30 viết trang «Lớp dữ liệu và hạn mức» (trang ấy dẫn chữ từ câu này).
