---
schema_version: 1
slug: gop-nguoi-dang-va-nguoi-mang-so-s06
feature: Ở S06, người đăng tin và người mang số của cùng một tài khoản là một Người trong danh bạ, gộp có vết và đảo được
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # Mạnh 28/11 06:51Z «nhóm B theo khuyến nghị», bảng phủ ca «Đồng ý và tiếp tục» — ROADMAP §3 mục 66; đường găng NG0 → NG1 → (NG2 ∥ NG3) → NG7
decided_by: giám sát đợt dot0-cam-mau giao U2 (01/12) theo lời Mạnh ở ROADMAP §3 mục 66 và bản phạm vi docs/plan/pham-vi-danh-ba-moi-gioi-2811.md
decided_at: 2026-11-28T06:51:00Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: NG0
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng NG0 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/danh-ba-moi-gioi-2811.md#d35327cca573efec2fde1e454128c0ef87f5d695` — chưa có trang: mã NG0
Mốc: Đội mở /ops/people, lọc môi giới theo khu và dự án, xem hồ sơ 360 và bắt đầu đợt mời — chưa có ngày.

Ở S06, người đăng tin và người mang số của cùng một tài khoản là một Người trong danh bạ, gộp có vết và đảo được

Vì sao: ROADMAP §3 mục 66: trong 5.152 cặp số của môi giới S06 chỉ 2 số gắn đúng người đăng; 13.887 người có 0 tin. Gộp theo luật HD13 (công tắc gộp, vết, tách lại).

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Số môi giới có SĐT gắn vào chính mình từ 2 lên số đo sau gộp (trần trên khoảng 5.003); số người 0 tin giảm tương ứng; phép đếm SQL độc lập khớp; S1 đo nguyên nhân HD13 không phủ cặp này» chưa?
- Kết quả nào là SỐNG: [đề xuất] Số môi giới có SĐT gắn vào chính mình từ 2 lên số đo sau gộp (trần trên khoảng 5.003); số người 0 tin giảm tương ứng; phép đếm SQL độc lập khớp; S1 đo nguyên nhân HD13 không phủ cặp này
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Số môi giới có SĐT gắn vào chính mình từ 2 lên số đo sau gộp (trần trên khoảng 5.003); số người 0 tin giảm tương ứng; phép đếm SQL độc lập khớp; S1 đo nguyên nhân HD13 không phủ cặp này» khi hết timebox
- Timebox: …
