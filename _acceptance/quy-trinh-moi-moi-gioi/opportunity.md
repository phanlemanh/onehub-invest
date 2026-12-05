---
schema_version: 1
slug: quy-trinh-moi-moi-gioi
feature: Ops giao người phụ trách cho một nhóm môi giới, kéo thẻ qua các trạng thái tiếp cận và ghi nhật ký cuộc gọi trên hồ sơ
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-05T03:45:59Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: NG7
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng NG7 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/danh-ba-moi-gioi-2811.md#d35327cca573efec2fde1e454128c0ef87f5d695` — chưa có trang: mã NG7
Mốc: Đội mở /ops/people, lọc môi giới theo khu và dự án, xem hồ sơ 360 và bắt đầu đợt mời — 15/12/2026.

Ops giao người phụ trách cho một nhóm môi giới, kéo thẻ qua các trạng thái tiếp cận và ghi nhật ký cuộc gọi trên hồ sơ

Vì sao: Mục 66 câu (1), (4): quy trình mời đặt trong /ops (sửa ADR-0017, lời 03/11); người thật gọi từng người, không gửi tin hàng loạt (luật 8). Bảng tiếp cận ghi ở đâu chốt ở Cổng Phạm vi của NG7; ghi lên cloud cần lời riêng về DDL.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Ô «Đã liên hệ tuần này» từ 0 lên số thật; người «không liên hệ» bị loại khỏi mọi danh sách xuất; mọi thao tác ghi ops_audit» chưa?
- Kết quả nào là SỐNG: [đề xuất] Ô «Đã liên hệ tuần này» từ 0 lên số thật; người «không liên hệ» bị loại khỏi mọi danh sách xuất; mọi thao tác ghi ops_audit
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Ô «Đã liên hệ tuần này» từ 0 lên số thật; người «không liên hệ» bị loại khỏi mọi danh sách xuất; mọi thao tác ghi ops_audit» khi hết timebox
- Timebox: [đề xuất] 2026-12-15 (mốc Đội mở /ops/people, lọc môi giới theo khu và dự án, xem hồ sơ 360 và bắt đầu đợt mời)
