---
schema_version: 1
slug: bang-sau-so-cua-nen
feature: Một lệnh đếm nhập mã chéo giữa các khối theo bảng luật của ADR-0020 (tách nhập mã thật khỏi chuỗi đường dẫn, đếm riêng test) và in sáu số của chặng 2, ở chế độ chỉ đo
owner: phanlemanh@gmail.com
stage: decided
decision: build
decided_by: điều phối (phiên giao BT1, 16/12) theo lượt cắt Mạnh chốt 15/12 — ROADMAP §3 mục 78, PR 776, «chỉ BT1, BT2, BT22 (chỉ đọc, chỉ thêm tài liệu) mở vòng trước khi đường găng hiện tại khép»; Mạnh lật được ở Cổng Phạm vi
decided_at: 2026-12-16T00:51:22Z
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: BT1
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng BT1 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/nen-ba-tang-1512.md#a84d6d72612cc62d4fea891599331f2b79178ee7` — chưa có trang: mã BT1
Mốc: không gắn — hàng nền, thước chung của chặng 2 (bản phạm vi `docs/plan/pham-vi-nen-ba-tang-1512.md` §1 «Ba việc không thuộc mốc nào»).

Một lệnh đếm nhập mã chéo giữa các khối theo bảng luật của ADR-0020 (tách nhập mã thật khỏi chuỗi đường dẫn, đếm riêng test) và in sáu số của chặng 2, ở chế độ chỉ đo

Vì sao: ADR-0020 đặt sáu số làm điều kiện khép chặng 2 nhưng chưa lệnh nào trên main in được chúng; công cụ đếm mới có ở bản thử kiến trúc 11/12. Mọi hàng sau cần chung một thước.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: đã đạt «Trên main: sáu số có mốc nền ghi trong kho, chạy lại ra cùng số; CI in sáu số mà không đỏ; cấy một chỗ nhập mã chéo thì số thứ tư tăng đúng một» chưa?
- Kết quả nào là SỐNG: Trên main: sáu số có mốc nền ghi trong kho, chạy lại ra cùng số; CI in sáu số mà không đỏ; cấy một chỗ nhập mã chéo thì số thứ tư tăng đúng một
- Kết quả nào là CHẾT: chưa đạt «Trên main: sáu số có mốc nền ghi trong kho, chạy lại ra cùng số; CI in sáu số mà không đỏ; cấy một chỗ nhập mã chéo thì số thứ tư tăng đúng một» khi hết timebox
- Timebox: không đặt — hàng nền, miễn số trên màn (ghi chú của hàng trong lộ trình).
