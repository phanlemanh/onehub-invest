---
schema_version: 1
slug: ho-so-360-nguoi
feature: Ops mở hồ sơ một môi giới bất kỳ và thấy thẻ liên hệ, vùng hoạt động, danh sách tin bấm được, lịch sử hoạt động, chân dung và bằng chứng
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-05T03:45:59Z    # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: NG2
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng NG2 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/danh-ba-moi-gioi-2811.md#d35327cca573efec2fde1e454128c0ef87f5d695` — chưa có trang: mã NG2
Mốc: Đội mở /ops/people, lọc môi giới theo khu và dự án, xem hồ sơ 360 và bắt đầu đợt mời — 15/12/2026.

Ops mở hồ sơ một môi giới bất kỳ và thấy thẻ liên hệ, vùng hoạt động, danh sách tin bấm được, lịch sử hoạt động, chân dung và bằng chứng

Vì sao: Mục 66: Mạnh muốn màn này thành danh bạ liên hệ chi tiết (vùng hoạt động, danh sách tin, lịch sử, profile). Thân PersonBody dùng chung cho sheet và trang.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Mở một môi giới bất kỳ của S03, S05, S06 trên /ops/people/[partyKey] đều thấy đủ vùng; vùng thiếu dữ liệu ghi «chưa biết»; không còn cột khoá băm» chưa?
- Kết quả nào là SỐNG: [đề xuất] Mở một môi giới bất kỳ của S03, S05, S06 trên /ops/people/[partyKey] đều thấy đủ vùng; vùng thiếu dữ liệu ghi «chưa biết»; không còn cột khoá băm
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Mở một môi giới bất kỳ của S03, S05, S06 trên /ops/people/[partyKey] đều thấy đủ vùng; vùng thiếu dữ liệu ghi «chưa biết»; không còn cột khoá băm» khi hết timebox
- Timebox: [đề xuất] 2026-12-15 (mốc Đội mở /ops/people, lọc môi giới theo khu và dự án, xem hồ sơ 360 và bắt đầu đợt mời)
