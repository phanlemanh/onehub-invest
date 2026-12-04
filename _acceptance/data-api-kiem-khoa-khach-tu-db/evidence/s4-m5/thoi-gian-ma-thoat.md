# PB14 vòng 1 — giờ, mã thoát từng lệnh (M5, phiên M5.MSA)

Giờ lấy từ tệp `ket` và dòng `# sha … bắt đầu …` của từng log, không đặt tay. sha 9c69dcde24a69db11910de46c43891f8f2c35338, worktree tách riêng, cây sạch, tuần tự.
Ngưỡng: tới 17:32Z chờ tải 1 phút < 14 (luật GS 15:15Z); hai suite cuối theo hạng 2 (tải 1 phút < 9 và 5 phút < 12). Tải ghi 1 phút hoặc 1 phút/5 phút.

| Lệnh | Bắt đầu (UTC) | Thoát | Giây | Tải lúc bắt đầu | Số ca (đạt · đỏ · bỏ qua) |
|---|---|---|---|---|---|
| pb14 (E1–E7, E8e) | 2026-12-04T15:14:51Z | 0 | 55 | 12.84 | 12 · 0 · 0 |
| data_api (E8c) | 2026-12-04T15:15:46Z | 0 | 1 | 13.10 | typecheck |
| pb14_tai_lieu (E8d) | 2026-12-04T15:15:47Z | 0 | 0 | 13.10 | — |
| pb14_pha (E9) | 2026-12-04T15:15:47Z | 0 | 773 | 13.10 | 11 ô |
| dapi_smp_route (E8b) | 2026-12-04T15:28:40Z | 0 | 11 | 11.68 | — |
| pb14_all (E8) | 2026-12-04T15:28:51Z | 0 | 920 | 11.49 | 64 · 0 · 0 |
| suite agent | 2026-12-04T15:45:12Z | 0 | 411 | 12.88 | 431 · 0 · 1 |
| suite app | 2026-12-04T15:54:05Z | 0 | 17 | 12.49 | 0 lỗi |
| suite app_ui | 2026-12-04T15:54:22Z | 0 | 714 | 12.63 | 1338 · 0 · 12 |
| suite pipeline_a | 2026-12-04T16:07:16Z | 0 | 306 | 12.99 | 445 · 0 · 17 |
| suite pipeline_b | 2026-12-04T16:12:22Z | 0 | 147 | 7.31 | 909 · 0 · 2 |
| suite pipeline_that | 2026-12-04T16:14:49Z | 0 | 4666 | 9.58 | 37 · 0 · 0 |
| suite ui_lint_rules | 2026-12-04T18:30:17Z | 0 | 1 | 6.10/10.11 | xem log |
| suite portal_static | 2026-12-04T18:30:18Z | 0 | 1 | 6.10/10.11 | ĐẠT |

## Lượt không tính

| Lượt | Kết cục | Vì sao không tính |
|---|---|---|
| trước 15:14Z (ngưỡng tải < 6) | không lệnh nào chạy | Tải M5 khoảng 14.6; GS đổi ngưỡng lúc 15:15Z, dừng tay rồi chạy lại. |
| 17:32:36Z | dừng trước ui_lint_rules, portal_static | GS đổi ngưỡng (hạng 1 / hạng 2): phần còn lại của PB14 xếp sau VH1b; chạy 18:30Z. |
