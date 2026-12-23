---
schema_version: 1
slug: doi-gia-cung-can
feature: "Một căn S03 cùng người rao đổi giá vẫn là một tin: giá mới thành giá hiện hành, giá cũ vào lịch sử giá của tin, và tin mang tín hiệu tăng hay giảm giá"
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh — nguyên văn «Làm cả năm», trả lời câu «Cổng Đáng gom năm hàng mở sau cuộc soát S03 (GT8, GT5, GT6, DA45, DA46) cho làm cả năm không?» ở phiên giám sát
decided_at: 2026-11-18T23:13:44Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: GT6
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng GT6 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/chu-de/dinh-vi-gom-tin-s03.md#b77428029e34624bf732a2bb51a21f1ef40976b6` — chưa có trang: trang đợt dinh-vi-gom-tin-s03-1011
Mốc: Một căn là một dòng: bài đăng lại và đổi giá của cùng người bán không thành dòng mới trên Căn giá tốt — 10/12/2026.

Một căn S03 cùng người rao đổi giá vẫn là một tin: giá mới thành giá hiện hành, giá cũ vào lịch sử giá của tin, và tin mang tín hiệu tăng hay giảm giá

Vì sao: Audit 09–10/11: cùng người, cùng mã căn mà thành nhiều tin 10% [8–13%], 37/47 do đổi giá; giá nằm trong khoá gom nên giảm giá thành tin mới, tin giá cũ sống tới khi luật ngừng rao cho nghỉ. Mạnh chốt 10/11 (ROADMAP §3 mục 41).

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Trên tin có mã căn đầy đủ, số mã căn cùng người mà nhiều tin giảm từ 47 về 0 hoặc mỗi ca còn lại có lý do; mỗi lần đổi giá có một dòng lịch sử (giá, ngày, bài); tin cũ nối sang tin hợp nhất, không mất offer_id» chưa?
- Kết quả nào là SỐNG: [đề xuất] Trên tin có mã căn đầy đủ, số mã căn cùng người mà nhiều tin giảm từ 47 về 0 hoặc mỗi ca còn lại có lý do; mỗi lần đổi giá có một dòng lịch sử (giá, ngày, bài); tin cũ nối sang tin hợp nhất, không mất offer_id
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Trên tin có mã căn đầy đủ, số mã căn cùng người mà nhiều tin giảm từ 47 về 0 hoặc mỗi ca còn lại có lý do; mỗi lần đổi giá có một dòng lịch sử (giá, ngày, bài); tin cũ nối sang tin hợp nhất, không mất offer_id» khi hết timebox
- Timebox: [đề xuất] 2026-12-10 (mốc Một căn là một dòng: bài đăng lại và đổi giá của cùng người bán không thành dòng mới trên Căn giá tốt)
