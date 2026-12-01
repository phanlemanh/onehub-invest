---
schema_version: 1
slug: ngan-bai-da-gop
feature: Người vận hành mở một tin S03 trên Ops và thấy tin gồm những bản chữ nào (chữ đã che SĐT, số lần đăng, nhóm, từ ngày tới ngày), khoá gom của tin, nhãn «nghi khác căn» hay «rổ», và mở bảng Gom tin S03 trên /ops/quality thấy bài/tin, bản chữ/tin theo ngày, nhóm, người
owner: phanlemanh@gmail.com
stage: discovery              # discovery | decided | archived
decision:         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: 
decided_at:     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: GT7
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng GT7 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/chu-de/dinh-vi-gom-tin-s03.md#b77428029e34624bf732a2bb51a21f1ef40976b6` — chưa có trang: trang đợt dinh-vi-gom-tin-s03-1011
Mốc: Một căn là một dòng: bài đăng lại và đổi giá của cùng người bán không thành dòng mới trên Căn giá tốt — chưa có ngày.

Người vận hành mở một tin S03 trên Ops và thấy tin gồm những bản chữ nào (chữ đã che SĐT, số lần đăng, nhóm, từ ngày tới ngày), khoá gom của tin, nhãn «nghi khác căn» hay «rổ», và mở bảng Gom tin S03 trên /ops/quality thấy bài/tin, bản chữ/tin theo ngày, nhóm, người

Vì sao: Mạnh 09/11: cách gom là chỗ mù. Audit: 83% bài trong tin là chữ đăng lại y nguyên; tin 514 bài là bảng giá quảng cáo, chỉ thấy khi xem các bài trong tin.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Tin 514 bài hiện một bản chữ đăng lại 514 lần; tin cấy hai bản chữ khác phân khu mang nhãn «nghi khác căn»; số trên bảng khớp đếm độc lập trên DB; không SĐT nào hiện trong chữ; vai Người xem không mở được» chưa?
- Kết quả nào là SỐNG: [đề xuất] Tin 514 bài hiện một bản chữ đăng lại 514 lần; tin cấy hai bản chữ khác phân khu mang nhãn «nghi khác căn»; số trên bảng khớp đếm độc lập trên DB; không SĐT nào hiện trong chữ; vai Người xem không mở được
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Tin 514 bài hiện một bản chữ đăng lại 514 lần; tin cấy hai bản chữ khác phân khu mang nhãn «nghi khác căn»; số trên bảng khớp đếm độc lập trên DB; không SĐT nào hiện trong chữ; vai Người xem không mở được» khi hết timebox
- Timebox: …
