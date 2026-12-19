---
schema_version: 1
slug: danh-sach-moi-gioi
feature: Ops lọc danh sách Môi giới theo khu, dự án, hoạt động, loại liên hệ và thấy ai sẵn sàng gọi, xếp theo điểm tiềm năng
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-05T03:45:59Z    # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: NG3
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng NG3 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/danh-ba-moi-gioi-2811.md#d35327cca573efec2fde1e454128c0ef87f5d695` — chưa có trang: mã NG3
Mốc: Đội mở /ops/people, lọc môi giới theo khu và dự án, xem hồ sơ 360 và bắt đầu đợt mời — 15/12/2026.

Ops lọc danh sách Môi giới theo khu, dự án, hoạt động, loại liên hệ và thấy ai sẵn sàng gọi, xếp theo điểm tiềm năng

Vì sao: Mục 66: danh bạ phục vụ đợt mời; khu và dự án là bộ lọc.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Ô «Sẵn sàng gọi» trên màn đổi từ 2 lên số đo sau NG0, tách hai mức số xác minh và số suy ra; ẩn được người 0 tin» chưa?
- Kết quả nào là SỐNG: [đề xuất] Ô «Sẵn sàng gọi» trên màn đổi từ 2 lên số đo sau NG0, tách hai mức số xác minh và số suy ra; ẩn được người 0 tin
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Ô «Sẵn sàng gọi» trên màn đổi từ 2 lên số đo sau NG0, tách hai mức số xác minh và số suy ra; ẩn được người 0 tin» khi hết timebox
- Timebox: [đề xuất] 2026-12-15 (mốc Đội mở /ops/people, lọc môi giới theo khu và dự án, xem hồ sơ 360 và bắt đầu đợt mời)
