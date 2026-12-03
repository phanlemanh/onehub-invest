---
slug: quy-uoc-nhom-do-theo-nhom
at: 2026-12-01T18:30:22Z
sha: 0e8dc46a9c5b7ebbe1ec48b59a1ce27f948a35ca
nen: do
cong_cu: xanh
suite: do
luoi: xanh
engine: xanh
---

Soát trên M5 do giám sát xếp (lượt 0e8dc46a9-20261201T183022), chạy bằng `~/dev/onehub-coord/bin/soat-m5`, không chạy trên
Mac mini. Số giám sát chuyển: app 1327/1366 đạt · pipeline 1240/1332 đạt · agent 421/432 đạt · data-api xanh; ca còn lại là
bỏ qua, không đỏ.

## Dòng đỏ

- scripts: 1 ca đỏ — `scripts/chep-db-sang-m5.test.mjs`. Lỗi nền đã biết trên M5, có từ trước vòng; GCQ1 không chạm tệp nào
  của nó (diff của vòng chỉ ở `_acceptance/`).

## Dòng vàng

- không có
