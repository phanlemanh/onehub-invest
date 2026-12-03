# Đường nền — soát trên M5

- Lượt `cfa2d9b95-20261203T102934`, sha `cfa2d9b95789042909b4cef50e286939db14c026` (trước khi viết mã của vòng), main của M5 `040ac57c1`.
  Đầu ra `soat-m5 ket-qua`: bắt đầu 2026-12-03T10:29:34+0700, kết thúc 2026-12-03T10:49:48+0700.
- Đạt: app 1344 / 0 hỏng · pipeline 1277 / 0 · agent 421 / 0 · data-api xanh (không có số ca).
- ĐỎ: scripts 684 / 1 hỏng, ca `scripts/chep-db-sang-m5.test.mjs`. Tên tệp trùng ca đỏ của đường nền VT1 (02/12, GS phán là lỗi nền của
  main trên M5). Chưa đọc dòng lỗi lượt này, nên chưa chứng minh cùng nguyên nhân.
- Chạy không qua `duong-nen.mjs`; P2 gọi trước khi GS trả lời cách chạy, GS cho chạy hết (03/12).
