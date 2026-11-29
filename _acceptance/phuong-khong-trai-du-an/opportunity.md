---
schema_version: 1
slug: phuong-khong-trai-du-an
feature: Phường đọc từ chữ bài S03 hay tỉnh gán theo nhóm mà trái với dự án của tin thì không ghi, lý do được ghi lại
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build           # Mạnh «Build cả bốn» ở phiên giám sát, Cổng Đáng DV2–DV5 (10/11, sổ đợt h-20261110T142001Z-142)
decided_by: Mạnh
decided_at: 2026-11-10     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: DV5
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng DV5 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/chu-de/dinh-vi-gom-tin-s03.md#b77428029e34624bf732a2bb51a21f1ef40976b6` — chưa có trang: trang đợt dinh-vi-gom-tin-s03-1011
Mốc: Tin S03 có dự án ngay lúc nạp: ô «Định vị» của S03 trên /ops/data-flow đạt từ 90% tin đang rao, và mọi nhóm S03 có thẻ địa chỉ — chưa có ngày.

Phường đọc từ chữ bài S03 hay tỉnh gán theo nhóm mà trái với dự án của tin thì không ghi, lý do được ghi lại

Vì sao: Đo 09/11: 46 tin căn hộ S03 có phường thật, ít nhất 11 trái dự án (tin Grand Park mang phường ở Hà Nội, Bình Dương); 112 tin lệch tỉnh với dự án (~2,8%).

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «0 tin có phường hay tỉnh khác tỉnh của dự án đã biết; mỗi ca bỏ có lý do đếm được trên Ops; tin chưa biết dự án giữ nguyên» chưa?
- Kết quả nào là SỐNG: [đề xuất] 0 tin có phường hay tỉnh khác tỉnh của dự án đã biết; mỗi ca bỏ có lý do đếm được trên Ops; tin chưa biết dự án giữ nguyên
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «0 tin có phường hay tỉnh khác tỉnh của dự án đã biết; mỗi ca bỏ có lý do đếm được trên Ops; tin chưa biết dự án giữ nguyên» khi hết timebox
- Timebox: …

## Quyết định Cổng Đáng

Mạnh, 10/11, ở phiên giám sát đợt (sổ đợt h-20261110T142001Z-142, giám sát chuyển nguyên văn): «Build cả bốn» (Cổng Đáng DV2–DV5) và «ưu tiên các hạng mục liên quan đến định vị».

## Đo 29/11

Đo trên DB máy thu (chỉ đọc), 29/11 22:3xZ, dãy N1: trong 9.610 tin S03 có một dự án, 28 tin mang phường hay tỉnh nằm ngoài tỉnh của dự án (20 ở mức phường, 8 ở mức tỉnh) — dữ liệu sai đang hiện trên màn. Ca mẫu: Vinhomes Smart City (Hà Nội) mang phường Hóc Môn, Hải Vân, Cần Giờ; Ocean Park 1 (Hà Nội) mang Gia Lộc, Bình Dương; Ocean Park 3 (Hưng Yên) mang tỉnh Hà Nội; The Global City (TP.HCM) mang Hai Bà Trưng, Đông Anh. GS giao làm ngay đủ hồ sơ T2 (29/11).

