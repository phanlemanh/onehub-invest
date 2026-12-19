---
schema_version: 1
feature: db-thu chép DB thử từ nguồn chọn được (M5 chép từ bản máy thu), và mọi bản chép đều có thống kê trước khi dùng
slug: db-thu-nguon
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
veto_state: mo
veto_opened_at: 2026-12-04T19:19:24Z
approved_by:
approved_at:
design_doc: docs/superpowers/specs/2026-12-04-db-thu-nguon-design.md
---

# Acceptance Contract: db-thu-nguon

## Context

Trên M5, `db/db-thu.sh` chép DB thử từ DB `oneinvest` của M5, DB này tụt migration (thiếu 148 lúc 19:08Z 04/12). Phiên chấm phải trỏ
`DATABASE_URL` vào một DB làn cố định, lần chạy lại dùng lại dữ liệu thử của lần trước → đỏ giả (HG1, DA14 04/12, trùng khoá
`cg10-tinh`). Đường chép một DB không `ANALYZE` nên bản chép và bản nhân của nó chọn kế hoạch tệ (GT5 E10 treo 31 phút 04/12).

Source input: lời giao GS 04/12 19:19Z; vật nhận nhánh `feat/db-thu-nguon` ＠4d7022b57 (PR #663).

## Criteria

- AC-1: Given không khai nguồn (không biến `DB_THU_NGUON`; tệp vai máy vắng, hoặc có mà không có dòng), When chạy `db-thu.sh` (một DB hoặc
  `--chay`), Then dấu lược đồ và pg_dump đọc `oneinvest`, dấu bản mẫu không có tiền tố, không lỗi đọc tệp — hành vi trước hàng này giữ
  nguyên; bộ test docker giả không đọc tệp vai máy thật của máy chấm.
- AC-2: Given nguồn khai bằng biến `DB_THU_NGUON` hoặc bằng dòng `DB_THU_NGUON=` trong tệp vai máy (`HAI_MAY_ENV`), When chạy `--chay`,
  Then dấu và pg_dump đọc nguồn đó, dấu bản mẫu mang tiền tố `<nguồn>:` nên mẫu của nguồn cũ bị dựng lại, không lệnh `createdb`/`dropdb`
  nào nhằm vào nguồn; khai cả hai thì biến thắng; tệp vai máy theo khuôn shell env (dòng chú thích không tính, nhận `export`, dấu
  nháy, CRLF).
- AC-3: Given nguồn sai dạng (`postgres`, `oneinvest_suite_*`, chuỗi có ký tự lạ), When chạy, Then thoát 2 với thông điệp «nguồn chép phải
  là oneinvest…» trước mọi lệnh docker; given tên đích trùng nguồn (kể cả `--xoa`), Then thoát 2 «đích trùng nguồn chép» trước mọi lệnh
  docker — nguồn không bao giờ bị xoá.
- AC-4: Given chép một DB (`db-thu.sh <tên>`), When pg_dump xong, Then `VACUUM ANALYZE` chạy đúng một lần trên DB vừa chép trước dòng
  «dựng xong»; lỗi thì bản chép bị xoá, thoát khác 0, không có dòng «dựng xong»; dựng bản mẫu của `--chay` phân tích đúng một lần.
- AC-5 (cross-layer): Given Postgres thật của M5 có `oneinvest_may_thu`, When chép một DB và chạy một lượt `--chay` với nguồn đó, Then
  bản chép, bản mẫu và DB của lượt có cùng dấu lược đồ với nguồn, bản chép và DB của lượt có thống kê `sale_offer_records` (bảng thật dưới view `sale_offers`) trong `pg_stats`, dấu
  bản mẫu là `oneinvest_may_thu:<dấu>`, không DB nào probe tạo còn sót khi xong; đối chứng cùng nguồn (chỉ đường một DB, không `--chay`):
  script bỏ bước ANALYZE cho bản chép không thống kê.
- AC-6: Given các ca có sẵn của `scripts/db-thu.test.mjs` (DT-, DL-), When chạy cả tệp, Then không ca nào đỏ — hàng không làm hỏng hành vi
  đã ký của test-suite-db-thu và dau-luoc-do-ban-mau.

## Coverage

Trục theo bảng phủ ca của design doc: nguồn từ đâu (mặc định · tệp vắng · biến · tệp vai · cả hai · khuôn shell env) — AC-1, AC-2 · nguồn
hợp lệ (sai dạng · đích trùng nguồn) — AC-3 · đường (một DB ·
`--chay` dựng mẫu · mẫu còn tốt) — AC-4, AC-6 · ANALYZE (chạy · lỗi · đối chứng) — AC-4, AC-5 · Postgres thật M5 — AC-5. Bỏ quét
morphological: bài toán một chiều (nguồn × đường), bảng phủ ca đã liệt đủ ô — xem dòng `descope` trong sổ.

## Out of scope

- Thêm dòng `DB_THU_NGUON=oneinvest_may_thu` vào `hai-may.env` của M5: bước sau gộp, GS làm.
- Đường `--chay-trong` (cụm dùng một lần, DB trống từ migration) và `--neu-chua-co` (giữ DB có sẵn): không chép nguồn, không đổi.
- Đồng bộ migration cho DB `oneinvest` của M5: không thuộc hàng; M5 thôi chép từ nó.

## Notes

- Known limits — chọn ở Cổng Bằng chứng 2026-12-05:
  - Ngoài-1: db-thu.sh kiểm nguồn chép cả khi chạy `--chay-trong`, nên nguồn khai sai dạng cũng chặn đường không chép nguồn.
  - Ngoài-2: dòng khai nguồn trong tệp vai có chú thích cuối dòng hay tab thì thoát mã 2; dòng thụt đầu bị bỏ qua.
  - Ngoài-3: VACUUM và lệnh xoá bản chép dùng chung một nhánh lỗi, nên khi lỗi có thể sót lại một bản chép trên đĩa.
  - Ngoài-4: probe that.sh đọc tệp vai theo cách khác db-thu.sh, hai bên có thể hiểu khác nhau một dòng khai lạ.
  - Ngoài-5: probe that.sh dùng `sed ,+1d` (đã thử chạy được trên macOS), cú pháp không chuẩn ở mọi bản sed.
  - Ngoài-6: một ca test chỉ bắt lệnh createdb và dropdb, không bắt các lệnh ghi khác lên DB nguồn.
  - Ngoài-7: probe that.sh gọi kiem_bang thừa bên trong thong_ke; không đổi kết quả đo.
