---
slug: dead-man-ngoai-may
at: 2026-12-05T12:41:47Z
sha: 5a4f9d5e48e6bac0c19dd7cc35c66dbafecf5a35
nen: do
cong_cu: chua-do
suite: do
luoi: chua-do
engine: chua-do
---

Đo bằng soát M5 theo lời GS 05/12 (không chạy `duong-nen.mjs` trên Mac mini vì suite chạm DB khi không giữ s4):
`soat-m5 soat 5a4f9d5e4…` lượt `5a4f9d5e4-20261205T192055`, bắt đầu 19:20:55+07, kết thúc 19:41:47+07, M5 ff main tới
41681ed06. Năm job của `scripts/ci-test-local.mjs`: app 1350/1395 xanh · pipeline 1320/1416 xanh · agent 421/432 xanh ·
data-api xanh · scripts 798/826, đỏ 1. Chân công cụ, lưới trước-merge, bộ máy chép không đo ở lượt này.

## Dòng đỏ

- nen suite: DO SAN executors.suite.scripts (ci-test-local job scripts) ma 1 — ca do: scripts/chep-db-sang-m5.test.mjs; cây chưa đổi mã nào của vòng (chỉ tệp hồ sơ và design doc)

## Dòng vàng

- không có
