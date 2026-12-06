---
schema_version: 1
slug: tong-hop-theo-nguoi
feature: "Mỗi Người có một dòng tổng hợp tính sẵn ở pipeline: số tin theo trạng thái, khu và dự án chính, khoảng giá, tuần hoạt động, điểm tiềm năng"
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # Mạnh 28/11 06:51Z «nhóm B theo khuyến nghị», bảng phủ ca «Đồng ý và tiếp tục» — ROADMAP §3 mục 66; đường găng NG0 → NG1 → (NG2 ∥ NG3) → NG7
decided_by: giám sát đợt dot0-cam-mau giao P2 (01/12) theo lời Mạnh ở ROADMAP §3 mục 66 và bản phạm vi docs/plan/pham-vi-danh-ba-moi-gioi-2811.md
decided_at: 2026-11-28T06:51:00Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: NG1
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng NG1 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/danh-ba-moi-gioi-2811.md#d35327cca573efec2fde1e454128c0ef87f5d695` — chưa có trang: mã NG1
Mốc: Đội mở /ops/people, lọc môi giới theo khu và dự án, xem hồ sơ 360 và bắt đầu đợt mời — chưa có ngày.

Mỗi Người có một dòng tổng hợp tính sẵn ở pipeline: số tin theo trạng thái, khu và dự án chính, khoảng giá, tuần hoạt động, điểm tiềm năng

Vì sao: Mục 66 câu (2): không giới hạn khu, dự án — khu và dự án là bộ lọc hay trọng số của đợt mời. Metrics tính sẵn ở pipeline (luật 10).

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Bảng tổng hợp khớp phép đếm SQL độc lập trên toàn bộ DB máy thu; chạy lại lần hai không đổi số; điểm tiềm năng là phát biểu suy luận, không gắn khu cố định» chưa?
- Kết quả nào là SỐNG: [đề xuất] Bảng tổng hợp khớp phép đếm SQL độc lập trên toàn bộ DB máy thu; chạy lại lần hai không đổi số; điểm tiềm năng là phát biểu suy luận, không gắn khu cố định
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Bảng tổng hợp khớp phép đếm SQL độc lập trên toàn bộ DB máy thu; chạy lại lần hai không đổi số; điểm tiềm năng là phát biểu suy luận, không gắn khu cố định» khi hết timebox
- Timebox: …
