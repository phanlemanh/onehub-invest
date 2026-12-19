# Mã thoát và giờ — S4 vòng 3 thuoc-s09-s07-nguon-kho trên M5

sha 9936d1250738d767659bee619c7f0697c62f8003. Số lấy nguyên từ `ket-qua.json` của bộ chạy `cham-tuan-tu.mjs` (tệp `bo-chay.json` bên cạnh). Giờ xong = giờ bắt đầu + `giay`, vì bộ chạy không ghi giờ xong. Cả lượt chạy với `DBV_PG_SERVER=postgres://oneinvest:oneinvest@127.0.0.1:5433`.

| Mục | Eval | Mã thoát | Bắt đầu (UTC) | Xong (UTC) | Giây | Tải lúc bắt đầu | Phút chờ tải |
|---|---|---|---|---|---|---|---|
| suite agent | — | 0 | 2026-12-04T09:44:49Z | 2026-12-04T09:49:31Z | 282.1 | 2.17 | 0 |
| suite app | — | 0 | 2026-12-04T09:49:31Z | 2026-12-04T09:49:50Z | 19.2 | 3.16 | 0 |
| suite app_ui | E11 | 0 | 2026-12-04T09:49:50Z | 2026-12-04T09:59:07Z | 556.7 | 3.19 | 0 |
| suite pipeline_a | E8 | 0 | 2026-12-04T10:00:07Z | 2026-12-04T10:04:36Z | 269.6 | 4.96 | 1 |
| suite pipeline_b | E9 | 0 | 2026-12-04T10:04:36Z | 2026-12-04T10:06:42Z | 125.9 | 3.17 | 0 |
| suite pipeline_that | E10 | 0 | 2026-12-04T10:06:42Z | 2026-12-04T10:45:05Z | 2303.1 | 2.54 | 0 |
| suite ui_lint_rules | — | 0 | 2026-12-04T10:45:05Z | 2026-12-04T10:45:06Z | 0.5 | 3.62 | 0 |
| suite portal_static | — | 0 | 2026-12-04T10:45:06Z | 2026-12-04T10:45:06Z | 0.4 | 3.62 | 0 |
| nk_db | E1,E2,E3,E4,E5,E6,E7 | 1 | 2026-12-04T10:45:06Z | 2026-12-04T10:45:21Z | 15.1 | 3.62 | 0 |

Dòng `nk_db` (E1–E7) KHÔNG dùng làm bằng chứng: DB `oneinvest` của M5 mà `db-thu.sh` chép chưa áp migration 140, nên ba ca NK5-AC-7 dừng ở «source_registry chưa có cột slo_hours — áp migration 140». E1–E7 lấy từ lượt chạy lại trên Mac mini (`evidence/r3/mac-mini/`).
