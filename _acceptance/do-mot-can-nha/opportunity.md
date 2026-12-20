---
schema_version: 1
slug: do-mot-can-nha
feature: "Người vận hành thấy mỗi ngày độ đúng của Một Căn Nhà: tỉ lệ tin gắn đúng căn theo mức (căn, trục, toà) từ mẫu soát cặp tin–căn, tỉ lệ tách nhầm (một căn thành nhiều) và gộp nhầm (nhiều căn thành một), độ trễ ghi nhận tin nghỉ; mọi số xem được theo phường/xã, dự án, toà (và trục khi gắn tới trục), kèm một ô «chưa gắn» cho tin chưa gắn được mức đó"
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build        # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: "Mạnh — nguyên văn 20/12, gõ tại phiên giám sát đợt msd-nam-vong: «build DO2 BT9»; giám sát đợt ghi ô"
decided_at: 2026-12-20T16:20:17Z    # ISO UTC — giờ giám sát ghi ô, ngay sau khi Mạnh gõ
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: DO2
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng DO2 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/chu-de/bao-cao-so-lieu-ngay.md#b758bd69e8c99c44ff560e5cab6e89bed6eea35b` · `onehub-invest-tri-thuc:wiki/dot/msd-nam-vong.md#3ab548d119488879ed5a6f80d9306218c8f84b3e` — chưa có trang: trang đợt mo-hinh-pipeline-0711
Mốc: Vòng đêm: mỗi sáng kho đã gộp, nhóm, rút; lượt đêm tra được bước nào chạy, bao lâu, hỏng ở đâu — chưa có ngày.

Người vận hành thấy mỗi ngày độ đúng của Một Căn Nhà: tỉ lệ tin gắn đúng căn theo mức (căn, trục, toà) từ mẫu soát cặp tin–căn, tỉ lệ tách nhầm (một căn thành nhiều) và gộp nhầm (nhiều căn thành một), độ trễ ghi nhận tin nghỉ; mọi số xem được theo phường/xã, dự án, toà (và trục khi gắn tới trục), kèm một ô «chưa gắn» cho tin chưa gắn được mức đó

Vì sao: Mạnh 07/11 «Đo lường là quan trọng» · «Có thể nhìn trên từng phường/xã, dự án, từng toà». PL20 và GT4 chỉ đo một lần lúc dựng; chưa có số đo đều cho gắn căn, tách nhầm và độ trễ tin nghỉ (việc Mạnh cho làm sau 05/11, chưa có hàng).

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Bảy ngày liên tiếp có số theo tuần cho ba tỉ lệ và độ trễ tin nghỉ; ca hai môi giới rao cùng một căn (vd offer_3cbed8a9ffbec502 / offer_33cd107365c787fc) hiện trong đếm tách nhầm» chưa?
- Kết quả nào là SỐNG: [đề xuất] Bảy ngày liên tiếp có số theo tuần cho ba tỉ lệ và độ trễ tin nghỉ; ca hai môi giới rao cùng một căn (vd offer_3cbed8a9ffbec502 / offer_33cd107365c787fc) hiện trong đếm tách nhầm
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Bảy ngày liên tiếp có số theo tuần cho ba tỉ lệ và độ trễ tin nghỉ; ca hai môi giới rao cùng một căn (vd offer_3cbed8a9ffbec502 / offer_33cd107365c787fc) hiện trong đếm tách nhầm» khi hết timebox
- Timebox: …
