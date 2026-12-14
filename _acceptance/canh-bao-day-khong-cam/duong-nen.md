---
slug: canh-bao-day-khong-cam
at: 2026-12-01T14:00:00Z
sha: 88dff95445bd69e70a3ab492e6759b18ba315c9a
nen: do
cong_cu: xanh
suite: do
luoi: xanh
engine: xanh
---

Soát trên M5 (GS chuyển, 01/12), chỉ job `scripts` theo phán của GS — hàng chỉ đổi `scripts/canh-bao-day*` và
`scripts/lib/canh-bao/**`. Mã và config ở sha này trùng 56082f7fa (chỉ hồ sơ đổi). Lưới và công cụ không đo riêng ở lượt này.

## Dòng đỏ

- suite scripts: 700/723 đạt, 18 bỏ qua, 1 đỏ — `scripts/chep-db-sang-m5.test.mjs`, lỗi nền đã biết của main trên M5 (đỏ ở mọi nhánh trên nền 8d5b77da5), không thuộc vòng này.

## Dòng vàng

- không có
