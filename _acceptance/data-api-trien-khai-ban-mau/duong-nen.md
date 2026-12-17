---
slug: data-api-trien-khai-ban-mau
at: 2026-12-14T03:44:11Z
sha: eb330d4cc5f3227129d3a0e4b14d211866ccafe6
verdict: xanh
nguon: soat-m5
---

# Đường nền hạ tầng

Chạy trên M5 bằng `~/dev/onehub-coord/bin/soat-m5 soat eb330d4cc5f3227129d3a0e4b14d211866ccafe6 data-api` (mã lượt
`eb330d4cc-20261214T104044`), không chạy trên Mac mini vì ca chạm DB :5433 cần khoá s4 (luật kho). Job data-api: xanh, 132/132
test, 7 bỏ qua, 200 giây. Lệnh `duong-nen.mjs` của kit không chạy ở vòng này: bộ giải gói chọn acceptance-gate 3.1.1 thay
2.37.0 kho đang chép (HT41).
