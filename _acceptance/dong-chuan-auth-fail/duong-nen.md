---
slug: dong-chuan-auth-fail
at: 2026-12-05T13:47:50Z
sha: 7f40471c28fd489e11c37f7d36ca9108ad35e115
nen: do
cong_cu: chua-do
suite: do
luoi: chua-do
engine: chua-do
---

Đo bằng soát M5 (không chạy `duong-nen.mjs` trên Mac mini vì suite chạm DB khi không giữ s4), gọi sau khi M5 qua cổng tải
(tải 1′ 3,31, 1 làn): `soat-m5 soat 7f40471c2…` lượt `7f40471c2-20261205T202649`, bắt đầu 20:26:49+07, kết thúc 20:47:50+07,
M5 ff main tới c8c3701be. Năm job của `scripts/ci-test-local.mjs`: app 1365/1410 xanh · pipeline 1320/1416 xanh · agent 421/432
xanh · data-api xanh · scripts 798/826, đỏ 1. Chân công cụ, lưới trước-merge, bộ máy chép không đo ở lượt này.

## Dòng đỏ

- nen suite: DO SAN executors.suite.scripts (ci-test-local job scripts) ma 1 — ca do: scripts/chep-db-sang-m5.test.mjs; cây chưa đổi mã nào của vòng (chỉ tệp hồ sơ và design doc); đúng ca đỏ VH4 (dead-man-ngoai-may) đo trên M5 lúc 12:41Z, GS đã chấp nhận ở VH4 là nền đỏ có sẵn (nghi môi trường M5, hai-may.env thêm DB_THU_NGUON sau #663); chưa đối chứng trên main

## Dòng vàng

- không có
