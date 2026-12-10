---
schema_version: 1
slug: so-nhom-tieu-de-mo-ta
feature: Sổ nhóm lưu tiêu đề chuẩn hoá và mô tả đặc trưng của từng nhóm, ghi qua route ops có audit và giữ được bản trước
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-11-10T13:15:48Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: ON19
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng ON19 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/ops-noi-that-2410.md#0c3f012fbdd7afd24ef145f88162f0234bbd6263`
Mốc: Tin S03 có dự án ngay lúc nạp: ô «Định vị» của S03 trên /ops/data-flow đạt từ 90% tin đang rao, và mọi nhóm S03 có thẻ địa chỉ — chưa có ngày.

Sổ nhóm lưu tiêu đề chuẩn hoá và mô tả đặc trưng của từng nhóm, ghi qua route ops có audit và giữ được bản trước

Vì sao: Hàng nền của QD1a–QD1c (Mạnh 24/10): cần chỗ lưu và route ghi trước khi có màn sửa và trước khi agent đọc được.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Sửa tiêu đề hai lần: hai dòng ops_audit, bản trước còn đọc được; không có quyền ops:write: 401/403; tên gốc của nhóm không bị ghi đè» chưa?
- Kết quả nào là SỐNG: [đề xuất] Sửa tiêu đề hai lần: hai dòng ops_audit, bản trước còn đọc được; không có quyền ops:write: 401/403; tên gốc của nhóm không bị ghi đè
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Sửa tiêu đề hai lần: hai dòng ops_audit, bản trước còn đọc được; không có quyền ops:write: 401/403; tên gốc của nhóm không bị ghi đè» khi hết timebox
- Timebox: …

## Quyết định Cổng Đáng

Mạnh «Build cả bốn» (2026-11-10T13:15:48Z) — sổ luật đợt dot0-cam-mau, `LUAT.md` dòng 892, nguyên văn: «Mạnh «Build cả bốn» Cổng Đáng TV4, TV4b, TV5 (P4) và ON19 (U1)». ON19 chuyển từ dãy U1 sang U2 ngày 2026-11-30.
