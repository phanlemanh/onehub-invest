---
schema_version: 1
slug: danh-ba-nguoi-len-cloud
feature: Danh bạ Người và bảng tổng hợp theo người có trên bản cloud, chỉ ở /ops cho vai ops trở lên
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-05T03:45:59Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: NG5
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng NG5 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/danh-ba-moi-gioi-2811.md#d35327cca573efec2fde1e454128c0ef87f5d695` — chưa có trang: mã NG5
Mốc: Đội mở /ops/people, lọc môi giới theo khu và dự án, xem hồ sơ 360 và bắt đầu đợt mời — 15/12/2026.

Danh bạ Người và bảng tổng hợp theo người có trên bản cloud, chỉ ở /ops cho vai ops trở lên

Vì sao: Mục 66 câu (3). DDL cloud và lượt đẩy đầu cần lời riêng của Mạnh khi tới bước.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Bản cloud mở được hồ sơ một người; không có ngày sinh, giới tính; bộ soát đường cloud xanh, cấy một trường cấm thì đỏ» chưa?
- Kết quả nào là SỐNG: [đề xuất] Bản cloud mở được hồ sơ một người; không có ngày sinh, giới tính; bộ soát đường cloud xanh, cấy một trường cấm thì đỏ
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Bản cloud mở được hồ sơ một người; không có ngày sinh, giới tính; bộ soát đường cloud xanh, cấy một trường cấm thì đỏ» khi hết timebox
- Timebox: [đề xuất] 2026-12-15 (mốc Đội mở /ops/people, lọc môi giới theo khu và dự án, xem hồ sơ 360 và bắt đầu đợt mời)
