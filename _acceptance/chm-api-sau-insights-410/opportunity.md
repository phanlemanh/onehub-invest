---
schema_version: 1
slug: chm-api-sau-insights-410
feature: Thước chm_api của hồ sơ chuyển hướng mã thị trường chạy xanh trở lại trên main
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build
decided_by: Mạnh
decided_at: 2026-12-02T03:50:00Z
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: HT44
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng HT44 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/quan-ly-khach-api-2811.md#046a939ceef5df17ecc061296ac91a23b46446f3` — chưa có trang: mã HT44
Mốc: Đối tác gọi data-api bằng khoá của mình, được đúng lớp, đúng hạn mức; owner cấp, thu hồi, xoay khoá trên /ops/api-clients — chưa có ngày.

Thước chm_api của hồ sơ chuyển hướng mã thị trường chạy xanh trở lại trên main

Vì sao: Hợp đồng mới từ Cổng Bằng chứng HT20 (Ngoài-1): insights trả 410 làm gãy executor chm_api của chuyen-huong-ma-thi-truong.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: Thước chm_api của hồ sơ chuyen-huong-ma-thi-truong có xanh lại trên main khi /v1/markets/:id/insights trả 410?
- Kết quả nào là SỐNG: node scripts/chuyen-huong-ma-thi-truong/acceptance.mjs api thoát 0 trên main; ca chiều đỏ của nó vẫn đỏ đúng chỗ (đột biến mã thị trường vẫn bị bắt)
- Kết quả nào là CHẾT: executor vẫn đỏ hoặc chiều đỏ bị gỡ để cho xanh khi hết timebox
- Timebox: 09/12 (hạn mốc MSA); việc giữ thước, nửa ngày

## Khuyến nghị

build — việc giữ thước; thước đỏ trên main làm mọi lượt ghim lại có chm_api đỏ theo.

## Quyết định Cổng Đáng

- Mạnh gõ ở phiên GS (dot0-cam-mau) khoảng 03:50Z 02/12, GS chuyển nguyên văn: «Cổng Đáng PB14 PB15 PB16 PB18 HT44: build, ngưỡng theo đề xuất». Ngưỡng đề xuất ở trên thành ngưỡng chốt.
