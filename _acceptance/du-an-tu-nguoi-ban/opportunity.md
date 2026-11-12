---
schema_version: 1
slug: du-an-tu-nguoi-ban
feature: Tin S03 không có tín hiệu dự án nào khác nhận dự án suy ra từ người bán lặp lại (ít nhất ba tin đã biết dự án, từ 80% cùng một dự án), ghi thành phát biểu inferred kèm căn cứ
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build           # Mạnh «Build cả bốn» ở phiên giám sát, Cổng Đáng DV2–DV5 (10/11, sổ đợt h-20261110T142001Z-142)
decided_by: Mạnh
decided_at: 2026-11-10     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: DV2
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng DV2 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/chu-de/dinh-vi-gom-tin-s03.md#b77428029e34624bf732a2bb51a21f1ef40976b6` — chưa có trang: trang đợt dinh-vi-gom-tin-s03-1011
Mốc: chưa gắn — việc này chưa thuộc mốc nào của kế hoạch; gắn nó vào một mốc, hoặc ghi vì sao chưa.

Tin S03 không có tín hiệu dự án nào khác nhận dự án suy ra từ người bán lặp lại (ít nhất ba tin đã biết dự án, từ 80% cùng một dự án), ghi thành phát biểu inferred kèm căn cứ

Vì sao: Mạnh 09/11 Q8 (ROADMAP §3 mục 40). Đo 09/11: thêm khoảng 400 tin căn hộ S03 có dự án; kiểm bỏ-một 2.111/2.116 (99,8%).

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Kiểm bỏ-một chạy mỗi ngày và báo độ đúng; tụt dưới 95% thì luật tự tắt và rút phát biểu; tin đã có dự án từ chữ bài, nhóm hay mã toà không bị ghi đè» chưa?
- Kết quả nào là SỐNG: [đề xuất] Kiểm bỏ-một chạy mỗi ngày và báo độ đúng; tụt dưới 95% thì luật tự tắt và rút phát biểu; tin đã có dự án từ chữ bài, nhóm hay mã toà không bị ghi đè
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Kiểm bỏ-một chạy mỗi ngày và báo độ đúng; tụt dưới 95% thì luật tự tắt và rút phát biểu; tin đã có dự án từ chữ bài, nhóm hay mã toà không bị ghi đè» khi hết timebox
- Timebox: …

## Quyết định Cổng Đáng

Mạnh, 10/11, ở phiên giám sát đợt (sổ đợt h-20261110T142001Z-142, giám sát chuyển nguyên văn): «Build cả bốn» (Cổng Đáng DV2–DV5) và «ưu tiên các hạng mục liên quan đến định vị».
